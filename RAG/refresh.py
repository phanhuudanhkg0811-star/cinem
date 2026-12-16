"""Keep the vector index in step with the database while the server runs.

Two triggers share one worker:

* a periodic refresh every ``config.REINGEST_MINUTES`` (0 disables it), so
  changes are picked up even when nobody reports them;
* ``request()``, called by ``POST /ingest`` when the Backend reports a new
  review or a movie/price change. Requests within
  ``config.INGEST_DEBOUNCE_SECONDS`` are folded into one ingest.

Ingest only embeds new or changed chunks, so a refresh of an unchanged
database costs a few reads. Runs never overlap: inside this process a lock
serialises them, across processes (``make rag-ingest``) the PostgreSQL
advisory lock in ``RAGPipeline.refresh_index`` does.
"""

import logging
import threading
from typing import Callable

from . import config

LOGGER = logging.getLogger(__name__)


class IndexRefresher:
    def __init__(self, pipeline, interval_seconds: float | None = None,
                 debounce_seconds: float | None = None,
                 timer_factory: Callable[..., threading.Timer] = threading.Timer):
        self._pipeline = pipeline
        self._interval = (config.REINGEST_MINUTES * 60 if interval_seconds is None
                          else max(0.0, interval_seconds))
        self._debounce = (config.INGEST_DEBOUNCE_SECONDS if debounce_seconds is None
                          else max(0.0, debounce_seconds))
        self._timer_factory = timer_factory
        self._state = threading.Lock()
        self._running = threading.Lock()
        self._pending: threading.Timer | None = None
        self._pending_reasons: list[str] = []
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        """Start the periodic refresh (no-op when the interval is 0)."""

        if self._interval <= 0 or self._thread is not None:
            return
        self._thread = threading.Thread(target=self._loop, name="rag-reingest", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        with self._state:
            if self._pending is not None:
                self._pending.cancel()
                self._pending = None

    def request(self, reason: str = "change") -> bool:
        """Schedule one refresh; returns False when one is already scheduled."""

        with self._state:
            self._pending_reasons.append(reason)
            if self._pending is not None:
                return False
            timer = self._timer_factory(self._debounce, self._fire)
            timer.daemon = True
            self._pending = timer
        timer.start()
        return True

    def run_now(self, reason: str) -> dict | None:
        """Refresh the index now; returns the ingest stats or None if skipped or failed."""

        # One run at a time in this process; a request arriving during a run
        # waits here and then sees the newest data.
        with self._running:
            try:
                stats = self._pipeline.refresh_index(wait=False)
            except Exception:  # Never let a refresh kill the server or its thread.
                LOGGER.warning("RAG index refresh (%s) failed", reason, exc_info=True)
                return None
        if stats is None:
            LOGGER.info("RAG index refresh (%s) skipped: another ingest is running", reason)
            return None
        LOGGER.info("RAG index refresh (%s): %s new, %s updated, %s deleted, %s unchanged", reason,
                    stats.get("new_chunks", 0), stats.get("updated_chunks", 0),
                    stats.get("deleted_chunks", 0), stats.get("unchanged_chunks", 0))
        return stats

    def _fire(self) -> None:
        with self._state:
            self._pending = None
            reasons, self._pending_reasons = self._pending_reasons, []
        if not self._stop.is_set():
            self.run_now(", ".join(dict.fromkeys(reasons)) or "change")

    def _loop(self) -> None:
        while not self._stop.wait(self._interval):
            self.run_now("periodic")
