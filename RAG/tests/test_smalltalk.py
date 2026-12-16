import io
import json
import unittest
from unittest.mock import MagicMock, Mock, patch
from urllib.error import HTTPError

from RAG import config
from RAG.documents import Chunk
from RAG.gemini import OTHER_SYSTEM_PROMPT, GeminiClient
from RAG.pipeline import RAGPipeline, is_no_data_answer
from RAG.router import OTHER, IntentRouter, small_talk_kind
from RAG.smalltalk import (ACK_REPLY, CAPABILITY_REPLY, GREETING_REPLY, THANKS_REPLY,
                           is_safe_reply)
from RAG.store import SearchHit


class SmallTalkRoutingTests(unittest.TestCase):
    def test_recognises_small_talk_kinds(self):
        cases = {
            "xin chào": "greeting",
            "Chào bạn!": "greeting",
            "hello bot": "greeting",
            "cảm ơn bạn nhiều nha": "thanks",
            "Thanks": "thanks",
            "tạm biệt": "bye",
            "bạn là ai?": "capability",
            "bạn làm được gì": "capability",
            "bạn có thể giúp gì cho tôi": "capability",
            "hôm nay bạn khỏe không": "chitchat",
            "ok": "ack",
            "dạ vâng ạ": "ack",
        }
        for question, expected in cases.items():
            with self.subTest(question=question):
                self.assertEqual(small_talk_kind(question), expected)

    def test_real_questions_are_not_small_talk(self):
        for question in ("chào bạn, phim Rosetta chiếu mấy giờ?", "giá vé bao nhiêu",
                         "cảm ơn, còn ghế VIP không", "hoàn vé được không", "rạp ở đâu",
                         "phim nào hay", "hướng dẫn đặt vé", "sweetbox là gì", "   "):
            with self.subTest(question=question):
                self.assertIsNone(small_talk_kind(question))

    def test_router_returns_small_talk_intent_without_inheriting_history(self):
        decision = IntentRouter().classify("cảm ơn bạn", history=["Phim Rosetta chiếu mấy giờ tối nay?"])
        self.assertEqual(decision.intent, OTHER)
        self.assertEqual(decision.entities, {"other_kind": "thanks"})

    def test_safety_check_rejects_fact_like_replies(self):
        self.assertTrue(is_safe_reply("Chào bạn! Hôm nay bạn muốn xem phim gì nè?"))
        for reply in ("", "Vé chỉ 50.000đ thôi!", "Gọi hotline 1900 nhé", "Theo nguồn [1].",
                      "Xem tại https://cinem.vn", "a" * 600):
            with self.subTest(reply=reply):
                self.assertFalse(is_safe_reply(reply))


class OffTopicPriceTests(unittest.TestCase):
    def test_non_cinema_price_questions_go_to_other(self):
        router = IntentRouter()
        for question in ("Giá vàng hôm nay bao nhiêu?", "giá xăng tối nay", "giá bitcoin bao nhiêu",
                         "tỷ giá đô hôm nay", "giá iPhone 16 bao nhiêu tiền", "giá cà phê hôm nay"):
            with self.subTest(question=question):
                decision = router.classify(question, history=["Phim Rosetta chiếu mấy giờ tối nay?"])
                self.assertEqual(decision.intent, OTHER)
                self.assertEqual(decision.entities, {"other_kind": "off_topic"})
                self.assertEqual(small_talk_kind(question), "off_topic")

    def test_cinema_price_questions_still_route_to_price(self):
        router = IntentRouter()
        for question in ("giá vé hôm nay bao nhiêu", "giá hôm nay bao nhiêu", "giá ghế VIP tối nay",
                         "giá cho học sinh hôm nay", "giá cuối tuần bao nhiêu", "giá phòng IMAX tối nay",
                         "giá suất 19h hôm nay", "giá sinh viên tối nay", "giá bao nhiêu tối nay"):
            with self.subTest(question=question):
                self.assertNotEqual(router.classify(question).intent, OTHER)
                self.assertIsNone(small_talk_kind(question))

    def test_follow_up_price_keeps_cinema_context(self):
        decision = IntentRouter().classify("suất đó giá bao nhiêu",
                                           history=["Phim Rosetta chiếu mấy giờ tối nay?"])
        self.assertEqual(decision.intent, "DYNAMIC_PRICE")

    def test_off_topic_has_its_own_canned_reply(self):
        from RAG.smalltalk import canned_reply
        reply = canned_reply("off_topic")
        self.assertIn("phim", reply)
        self.assertNotEqual(reply, GREETING_REPLY)


class NoDataAnswerTests(unittest.TestCase):
    def test_detects_answers_that_only_say_data_is_missing(self):
        for answer in ("Dữ liệu hiện tại chưa đủ để trả lời câu hỏi về giờ mở cửa [1], [2].",
                       "Hiện chưa có thông tin về địa chỉ rạp.",
                       "Mình không tìm thấy thông tin về hotline."):
            with self.subTest(answer=answer):
                self.assertTrue(is_no_data_answer(answer))

    def test_factual_answers_are_not_no_data(self):
        for answer in ("Phim Rosetta dài 95 phút [1].",
                       "Rạp không có chính sách hoàn tiền mặt [1].",
                       "Ghế VIP giá 90.000đ [1]. Ghế thường giá 70.000đ [2]. Sweetbox giá 150.000đ [3]. "
                       "Chưa có thông tin về ghế IMAX."):
            with self.subTest(answer=answer):
                self.assertFalse(is_no_data_answer(answer))


class EmptyStore:
    def __init__(self):
        self.searches = 0

    def search(self, *args, **kwargs):
        self.searches += 1
        return []

    def count(self, model=None):
        return 1


class PipelineFallbackTests(unittest.TestCase):
    def setUp(self):
        embedder = Mock()
        embedder.encode.side_effect = lambda texts, task_type=None: [{"x": 1.0} for _ in texts]
        patcher = patch("RAG.pipeline.SentenceTransformerEmbedder", return_value=embedder)
        self.embedder_cls = patcher.start()
        self.addCleanup(patcher.stop)

    def test_gemini_answers_small_talk_without_retrieval(self):
        store = EmptyStore()
        with patch.object(GeminiClient, "generate", return_value="Chào bạn! Mình giúp gì được nè?") as generate:
            result = RAGPipeline(store=store).ask("Xin chào")
        self.assertEqual(result["answer"], "Chào bạn! Mình giúp gì được nè?")
        self.assertEqual(result["sources"], [])
        self.assertTrue(generate.call_args.kwargs["other"])
        self.assertNotIn("history", generate.call_args.kwargs)
        self.assertEqual(store.searches, 0)
        self.embedder_cls.assert_not_called()

    def test_small_talk_passes_conversation(self):
        history = [{"role": "user", "content": "Phim Rosetta dài bao lâu?"},
                   {"role": "assistant", "content": "Phim Rosetta dài 95 phút [1]."}]
        with patch.object(GeminiClient, "generate", return_value="Không có gì nha!") as generate:
            result = RAGPipeline(store=EmptyStore()).ask("cảm ơn bạn", history=history)
        self.assertEqual(result["answer"], "Không có gì nha!")
        self.assertEqual(generate.call_args.kwargs["history"], history)

    def test_small_talk_falls_back_to_canned_reply(self):
        cases = (("xin chào", RuntimeError("Gemini HTTP 503"), GREETING_REPLY),
                 ("cảm ơn", "Không có gì, vé chỉ 45.000đ thôi!", THANKS_REPLY),
                 ("bạn làm được gì", "", CAPABILITY_REPLY))
        for question, outcome, expected in cases:
            with self.subTest(question=question):
                kwargs = {"side_effect": outcome} if isinstance(outcome, Exception) else {"return_value": outcome}
                with patch.object(GeminiClient, "generate", **kwargs):
                    result = RAGPipeline(store=EmptyStore()).ask(question)
                self.assertEqual(result["answer"], expected)
                self.assertEqual(result["sources"], [])

    def test_acknowledgement_uses_canned_reply_only(self):
        with patch.object(GeminiClient, "generate") as generate:
            result = RAGPipeline(store=EmptyStore()).ask("ok")
        self.assertEqual(result["answer"], ACK_REPLY)
        generate.assert_not_called()

    def test_small_talk_prompt_forbids_facts(self):
        client = GeminiClient(api_key="test")
        reply = {"candidates": [{"finishReason": "STOP",
                                 "content": {"parts": [{"text": "H"}, {"text": "ệ thống sẵn sàng!"}]}}]}
        with patch.object(GeminiClient, "post", return_value=reply) as post:
            answer = client.generate("m", "xin chào", "", other=True)
        body = post.call_args.args[1]
        self.assertEqual(body["systemInstruction"]["parts"][0]["text"], OTHER_SYSTEM_PROMPT)
        self.assertNotIn("context", body["contents"][0]["parts"][0]["text"])
        self.assertEqual(answer, "Hệ thống sẵn sàng!")

    def test_unmatched_question_goes_to_gemini_as_other(self):
        history = [{"role": "user", "content": "xin chào"},
                   {"role": "assistant", "content": "Chào bạn!"}]
        with patch.object(GeminiClient, "generate", return_value="Chào Thắng, rất vui được gặp bạn!") as generate:
            result = RAGPipeline(store=EmptyStore()).ask("tôi là Thắng", history=history)
        self.assertEqual(result["answer"], "Chào Thắng, rất vui được gặp bạn!")
        self.assertEqual(result["sources"], [])
        self.assertTrue(generate.call_args.kwargs["other"])
        self.assertEqual(generate.call_args.kwargs["history"], history)

    def test_unmatched_question_falls_back_to_no_evidence(self):
        with patch.object(GeminiClient, "generate", side_effect=RuntimeError("Gemini HTTP 503")):
            result = RAGPipeline(store=EmptyStore()).ask("rạp ở đâu")
        self.assertEqual(result["answer"], config.NO_EVIDENCE)
        self.assertIn(config.HELP_HINT, result["answer"])
        self.assertEqual(result["sources"], [])

    def _ask_with_hit(self, *gemini_replies):
        """Ask with one retrieved chunk; Gemini returns ``gemini_replies`` in order."""
        text = "Tiêu đề: Đặt vé\nNội dung kiểm thử"
        hit = SearchHit(Chunk("database:knowledge/1", text, "database:knowledge/1", 0, len(text), 0),
                        0.9, "KNOWLEDGE")
        with patch("RAG.pipeline._select_retrieval_hits", return_value=[hit]), \
                patch.object(GeminiClient, "generate", side_effect=list(gemini_replies)) as generate:
            result = RAGPipeline(store=EmptyStore()).ask("tôi là Thắng")
        return result, generate

    def test_no_data_answer_is_replaced_by_other_reply(self):
        result, generate = self._ask_with_hit(
            "Dữ liệu hiện tại không chứa thông tin về bạn [1], [2].", "Chào Thắng nha!")
        self.assertEqual(result["answer"], "Chào Thắng nha!")
        self.assertEqual(result["sources"], [])
        self.assertNotIn("other", generate.call_args_list[0].kwargs)
        self.assertTrue(generate.call_args_list[1].kwargs["other"])
        self.assertEqual(generate.call_args_list[1].args[2], "")

    def test_no_data_answer_is_shown_without_citations_when_other_fails(self):
        result, _ = self._ask_with_hit(
            "Dữ liệu hiện tại chưa đủ để trả lời về giờ mở cửa [1], [2].", RuntimeError("503"))
        self.assertTrue(result["answer"].startswith("Dữ liệu hiện tại chưa đủ"))
        self.assertIn("giờ mở cửa.", result["answer"])
        self.assertNotIn("[", result["answer"])
        self.assertIn(config.HELP_HINT, result["answer"])
        self.assertEqual(result["sources"], [])

    def test_uncited_answer_is_replaced_by_other_reply(self):
        result, generate = self._ask_with_hit("Chào bạn Thắng.", "Chào Thắng, rất vui được gặp bạn!")
        self.assertEqual(result["answer"], "Chào Thắng, rất vui được gặp bạn!")
        self.assertEqual(result["sources"], [])
        self.assertEqual(generate.call_count, 2)

    def test_uncited_fact_is_never_shown(self):
        # Both the static answer and the OTHER reply state a time: never shown.
        result, _ = self._ask_with_hit("Rạp mở cửa từ 8 giờ sáng.", "Rạp mở cửa lúc 8 giờ nhé!")
        self.assertEqual(result["answer"], config.NO_EVIDENCE)
        self.assertEqual(result["sources"], [])

    def test_no_answer_token_goes_to_other(self):
        for token in ("NO_ANSWER", " NO_ANSWER.", "`NO_ANSWER`"):
            with self.subTest(token=token):
                result, generate = self._ask_with_hit(token, "Chào Thắng nha!")
                self.assertEqual(result["answer"], "Chào Thắng nha!")
                self.assertTrue(generate.call_args_list[1].kwargs["other"])

    def test_no_answer_with_reply_needs_a_single_gemini_call(self):
        result, generate = self._ask_with_hit("NO_ANSWER\nChào Thắng, rất vui được gặp bạn!")
        self.assertEqual(result["answer"], "Chào Thắng, rất vui được gặp bạn!")
        self.assertEqual(result["sources"], [])
        self.assertEqual(generate.call_count, 1)

    def test_no_answer_with_fact_like_reply_asks_other_again(self):
        result, generate = self._ask_with_hit("NO_ANSWER\nRạp mở cửa lúc 8 giờ.", "Chào bạn nha!")
        self.assertEqual(result["answer"], "Chào bạn nha!")
        self.assertEqual(generate.call_count, 2)

    def test_no_answer_token_is_never_shown(self):
        result, _ = self._ask_with_hit("NO_ANSWER", RuntimeError("503"))
        self.assertEqual(result["answer"], config.NO_EVIDENCE)

    def test_out_of_range_citation_still_rejected_without_other(self):
        result, generate = self._ask_with_hit("Thông tin sai [9].")
        self.assertEqual(result["answer"], config.NO_EVIDENCE)
        self.assertEqual(generate.call_count, 1)


class GeminiRetryTests(unittest.TestCase):
    @staticmethod
    def _ok_response(text):
        response = MagicMock()
        response.__enter__.return_value = io.BytesIO(json.dumps({"candidates": [
            {"finishReason": "STOP", "content": {"parts": [{"text": text}]}}]}).encode())
        return response

    @staticmethod
    def _http_error(status):
        return HTTPError(GeminiClient.BASE_URL, status, "error", {}, io.BytesIO(b""))

    def test_overloaded_gemini_is_retried(self):
        client = GeminiClient(api_key="test-key")
        with patch("RAG.gemini.urlopen", side_effect=[self._http_error(503), TimeoutError(),
                                                      self._ok_response("Xin chào!")]) as open_url, \
                patch("RAG.gemini.time.sleep") as sleep:
            self.assertEqual(client.generate("m", "q", "", other=True), "Xin chào!")
        self.assertEqual(open_url.call_count, 3)
        self.assertEqual(sleep.call_count, 2)

    def test_retries_are_limited(self):
        client = GeminiClient(api_key="test-key", retries=1)
        with patch("RAG.gemini.urlopen", side_effect=self._http_error(503)) as open_url, \
                patch("RAG.gemini.time.sleep"):
            with self.assertRaisesRegex(RuntimeError, "503"):
                client.generate("m", "q", "")
        self.assertEqual(open_url.call_count, 2)

    def test_client_errors_are_not_retried(self):
        client = GeminiClient(api_key="test-key")
        for status in (400, 404, 429):
            with self.subTest(status=status), \
                    patch("RAG.gemini.urlopen", side_effect=self._http_error(status)) as open_url, \
                    patch("RAG.gemini.time.sleep") as sleep:
                with self.assertRaises(RuntimeError):
                    client.generate("m", "q", "")
                self.assertEqual(open_url.call_count, 1)
                sleep.assert_not_called()


if __name__ == "__main__":
    unittest.main()
