import unittest
from unittest.mock import patch

from ML.serving.queries import SHOWTIMES_SQL, fetch_heatmap


class ShowtimeQueryContractTest(unittest.TestCase):
    def test_heatmap_counts_early_shows_in_the_morning_bucket(self):
        rows = [
            {"day_of_week": 1, "start_clock": clock, "occupancy": occupancy}
            for clock, occupancy in (("07:59", 1.0), ("09:10", 0.2), ("10:00", 0.6))
        ]
        with patch("ML.serving.queries._execute_read", return_value=rows):
            self.assertEqual(fetch_heatmap(None, 28), [
                {"day_of_week": 1, "slot": "10:00", "avg_occupancy": 0.4, "samples": 2}
            ])

    def test_showtime_window_converts_local_midnight_to_timezone_aware_timestamp(self):
        """A local date must be cast to timestamp before AT TIME ZONE.

        PostgreSQL treats ``date AT TIME ZONE`` as a timestamp without time
        zone. Comparing that value with the ``timestamptz`` showtime column
        silently shifts the lower bound to 07:00 local time in the UTC DB
        session, dropping valid 08:00/10:00 showtimes.
        """

        self.assertIn("%s::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'", SHOWTIMES_SQL)
        self.assertNotIn("%s::date AT TIME ZONE 'Asia/Ho_Chi_Minh'", SHOWTIMES_SQL)


if __name__ == "__main__":
    unittest.main()
