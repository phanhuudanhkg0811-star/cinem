import unittest

from ML.serving.queries import SHOWTIMES_SQL


class ShowtimeQueryContractTest(unittest.TestCase):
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
