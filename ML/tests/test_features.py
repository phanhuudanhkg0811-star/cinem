import unittest
from datetime import date, time

import pandas as pd

from ML.uc17.features import MODEL_FEATURE_COLUMNS, build_features, slot_for_clock


class Uc17FeatureContractTest(unittest.TestCase):
    @staticmethod
    def _calendar() -> pd.DataFrame:
        return pd.DataFrame(
            [
                {
                    "date_from": "2026-10-31",
                    "date_to": "2026-10-31",
                    "kind": "EVENT",
                    "code": "HALLOWEEN",
                    "name": "Halloween",
                    "genre_group": "HORROR",
                    "slots": "18:30;21:30",
                    "bonus": 0.20,
                }
            ]
        )

    @staticmethod
    def _rows() -> pd.DataFrame:
        return pd.DataFrame(
            [
                {
                    "movie_id": 7,
                    "genre_slugs": "kinh-di,trinh-tham",
                    "age_rating": "T18",
                    "format": "2D",
                    "start_clock": "18:30",
                    "show_date": date(2026, 8, 3),
                    "week_start": date(2026, 8, 3),
                    "release_date": date(2026, 7, 20),
                    "occupancy": 0.20,
                },
                {
                    "movie_id": 7,
                    "genre_slugs": "kinh-di,trinh-tham",
                    "age_rating": "T18",
                    "format": "2D",
                    "start_clock": "18:30",
                    "show_date": date(2026, 8, 10),
                    "week_start": date(2026, 8, 10),
                    "release_date": date(2026, 7, 20),
                    "occupancy": 0.40,
                },
                {
                    # This row must not influence the 2026-08-10 as-of lag.
                    "movie_id": 7,
                    "genre_slugs": "kinh-di,trinh-tham",
                    "age_rating": "T18",
                    "format": "2D",
                    "start_clock": "18:30",
                    "show_date": date(2026, 8, 17),
                    "week_start": date(2026, 8, 17),
                    "release_date": date(2026, 7, 20),
                    "occupancy": 0.99,
                },
                {
                    "movie_id": 9,
                    "genre_slugs": "kinh-di",
                    "age_rating": "T18",
                    "format": "2D",
                    "start_clock": "21:35",
                    "show_date": date(2026, 10, 31),
                    "week_start": date(2026, 10, 26),
                    "release_date": date(2026, 10, 1),
                    "occupancy": 0.80,
                },
            ]
        )

    def test_lag_is_strictly_before_target_monday(self):
        features = build_features(self._rows(), special_days=self._calendar())
        target = features.loc[features["show_date"] == date(2026, 8, 10)].iloc[0]

        self.assertEqual(target["lag_as_of"], date(2026, 8, 10))
        self.assertEqual(target["lag_movie_slot_count"], 1)
        self.assertAlmostEqual(target["lag_movie_slot_mean"], 0.20)
        self.assertAlmostEqual(target["lag_value"], 0.20)
        self.assertNotEqual(target["lag_value"], 0.99)

    def test_slot_rounds_shifted_showtime_down_to_previous_target_slot(self):
        self.assertEqual(slot_for_clock("21:35"), "21:30")

    def test_morning_shows_use_first_bucket_without_moving_their_start(self):
        for clock in ("08:00", "09:10", "09:20", "09:30", "09:59:59", "10:00", "13:59"):
            with self.subTest(clock=clock):
                self.assertEqual(slot_for_clock(clock), "10:00")
        self.assertEqual(slot_for_clock("14:00"), "14:00")
        with self.assertRaises(ValueError):
            slot_for_clock("07:59")
        with self.assertRaises(ValueError):
            slot_for_clock(None)

        rows = self._rows().iloc[:2].copy()
        rows["start_clock"] = ["09:10", "10:00"]
        features = build_features(rows, special_days=self._calendar())
        self.assertEqual(features.at[0, "start_clock"], time(9, 10))
        self.assertEqual(features.at[1, "lag_movie_slot_count"], 1)
        self.assertAlmostEqual(features.at[1, "lag_movie_slot_mean"], 0.20)

    def test_event_bonus_and_model_columns_are_deterministic(self):
        features = build_features(self._rows(), special_days=self._calendar())
        halloween = features.loc[features["show_date"] == date(2026, 10, 31)].iloc[0]

        self.assertAlmostEqual(halloween["event_bonus"], 0.20)
        self.assertEqual(halloween["special_codes"], "HALLOWEEN")
        self.assertEqual(halloween["slot"], "21:30")
        self.assertEqual(set(MODEL_FEATURE_COLUMNS) - set(features.columns), set())
        self.assertFalse(features.loc[:, MODEL_FEATURE_COLUMNS].isna().any().any())


if __name__ == "__main__":
    unittest.main()
