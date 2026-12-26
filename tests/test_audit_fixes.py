#!/usr/bin/env python3
"""Targeted regression tests for ExamShelf scraper, server auth, and UI helpers."""

import http.client
import json
import os
import sys
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

import scrape_all  # noqa: E402
import server  # noqa: E402


class ClassifierTests(unittest.TestCase):
    def test_msme_not_mems(self):
        subj, key = scrape_all.clean_subject_and_key("Entrepreneurship in MSME")
        self.assertNotEqual(subj, "Introduction to MEMS")
        self.assertEqual(key, "entrepreneurship")

    def test_mems_still_works(self):
        subj, key = scrape_all.clean_subject_and_key("Introduction to MEMS")
        self.assertEqual(subj, "Introduction to MEMS")
        self.assertEqual(key, "mems")

    def test_mechanical_subfields_not_basics(self):
        s1, _ = scrape_all.clean_subject_and_key("Material Science for Mechanical Engineering")
        s2, _ = scrape_all.clean_subject_and_key("Industrial Engineering (Mechanical Engineering)")
        self.assertNotEqual(s1, "Basics of Mechanical Engineering")
        self.assertEqual(s2, "Industrial Engineering")

    def test_basics_and_elements_of_mechanical(self):
        for title in ("Basics of Mechanical Engineering", "Elements of Mechanical Engineering"):
            subj, _ = scrape_all.clean_subject_and_key(title)
            self.assertEqual(subj, "Basics of Mechanical Engineering")

    def test_existing_edge_cases(self):
        self.assertEqual(scrape_all.clean_subject_and_key("Environmental Chemistry")[0], "Environmental Chemistry & Climate")
        self.assertEqual(scrape_all.clean_subject_and_key("Laser Based Manufacturing")[0], "Laser Based Manufacturing")
        self.assertEqual(scrape_all.clean_subject_and_key("Mechanism Design")[0], "Mechanism Design")

    def test_process_item_flags_failed_fetch(self):
        orig_fetch = scrape_all.fetch
        try:
            def boom(_url, binary=False):
                raise RuntimeError("simulated network timeout")
            scrape_all.fetch = boom
            out, failed = scrape_all.process_item(("CSE", "123456789/9999", "Test"))
            self.assertEqual(out, [])
            self.assertTrue(failed)
        finally:
            scrape_all.fetch = orig_fetch


class ServerAuthAndUploadTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_cfg_path = server.ADMIN_CONFIG_PATH
        self.orig_env = os.environ.get("YMCA_PYQ_ADMIN_KEY")
        server.ADMIN_CONFIG_PATH = os.path.join(self.tmp.name, "admin_config.json")
        server._ENV_KEY_CACHE.clear()

    def tearDown(self):
        server.ADMIN_CONFIG_PATH = self.orig_cfg_path
        server._ENV_KEY_CACHE.clear()
        if self.orig_env is None:
            os.environ.pop("YMCA_PYQ_ADMIN_KEY", None)
        else:
            os.environ["YMCA_PYQ_ADMIN_KEY"] = self.orig_env
        self.tmp.cleanup()

    def test_changing_env_key_invalidates_old_token(self):
        os.environ["YMCA_PYQ_ADMIN_KEY"] = "FirstSecretPass!123"
        server.ensure_admin_config()
        token, _ = server.issue_token()
        self.assertTrue(server.verify_token(token))

        os.environ["YMCA_PYQ_ADMIN_KEY"] = "SecondSecretPass!456"
        self.assertFalse(server.verify_token(token))
        new_token, _ = server.issue_token()
        self.assertTrue(server.verify_token(new_token))

    def test_legacy_five_part_token_rejected(self):
        os.environ["YMCA_PYQ_ADMIN_KEY"] = "FirstSecretPass!123"
        server.ensure_admin_config()
        self.assertFalse(server.verify_token("admin:1:9999999999:deadbeef:deadbeef"))

    def test_expired_token_large_upload_returns_clean_401(self):
        os.environ["YMCA_PYQ_ADMIN_KEY"] = "FirstSecretPass!123"
        server.ensure_admin_config()
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.PYQHandler)
        port = httpd.server_address[1]
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()
        try:
            payload = b"x" * (2 * 1024 * 1024)  # 2 MB body
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
            conn.request(
                "POST",
                "/api/admin/upload",
                body=payload,
                headers={
                    "Authorization": "Bearer expired:invalid:token",
                    "Content-Type": "multipart/form-data; boundary=----test",
                    "Content-Length": str(len(payload)),
                },
            )
            resp = conn.getresponse()
            body = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(resp.status, 401)
            self.assertFalse(body.get("ok"))
            self.assertEqual(body.get("error"), "Admin authentication required")
            conn.close()
        finally:
            httpd.shutdown()
            httpd.server_close()

    def test_admin_html_uses_existing_logo_and_tier_field(self):
        with open(os.path.join(ROOT, "admin.html"), "r", encoding="utf-8") as f:
            html = f.read()
        self.assertNotIn("jcbust-logo.png", html)
        self.assertIn("/assets/examshelf-favicon.svg", html)
        self.assertIn('id="uploadTier"', html)


if __name__ == "__main__":
    unittest.main()
