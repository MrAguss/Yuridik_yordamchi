import http.client
import io
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional, Tuple
from xml.sax.saxutils import escape as xml_escape

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
APP_PATH = BACKEND_DIR / "app.py"
RESOURCES_PATH = BACKEND_DIR / "data" / "admin_resources.json"
ENV_PATH = BACKEND_DIR / ".env"

E2E_ADMIN_SECRET = "e2e-test-admin-secret"


@dataclass
class HttpResponse:
    status: int
    headers: Dict[str, str]
    body: bytes

    @property
    def text(self) -> str:
        return self.body.decode("utf-8", errors="replace")

    def json(self) -> Any:
        return json.loads(self.text)


def _resolve_python() -> str:
    env_py = os.environ.get("E2E_PYTHON", "").strip()
    if env_py and Path(env_py).exists():
        return env_py
    for candidate in (
        REPO_ROOT / ".venv" / "bin" / "python",
        BACKEND_DIR / ".venv" / "bin" / "python",
    ):
        if candidate.exists():
            return str(candidate)
    return shutil.which("python3") or sys.executable


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def http_request(
    base_url: str,
    method: str,
    path: str,
    *,
    json_body: Any = None,
    raw_body: Optional[bytes] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: float = 20.0,
) -> HttpResponse:
    url = f"{base_url}{path}"
    req_headers = dict(headers or {})
    data: Optional[bytes] = raw_body
    if json_body is not None:
        data = json.dumps(json_body).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json")

    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return HttpResponse(
                status=resp.status,
                headers={k.lower(): v for k, v in resp.headers.items()},
                body=resp.read(),
            )
    except urllib.error.HTTPError as err:
        return HttpResponse(
            status=err.code,
            headers={k.lower(): v for k, v in err.headers.items()},
            body=err.read(),
        )


def post_speak_resilient(
    base_url: str, payload: Dict[str, Any], *, retries: int = 2, timeout: float = 25.0
) -> HttpResponse:
    """Call POST /api/speak with brief retry on transient external edge-tts network errors."""
    last_resp = None
    for attempt in range(retries + 1):
        resp = http_request(
            base_url, "POST", "/api/speak", json_body=payload, timeout=timeout
        )
        last_resp = resp
        if resp.status == 200 and resp.json().get("success") is True:
            return resp
        if attempt < retries:
            time.sleep(0.5)
    return last_resp


def http_raw_path_get(base_url: str, raw_path: str, timeout: float = 10.0) -> HttpResponse:
    """Send an un-normalized HTTP GET path over the wire (for path traversal tests)."""
    host_port = base_url.replace("http://", "").replace("https://", "")
    host, port_str = host_port.split(":")
    conn = http.client.HTTPConnection(host, int(port_str), timeout=timeout)
    try:
        conn.request("GET", raw_path)
        resp = conn.getresponse()
        body = resp.read()
        return HttpResponse(
            status=resp.status,
            headers={k.lower(): v for k, v in resp.getheaders()},
            body=body,
        )
    finally:
        conn.close()


def http_post_multipart(
    base_url: str,
    path: str,
    *,
    fields: Optional[Dict[str, str]] = None,
    files: Optional[Dict[str, Tuple[str, bytes, str]]] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: float = 20.0,
) -> HttpResponse:
    boundary = f"----E2EBoundary{uuid.uuid4().hex}"
    parts: list[bytes] = []

    for name, val in (fields or {}).items():
        parts.append(
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{name}"\r\n\r\n'
            f"{val}\r\n".encode("utf-8")
        )

    for field_name, (filename, content, content_type) in (files or {}).items():
        parts.append(
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'
            f"Content-Type: {content_type}\r\n\r\n".encode("utf-8")
            + content
            + b"\r\n"
        )

    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(parts)

    req_headers = dict(headers or {})
    req_headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
    return http_request(
        base_url,
        "POST",
        path,
        raw_body=body,
        headers=req_headers,
        timeout=timeout,
    )


def make_minimal_docx_bytes(paragraph_text: str) -> bytes:
    """Create a valid minimal .docx archive in memory using stdlib zipfile."""
    buf = io.BytesIO()
    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/>'
        "</Relationships>"
    )
    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        "<w:body>"
        f"<w:p><w:r><w:t>{xml_escape(paragraph_text)}</w:t></w:r></w:p>"
        "</w:body>"
        "</w:document>"
    )
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("word/document.xml", document_xml)
    return buf.getvalue()


@pytest.fixture(scope="session")
def live_server():
    """Start the Flask backend on an ephemeral localhost port for opaque-box E2E tests."""
    python_exe = _resolve_python()

    # Backup mutable files so tests leave the workspace clean
    resources_existed = RESOURCES_PATH.exists()
    resources_backup = RESOURCES_PATH.read_bytes() if resources_existed else None
    env_existed = ENV_PATH.exists()
    env_backup = ENV_PATH.read_bytes() if env_existed else None

    port = _find_free_port()
    base_url = f"http://127.0.0.1:{port}"

    proc_env = os.environ.copy()
    proc_env["PORT"] = str(port)
    proc_env["FLASK_DEBUG"] = "0"
    proc_env["ADMIN_SECRET"] = E2E_ADMIN_SECRET
    # Ensure deterministic test behavior without requiring paid Gemini keys
    proc_env["GEMINI_API_KEY"] = ""
    proc_env["GEMINI_API_KEY_1"] = ""
    proc_env["GEMINI_API_KEY_2"] = ""

    proc = subprocess.Popen(
        [python_exe, str(APP_PATH)],
        cwd=str(BACKEND_DIR),
        env=proc_env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )

    try:
        deadline = time.time() + 15.0
        last_err = None
        while time.time() < deadline:
            if proc.poll() is not None:
                stdout_out, stderr_out = proc.communicate(timeout=2)
                raise RuntimeError(
                    f"Backend server exited prematurely (code {proc.returncode}) using {python_exe}.\n"
                    f"STDOUT:\n{stdout_out}\nSTDERR:\n{stderr_out}"
                )
            try:
                resp = http_request(base_url, "GET", "/api/health", timeout=2.0)
                if resp.status == 200:
                    break
            except Exception as exc:
                last_err = exc
            time.sleep(0.25)
        else:
            raise RuntimeError(f"Timed out waiting for {base_url}/api/health: {last_err}")

        yield base_url
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)

        if resources_existed and resources_backup is not None:
            RESOURCES_PATH.write_bytes(resources_backup)
        elif not resources_existed and RESOURCES_PATH.exists():
            RESOURCES_PATH.unlink()

        if env_existed and env_backup is not None:
            ENV_PATH.write_bytes(env_backup)
        elif not env_existed and ENV_PATH.exists():
            ENV_PATH.unlink()


@pytest.fixture
def admin_headers() -> Dict[str, str]:
    return {"X-Admin-Token": E2E_ADMIN_SECRET}
