import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

tmp = tempfile.TemporaryDirectory()
os.environ["APP_DB_PATH"] = str(Path(tmp.name) / "test.sqlite3")
from backend.main import app


class APITest(unittest.TestCase):
    def setUp(self):
        Path(os.environ["APP_DB_PATH"]).unlink(missing_ok=True)
        self.ctx = TestClient(app)
        self.client = self.ctx.__enter__()

    def tearDown(self):
        self.ctx.__exit__(None, None, None)

    def test_health(self):
        self.assertEqual(self.client.get("/api/health").json(), {"status": "ok"})

    def test_issue_lifecycle(self):
        base = self.client.get("/api/reports").json()
        result = self.client.post(
            "/api/reports",
            json={
                "title": "Damaged sign",
                "area": "Central",
                "category": "Roads",
                "priority": "High",
                "description": "Missing street sign.",
            },
        )
        self.assertEqual(result.status_code, 201)
        ident = result.json()["id"]
        self.assertEqual(
            self.client.get("/api/reports").json()["high"], base["high"] + 1
        )
        self.assertEqual(
            self.client.patch(
                f"/api/reports/{ident}", json={"status": "Resolved"}
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.get("/api/reports").json()["resolved"], base["resolved"] + 1
        )
        self.assertEqual(self.client.delete(f"/api/reports/{ident}").status_code, 200)
        self.assertEqual(self.client.get("/api/reports").json()["total"], base["total"])

    def test_missing(self):
        self.assertEqual(
            self.client.patch(
                "/api/reports/9999", json={"status": "Resolved"}
            ).status_code,
            404,
        )
