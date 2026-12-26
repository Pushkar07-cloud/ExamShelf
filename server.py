#!/usr/bin/env python3
"""
Local server + Admin upload backend for YMCA B.Tech All-Branches PYQ Portal.
Pure Python 3 standard library — zero external dependencies.
"""

from __future__ import annotations

import argparse
import gzip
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
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB
TOKEN_TTL_SECONDS = 24 * 3600
PBKDF2_ITERATIONS = 600_000
LEGACY_PBKDF2_ITERATIONS = 120_000
MIN_PASSCODE_LENGTH = 12

INDEX_LOCK = threading.Lock()
CONFIG_LOCK = threading.Lock()
LOGIN_LOCK = threading.Lock()
LOGIN_FAILURES: dict[str, list[float]] = {}
LOGIN_MAX_FAILURES = 10
LOGIN_WINDOW_SECONDS = 60.0
LOGIN_MAX_TRACKED_IPS = 2048
_ENV_KEY_CACHE: dict[str, str] = {}
_GZIP_LOCK = threading.Lock()
_GZIP_CACHE: dict[tuple[str, int, int], bytes] = {}
_GZIP_CACHE_MAX = 64

COMPRESSIBLE_PREFIXES = (
    "text/html",
    "text/css",
    "text/javascript",
    "text/plain",
    "application/javascript",
    "application/json",
    "image/svg+xml",
)

def _get_gzip_bytes(path: str, mtime_ns: int, fsize: int) -> bytes:
    key = (path, mtime_ns, fsize)
    with _GZIP_LOCK:
        cached = _GZIP_CACHE.get(key)
        if cached is not None:
            return cached
    with open(path, "rb") as f:
        compressed = gzip.compress(f.read(), compresslevel=6)
    with _GZIP_LOCK:
        if len(_GZIP_CACHE) >= _GZIP_CACHE_MAX:
            _GZIP_CACHE.clear()
        _GZIP_CACHE[key] = compressed
    return compressed

CSP_HEADER = (
    "default-src 'self'; "
    "script-src 'self' 'sha256-j8hCI0XxPyl5ZdG2F9LNEWH7Vz/rU4evXX++NIuMcrA='; "
    "style-src 'self' 'unsafe-inline'; "
    "font-src 'self'; "
    "img-src 'self' data:; "
    "connect-src 'self'; "
    "worker-src 'self'; "
    "frame-src 'self' blob: data:; "
    "object-src 'self' blob: data:; "
    "form-action 'self'; "
    "base-uri 'self'; "
    "frame-ancestors 'self'"
)

STATIC_ROOT_FILES = {
    "styles.css",
    "theme.js",
    "admin.js",
}
STATIC_ALLOWED_PREFIXES = (
    "/assets/",
    "/papers/",
    "/rb-assets/",
)


def _prune_login_failures_locked(now: float) -> None:
    stale = [k for k, v in LOGIN_FAILURES.items() if not v or now - v[-1] >= LOGIN_WINDOW_SECONDS]
    for k in stale:
        LOGIN_FAILURES.pop(k, None)
    if len(LOGIN_FAILURES) > LOGIN_MAX_TRACKED_IPS:
        oldest = sorted(LOGIN_FAILURES.items(), key=lambda kv: kv[1][-1] if kv[1] else 0.0)
        for k, _ in oldest[: len(LOGIN_FAILURES) - LOGIN_MAX_TRACKED_IPS]:
            LOGIN_FAILURES.pop(k, None)


def _reserve_login_attempt(ip: str) -> bool:
    """Atomically check and reserve a login attempt slot so parallel guesses cannot bypass the limit."""
    now = time.monotonic()
    with LOGIN_LOCK:
        _prune_login_failures_locked(now)
        hits = [t for t in LOGIN_FAILURES.get(ip, []) if now - t < LOGIN_WINDOW_SECONDS]
        if len(hits) >= LOGIN_MAX_FAILURES:
            LOGIN_FAILURES[ip] = hits
            return False
        hits.append(now)
        LOGIN_FAILURES[ip] = hits
        return True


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


def _pbkdf2_hash(password: str, salt_hex: str, iterations: int = PBKDF2_ITERATIONS) -> str:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), iterations)
    return dk.hex()


def _write_admin_config_atomic(cfg: dict) -> None:
    tmp = ADMIN_CONFIG_PATH + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=2)
    except Exception:
        try:
            os.remove(tmp)
        except OSError:
            pass
        raise
    os.replace(tmp, ADMIN_CONFIG_PATH)
    try:
        os.chmod(ADMIN_CONFIG_PATH, 0o600)
    except OSError:
        pass


def _cached_env_hash(env_pass: str, salt: str, iterations: int) -> str:
    cache_key = f"{hashlib.sha256(env_pass.encode('utf-8')).hexdigest()}:{salt}:{iterations}"
    if cache_key not in _ENV_KEY_CACHE:
        _ENV_KEY_CACHE.clear()
        _ENV_KEY_CACHE[cache_key] = _pbkdf2_hash(env_pass, salt, iterations)
    return _ENV_KEY_CACHE[cache_key]


def ensure_admin_config(override_password: str | None = None, bump_token_version: bool = False) -> tuple[dict, str | None]:
    with CONFIG_LOCK:
        env_pass = os.environ.get("YMCA_PYQ_ADMIN_KEY")
        existing: dict | None = None
        if os.path.exists(ADMIN_CONFIG_PATH):
            with open(ADMIN_CONFIG_PATH, "r", encoding="utf-8") as f:
                existing = json.load(f)

        if existing is not None and not override_password and not bump_token_version:
            if env_pass:
                salt = existing.get("salt") or secrets.token_hex(16)
                iters = int(existing.get("iterations", PBKDF2_ITERATIONS))
                existing["salt"] = salt
                existing["iterations"] = iters
                existing["passHash"] = _cached_env_hash(env_pass, salt, iters)
                existing["isDefaultPassword"] = False
            return existing, None

        if bump_token_version and existing is not None and not override_password:
            existing["tokenVersion"] = int(existing.get("tokenVersion", 1)) + 1
            existing["updatedAt"] = datetime.now(timezone.utc).isoformat()
            _write_admin_config_atomic(existing)
            return existing, None

        generated_pass: str | None = None
        if override_password:
            initial_pass = override_password
        elif env_pass:
            initial_pass = env_pass
        else:
            generated_pass = secrets.token_urlsafe(12)
            initial_pass = generated_pass

        salt = secrets.token_hex(16)
        next_version = int(existing.get("tokenVersion", 0)) + 1 if existing else 1
        cfg = {
            "salt": salt,
            "iterations": PBKDF2_ITERATIONS,
            "passHash": _pbkdf2_hash(initial_pass, salt, PBKDF2_ITERATIONS),
            "signingSecret": secrets.token_hex(32),
            "tokenVersion": next_version,
            "isDefaultPassword": generated_pass is not None,
            "updatedAt": datetime.now(timezone.utc).isoformat(),
        }
        _write_admin_config_atomic(cfg)
        return cfg, generated_pass


def verify_password(password: str) -> bool:
    cfg, _ = ensure_admin_config()
    iters = int(cfg.get("iterations", LEGACY_PBKDF2_ITERATIONS))
    cand = _pbkdf2_hash(password, cfg["salt"], iters)
    return hmac.compare_digest(cand.encode("utf-8"), str(cfg["passHash"]).encode("utf-8"))


def _pass_fingerprint(cfg: dict) -> str:
    return hashlib.sha256(str(cfg.get("passHash", "")).encode("utf-8")).hexdigest()[:16]


def issue_token() -> tuple[str, int]:
    cfg, _ = ensure_admin_config()
    exp = int(time.time()) + TOKEN_TTL_SECONDS
    nonce = secrets.token_hex(8)
    ver = int(cfg.get("tokenVersion", 1))
    fp = _pass_fingerprint(cfg)
    payload = f"admin:{ver}:{fp}:{exp}:{nonce}"
    sig = hmac.new(cfg["signingSecret"].encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}", exp


def verify_token(token: str | None) -> bool:
    if not token:
        return False
    parts = token.split(":")
    if len(parts) != 6:
        return False
    role, ver_str, fp, exp_str, nonce, sig = parts
    if role != "admin":
        return False
    try:
        ver = int(ver_str)
        exp = int(exp_str)
    except ValueError:
        return False
    if exp < int(time.time()):
        return False
    cfg, _ = ensure_admin_config()
    if ver != int(cfg.get("tokenVersion", 1)):
        return False
    expected_fp = _pass_fingerprint(cfg)
    if not hmac.compare_digest(fp.encode("utf-8"), expected_fp.encode("utf-8")):
        return False
    payload = f"{role}:{ver_str}:{fp}:{exp_str}:{nonce}"
    expected = hmac.new(cfg["signingSecret"].encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(sig.encode("utf-8"), expected.encode("utf-8"))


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
    timeout = 30

    def version_string(self) -> str:
        return self.server_version

    def log_message(self, format: str, *args) -> None:
        # Quiet normal asset logs; keep mutating API and >=400 error visibility clean
        if not args:
            return
        msg = format % args
        if str(args[0]).startswith(("POST ", "DELETE ", "PUT ")) or (len(args) >= 2 and str(args[1]).startswith(("4", "5"))):
            sys.stderr.write(f"[http] {msg}\n")

    def _send_security_headers(self, *, is_pdf: bool = False) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        if not is_pdf:
            self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if not is_pdf:
            self.send_header("Content-Security-Policy", CSP_HEADER)

    def _send_error_safe(self, status: int, message: str) -> None:
        self._send_json(status, {"ok": False, "error": message})

    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self._send_security_headers()
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(raw)

    def _read_body(self, max_bytes: int) -> bytes:
        if self.headers.get("Transfer-Encoding", "").lower() == "chunked":
            raise ValueError("Chunked transfer encoding is not supported")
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

    def _drain_request_body(self, max_bytes: int = MAX_UPLOAD_BYTES + 262144) -> None:
        if self.headers.get("Transfer-Encoding", "").lower() == "chunked":
            return
        try:
            remaining = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return
        if remaining <= 0 or remaining > max_bytes:
            return
        try:
            while remaining > 0:
                chunk = self.rfile.read(min(65536, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
        except OSError:
            pass

    def _require_admin(self) -> bool:
        if not verify_token(self._bearer_token()):
            self._drain_request_body()
            self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Admin authentication required"})
            return False
        return True

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = urllib.parse.unquote(parsed.path)
        req_lower = req_path.lower()

        if "\x00" in req_path:
            self._send_error_safe(HTTPStatus.BAD_REQUEST, "Invalid path")
            return

        if req_path == "/api/admin/status":
            cfg, _ = ensure_admin_config()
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

        if req_path.lower() == "/data/papers.json" and not os.path.isfile(INDEX_PATH):
            self._send_json(HTTPStatus.OK, read_index_safe())
            return

        # Strict allowlist routing (eliminates case-insensitive APFS denylist bypass)
        target: str | None = None
        allowed_root: str | None = None
        immutable_cache = False
        if req_lower in ("/", "/search", "/search/", "/about", "/about/") or req_lower.startswith(("/dept/", "/branch/")) or req_lower in ("/dept", "/branch"):
            dist_index = os.path.join(ROOT, "ui", "dist", "index.html")
            if os.path.isfile(dist_index):
                target = os.path.realpath(dist_index)
                allowed_root = os.path.realpath(os.path.join(ROOT, "ui", "dist"))
            else:
                self._send_error_safe(HTTPStatus.SERVICE_UNAVAILABLE, "UI build missing — run npm run build inside ui/")
                return
        elif req_lower in ("/robots.txt", "/sitemap.xml", "/llms.txt", "/.well-known/ard.json", "/.well-known/ai-catalog.json"):
            rel_pub = req_lower.lstrip("/")
            dist_pub = os.path.join(ROOT, "ui", "dist", rel_pub)
            src_pub = os.path.join(ROOT, "ui", "public", rel_pub)
            chosen = dist_pub if os.path.isfile(dist_pub) else src_pub
            target = os.path.realpath(chosen)
            allowed_root = os.path.realpath(os.path.join(ROOT, "ui"))
        elif req_lower == "/manifest.webmanifest":
            dist_mf = os.path.join(ROOT, "ui", "dist", "manifest.webmanifest")
            pub_mf = os.path.join(ROOT, "ui", "public", "manifest.webmanifest")
            chosen = dist_mf if os.path.isfile(dist_mf) else pub_mf
            target = os.path.realpath(chosen)
            allowed_root = os.path.realpath(os.path.join(ROOT, "ui"))
        elif req_lower == "/sw.js":
            dist_sw = os.path.join(ROOT, "ui", "dist", "sw.js")
            pub_sw = os.path.join(ROOT, "ui", "public", "sw.js")
            chosen = dist_sw if os.path.isfile(dist_sw) else pub_sw
            target = os.path.realpath(chosen)
            allowed_root = os.path.realpath(os.path.join(ROOT, "ui"))
        elif req_lower.startswith("/rb-assets/"):
            allowed_root = os.path.realpath(os.path.join(ROOT, "ui", "dist", "rb-assets"))
            target = os.path.realpath(os.path.join(ROOT, "ui", "dist", req_path.lstrip("/")))
            immutable_cache = True
        elif req_lower in ("/admin", "/admin/"):
            allowed_root = os.path.realpath(ROOT)
            target = os.path.realpath(os.path.join(ROOT, "admin.html"))
        elif req_lower == "/data/papers.json":
            allowed_root = os.path.realpath(DATA_DIR)
            target = os.path.realpath(INDEX_PATH)
        elif req_lower.startswith("/assets/"):
            allowed_root = os.path.realpath(os.path.join(ROOT, "assets"))
            target = os.path.realpath(os.path.join(ROOT, req_path.lstrip("/")))
        elif req_lower.startswith("/papers/"):
            allowed_root = os.path.realpath(PAPERS_DIR)
            target = os.path.realpath(os.path.join(ROOT, req_path.lstrip("/")))
        elif req_lower.lstrip("/") in STATIC_ROOT_FILES:
            allowed_root = os.path.realpath(ROOT)
            target = os.path.realpath(os.path.join(ROOT, req_lower.lstrip("/")))
        else:
            self._send_error_safe(HTTPStatus.NOT_FOUND, "Not found")
            return

        if not target or not allowed_root or not target.startswith(allowed_root + os.sep):
            self._send_error_safe(HTTPStatus.FORBIDDEN, "Access denied")
            return

        # Reject dotfiles/hidden segments inside allowed prefixes (except explicit .well-known ARD manifests)
        rel_parts = os.path.relpath(target, allowed_root).split(os.sep)
        allow_well_known = req_lower in ("/.well-known/ard.json", "/.well-known/ai-catalog.json")
        if not allow_well_known and any(part.startswith(".") for part in rel_parts):
            self._send_error_safe(HTTPStatus.NOT_FOUND, "Not found")
            return

        if not os.path.isfile(target):
            self._send_error_safe(HTTPStatus.NOT_FOUND, "File not found")
            return

        ctype, _ = mimetypes.guess_type(target)
        if target.endswith(".json"):
            ctype = "application/json; charset=utf-8"
        elif target.endswith(".webmanifest"):
            ctype = "application/manifest+json; charset=utf-8"
        elif target.endswith(".css"):
            ctype = "text/css; charset=utf-8"
        elif target.endswith((".js", ".mjs")):
            ctype = "text/javascript; charset=utf-8"
        elif target.endswith(".webp"):
            ctype = "image/webp"
        elif target.endswith(".woff2"):
            ctype = "font/woff2"
        elif target.endswith(".ttf"):
            ctype = "font/ttf"
        elif target.endswith(".txt"):
            ctype = "text/plain; charset=utf-8"
        elif target.endswith(".xml"):
            ctype = "application/xml; charset=utf-8"
        elif not ctype:
            ctype = "application/octet-stream"

        st = os.stat(target)
        fsize = st.st_size
        etag = f'W/"{st.st_mtime_ns:x}-{fsize:x}"'
        is_admin_html = req_lower in ("/admin", "/admin/")
        is_static_img = req_lower.startswith("/assets/") and target.lower().endswith((".webp", ".png", ".jpg", ".jpeg", ".svg", ".ico"))

        if immutable_cache:
            cache_control = "public, max-age=31536000, immutable"
        elif is_admin_html:
            cache_control = "no-store"
        elif is_static_img:
            cache_control = "public, max-age=2592000, stale-while-revalidate=86400"
        elif req_lower in ("/manifest.webmanifest", "/sw.js"):
            cache_control = "no-cache"
        elif req_lower in ("/robots.txt", "/sitemap.xml", "/llms.txt", "/.well-known/ard.json", "/.well-known/ai-catalog.json"):
            cache_control = "public, max-age=86400"
        elif target == INDEX_PATH or target.endswith(".html") or target.endswith(".js") or target.endswith(".css"):
            cache_control = "no-cache"
        else:
            cache_control = "public, max-age=3600"

        if not is_admin_html and self.headers.get("If-None-Match") == etag:
            self.send_response(HTTPStatus.NOT_MODIFIED)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cache_control)
            self._send_security_headers(is_pdf=req_lower.startswith("/papers/"))
            self.end_headers()
            return

        range_hdr = self.headers.get("Range")
        accept_enc = (self.headers.get("Accept-Encoding") or "").lower()
        is_compressible = any(ctype.startswith(p) for p in COMPRESSIBLE_PREFIXES)
        can_gzip = (
            not range_hdr
            and fsize >= 512
            and "gzip" in accept_enc
            and is_compressible
        )
        if can_gzip:
            gz_bytes = _get_gzip_bytes(target, st.st_mtime_ns, fsize)
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(gz_bytes)))
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cache_control)
            self._send_security_headers()
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(gz_bytes)
            return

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
        self.send_header("ETag", etag)
        if is_compressible:
            self.send_header("Vary", "Accept-Encoding")
        if status == HTTPStatus.PARTIAL_CONTENT:
            self.send_header("Content-Range", f"bytes {start}-{end}/{fsize}")
        self.send_header("Cache-Control", cache_control)
        self._send_security_headers(is_pdf=req_lower.startswith("/papers/"))
        self.end_headers()

        if self.command != "HEAD" and length > 0:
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
            if not _reserve_login_attempt(client_ip):
                self._send_json(HTTPStatus.TOO_MANY_REQUESTS, {"ok": False, "error": "Too many failed attempts. Wait 60 seconds and try again."})
                return
            try:
                body = json.loads(self._read_body(16 * 1024).decode("utf-8"))
                if not isinstance(body, dict):
                    raise ValueError("JSON object required")
            except Exception:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid JSON body"})
                return
            password = str(body.get("password", ""))
            if not verify_password(password):
                self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Incorrect admin passcode"})
                return
            _clear_login_failures(client_ip)
            token, exp = issue_token()
            self._send_json(HTTPStatus.OK, {"ok": True, "token": token, "expiresAt": exp})
            return

        if req_path == "/api/admin/logout":
            if not self._require_admin():
                return
            ensure_admin_config(bump_token_version=True)
            self._send_json(HTTPStatus.OK, {"ok": True})
            return

        if req_path == "/api/admin/password":
            if not self._require_admin():
                return
            if os.environ.get("YMCA_PYQ_ADMIN_KEY"):
                self._send_json(HTTPStatus.CONFLICT, {"ok": False, "error": "Passcode is locked by YMCA_PYQ_ADMIN_KEY environment variable. Unset it to change the passcode here."})
                return
            try:
                body = json.loads(self._read_body(16 * 1024).decode("utf-8"))
                if not isinstance(body, dict):
                    raise ValueError("JSON object required")
            except Exception:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid JSON body"})
                return
            current_pw = str(body.get("currentPassword", ""))
            if not verify_password(current_pw):
                self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Current passcode is incorrect"})
                return
            new_pw = str(body.get("newPassword", ""))
            if len(new_pw.strip()) < MIN_PASSCODE_LENGTH:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"Passcode must be at least {MIN_PASSCODE_LENGTH} non-space characters"})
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
            if not file_bytes.startswith(b"%PDF-"):
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Uploaded file is not a valid PDF (must start with %PDF-)"})
                return

            branch_id = fields.get("branchId", "").strip()
            sem_raw = fields.get("semester", "0").strip()
            subject_raw = fields.get("subject", "").strip()
            title_raw = fields.get("title", "").strip()
            course_code = fields.get("courseCode", "").strip().upper()[:48]
            year_raw = fields.get("year", "").strip()
            tier_raw = fields.get("tier", "core").strip().lower()
            tier = tier_raw if tier_raw in ("core", "elective") else "core"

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
            max_year = datetime.now().year + 1
            if not year_raw:
                year_raw = str(datetime.now().year)
            if year_raw != "Unknown":
                if not re.fullmatch(r"\d{4}", year_raw) or not (2000 <= int(year_raw) <= max_year):
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"Year must be between 2000 and {max_year} (or Unknown)"})
                    return

            # Validate branch & write PDF before acquiring INDEX_LOCK for index update
            snapshot = read_index_safe()
            valid_branches = {b["id"] for b in snapshot.get("branches", DEFAULT_BRANCHES)}
            if branch_id not in valid_branches:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"Unknown branch: {branch_id}"})
                return

            subject_clean, canon_key = clean_subject_and_key(subject_raw)
            title = title_raw or (f"{subject_clean} ({course_code})" if course_code else subject_clean)

            safe_fn = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', "_", orig_fn or "paper.pdf").strip()
            if not safe_fn.lower().endswith(".pdf"):
                safe_fn += ".pdf"
            stem, ext = os.path.splitext(safe_fn)
            short_uid = secrets.token_hex(6)
            stored_name = f"{year_raw}_{stem[:64]}_admin_{short_uid}{ext}"
            sem_folder = f"Sem_{sem}" if sem > 0 else "Misc"
            rel_path = os.path.join("papers", branch_id, sem_folder, slug_folder(subject_clean), stored_name)
            abs_path = os.path.realpath(os.path.join(ROOT, rel_path))
            papers_real = os.path.realpath(PAPERS_DIR)
            if not abs_path.startswith(papers_real + os.sep):
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid target path"})
                return
            tmp_pdf_path = abs_path + ".tmp"
            try:
                os.makedirs(os.path.dirname(abs_path), exist_ok=True)
                with open(tmp_pdf_path, "wb") as f:
                    f.write(file_bytes)
                os.replace(tmp_pdf_path, abs_path)
            except Exception:
                try:
                    os.remove(tmp_pdf_path)
                except OSError:
                    pass
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": "Failed to save PDF file"})
                return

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
                "tier": tier,
                "uploadedAt": datetime.now(timezone.utc).isoformat(),
            }

            try:
                with INDEX_LOCK:
                    if not os.path.exists(INDEX_PATH):
                        data = {"generatedAt": datetime.now(timezone.utc).isoformat(), "totalPapers": 0, "branches": DEFAULT_BRANCHES, "papers": []}
                    else:
                        with open(INDEX_PATH, "r", encoding="utf-8") as f:
                            data = json.load(f)
                    existing_ids = {p.get("id") for p in data.get("papers", [])}
                    while record["id"] in existing_ids:
                        short_uid = secrets.token_hex(6)
                        record["id"] = f"admin-{short_uid}"
                    data["papers"].insert(0, record)
                    data["totalPapers"] = len(data["papers"])
                    data["generatedAt"] = datetime.now(timezone.utc).isoformat()
                    write_index_atomic(data)
            except Exception:
                try:
                    os.remove(abs_path)
                except OSError:
                    pass
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": "Failed to update paper index"})
                return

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
            if target_rec.get("dspaceUrl") and target_rec.get("filename"):
                removed = data.get("removed")
                if not isinstance(removed, list):
                    removed = []
                entry = {
                    "branchId": target_rec.get("branchId"),
                    "dspaceUrl": target_rec["dspaceUrl"],
                    "filename": target_rec["filename"],
                }
                if not any(
                    isinstance(r, dict)
                    and r.get("branchId") == entry["branchId"]
                    and r.get("dspaceUrl") == entry["dspaceUrl"]
                    and r.get("filename") == entry["filename"]
                    for r in removed
                ):
                    removed.append(entry)
                data["removed"] = removed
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
        if len(args.set_password.strip()) < MIN_PASSCODE_LENGTH:
            print(f"Passcode must be at least {MIN_PASSCODE_LENGTH} non-space characters.")
            sys.exit(1)
        ensure_admin_config(override_password=args.set_password)
        print("Updated admin passcode.")
        return

    cfg, generated_pass = ensure_admin_config()
    if args.host not in ("127.0.0.1", "localhost", "::1") and cfg.get("isDefaultPassword"):
        print("Refusing to bind non-loopback host while a default admin passcode is active. Set YMCA_PYQ_ADMIN_KEY or run --set-password first.")
        sys.exit(1)

    srv = ThreadingHTTPServer((args.host, args.port), PYQHandler)
    print(f"YMCA PYQ server running at http://{args.host}:{args.port}/", flush=True)
    if generated_pass:
        print(f"Generated one-time initial admin passcode: {generated_pass} (change anytime via --set-password or in Admin Settings)", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
