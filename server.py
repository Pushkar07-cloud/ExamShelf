#!/usr/bin/env python3
"""
Local server + Admin upload backend for YMCA B.Tech All-Branches PYQ Portal.
Pure Python 3 standard library — zero external dependencies.
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import html as html_lib
import json
import mimetypes
import os
import re
import secrets
import sys
import threading
import time
import urllib.parse
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
PAPERS_DIR = os.path.join(ROOT, "papers")
INDEX_PATH = os.path.join(DATA_DIR, "papers.json")
ADMIN_CONFIG_PATH = os.path.join(ROOT, "admin_config.json")
DEFAULT_ADMIN_PASS = "ymca-admin-2026"
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB
TOKEN_TTL_SECONDS = 24 * 3600

INDEX_LOCK = threading.Lock()
CONFIG_LOCK = threading.Lock()
LOGIN_LOCK = threading.Lock()
LOGIN_FAILURES: dict[str, list[float]] = {}
LOGIN_MAX_FAILURES = 10
LOGIN_WINDOW_SECONDS = 60.0

CSP_HEADER = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "img-src 'self' data:; "
    "frame-src 'self'; "
    "object-src 'self'; "
    "base-uri 'self'; "
    "frame-ancestors 'self'"
)


def _check_login_rate_limit(ip: str) -> bool:
    now = time.monotonic()
    with LOGIN_LOCK:
        hits = [t for t in LOGIN_FAILURES.get(ip, []) if now - t < LOGIN_WINDOW_SECONDS]
        LOGIN_FAILURES[ip] = hits
        return len(hits) < LOGIN_MAX_FAILURES


def _record_login_failure(ip: str) -> None:
    now = time.monotonic()
    with LOGIN_LOCK:
        hits = [t for t in LOGIN_FAILURES.get(ip, []) if now - t < LOGIN_WINDOW_SECONDS]
        hits.append(now)
        LOGIN_FAILURES[ip] = hits


def _clear_login_failures(ip: str) -> None:
    with LOGIN_LOCK:
        LOGIN_FAILURES.pop(ip, None)

# Import subject normalization helpers from scrape_all when available
try:
    from scrape_all import BRANCHES as DEFAULT_BRANCHES, clean_subject_and_key, slug_folder
except Exception:
    DEFAULT_BRANCHES = []

    def slug_folder(name: str) -> str:
        s = re.sub(r"[^A-Za-z0-9 _-]+", "", name).strip()
        return re.sub(r"\s+", " ", s)[:64] or "General"

    def clean_subject_and_key(raw_title: str) -> tuple[str, str]:
        cleaned = re.sub(r"\s+", " ", html_lib.unescape(raw_title or "")).strip()[:64] or "General"
        key = re.sub(r"[^a-z0-9]+", "-", cleaned.lower()).strip("-") or "general"
        return cleaned, key


def _pbkdf2_hash(password: str, salt_hex: str) -> str:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 120_000)
    return dk.hex()


def ensure_admin_config(override_password: str | None = None) -> dict:
    with CONFIG_LOCK:
        env_pass = os.environ.get("YMCA_PYQ_ADMIN_KEY")
        if os.path.exists(ADMIN_CONFIG_PATH) and not override_password:
            with open(ADMIN_CONFIG_PATH, "r", encoding="utf-8") as f:
                cfg = json.load(f)
            if env_pass:
                cfg["salt"] = cfg.get("salt") or secrets.token_hex(16)
                cfg["passHash"] = _pbkdf2_hash(env_pass, cfg["salt"])
                cfg["isDefaultPassword"] = False
            return cfg

        initial_pass = override_password or env_pass or DEFAULT_ADMIN_PASS
        salt = secrets.token_hex(16)
        cfg = {
            "salt": salt,
            "passHash": _pbkdf2_hash(initial_pass, salt),
            "signingSecret": secrets.token_hex(32),
            "isDefaultPassword": (override_password is None and not env_pass),
            "updatedAt": datetime.now(timezone.utc).isoformat(),
        }
        tmp = ADMIN_CONFIG_PATH + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=2)
        os.replace(tmp, ADMIN_CONFIG_PATH)
        try:
            os.chmod(ADMIN_CONFIG_PATH, 0o600)
        except OSError:
            pass
        return cfg


def verify_password(password: str) -> bool:
    cfg = ensure_admin_config()
    cand = _pbkdf2_hash(password, cfg["salt"])
    return hmac.compare_digest(cand, cfg["passHash"])


def issue_token() -> tuple[str, int]:
    cfg = ensure_admin_config()
    exp = int(time.time()) + TOKEN_TTL_SECONDS
    nonce = secrets.token_hex(8)
    payload = f"admin:{exp}:{nonce}"
    sig = hmac.new(cfg["signingSecret"].encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}", exp


def verify_token(token: str | None) -> bool:
    if not token or token.count(":") != 3:
        return False
    role, exp_str, nonce, sig = token.split(":", 3)
    if role != "admin":
        return False
    try:
        exp = int(exp_str)
    except ValueError:
        return False
    if exp < int(time.time()):
        return False
    cfg = ensure_admin_config()
    payload = f"{role}:{exp_str}:{nonce}"
    expected = hmac.new(cfg["signingSecret"].encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(sig, expected)


def read_index_safe() -> dict:
    with INDEX_LOCK:
        if not os.path.exists(INDEX_PATH):
            return {"generatedAt": datetime.now(timezone.utc).isoformat(), "totalPapers": 0, "branches": DEFAULT_BRANCHES, "papers": []}
        with open(INDEX_PATH, "r", encoding="utf-8") as f:
            return json.load(f)


def write_index_atomic(data: dict) -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = INDEX_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, INDEX_PATH)


def parse_multipart_form(content_type: str, body: bytes) -> tuple[dict[str, str], dict[str, tuple[str, bytes]]]:
    m = re.search(r'boundary=(?:"([^"]+)"|([^;\s]+))', content_type or "", re.I)
    if not m:
        raise ValueError("Missing multipart boundary")
    boundary = (m.group(1) or m.group(2)).encode("latin-1")
    delim = b"--" + boundary
    parts = body.split(delim)
    fields: dict[str, str] = {}
    files: dict[str, tuple[str, bytes]] = {}

    for part in parts[1:]:
        if part.startswith(b"--"):
            break
        if part.startswith(b"\r\n"):
            part = part[2:]
        elif part.startswith(b"\n"):
            part = part[1:]
        sep_idx = part.find(b"\r\n\r\n")
        sep_len = 4
        if sep_idx == -1:
            sep_idx = part.find(b"\n\n")
            sep_len = 2
        if sep_idx == -1:
            continue
        raw_hdrs = part[:sep_idx].decode("utf-8", "replace")
        val = part[sep_idx + sep_len :]
        if val.endswith(b"\r\n"):
            val = val[:-2]
        elif val.endswith(b"\n"):
            val = val[:-1]

        cd_match = re.search(r'Content-Disposition:\s*form-data;\s*([^\r\n]+)', raw_hdrs, re.I)
        if not cd_match:
            continue
        disp = cd_match.group(1)
        name_m = re.search(r'name="([^"]+)"', disp)
        if not name_m:
            continue
        field_name = name_m.group(1)
        fn_m = re.search(r'filename="([^"]*)"', disp)
        if fn_m:
            raw_fn = os.path.basename(fn_m.group(1).replace("\\", "/"))
            files[field_name] = (raw_fn, val)
        else:
            fields[field_name] = val.decode("utf-8", "replace").strip()
    return fields, files


class PYQHandler(BaseHTTPRequestHandler):
    server_version = "YMCAPYQ/1.0"

    def log_message(self, format: str, *args) -> None:
        # Quiet asset logs, keep API/error visibility clean
        if args and str(args[0]).startswith(("POST ", "DELETE ", "PUT ")):
            sys.stderr.write(f"[api] {format % args}\n")

    def _send_security_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Content-Security-Policy", CSP_HEADER)

    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self._send_security_headers()
        self.end_headers()
        self.wfile.write(raw)

    def _read_body(self, max_bytes: int) -> bytes:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("Invalid Content-Length")
        if length < 0 or length > max_bytes:
            raise ValueError(f"Request body exceeds limit ({max_bytes // (1024 * 1024)} MB)")
        data = self.rfile.read(length) if length > 0 else b""
        if len(data) != length:
            raise ValueError("Incomplete request body")
        return data

    def _bearer_token(self) -> str | None:
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        return None

    def _require_admin(self) -> bool:
        if not verify_token(self._bearer_token()):
            self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Admin authentication required"})
            return False
        return True

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = urllib.parse.unquote(parsed.path)

        if req_path == "/api/admin/status":
            cfg = ensure_admin_config()
            authed = verify_token(self._bearer_token())
            self._send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "authenticated": authed,
                    "usesDefaultPasscode": bool(cfg.get("isDefaultPassword")),
                },
            )
            return

        if req_path == "/api/health":
            self._send_json(HTTPStatus.OK, {"ok": True})
            return

        if req_path in ("/", "/about", "/about/"):
            dist_index = os.path.join(ROOT, "ui", "dist", "index.html")
            if os.path.isfile(dist_index):
                target = os.path.realpath(dist_index)
            else:
                req_path = "/about.html" if req_path.startswith("/about") else "/index.html"
                target = os.path.realpath(os.path.join(ROOT, req_path.lstrip("/")))
        elif req_path.startswith("/rb-assets/"):
            target = os.path.realpath(os.path.join(ROOT, "ui", "dist", req_path.lstrip("/")))
        elif req_path in ("/admin", "/admin/"):
            req_path = "/admin.html"
            target = os.path.realpath(os.path.join(ROOT, req_path.lstrip("/")))
        else:
            rel = req_path.lstrip("/")
            target = os.path.realpath(os.path.join(ROOT, rel))
        root_real = os.path.realpath(ROOT)
        if not (target == root_real or target.startswith(root_real + os.sep)):
            self.send_error(HTTPStatus.FORBIDDEN, "Access denied")
            return

        # Prevent exposing sensitive local config/scripts/docs directly over HTTP
        blocked_files = {"admin_config.json", "server.py", "scrape_all.py", "README.md", ".DS_Store", ".gitignore"}
        if os.path.basename(target) in blocked_files or "/.git" in req_path or "/.agents" in req_path:
            self.send_error(HTTPStatus.NOT_FOUND, "Not found")
            return

        if not os.path.isfile(target):
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return

        ctype, _ = mimetypes.guess_type(target)
        if target.endswith(".json"):
            ctype = "application/json; charset=utf-8"
        elif target.endswith(".css"):
            ctype = "text/css; charset=utf-8"
        elif target.endswith(".js"):
            ctype = "text/javascript; charset=utf-8"
        elif not ctype:
            ctype = "application/octet-stream"

        fsize = os.path.getsize(target)
        range_hdr = self.headers.get("Range")
        start = 0
        end = fsize - 1
        status = HTTPStatus.OK

        if range_hdr and fsize > 0:
            rm = re.match(r"bytes=(\d*)-(\d*)", range_hdr.strip())
            if rm:
                s_str, e_str = rm.groups()
                if s_str:
                    start = int(s_str)
                    end = int(e_str) if e_str else fsize - 1
                elif e_str:
                    suffix = int(e_str)
                    start = max(0, fsize - suffix)
                    end = fsize - 1
                if start >= fsize or start > end:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{fsize}")
                    self.end_headers()
                    return
                end = min(end, fsize - 1)
                status = HTTPStatus.PARTIAL_CONTENT

        length = max(0, end - start + 1)
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        if status == HTTPStatus.PARTIAL_CONTENT:
            self.send_header("Content-Range", f"bytes {start}-{end}/{fsize}")
        if target == INDEX_PATH or target.endswith(".html") or target.endswith(".js") or target.endswith(".css"):
            self.send_header("Cache-Control", "no-store")
        else:
            self.send_header("Cache-Control", "public, max-age=3600")
        self._send_security_headers()
        self.end_headers()

        if length > 0:
            with open(target, "rb") as f:
                f.seek(start)
                remaining = length
                while remaining > 0:
                    chunk = f.read(min(65536, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = parsed.path

        if req_path == "/api/admin/login":
            client_ip = self.client_address[0] if self.client_address else "local"
            if not _check_login_rate_limit(client_ip):
                self._send_json(HTTPStatus.TOO_MANY_REQUESTS, {"ok": False, "error": "Too many failed attempts. Wait 60 seconds and try again."})
                return
            try:
                body = json.loads(self._read_body(16 * 1024).decode("utf-8"))
            except Exception:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid JSON body"})
                return
            password = str(body.get("password", ""))
            if not verify_password(password):
                _record_login_failure(client_ip)
                self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Incorrect admin passcode"})
                return
            _clear_login_failures(client_ip)
            token, exp = issue_token()
            self._send_json(HTTPStatus.OK, {"ok": True, "token": token, "expiresAt": exp})
            return

        if req_path == "/api/admin/password":
            if not self._require_admin():
                return
            try:
                body = json.loads(self._read_body(16 * 1024).decode("utf-8"))
            except Exception:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid JSON body"})
                return
            new_pw = str(body.get("newPassword", "")).strip()
            if len(new_pw) < 4:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Passcode must be at least 4 characters"})
                return
            ensure_admin_config(override_password=new_pw)
            token, exp = issue_token()
            self._send_json(HTTPStatus.OK, {"ok": True, "token": token, "expiresAt": exp})
            return

        if req_path == "/api/admin/upload":
            if not self._require_admin():
                return
            try:
                body = self._read_body(MAX_UPLOAD_BYTES + 262144)
                fields, files = parse_multipart_form(self.headers.get("Content-Type", ""), body)
            except Exception as e:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(e)})
                return

            if "file" not in files:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "PDF file is required"})
                return
            orig_fn, file_bytes = files["file"]
            if not file_bytes or len(file_bytes) > MAX_UPLOAD_BYTES:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "File must be non-empty and under 25 MB"})
                return
            if b"%PDF-" not in file_bytes[:1024]:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Uploaded file is not a valid PDF (%PDF- header missing)"})
                return

            branch_id = fields.get("branchId", "").strip()
            sem_raw = fields.get("semester", "0").strip()
            subject_raw = fields.get("subject", "").strip()
            title_raw = fields.get("title", "").strip()
            course_code = fields.get("courseCode", "").strip().upper()[:48]
            year_raw = fields.get("year", "").strip()

            try:
                sem = int(sem_raw)
            except ValueError:
                sem = -1
            if sem < 0 or sem > 8:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Semester must be between 1 and 8 (or 0 for Misc)"})
                return
            if not subject_raw:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Subject name is required"})
                return
            if not year_raw:
                year_raw = str(datetime.now().year)
            if not re.fullmatch(r"20\d{2}|Unknown", year_raw):
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Year must be a 4-digit year (e.g. 2026)"})
                return

            with INDEX_LOCK:
                if not os.path.exists(INDEX_PATH):
                    data = {"generatedAt": datetime.now(timezone.utc).isoformat(), "totalPapers": 0, "branches": DEFAULT_BRANCHES, "papers": []}
                else:
                    with open(INDEX_PATH, "r", encoding="utf-8") as f:
                        data = json.load(f)

                valid_branches = {b["id"] for b in data.get("branches", DEFAULT_BRANCHES)}
                if branch_id not in valid_branches:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"Unknown branch: {branch_id}"})
                    return

                subject_clean, canon_key = clean_subject_and_key(subject_raw)
                title = title_raw or (f"{subject_clean} ({course_code})" if course_code else subject_clean)

                safe_fn = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', "_", orig_fn or "paper.pdf").strip()
                if not safe_fn.lower().endswith(".pdf"):
                    safe_fn += ".pdf"
                stem, ext = os.path.splitext(safe_fn)
                short_uid = secrets.token_hex(4)
                stored_name = f"{year_raw}_{stem[:64]}_admin_{short_uid}{ext}"
                sem_folder = f"Sem_{sem}" if sem > 0 else "Misc"
                rel_path = os.path.join("papers", branch_id, sem_folder, slug_folder(subject_clean), stored_name)
                abs_path = os.path.join(ROOT, rel_path)
                os.makedirs(os.path.dirname(abs_path), exist_ok=True)
                with open(abs_path, "wb") as f:
                    f.write(file_bytes)

                record = {
                    "id": f"admin-{short_uid}",
                    "branchId": branch_id,
                    "semester": sem,
                    "subject": subject_clean,
                    "canonicalKey": canon_key,
                    "title": title,
                    "courseCode": course_code,
                    "year": year_raw,
                    "date": year_raw,
                    "filename": safe_fn,
                    "path": rel_path.replace(os.sep, "/"),
                    "sizeBytes": len(file_bytes),
                    "dspaceUrl": "",
                    "uploadedByAdmin": True,
                    "uploadedAt": datetime.now(timezone.utc).isoformat(),
                }
                data["papers"].insert(0, record)
                data["totalPapers"] = len(data["papers"])
                data["generatedAt"] = datetime.now(timezone.utc).isoformat()
                write_index_atomic(data)

            self._send_json(HTTPStatus.CREATED, {"ok": True, "paper": record, "totalPapers": data["totalPapers"]})
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Unknown API endpoint"})

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        m = re.fullmatch(r"/api/admin/papers/([A-Za-z0-9_-]+)", parsed.path)
        if not m:
            self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Unknown API endpoint"})
            return
        if not self._require_admin():
            return

        paper_id = m.group(1)
        with INDEX_LOCK:
            if not os.path.exists(INDEX_PATH):
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Index not found"})
                return
            with open(INDEX_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)

            target_rec = None
            kept = []
            for p in data.get("papers", []):
                if p.get("id") == paper_id and target_rec is None:
                    target_rec = p
                else:
                    kept.append(p)

            if target_rec is None:
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Paper not found"})
                return

            data["papers"] = kept
            data["totalPapers"] = len(kept)
            data["generatedAt"] = datetime.now(timezone.utc).isoformat()
            write_index_atomic(data)

            # Remove the PDF from disk only if no other paper references the same path
            rel_p = target_rec.get("path", "")
            still_used = any(p.get("path") == rel_p for p in kept)
            if rel_p and not still_used:
                abs_p = os.path.realpath(os.path.join(ROOT, rel_p))
                papers_real = os.path.realpath(PAPERS_DIR)
                if abs_p.startswith(papers_real + os.sep) and os.path.isfile(abs_p):
                    try:
                        os.remove(abs_p)
                    except OSError:
                        pass

        self._send_json(HTTPStatus.OK, {"ok": True, "deletedId": paper_id, "totalPapers": data["totalPapers"]})


def main() -> None:
    parser = argparse.ArgumentParser(description="YMCA B.Tech PYQ Portal local server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8787)
    parser.add_argument("--set-password", help="Set/update local admin passcode and exit")
    args = parser.parse_args()

    if args.set_password:
        if len(args.set_password.strip()) < 4:
            print("Passcode must be at least 4 characters.")
            sys.exit(1)
        ensure_admin_config(override_password=args.set_password.strip())
        print("Updated admin passcode in", ADMIN_CONFIG_PATH)
        return

    cfg = ensure_admin_config()
    srv = ThreadingHTTPServer((args.host, args.port), PYQHandler)
    print(f"YMCA PYQ server running at http://{args.host}:{args.port}/", flush=True)
    if cfg.get("isDefaultPassword"):
        print(f"Local Admin passcode: {DEFAULT_ADMIN_PASS} (override anytime via --set-password or in Admin Settings)", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
