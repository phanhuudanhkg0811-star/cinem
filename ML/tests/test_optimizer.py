from datetime import date, datetime, timedelta
import os
import unittest
from unittest.mock import patch
from zoneinfo import ZoneInfo

import ML.serving.optimizer as optimizer_module
from ML.serving.optimizer import optimize_schedule


VIETNAM_ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
WEEK_START = date(2027, 1, 4)
NOW = datetime(2026, 12, 1, 8, 0, tzinfo=VIETNAM_ZONE)


def candidate(
    movie_id,
    slot,
    revenue,
    *,
    room_id=1,
    format_name="2D",
    duration=120,
    has_history=True,
    show_date=WEEK_START,
):
    return {
        "movie_id": movie_id,
        "movie_title": f"Movie {movie_id}",
        "duration_minutes": duration,
        "release_date": date(2026, 1, 1),
        "room_id": room_id,
        "room_name": f"Room {room_id}",
        "room_type": "ROOM_IMAX" if format_name == "IMAX" else "ROOM_2D",
        "format": format_name,
        "active_seats": 30,
        "base_price": 90000,
        "date": show_date,
        "slot": slot,
        "predicted_occupancy": revenue / (30 * 90000),
        "expected_revenue": revenue,
        "top_factors": [],
        "has_movie_history": has_history,
    }


def room(room_id=1, format_name="2D", status="ACTIVE"):
    return {
        "room_id": room_id,
        "room_name": f"Room {room_id}",
        "room_type": "ROOM_IMAX" if format_name == "IMAX" else "ROOM_2D",
        "format": format_name,
        "status": status,
    }


class Uc17OptimizerTest(unittest.TestCase):
    def test_candidate_outside_target_week_is_not_returned(self):
        candidates = [
            candidate(1, "10:00", 999, show_date=WEEK_START - timedelta(days=1)),
            candidate(2, "14:00", 100),
        ]

        proposal = optimize_schedule(
            WEEK_START,
            [room()],
            candidates,
            [],
            now=NOW,
        )

        self.assertTrue(proposal["items"])
        self.assertTrue(all(item["date"] == WEEK_START.isoformat() for item in proposal["items"]))
        self.assertNotIn(1, [item["movieId"] for item in proposal["items"]])

    def test_candidate_before_opening_is_not_returned(self):
        candidates = [candidate(1, "07:00", 100)]

        proposal = optimize_schedule(
            WEEK_START,
            [room()],
            candidates,
            [],
            now=NOW,
        )

        self.assertEqual(proposal["items"], [])

    def test_format_mismatch_is_not_returned(self):
        candidates = [candidate(1, "10:00", 100, format_name="IMAX")]

        proposal = optimize_schedule(
            WEEK_START,
            [room(1, "2D")],
            candidates,
            [],
            now=NOW,
        )

        self.assertEqual(proposal["items"], [])

    def test_long_movie_at_1830_shifts_next_slot_to_2135(self):
        candidates = [
            candidate(movie_id, slot, 100 if movie_id == 1 else 90, duration=166)
            for slot in ("10:00", "14:00", "18:30", "21:30")
            for movie_id in (1, 2)
        ]

        proposal = optimize_schedule(
            WEEK_START,
            [room()],
            candidates,
            [],
            now=NOW,
        )

        self.assertEqual(
            [item["startTime"] for item in proposal["items"]],
            ["10:00", "14:00", "18:30", "21:35"],
        )

    def test_existing_showtime_is_locked_and_blocks_slot(self):
        candidates = [candidate(1, slot, 100) for slot in ("10:00", "14:00", "18:30", "21:30")]
        existing = {
            "showtime_id": 900,
            "movie_id": 2,
            "movie_title": "Locked movie",
            "duration_minutes": 60,
            "room_id": 1,
            "room_name": "Room 1",
            "room_type": "ROOM_2D",
            "format": "2D",
            "active_seats": 30,
            "base_price": 90000,
            "start_time_local": datetime(2027, 1, 4, 14, 0, tzinfo=VIETNAM_ZONE),
            "end_time_local": datetime(2027, 1, 4, 15, 0, tzinfo=VIETNAM_ZONE),
            "predicted_occupancy": 0.4,
            "status": "SCHEDULED",
        }

        proposal = optimize_schedule(WEEK_START, [room()], candidates, [existing], now=NOW)
        locked = [item for item in proposal["items"] if item["locked"]]
        new_items = [item for item in proposal["items"] if not item["locked"]]

        self.assertEqual(len(locked), 1)
        self.assertEqual(locked[0]["showtimeId"], 900)
        self.assertTrue(all(item["startTime"] != "14:00" for item in new_items))
        self.assertEqual(
            proposal["totalExpectedRevenue"],
            sum(item["expectedRevenue"] for item in new_items),
        )

    def test_existing_showtime_counts_toward_movie_cap(self):
        candidates = [
            candidate(movie_id, slot, revenue)
            for slot in ("14:00", "18:30", "21:30")
            for movie_id, revenue in ((1, 100), (2, 90))
        ]
        existing = {
            "showtime_id": 901,
            "movie_id": 1,
            "movie_title": "Locked movie 1",
            "duration_minutes": 120,
            "room_id": 1,
            "room_name": "Room 1",
            "room_type": "ROOM_2D",
            "format": "2D",
            "active_seats": 30,
            "base_price": 90000,
            "start_time_local": datetime(2027, 1, 4, 10, 0, tzinfo=VIETNAM_ZONE),
            "end_time_local": datetime(2027, 1, 4, 12, 0, tzinfo=VIETNAM_ZONE),
            "predicted_occupancy": 0.4,
            "status": "SCHEDULED",
        }

        proposal = optimize_schedule(WEEK_START, [room()], candidates, [existing], now=NOW)
        day_items = [item for item in proposal["items"] if item["date"] == "2027-01-04"]

        self.assertEqual(len(day_items), 4)
        self.assertEqual(sum(item["movieId"] == 1 for item in day_items), 2)

    def test_movie_cap_uses_actual_compatible_showtimes(self):
        candidates = [
            candidate(movie_id, slot, revenue, room_id=1)
            for slot, revenue in (
                ("10:00", 100),
                ("14:00", 90),
                ("18:30", 80),
                ("21:30", 70),
            )
            for movie_id in (1, 2)
        ]

        proposal = optimize_schedule(
            WEEK_START,
            [room(1, "2D"), room(2, "IMAX")],
            candidates,
            [],
            now=NOW,
        )
        day_items = [
            item for item in proposal["items"] if item["date"] == WEEK_START.isoformat()
        ]

        self.assertEqual(len(day_items), 4)
        self.assertEqual(sum(item["movieId"] == 1 for item in day_items), 2)
        self.assertEqual(sum(item["movieId"] == 2 for item in day_items), 2)
        self.assertTrue(all(item["roomId"] == 1 for item in day_items))

    def test_single_movie_day_still_uses_the_final_state_cap(self):
        candidates = [
            candidate(1, slot, revenue)
            for slot, revenue in (
                ("10:00", 100),
                ("14:00", 90),
                ("18:30", 80),
                ("21:30", 70),
            )
        ]

        proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)
        day_items = [
            item for item in proposal["items"] if item["date"] == WEEK_START.isoformat()
        ]

        self.assertEqual(len(day_items), 1)
        self.assertEqual(day_items[0]["movieId"], 1)

    def test_baseline_reuses_proposal_slots_and_final_state_cap(self):
        candidates = [
            candidate(1, slot, revenue)
            for slot, revenue in (
                ("10:00", 100),
                ("14:00", 90),
                ("18:30", 80),
                ("21:30", 70),
            )
        ]

        proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

        new_items = [item for item in proposal["items"] if not item["locked"]]
        self.assertEqual([(item["startTime"], item["movieId"]) for item in new_items], [("10:00", 1)])
        self.assertEqual(proposal["baselineExpectedRevenue"], proposal["totalExpectedRevenue"])

    def test_baseline_backtracks_to_fill_all_proposal_slots(self):
        candidates = [
            candidate(movie_id, slot, revenue, duration=duration)
            for slot in ("18:30", "21:30")
            for movie_id, revenue, duration in (
                (1, 100, 166),
                (2, 90, 120),
            )
        ]

        proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

        new_items = [item for item in proposal["items"] if not item["locked"]]
        self.assertEqual(len(new_items), 2)
        self.assertEqual(proposal["baselineExpectedRevenue"], proposal["totalExpectedRevenue"])

    def test_baseline_checks_duration_once_per_movie_across_interleaved_rooms(self):
        # Room 1 starts again at 21:30. Movie 1 would finish cleanup one
        # minute late. Other rooms' choices cannot fix this conflict.
        candidates = []
        references = []
        for slot in ("18:30", "21:30"):
            for room_id in range(1, 5):
                start = datetime.combine(WEEK_START, optimizer_module._slot_time(slot), VIETNAM_ZONE)
                for movie_id, duration in ((1, 166), (2, 165), (3, 120)):
                    movie = candidate(movie_id, slot, 100, room_id=room_id, duration=duration)
                    candidates.append(movie)
                    if movie_id == (2 if slot == "18:30" else 1):
                        references.append(optimizer_module._make_new_record(
                            movie, start, start + timedelta(minutes=duration),
                            (WEEK_START, room_id, slot),
                        ))
        index, movies, _ = optimizer_module._build_candidate_index(candidates)
        with patch.object(optimizer_module, "_fits_candidate",
                          wraps=optimizer_module._fits_candidate) as fits:
            baseline = optimizer_module._baseline_schedule(index, movies, [], references)

        self.assertLessEqual(fits.call_count, len(candidates))
        self.assertEqual([r["position_key"] for r in baseline],
                         [r["position_key"] for r in references])
        self.assertEqual([r["candidate"]["movie_id"] for r in baseline[:4]], [2, 3, 2, 3])

    def test_spillover_after_midnight_is_not_returned_as_next_day_item(self):
        candidates = [candidate(1, "21:30", 100, duration=30)]
        existing = {
            "showtime_id": 902,
            "movie_id": 2,
            "movie_title": "Locked movie",
            "duration_minutes": 315,
            "room_id": 1,
            "room_name": "Room 1",
            "room_type": "ROOM_2D",
            "format": "2D",
            "active_seats": 30,
            "base_price": 90000,
            "start_time_local": datetime(2027, 1, 4, 18, 30, tzinfo=VIETNAM_ZONE),
            "end_time_local": datetime(2027, 1, 4, 23, 45, tzinfo=VIETNAM_ZONE),
            "predicted_occupancy": 0.4,
            "status": "SCHEDULED",
        }

        proposal = optimize_schedule(
            WEEK_START,
            [room()],
            candidates,
            [existing],
            now=NOW,
        )

        self.assertEqual(
            [(item["date"], item["startTime"]) for item in proposal["items"]],
            [("2027-01-04", "18:30")],
        )
        self.assertTrue(
            all(
                item["date"] == WEEK_START.isoformat()
                and item["startTime"] >= "08:00"
                for item in proposal["items"]
            )
        )
        self.assertTrue(any("Movie 1" in warning for warning in proposal["warnings"]))

    def test_movie_that_cannot_finish_before_closing_is_not_scheduled(self):
        candidates = [candidate(1, "21:30", 100, duration=240)]

        proposal = optimize_schedule(
            WEEK_START,
            [room()],
            candidates,
            [],
            now=NOW,
        )

        self.assertEqual(proposal["items"], [])

    def test_new_items_stay_inside_target_week_and_uc14_hours(self):
        candidates = [
            candidate(1, slot, 100, duration=120)
            for slot in ("10:00", "14:00", "18:30", "21:30")
        ]

        proposal = optimize_schedule(
            WEEK_START,
            [room()],
            candidates,
            [],
            now=NOW,
        )
        new_items = [item for item in proposal["items"] if not item["locked"]]

        self.assertTrue(new_items)
        self.assertTrue(
            all(
                WEEK_START.isoformat() <= item["date"] < "2027-01-11"
                and item["startTime"] >= "08:00"
                and item["date"] == datetime.fromisoformat(
                    item["startAt"].replace("Z", "+00:00")
                ).astimezone(VIETNAM_ZONE).date().isoformat()
                for item in new_items
            )
        )

    def test_room_without_a_compatible_movie_has_no_proposal(self):
        candidates = [candidate(1, "10:00", 100, format_name="2D")]

        proposal = optimize_schedule(
            WEEK_START,
            [room(1, "IMAX")],
            candidates,
            [],
            now=NOW,
        )

        self.assertEqual(proposal["items"], [])


    def test_maintenance_room_is_excluded_and_imax_format_is_enforced(self):
        candidates = [
            candidate(1, "10:00", 100, room_id=1),
            candidate(2, "10:00", 200, room_id=2),
        ]
        proposal = optimize_schedule(
            WEEK_START,
            [room(1, "2D", "ACTIVE"), room(2, "2D", "MAINTENANCE")],
            candidates,
            [],
            now=NOW,
        )
        self.assertTrue(all(item["roomId"] != 2 for item in proposal["items"]))

        imax_candidates = [
            candidate(10, "10:00", 100, format_name="IMAX"),
            candidate(11, "10:00", 999, format_name="2D"),
        ]
        imax_proposal = optimize_schedule(
            WEEK_START,
            [room(1, "IMAX")],
            imax_candidates,
            [],
            now=NOW,
        )
        self.assertTrue(imax_proposal["items"])
        self.assertTrue(all(item["movieId"] == 10 for item in imax_proposal["items"]))

    def test_cap_and_repair_cover_each_valid_movie(self):
        candidates = [
            candidate(movie_id, slot, revenue)
            for slot in ("10:00", "14:00", "18:30", "21:30")
            for movie_id, revenue in ((1, 100), (2, 90), (3, 80))
        ]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "false"}):
            proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)
        movie_ids = [item["movieId"] for item in proposal["items"]]

        self.assertEqual(set(movie_ids), {1, 2, 3})
        self.assertLessEqual(movie_ids.count(1), 2)
        self.assertEqual(proposal["explanation"], None)

    def test_repair_does_not_block_same_time_in_another_room(self):
        candidates = [
            candidate(movie_id, slot, revenue, room_id=room_id)
            for room_id in (1, 2)
            for slot in ("10:00", "14:00", "18:30", "21:30")
            for movie_id, revenue in ((1, 100), (2, 90), (3, 80))
        ]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "false"}):
            proposal = optimize_schedule(
                WEEK_START,
                [room(1), room(2)],
                candidates,
                [],
                now=NOW,
            )
        movie_three_items = [
            item for item in proposal["items"] if item["movieId"] == 3
        ]

        self.assertEqual(len(movie_three_items), 1)
        self.assertEqual(movie_three_items[0]["roomId"], 2)
        self.assertEqual(movie_three_items[0]["startTime"], "10:00")
        self.assertFalse(
            any("Movie 3" in warning and "không xếp" in warning
                for warning in proposal["warnings"])
        )

    def test_repair_decrements_count_for_selected_movie(self):
        revenues = {
            "10:00": {1: 100, 2: 90, 3: 50, 4: 40},
            "14:00": {1: 80, 2: 70, 3: 50, 4: 40},
            "18:30": {1: 10, 2: 100, 3: 50, 4: 40},
            "21:30": {1: 10, 2: 90, 3: 50, 4: 40},
        }
        candidates = [
            candidate(movie_id, slot, revenues[slot][movie_id])
            for slot in revenues
            for movie_id in range(1, 5)
        ]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "false"}):
            proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)
        day_items = [item for item in proposal["items"] if item["date"] == "2027-01-04"]

        self.assertEqual(
            [(item["startTime"], item["movieId"]) for item in day_items],
            [("10:00", 1), ("14:00", 3), ("18:30", 2), ("21:30", 4)],
        )
        self.assertEqual(proposal["warnings"], [])

    def test_cp_sat_improves_repair_with_same_slots(self):
        revenues = {
            "10:00": {1: 100, 2: 0, 3: 0},
            "14:00": {1: 100, 2: 0, 3: 0},
            "18:30": {1: 0, 2: 100, 3: 99},
            "21:30": {1: 0, 2: 50, 3: 0},
        }
        candidates = [
            candidate(movie_id, slot, revenues[slot][movie_id])
            for slot in revenues
            for movie_id in range(1, 4)
        ]

        proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)
        new_items = [item for item in proposal["items"] if not item["locked"]]

        self.assertEqual(
            [(item["startTime"], item["movieId"]) for item in new_items],
            [("10:00", 1), ("14:00", 1), ("18:30", 2), ("21:30", 2)],
        )
        self.assertEqual(len(new_items), 4)
        self.assertEqual(proposal["totalExpectedRevenue"], 350)
        self.assertGreater(proposal["totalExpectedRevenue"], proposal["baselineExpectedRevenue"])

    @unittest.skipIf(optimizer_module.cp_model is None, "OR-Tools is not installed")
    def test_schedulers_keep_shifted_starts_in_the_forecast_slot(self):
        candidates = [
            candidate(1, "10:00", 100),
            candidate(3, "10:00", 0),
            candidate(1, "14:00", 200),
            candidate(3, "14:00", 0),
            candidate(1, "18:30", 0),
            candidate(3, "18:30", 50),
        ]
        existing = {
            "showtime_id": 903,
            "movie_id": 2,
            "movie_title": "Locked movie",
            "duration_minutes": 360,
            "room_id": 1,
            "room_name": "Room 1",
            "room_type": "ROOM_2D",
            "format": "2D",
            "active_seats": 30,
            "base_price": 90000,
            "start_time_local": datetime(2027, 1, 4, 10, 0, tzinfo=VIETNAM_ZONE),
            "end_time_local": datetime(2027, 1, 4, 16, 0, tzinfo=VIETNAM_ZONE),
            "predicted_occupancy": 0.4,
            "status": "SCHEDULED",
        }

        for enabled in ("true", "false"):
            for locked_end, expected in (
                ((16, 0), [("16:15", 200), ("18:30", 50)]),
                ((18, 15), [("18:30", 50)]),
            ):
                with self.subTest(enabled=enabled, locked_end=locked_end), patch.dict(
                    os.environ, {"UC17_CP_SAT_ENABLED": enabled}
                ), self.assertLogs(optimizer_module.logger.name, level="INFO") as logs:
                    existing["end_time_local"] = datetime(
                        2027, 1, 4, *locked_end, tzinfo=VIETNAM_ZONE
                    )
                    proposal = optimize_schedule(
                        WEEK_START, [room()], candidates, [existing], now=NOW
                    )

                    self.assertEqual(
                        [
                            (item["startTime"], item["expectedRevenue"])
                            for item in proposal["items"]
                            if not item["locked"]
                        ],
                        expected,
                    )
                    self.assertEqual(
                        proposal["totalExpectedRevenue"],
                        sum(revenue for _, revenue in expected),
                    )
                    scheduler = "CP-SAT" if enabled == "true" else "Greedy"
                    self.assertIn(f"scheduler={scheduler}", logs.output[-1])

    @unittest.skipIf(optimizer_module.cp_model is None, "OR-Tools is not installed")
    def test_cp_sat_movie_with_few_candidates_does_not_shrink_daily_cap(self):
        rooms = [room(room_id) for room_id in (1, 2, 3, 4)] + [room(5, "IMAX")]
        slots = ("10:00", "14:00", "18:30", "21:30")
        candidates = [
            candidate(movie_id, slot, revenue, room_id=room_id)
            for room_id in (1, 2, 3, 4)
            for slot in slots
            for movie_id, revenue in ((1, 100), (2, 95), (3, 80))
        ] + [
            candidate(4, slot, 300, room_id=5, format_name="IMAX")
            for slot in slots
        ]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "true"}), patch.object(
            optimizer_module,
            "_greedy_schedule",
            side_effect=AssertionError("CP-SAT must solve the sparse IMAX fixture"),
        ):
            proposal = optimize_schedule(WEEK_START, rooms, candidates, [], now=NOW)

        items = proposal["items"]
        self.assertEqual(len(items), 20)
        self.assertEqual(sum(item["movieId"] == 4 for item in items), 4)
        self.assertEqual(sum(item["movieId"] == 1 for item in items), 10)
        self.assertEqual(proposal["totalExpectedRevenue"], 2770)
        self.assertTrue(any("Movie 3" in warning for warning in proposal["warnings"]))

    @unittest.skipIf(optimizer_module.cp_model is None, "OR-Tools is not installed")
    def test_cp_sat_primary_path_does_not_call_greedy(self):
        candidates = [
            candidate(movie_id, slot, revenue)
            for slot in ("10:00", "14:00")
            for movie_id, revenue in ((1, 200), (2, 100))
        ]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "true"}), patch.object(
            optimizer_module,
            "_greedy_schedule",
            side_effect=AssertionError("Greedy must not run on the CP-SAT primary path"),
        ):
            proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

        new_items = [item for item in proposal["items"] if not item["locked"]]
        self.assertEqual(len(new_items), 2)
        self.assertEqual(proposal["totalExpectedRevenue"], 300)

    def test_cp_sat_disabled_falls_back_to_greedy(self):
        revenues = {
            "10:00": {1: 100, 2: 0, 3: 0},
            "14:00": {1: 100, 2: 0, 3: 0},
            "18:30": {1: 0, 2: 100, 3: 99},
            "21:30": {1: 0, 2: 50, 3: 0},
        }
        candidates = [
            candidate(movie_id, slot, revenues[slot][movie_id])
            for slot in revenues
            for movie_id in range(1, 4)
        ]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "false"}):
            proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

        new_items = [item for item in proposal["items"] if not item["locked"]]
        self.assertEqual(
            [(item["startTime"], item["movieId"]) for item in new_items],
            [("10:00", 1), ("14:00", 1), ("18:30", 2), ("21:30", 3)],
        )
        self.assertEqual(proposal["totalExpectedRevenue"], 300)

    def test_cp_sat_env_reads_deprecated_names_when_new_names_are_unset(self):
        with patch.dict(
            os.environ,
            {"UC17_GLOBAL_OPTIMIZER_ENABLED": "false"},
        ):
            os.environ.pop("UC17_CP_SAT_ENABLED", None)
            self.assertEqual(
                optimizer_module._cp_sat_env("UC17_CP_SAT_ENABLED", "true"),
                "false",
            )
        with patch.dict(
            os.environ,
            {
                "UC17_CP_SAT_ENABLED": "true",
                "UC17_GLOBAL_OPTIMIZER_ENABLED": "false",
            },
        ):
            self.assertEqual(
                optimizer_module._cp_sat_env("UC17_CP_SAT_ENABLED", "true"),
                "true",
            )

    def test_cp_sat_unavailable_falls_back_to_greedy(self):
        candidates = [candidate(1, "10:00", 100)]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "true"}), patch.object(
            optimizer_module, "cp_model", None
        ), self.assertLogs(optimizer_module.logger.name, level="WARNING") as logs:
            proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

        self.assertEqual(proposal["totalExpectedRevenue"], 100)
        self.assertIn("OR-Tools is unavailable", logs.output[0])

    @unittest.skipIf(optimizer_module.cp_model is None, "OR-Tools is not installed")
    def test_cp_sat_without_a_feasible_result_falls_back_to_greedy(self):
        candidates = [candidate(1, "10:00", 100)]
        cp_model = optimizer_module.cp_model

        for status in (cp_model.INFEASIBLE, cp_model.UNKNOWN):
            with self.subTest(status=status), patch.dict(
                os.environ, {"UC17_CP_SAT_ENABLED": "true"}
            ), patch.object(
                cp_model.CpSolver, "Solve", return_value=status
            ), self.assertLogs(optimizer_module.logger.name, level="WARNING") as logs:
                proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

            self.assertEqual(proposal["totalExpectedRevenue"], 100)
            self.assertIn(status.name, logs.output[0])

    @unittest.skipIf(optimizer_module.cp_model is None, "OR-Tools is not installed")
    def test_cp_sat_exception_falls_back_to_greedy(self):
        candidates = [candidate(1, "10:00", 100)]

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "true"}), patch.object(
            optimizer_module.cp_model.CpSolver,
            "Solve",
            side_effect=RuntimeError("solver failure"),
        ), self.assertLogs(optimizer_module.logger.name, level="ERROR") as logs:
            proposal = optimize_schedule(WEEK_START, [room()], candidates, [], now=NOW)

        self.assertEqual(proposal["totalExpectedRevenue"], 100)
        self.assertIn("solver failure", logs.output[0])

    @unittest.skipIf(optimizer_module.cp_model is None, "OR-Tools is not installed")
    def test_cp_sat_proposal_outside_forecast_slot_falls_back_to_greedy(self):
        forecast = candidate(1, "10:00", 100)
        start = datetime(2027, 1, 4, 14, 0, tzinfo=VIETNAM_ZONE)
        invalid_record = optimizer_module._make_new_record(
            optimizer_module._normalise_candidate(forecast),
            start,
            start + timedelta(hours=2),
            (WEEK_START, 1, "10:00"),
        )

        with patch.dict(os.environ, {"UC17_CP_SAT_ENABLED": "true"}), patch.object(
            optimizer_module, "_cp_sat_schedule_day", return_value=[invalid_record]
        ), self.assertLogs(optimizer_module.logger.name, level="WARNING") as logs:
            proposal = optimize_schedule(WEEK_START, [room()], [forecast], [], now=NOW)

        self.assertEqual([item["startTime"] for item in proposal["items"]], ["10:00"])
        self.assertIn("outside its forecast slot", logs.output[0])


if __name__ == "__main__":
    unittest.main()
