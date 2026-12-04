import unittest
from datetime import datetime, timezone

from RAG.live import LiveDataOrchestrator
from RAG.router import IntentRouter, extract_entities


class FakeBackend:
    def __init__(self):
        self.calls = []

    def search_movies(self, query):
        self.calls.append(("movies", query))
        return [{"id": 8, "title": "Dune"}]

    def showtimes(self, movie_id, day):
        self.calls.append(("showtimes", movie_id, day))
        return [{
            "id": 12,
            "movieId": movie_id,
            "roomName": "IMAX 01",
            "format": "IMAX",
            "startTime": "2026-12-04T13:00:00Z",
        }]

    def seat_map(self, showtime_id):
        self.calls.append(("seats", showtime_id))
        return {
            "showtimeId": showtime_id,
            "roomName": "IMAX 01",
            "roomType": "ROOM_IMAX",
            "startTime": "2026-12-04T13:00:00Z",
            "seats": [
                {"seatCode": "E05", "seatType": "VIP", "status": "AVAILABLE", "price": 160000},
                {"seatCode": "E06", "seatType": "VIP", "status": "HELD", "price": 160000},
                {"seatCode": "F05", "seatType": "STANDARD", "status": "AVAILABLE", "price": 140000},
            ],
        }

    def price_quote(self, room_type, seat_type, day, time, customer_type=None):
        self.calls.append(("price", room_type, seat_type, day, time, customer_type))
        return {"finalPrice": 160000, "rawPrice": 160000, "lines": []}


class RouterTests(unittest.TestCase):
    def test_router_separates_static_explanation_from_live_price(self):
        router = IntentRouter()
        self.assertEqual(
            router.classify("Chính sách giá giờ vàng là gì?").intent,
            "STATIC_RAG",
        )
        price = router.classify("Vé VIP suất 20h hôm nay bao nhiêu?")
        self.assertEqual(price.intent, "DYNAMIC_PRICE")
        result = LiveDataOrchestrator(FakeBackend()).execute(price)
        self.assertEqual(result.sources, [])
        self.assertIn("phòng", result.clarification)

    def test_router_returns_clarification_for_ambiguous_or_unsupported_question(self):
        router = IntentRouter()
        self.assertEqual(router.classify("Phim A bao nhiêu?").intent, "CLARIFICATION")
        self.assertEqual(router.classify("Bắp nước bao nhiêu?").intent, "CLARIFICATION")

    def test_router_detects_mixed_independent_requests(self):
        decision = IntentRouter().classify(
            "Phim Dune tối nay có suất nào, giá bao nhiêu và còn ghế không?"
        )
        self.assertEqual(decision.intent, "MIXED")
        self.assertEqual(
            set(decision.sub_intents),
            {"SHOWTIMES", "DYNAMIC_PRICE", "SEAT_AVAILABILITY"},
        )

    def test_orchestrator_resolves_showtime_before_seat_api(self):
        backend = FakeBackend()
        decision = IntentRouter().classify("Phim Dune lúc 20h còn ghế VIP không?")
        result = LiveDataOrchestrator(backend).execute(decision)
        self.assertIsNone(result.clarification)
        self.assertEqual(result.sources[0]["source_type"], "API_SEAT_AVAILABILITY")
        self.assertIn("E05", result.sources[0]["text"])
        self.assertNotIn("E06", result.sources[0]["text"])
        self.assertEqual([call[0] for call in backend.calls], ["movies", "showtimes", "seats"])

    def test_orchestrator_uses_public_pricing_quote(self):
        backend = FakeBackend()
        decision = IntentRouter().classify(
            "Vé VIP IMAX ngày 04/12 lúc 20h bao nhiêu?"
        )
        result = LiveDataOrchestrator(backend).execute(decision)
        self.assertIsNone(result.clarification)
        self.assertEqual(result.sources[0]["source_type"], "API_DYNAMIC_PRICE")
        self.assertIn("160.000", result.sources[0]["text"])
        self.assertEqual(backend.calls[0][:3], ("price", "ROOM_IMAX", "VIP"))

    def test_router_keeps_review_questions_out_of_price_route(self):
        router = IntentRouter()
        for question in ("Phim Dune bản IMAX được đánh giá bao nhiêu sao?",
                         "Đánh giá phim Dune suất IMAX hôm nay thế nào?"):
            with self.subTest(question=question):
                self.assertEqual(router.classify(question).intent, "STATIC_RAG")
        self.assertEqual(router.classify("Phim Dune bản IMAX giá vé bao nhiêu?").intent,
                         "DYNAMIC_PRICE")

    def test_entities_read_evening_context_and_ignore_durations(self):
        self.assertEqual(extract_entities("Phim Dune tối nay lúc 8h còn ghế không?")["time"], "20:00")
        self.assertEqual(extract_entities("Phim Dune 8h tối còn ghế không?")["time"], "20:00")
        self.assertEqual(extract_entities("Vé VIP lúc 9h sáng mai?")["time"], "09:00")
        self.assertEqual(extract_entities("Mua tối đa 8 ghế lúc 9h được không?")["time"], "09:00")
        self.assertIsNone(extract_entities("Phim Dune dài 2 giờ phải không?")["time"])

    def test_showtime_price_comes_from_seat_map_not_generic_quote(self):
        backend = FakeBackend()
        # The generic quote starts from the matrix price, checkout from the
        # showtime base price: the bot must quote what checkout charges.
        backend.price_quote = lambda *args, **kwargs: {"finalPrice": 999000}
        decision = IntentRouter().classify("Phim Dune lúc 20h ghế VIP giá bao nhiêu?")
        result = LiveDataOrchestrator(backend).execute(decision)
        self.assertIsNone(result.clarification)
        self.assertIn("160.000", result.sources[0]["text"])
        self.assertNotIn("999.000", result.sources[0]["text"])
        self.assertEqual([call[0] for call in backend.calls], ["movies", "showtimes", "seats"])

    def test_price_total_uses_requested_quantity(self):
        decision = IntentRouter().classify("3 vé VIP IMAX ngày 04/12 lúc 20h bao nhiêu?")
        result = LiveDataOrchestrator(FakeBackend()).execute(decision)
        self.assertIn("số lượng 3 là 480.000 đồng", result.sources[0]["text"])
        self.assertIn("480.000", result.fallback_answer)

    def test_missing_final_price_is_not_reported_as_zero(self):
        backend = FakeBackend()
        backend.price_quote = lambda *args, **kwargs: {"rawPrice": 160000}
        decision = IntentRouter().classify("Vé VIP IMAX ngày 04/12 lúc 20h bao nhiêu?")
        result = LiveDataOrchestrator(backend).execute(decision)
        self.assertEqual(result.sources, [])
        self.assertIn("Backend", result.clarification)

    def test_showtime_selection_filters_by_room_type(self):
        backend = FakeBackend()
        backend.showtimes = lambda movie_id, day: [
            {"id": 11, "format": "2D", "roomName": "2D 01", "startTime": "2026-12-04T13:00:00Z"},
            {"id": 12, "format": "IMAX", "roomName": "IMAX 01", "startTime": "2026-12-04T13:00:00Z"},
        ]
        decision = IntentRouter().classify("Phim Dune IMAX lúc 20h còn ghế không?")
        result = LiveDataOrchestrator(backend).execute(decision)
        self.assertIsNone(result.clarification)
        self.assertIn(("seats", 12), backend.calls)
        self.assertNotIn(("seats", 11), backend.calls)

    def test_mixed_request_keeps_answered_parts_when_one_part_needs_input(self):
        decision = IntentRouter().classify(
            "Phim Dune tối nay có suất nào, giá bao nhiêu và còn ghế không?"
        )
        result = LiveDataOrchestrator(FakeBackend()).execute(decision)
        self.assertIsNone(result.clarification)
        self.assertEqual([source["source_type"] for source in result.sources],
                         ["API_SHOWTIMES", "API_SEAT_AVAILABILITY"])
        self.assertEqual(len(result.notes), 1)
        self.assertIn("loại ghế", result.notes[0])

    def test_mixed_request_reads_each_backend_resource_once(self):
        backend = FakeBackend()
        decision = IntentRouter().classify(
            "Phim Dune tối nay lúc 20h có suất nào, giá vé VIP bao nhiêu và còn ghế không?"
        )
        result = LiveDataOrchestrator(backend).execute(decision)
        self.assertEqual(len(result.sources), 3)
        self.assertEqual([call[0] for call in backend.calls], ["movies", "showtimes", "seats"])

    def test_seat_answer_lists_a_bounded_number_of_seats(self):
        backend = FakeBackend()
        seat_map = backend.seat_map(12)
        seat_map["seats"] = [{"seatCode": f"A{n:02d}", "seatType": "STANDARD", "status": "AVAILABLE",
                              "price": 90000} for n in range(1, 26)]
        backend.seat_map = lambda showtime_id: seat_map
        decision = IntentRouter().classify("Phim Dune lúc 20h còn ghế không?")
        result = LiveDataOrchestrator(backend).execute(decision)
        text = result.sources[0]["text"]
        self.assertIn("có 25 ghế", text)
        self.assertIn("A10 và 15 ghế khác", text)
        self.assertNotIn("A11", text)


if __name__ == "__main__":
    unittest.main()
