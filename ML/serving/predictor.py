"""UC17 demand-model loading, prediction and feature explanations."""

from __future__ import annotations

import json
import logging
from datetime import datetime
from math import isfinite
from pathlib import Path
from typing import Any, Mapping


LOGGER = logging.getLogger(__name__)
DEFAULT_MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "uc17-demand-model.json"

SLOT_LABELS = {
    "10_00": "10:00",
    "14_00": "14:00",
    "18_30": "18:30",
    "21_30": "21:30",
}
GENRE_LABELS = {
    "hanh_dong": "Hành động",
    "khoa_hoc_vien_tuong": "Khoa học viễn tưởng",
    "hoat_hinh": "Hoạt hình",
    "kinh_di": "Kinh dị",
    "tinh_cam": "Tình cảm",
    "hai_huoc": "Hài hước",
    "tam_ly": "Tâm lý",
    "phieu_luu": "Phiêu lưu",
    "trinh_tham": "Trinh thám",
    "gia_dinh": "Gia đình",
}
INTERACTION_LABELS = {
    "weekend": "Cuối tuần",
    "horror": "Phim kinh dị",
    "family": "Phim gia đình",
    "romance": "Phim tình cảm",
    "t18": "Phim T18",
}
FIXED_LABELS = {
    "is_weekend": "Cuối tuần",
    "is_horror": "Phim kinh dị",
    "is_family": "Phim gia đình",
    "is_romance": "Phim tình cảm",
    "is_t18": "Phim T18",
    "decay": "Độ mới của phim",
    "is_imax": "Phòng IMAX",
    "is_public_holiday": "Ngày lễ",
    "is_school_break": "Kỳ nghỉ học",
    "event_bonus": "Sự kiện đặc biệt",
    "school_break_x_family": "Nghỉ học × phim gia đình",
    "lag_value": "Lấp đầy lịch sử",
    "lag_value_tau": "Lấp đầy lịch sử",
    "lag_history_count": "Số suất lịch sử",
    "lag_has_movie_history": "Có lịch sử của phim",
    "lag_has_genre_history": "Có lịch sử của thể loại",
    "lag_has_slot_history": "Có lịch sử của khung giờ",
}


class ModelNotReadyError(RuntimeError):
    """Raised when a prediction is requested before a valid model is loaded."""


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and isfinite(float(value))


def _label_for_feature(feature: str) -> str:
    """Translate a model feature name into the fixed Vietnamese explanation label."""

    if feature in FIXED_LABELS:
        return FIXED_LABELS[feature]

    if feature.startswith("slot_"):
        clock = SLOT_LABELS.get(feature.removeprefix("slot_"))
        if clock is not None:
            return f"Khung {clock}"

    if feature.startswith("genre_"):
        genre_key = feature.removeprefix("genre_")
        genre = GENRE_LABELS.get(genre_key, genre_key.replace("_", " "))
        return f"Thể loại {genre}"

    for prefix, label in INTERACTION_LABELS.items():
        marker = f"{prefix}_x_slot_"
        if feature.startswith(marker):
            slot = SLOT_LABELS.get(feature.removeprefix(marker))
            if slot is not None:
                return f"{label} × {slot}"

    return feature


class DemandPredictor:
    """Load the exported Ridge model and reproduce its standardized formula."""

    def __init__(self, model_path: str | Path | None = None):
        self.model_path = Path(model_path) if model_path is not None else DEFAULT_MODEL_PATH
        self.ready = False
        self.error: str | None = None
        self.model: dict[str, Any] = {}
        self.feature_columns: tuple[str, ...] = ()
        self._coefficients: dict[str, float] = {}
        self._means: dict[str, float] = {}
        self._scales: dict[str, float] = {}
        self._intercept = 0.0
        self._clip_min = 0.0
        self._clip_max = 1.0
        self._load()

    def _load(self) -> None:
        try:
            with self.model_path.open("r", encoding="utf-8") as model_file:
                model = json.load(model_file)
            self._validate_and_store(model)
            self.model = model
            self.ready = True
            self.error = None
        except (OSError, json.JSONDecodeError, TypeError, ValueError, KeyError) as exc:
            self.ready = False
            self.error = f"{type(exc).__name__}: {exc}"
            LOGGER.warning("UC17 demand model is not ready: %s", self.error)

    def _validate_and_store(self, model: Any) -> None:
        if not isinstance(model, dict):
            raise ValueError("model JSON must be an object")

        self._validate_metadata(model)

        feature_columns = model.get("featureColumns")
        coefficients = model.get("coefficients")
        scaler = model.get("scaler")
        clip = model.get("clip")
        if not isinstance(feature_columns, list) or not feature_columns:
            raise ValueError("model is missing featureColumns")
        if len(set(feature_columns)) != len(feature_columns) or not all(
            isinstance(column, str) and column for column in feature_columns
        ):
            raise ValueError("featureColumns must contain unique names")
        if not isinstance(coefficients, dict):
            raise ValueError("model is missing coefficients")
        if not isinstance(scaler, dict):
            raise ValueError("model is missing scaler")
        means = scaler.get("mean")
        scales = scaler.get("scale")
        if not isinstance(means, dict) or not isinstance(scales, dict):
            raise ValueError("scaler must contain mean and scale")
        if not isinstance(clip, dict) or not _is_number(clip.get("min")) or not _is_number(
            clip.get("max")
        ):
            raise ValueError("model is missing a valid clip range")

        loaded_coefficients: dict[str, float] = {}
        loaded_means: dict[str, float] = {}
        loaded_scales: dict[str, float] = {}
        for feature in feature_columns:
            if feature not in coefficients or feature not in means or feature not in scales:
                raise ValueError(f"model is missing coefficient or scaler for {feature}")
            coefficient = coefficients[feature]
            mean = means[feature]
            scale = scales[feature]
            if not _is_number(coefficient) or not _is_number(mean) or not _is_number(scale):
                raise ValueError(f"model contains a non-numeric value for {feature}")
            if float(scale) == 0.0:
                raise ValueError(f"model scaler scale is zero for {feature}")
            loaded_coefficients[feature] = float(coefficient)
            loaded_means[feature] = float(mean)
            loaded_scales[feature] = float(scale)

        intercept = model.get("intercept")
        clip_min = float(clip["min"])
        clip_max = float(clip["max"])
        if not _is_number(intercept):
            raise ValueError("model is missing a valid intercept")
        if clip_min > clip_max:
            raise ValueError("clip.min must not be greater than clip.max")

        self.feature_columns = tuple(feature_columns)
        self._coefficients = loaded_coefficients
        self._means = loaded_means
        self._scales = loaded_scales
        self._intercept = float(intercept)
        self._clip_min = clip_min
        self._clip_max = clip_max

    @staticmethod
    def _validate_metadata(model: Mapping[str, Any]) -> None:
        model_version = model.get("modelVersion")
        if not isinstance(model_version, str) or not model_version.strip():
            raise ValueError("model is missing a valid modelVersion")

        trained_at = model.get("trainedAt")
        if not isinstance(trained_at, str) or not trained_at.strip():
            raise ValueError("model is missing a valid trainedAt")
        try:
            parsed_trained_at = datetime.fromisoformat(trained_at.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError("model trainedAt must be a valid ISO-8601 datetime") from exc
        if parsed_trained_at.tzinfo is None:
            raise ValueError("model trainedAt must include a timezone")

        metrics = model.get("metrics")
        if not isinstance(metrics, dict):
            raise ValueError("model is missing metrics")
        test_metrics = metrics.get("test")
        if not isinstance(test_metrics, dict):
            raise ValueError("model metrics are missing test results")
        for metric_name in ("ridgeAsOfLag", "baseline"):
            metric = test_metrics.get(metric_name)
            if not isinstance(metric, dict) or not _is_number(metric.get("mae")):
                raise ValueError(f"model metrics are missing test.{metric_name}.mae")
            if float(metric["mae"]) < 0:
                raise ValueError(f"model metrics test.{metric_name}.mae must not be negative")

    def _require_ready(self) -> None:
        if not self.ready:
            raise ModelNotReadyError(self.error or "UC17 demand model is not ready")

    def _feature_value(self, features: Mapping[str, Any], feature: str) -> float:
        value = features.get(feature)
        # features.py exposes lag_value; the exported tau=0 model calls the
        # same value lag_value_tau. Keep this adapter here instead of changing
        # the shared training feature contract.
        if value is None and feature == "lag_value_tau":
            value = features.get("lag_value")
        if not _is_number(value):
            raise ValueError(f"features is missing a finite numeric value for {feature}")
        return float(value)

    def predict(self, features: Mapping[str, Any]) -> dict[str, Any]:
        """Predict occupancy and return the contract-shaped explanation fields."""

        self._require_ready()
        contributions: list[tuple[str, float, int]] = []
        linear_score = self._intercept
        for index, feature in enumerate(self.feature_columns):
            value = self._feature_value(features, feature)
            standardized = (value - self._means[feature]) / self._scales[feature]
            contribution = self._coefficients[feature] * standardized
            linear_score += contribution
            contributions.append((feature, contribution, index))

        predicted_occupancy = min(max(linear_score, self._clip_min), self._clip_max)
        top_factors = []
        for feature, contribution, _ in sorted(
            contributions,
            key=lambda item: (-abs(item[1]), item[2]),
        )[:3]:
            rounded = round(contribution, 4)
            top_factors.append(
                {
                    "label": _label_for_feature(feature),
                    "contribution": 0.0 if rounded == 0 else rounded,
                }
            )

        return {
            "predictedOccupancy": float(predicted_occupancy),
            "topFactors": top_factors,
        }

    def model_info(self) -> dict[str, Any]:
        """Return the public `/model` data without exposing raw coefficients."""

        if not self.ready:
            return {
                "ready": False,
                "version": None,
                "trainedAt": None,
                "maeTest": None,
                "maeBaseline": None,
            }

        test_metrics = self.model.get("metrics", {}).get("test", {})
        ridge_metrics = test_metrics.get("ridgeAsOfLag", {})
        baseline_metrics = test_metrics.get("baseline", {})
        return {
            "ready": True,
            "version": self.model.get("modelVersion"),
            "trainedAt": self.model.get("trainedAt"),
            "maeTest": ridge_metrics.get("mae"),
            "maeBaseline": baseline_metrics.get("mae"),
        }


Predictor = DemandPredictor


__all__ = [
    "DEFAULT_MODEL_PATH",
    "DemandPredictor",
    "ModelNotReadyError",
    "Predictor",
]
