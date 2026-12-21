import json
import threading
import time
import unittest
from contextlib import contextmanager
from http.server import ThreadingHTTPServer
from unittest.mock import MagicMock, Mock
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from RAG.pipeline import RAGPipeline
from RAG.refresh import IndexRefresher
from RAG.server import make_handler
from RAG.store import INGEST_LOCK_KEY, PgVectorStore

STATS = {"new_chunks": 1, "updated_chunks": 0, "deleted_chunks": 0, "unchanged_chunks": 9}


class FakeTimer:
    """Stands in for threading.Timer: records the call, runs only on fire()."""

    created: list["FakeTimer"] = []

    def __init__(self, interval, function):
        self.interval, self.function = interval, function
        self.started = self.cancelled = False
        self.daemon = False
        FakeTimer.created.append(self)

    def start(self):
        self.started = True

    def cancel(self):
        self.cancelled = True

    def fire(self):
        self.function()


class RefresherTests(unittest.TestCase):
    def setUp(self):
        FakeTimer.created = []
        self.pipeline = Mock()
        self.pipeline.refresh_index.return_value = STATS

    def test_requests_within_the_debounce_window_make_one_ingest(self):
        refresher = IndexRefresher(self.pipeline, interval_seconds=0, debounce_seconds=30,
                                   timer_factory=FakeTimer)
        self.assertTrue(refresher.request("review"))
        self.assertFalse(refresher.request("review"))
        self.assertFalse(refresher.request("pricing"))
        self.assertEqual(len(FakeTimer.created), 1)
        self.assertEqual(FakeTimer.created[0].interval, 30)
        self.assertTrue(FakeTimer.created[0].started)

        with self.assertLogs("RAG.refresh", level="INFO") as logs:
            FakeTimer.created[0].fire()
        self.pipeline.refresh_index.assert_called_once_with(wait=False)
        self.assertIn("review, pricing", logs.output[0])

        # After the run a new change schedules a new ingest.
        self.assertTrue(refresher.request("movie"))
        self.assertEqual(len(FakeTimer.created), 2)

    def test_skipped_and_failed_refreshes_do_not_raise(self):
        refresher = IndexRefresher(self.pipeline, interval_seconds=0, timer_factory=FakeTimer)
        self.pipeline.refresh_index.return_value = None
        with self.assertLogs("RAG.refresh", level="INFO") as logs:
            self.assertIsNone(refresher.run_now("periodic"))
        self.assertIn("another ingest is running", logs.output[0])

        self.pipeline.refresh_index.side_effect = RuntimeError("db down")
        with self.assertLogs("RAG.refresh", level="WARNING"):
            self.assertIsNone(refresher.run_now("periodic"))

    def test_stop_cancels_a_pending_request(self):
        refresher = IndexRefresher(self.pipeline, interval_seconds=0, timer_factory=FakeTimer)
        refresher.request("review")
        refresher.stop()
        self.assertTrue(FakeTimer.created[0].cancelled)
        FakeTimer.created[0].fire()
        self.pipeline.refresh_index.assert_not_called()

    def test_periodic_refresh_runs_until_stopped(self):
        done = threading.Event()
        calls = []

        def refresh_index(wait):
            calls.append(wait)
            if len(calls) >= 2:
                done.set()
            return STATS

        self.pipeline.refresh_index.side_effect = refresh_index
        refresher = IndexRefresher(self.pipeline, interval_seconds=0.01)
        refresher.start()
        self.addCleanup(refresher.stop)
        self.assertTrue(done.wait(2))
        refresher.stop()
        self.assertEqual(set(calls), {False})

    def test_zero_interval_disables_the_periodic_refresh(self):
        refresher = IndexRefresher(self.pipeline, interval_seconds=0)
        refresher.start()
        time.sleep(0.05)
        self.pipeline.refresh_index.assert_not_called()


class LockStore:
    def __init__(self, acquired):
        self.acquired = acquired
        self.waits = []

    @contextmanager
    def ingest_lock(self, wait=True):
        self.waits.append(wait)
        yield self.acquired


class RefreshIndexTests(unittest.TestCase):
    def _pipeline(self, store):
        pipeline = RAGPipeline.__new__(RAGPipeline)
        pipeline.store = store
        pipeline.ingest = Mock(return_value=STATS)
        return pipeline

    def test_ingests_while_holding_the_lock(self):
        store = LockStore(acquired=True)
        pipeline = self._pipeline(store)
        self.assertEqual(pipeline.refresh_index(wait=True, chunk_size=500), STATS)
        self.assertEqual(store.waits, [True])
        pipeline.ingest.assert_called_once_with(chunk_size=500)

    def test_skips_when_another_ingest_holds_the_lock(self):
        store = LockStore(acquired=False)
        pipeline = self._pipeline(store)
        self.assertIsNone(pipeline.refresh_index(wait=False))
        pipeline.ingest.assert_not_called()

    def test_store_without_lock_still_ingests(self):
        pipeline = self._pipeline(object())
        self.assertEqual(pipeline.refresh_index(wait=False), STATS)

    def test_pg_store_uses_try_lock_and_closes_the_session(self):
        connection = MagicMock()
        cursor = connection.cursor.return_value.__enter__.return_value
        cursor.fetchone.return_value = {"acquired": False}
        store = PgVectorStore(connect_factory=lambda: connection)
        with store.ingest_lock(wait=False) as acquired:
            self.assertFalse(acquired)
        cursor.execute.assert_called_once_with(
            "SELECT pg_try_advisory_lock(%s) AS acquired", (INGEST_LOCK_KEY,))
        connection.close.assert_called_once()

        connection.reset_mock()
        with store.ingest_lock(wait=True) as acquired:
            self.assertTrue(acquired)
        cursor.execute.assert_called_once_with("SELECT pg_advisory_lock(%s)", (INGEST_LOCK_KEY,))
        connection.close.assert_called_once()


class IngestEndpointTests(unittest.TestCase):
    def _serve(self, token):
        self.refresher = Mock()
        self.refresher.request.return_value = True
        server = ThreadingHTTPServer(("127.0.0.1", 0),
                                     make_handler(Mock(), self.refresher, ingest_token=token))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return f"http://127.0.0.1:{server.server_address[1]}/ingest"

    @staticmethod
    def _post(url, token=None, body=None):
        headers = {"Content-Type": "application/json"}
        if token is not None:
            headers["X-Ingest-Token"] = token
        data = json.dumps(body).encode() if body is not None else b""
        request = Request(url, data=data, headers=headers, method="POST")
        try:
            with urlopen(request, timeout=5) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            return error.code, json.load(error)

    def test_endpoint_is_disabled_without_a_token(self):
        url = self._serve(token="")
        status, _ = self._post(url, token="anything")
        self.assertEqual(status, 404)
        self.refresher.request.assert_not_called()

    def test_wrong_or_missing_token_is_rejected(self):
        url = self._serve(token="s3cret")
        self.assertEqual(self._post(url)[0], 403)
        self.assertEqual(self._post(url, token="wrong")[0], 403)
        self.refresher.request.assert_not_called()

    def test_valid_request_schedules_a_refresh(self):
        url = self._serve(token="s3cret")
        status, body = self._post(url, token="s3cret", body={"reason": "review"})
        self.assertEqual((status, body), (202, {"status": "scheduled"}))
        self.refresher.request.assert_called_once_with("review")

        self.refresher.request.return_value = False
        status, body = self._post(url, token="s3cret")
        self.assertEqual((status, body), (202, {"status": "already_scheduled"}))
        self.refresher.request.assert_called_with("backend")

        status, _ = self._post(url + "?reason=pricing", token="s3cret")
        self.assertEqual(status, 202)
        self.refresher.request.assert_called_with("pricing")


if __name__ == "__main__":
    unittest.main()
