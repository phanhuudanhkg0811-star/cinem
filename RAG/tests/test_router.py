import unittest
from datetime import datetime, timezone

from RAG.live import LiveDataOrchestrator
from RAG.router import IntentRouter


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
        self.assertTrue(price.needs_clarification)
        self.assertIn("room_or_showtime", price.missing)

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


if __name__ == "__main__":
    unittest.main()
