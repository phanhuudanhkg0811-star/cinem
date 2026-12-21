import json
from pathlib import Path
import tempfile
import unittest

from ML.serving.predictor import DEFAULT_MODEL_PATH, DemandPredictor


class Uc17PredictorTest(unittest.TestCase):
    def setUp(self):
        self.model = json.loads(DEFAULT_MODEL_PATH.read_text(encoding="utf-8"))

    def _write_model(self, payload):
        temp_dir = tempfile.TemporaryDirectory()
        path = Path(temp_dir.name) / "model.json"
        path.write_text(json.dumps(payload), encoding="utf-8")
        self.addCleanup(temp_dir.cleanup)
        return path

    def _mean_features(self):
        return {
            feature: self.model["scaler"]["mean"][feature]
            for feature in self.model["featureColumns"]
        }

    def test_missing_model_is_not_ready(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            predictor = DemandPredictor(Path(temp_dir) / "missing.json")

        self.assertFalse(predictor.ready)
        self.assertIn("FileNotFoundError", predictor.error)
        self.assertFalse(predictor.model_info()["ready"])

    def test_zero_scale_is_not_ready(self):
        payload = json.loads(json.dumps(self.model))
        payload["scaler"]["scale"]["slot_10_00"] = 0
        predictor = DemandPredictor(self._write_model(payload))

        self.assertFalse(predictor.ready)
        self.assertIn("scale is zero", predictor.error)

    def test_incomplete_metadata_is_not_ready(self):
        for field in ("modelVersion", "trainedAt", "metrics"):
            with self.subTest(field=field):
                payload = json.loads(json.dumps(self.model))
                payload.pop(field)
                predictor = DemandPredictor(self._write_model(payload))

                self.assertFalse(predictor.ready)
                self.assertFalse(predictor.model_info()["ready"])

    def test_invalid_metadata_is_not_ready(self):
        invalid_payloads = {
            "empty model version": {"modelVersion": ""},
            "invalid trained at": {"trainedAt": "not-a-datetime"},
            "invalid test metric": {
                "metrics": {
                    "test": {
                        "ridgeAsOfLag": {"mae": "invalid"},
                        "baseline": {"mae": 0.1},
                    }
                }
            },
        }

        for name, changes in invalid_payloads.items():
            with self.subTest(name=name):
                payload = json.loads(json.dumps(self.model))
                payload.update(changes)
                predictor = DemandPredictor(self._write_model(payload))

                self.assertFalse(predictor.ready)
                self.assertFalse(predictor.model_info()["ready"])

    def test_formula_clip_and_negative_top_factor(self):
        predictor = DemandPredictor(DEFAULT_MODEL_PATH)
        mean_features = self._mean_features()

        at_mean = predictor.predict(mean_features)
        self.assertAlmostEqual(
            at_mean["predictedOccupancy"],
            self.model["intercept"],
        )
        self.assertEqual(len(at_mean["topFactors"]), 3)

        clipped_features = dict(mean_features)
        clipped_features["slot_18_30"] = (
            self.model["scaler"]["mean"]["slot_18_30"]
            + 100 * self.model["scaler"]["scale"]["slot_18_30"]
        )
        self.assertEqual(predictor.predict(clipped_features)["predictedOccupancy"], 1.0)

        negative_features = dict(mean_features)
        negative_features["genre_hai_huoc"] = (
            self.model["scaler"]["mean"]["genre_hai_huoc"]
            + 2 * self.model["scaler"]["scale"]["genre_hai_huoc"]
        )
        factors = predictor.predict(negative_features)["topFactors"]
        self.assertTrue(any(factor["contribution"] < 0 for factor in factors))


if __name__ == "__main__":
    unittest.main()
