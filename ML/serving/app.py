"""FastAPI entrypoint for the UC17 forecast service."""

from __future__ import annotations

from datetime import date, datetime, timedelta
import os
from typing import Any, Callable
from zoneinfo import ZoneInfo

import psycopg
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from .candidates import generate_candidates
from .optimizer import optimize_schedule
from .predictor import DemandPredictor, ModelNotReadyError
from .queries import (
    OptimizationQueries,
    database_connection,
)


VIETNAM_ZONE = ZoneInfo("Asia/Ho_Chi_Minh")


class ProposeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    week_start: date = Field(alias="weekStart")


def _now_local() -> datetime:
    return datetime.now(VIETNAM_ZONE)


def _current_week_start(now: datetime) -> date:
    local_now = now.astimezone(VIETNAM_ZONE) if now.tzinfo else now.replace(tzinfo=VIETNAM_ZONE)
    return local_now.date() - timedelta(days=local_now.weekday())


def _validation_message(exc: RequestValidationError) -> str:
    first = exc.errors()[0] if exc.errors() else {}
    location = first.get("loc", ())
    if "weekStart" in location or "week_start" in location:
        if first.get("type") == "missing":
            return "weekStart là bắt buộc."
        return "weekStart phải có định dạng YYYY-MM-DD."
    if "days" in location:
        return "days phải nằm trong khoảng 7-120."
    return str(first.get("msg", "Dữ liệu đầu vào không hợp lệ."))


def _http_error(status_code: int, message: str) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"message": message})


def _heatmap_data(cells: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "cells": [
            {
                "dayOfWeek": int(cell["day_of_week"]),
                "slot": cell["slot"],
                "avgOccupancy": float(cell["avg_occupancy"]),
                "samples": int(cell["samples"]),
            }
            for cell in cells
        ]
    }


def create_app(
    predictor: DemandPredictor | None = None,
    connection_factory: Callable[[], Any] = database_connection,
    now_provider: Callable[[], datetime] = _now_local,
) -> FastAPI:
    """Create an app, with injectable collaborators for endpoint tests."""

    demand_predictor = predictor or DemandPredictor()
    app = FastAPI(title="UC17 Forecast Service", version="1.0")

    @app.exception_handler(RequestValidationError)
    async def request_validation_handler(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        return _http_error(400, _validation_message(exc))

    @app.exception_handler(HTTPException)
    async def http_exception_handler(
        _request: Request,
        exc: HTTPException,
    ) -> JSONResponse:
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed."
        return _http_error(exc.status_code, detail)

    @app.get("/health")
    def health() -> dict[str, Any]:
        info = demand_predictor.model_info()
        return {
            "status": "ok",
            "modelReady": bool(info["ready"]),
        }

    @app.get("/model")
    def model_info() -> dict[str, Any]:
        return demand_predictor.model_info()

    @app.get("/heatmap")
    def heatmap(days: int = Query(default=28, ge=7, le=120)) -> dict[str, Any]:
        try:
            connection = connection_factory()
            try:
                cells = OptimizationQueries(connection).fetch_heatmap(days)
            finally:
                connection.close()
            return _heatmap_data(cells)
        except (psycopg.Error, OSError, RuntimeError, TimeoutError) as exc:
            raise HTTPException(
                status_code=503,
                detail=f"UC17 forecast database unavailable: {exc}",
            ) from exc

    @app.post("/propose")
    def propose(request: ProposeRequest) -> dict[str, Any]:
        if not demand_predictor.ready:
            raise HTTPException(
                status_code=503,
                detail="UC17 demand model is not ready.",
            )

        now = now_provider()
        week_start = request.week_start
        if week_start.weekday() != 0:
            raise HTTPException(
                status_code=400,
                detail="weekStart phải là thứ Hai.",
            )
        if week_start < _current_week_start(now):
            raise HTTPException(
                status_code=400,
                detail="weekStart không được trước tuần hiện tại.",
            )

        try:
            connection = connection_factory()
            try:
                queries = OptimizationQueries(connection)
                rooms = queries.fetch_rooms()
                movies = queries.fetch_movies(
                    week_start,
                    week_start + timedelta(days=6),
                )
                history_rows = queries.fetch_history_before(week_start)
                base_prices = queries.fetch_base_prices()
                existing = queries.fetch_existing_showtimes(week_start, days=7)
            finally:
                connection.close()

            candidates = generate_candidates(
                week_start,
                rooms,
                movies,
                history_rows,
                demand_predictor,
                base_prices,
                days=7,
                now=now,
            )
            return optimize_schedule(
                week_start,
                rooms,
                candidates,
                existing,
                now=now,
                predictor=demand_predictor,
                history_rows=history_rows,
            )
        except ModelNotReadyError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except (psycopg.Error, OSError, RuntimeError, TimeoutError) as exc:
            raise HTTPException(
                status_code=503,
                detail=f"UC17 forecast database unavailable: {exc}",
            ) from exc

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host=os.getenv("UC17_HOST", "127.0.0.1"),
        port=int(os.getenv("UC17_PORT", "8002")),
    )


__all__ = ["ProposeRequest", "app", "create_app"]
