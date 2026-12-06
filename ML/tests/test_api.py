from datetime import date, datetime
from pathlib import Path
import unittest
from unittest.mock import Mock, patch
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient

from ML.serving.app import create_app
from ML.serving.predictor import DemandPredictor


VIETNAM_ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
FIXED_NOW = datetime(2027, 1, 4, 8, 0, tzinfo=VIETNAM_ZONE)


class FakeConnection:
    def close(self):
        pass


class Uc17ApiTest(unittest.TestCase):
    def _client(self, predictor=None):
        return TestClient(
            create_app(
                predictor=predictor,
                connection_factory=FakeConnection,
                now_provider=lambda: FIXED_NOW,
            )
        )

    def test_health_model_and_validation_errors(self):
        client = self._client()

        health = client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "ok")
        self.assertTrue(health.json()["modelReady"])

        model = client.get("/model")
        self.assertEqual(model.status_code, 200)
        self.assertTrue(model.json()["ready"])

        invalid_week = client.post("/propose", json={"weekStart": "2027-01-06"})
        self.assertEqual(invalid_week.status_code, 400)
        self.assertIn("message", invalid_week.json())

        invalid_days = client.get("/heatmap?days=6")
        self.assertEqual(invalid_days.status_code, 400)
        self.assertIn("message", invalid_days.json())

    def test_heatmap_maps_internal_fields_to_contract(self):
        query_service = Mock()
        query_service.fetch_heatmap.return_value = [
            {
                "day_of_week": 6,
                "slot": "18:30",
                "avg_occupancy": 0.82,
                "samples": 24,
            }
        ]
        client = self._client()
        with patch("ML.serving.app.OptimizationQueries", return_value=query_service):
            response = client.get("/heatmap?days=28")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "cells": [
                    {
                        "dayOfWeek": 6,
                        "slot": "18:30",
                        "avgOccupancy": 0.82,
                        "samples": 24,
                    }
                ]
            },
        )

    def test_propose_calls_query_candidate_and_optimizer_pipeline(self):
        query_service = Mock()
        query_service.fetch_rooms.return_value = []
        query_service.fetch_movies.return_value = []
        query_service.fetch_history_before.return_value = []
        query_service.fetch_base_prices.return_value = {}
        query_service.fetch_existing_showtimes.return_value = []
        expected = {
            "weekStart": "2027-01-04",
            "modelVersion": "test",
            "items": [],
            "totalExpectedRevenue": 0,
            "baselineExpectedRevenue": 0,
            "upliftPercent": 0.0,
            "warnings": [],
            "explanation": None,
        }
        client = self._client()
        with (
            patch("ML.serving.app.OptimizationQueries", return_value=query_service),
            patch("ML.serving.app.generate_candidates", return_value=[]),
            patch("ML.serving.app.optimize_schedule", return_value=expected) as optimizer,
        ):
            response = client.post("/propose", json={"weekStart": "2027-01-04"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), expected)
        optimizer.assert_called_once()
        query_service.fetch_rooms.assert_called_once()
        query_service.fetch_existing_showtimes.assert_called_once_with(
            date(2027, 1, 4), days=7
        )

    def test_model_not_ready_returns_503_for_propose(self):
        missing_model = DemandPredictor(Path("ML/models/not-found.json"))
        client = self._client(missing_model)

        model = client.get("/model")
        response = client.post("/propose", json={"weekStart": "2027-01-04"})

        self.assertEqual(model.status_code, 200)
        self.assertFalse(model.json()["ready"])
        self.assertEqual(response.status_code, 503)
        self.assertIn("message", response.json())


if __name__ == "__main__":
    unittest.main()
