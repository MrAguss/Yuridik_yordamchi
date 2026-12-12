import base64
import json
import os
import sys
import threading
from pathlib import Path
from unittest.mock import patch

import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import app as app_module  # noqa: E402
from services import ai_service, quiz_service, resource_store  # noqa: E402

ADMIN_TOKEN = "lexpro-admin-2026"
ADMIN_HEADERS = {"X-Admin-Token": ADMIN_TOKEN}


@pytest.fixture
def isolated_env(tmp_path, monkeypatch):
    """Isolate RESOURCES_PATH, BASE_DIR, ADMIN_SECRET, and Flask error propagation."""
    res_file = tmp_path / "data" / "admin_resources.json"
    monkeypatch.setattr(resource_store, "RESOURCES_PATH", res_file)
    monkeypatch.setattr(app_module, "BASE_DIR", tmp_path)
    monkeypatch.setenv("ADMIN_SECRET", ADMIN_TOKEN)

    orig_testing = app_module.app.config.get("TESTING", False)
    orig_prop = app_module.app.config.get("PROPAGATE_EXCEPTIONS", None)
    app_module.app.config["TESTING"] = False
    app_module.app.config["PROPAGATE_EXCEPTIONS"] = False

    yield tmp_path, app_module.app.test_client()

    app_module.app.config["TESTING"] = orig_testing
    app_module.app.config["PROPAGATE_EXCEPTIONS"] = orig_prop


# ---------------------------------------------------------------------------
# 1. resource_store.py: 12-thread barrier concurrency & unique IDs
# ---------------------------------------------------------------------------
def test_resource_store_12_thread_barrier_concurrency(isolated_env):
    barrier = threading.Barrier(12)
    created_ids = []
    errors = []
    lock = threading.Lock()

    def worker(idx: int):
        try:
            barrier.wait(timeout=5)
            item = resource_store.create_resource({
                "title": f"Concurrent Item {idx}",
                "summary": f"Summary {idx}",
                "keywords": ["huquq", f"k{idx}"],
            })
            with lock:
                created_ids.append(item["id"])
        except Exception as exc:
            with lock:
                errors.append(exc)

    threads = [threading.Thread(target=worker, args=(i,)) for i in range(12)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=10)

    assert not errors
    stored = resource_store.list_resources()
    assert len(created_ids) == 12
    assert len(stored) == 12
    assert len({r["id"] for r in stored}) == 12


# ---------------------------------------------------------------------------
# 2. .env newline injection in POST /api/admin/ai-config
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("bad_key", [
    "key123\nADMIN_SECRET=hacked_secret",
    "key123\rADMIN_SECRET=hacked_secret",
    "key123\r\nOTHER=1",
])
def test_admin_ai_config_rejects_newline_injection(isolated_env, monkeypatch, bad_key):
    tmp_path, client = isolated_env
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    resp = client.post(
        "/api/admin/ai-config",
        json={"apiKey": bad_key},
        headers=ADMIN_HEADERS,
    )
    assert resp.status_code == 400
    env_file = tmp_path / ".env"
    assert not env_file.exists()


# ---------------------------------------------------------------------------
# 3. Malformed keywords DoS prevention (resource_store + ai_service + /api/ask)
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("bad_keywords", [123, ["ok", 123, None, {"x": 1}]])
def test_malformed_keywords_do_not_crash_ask(isolated_env, bad_keywords):
    _, client = isolated_env
    create_resp = client.post(
        "/api/admin/resources",
        json={"title": "Bad KW", "summary": "Test summary", "keywords": bad_keywords},
        headers=ADMIN_HEADERS,
    )
    assert create_resp.status_code == 201
    created = create_resp.get_json()["resource"]
    assert isinstance(created["keywords"], list)
    assert all(isinstance(k, str) for k in created["keywords"])

    with patch("services.ai_service.get_gemini_keys", return_value=[]):
        ask_resp = client.post(
            "/api/ask",
            json={"question": "test savol", "lang": "uz"},
        )
    assert ask_resp.status_code == 200
    assert ask_resp.get_json()["success"] is True


def test_search_knowledge_base_handles_corrupted_keywords_in_store(isolated_env):
    tmp_path, _ = isolated_env
    res_file = tmp_path / "data" / "admin_resources.json"
    res_file.parent.mkdir(parents=True, exist_ok=True)
    res_file.write_text(json.dumps([
        {"id": "BAD-1", "title": "Corrupt", "summary": "savol", "keywords": 999, "active": True},
        {"id": "BAD-2", "title": "Corrupt2", "summary": "savol", "keywords": [123, None], "active": True},
    ]), encoding="utf-8")
    results = ai_service.search_knowledge_base("savol")
    assert isinstance(results, list)


# ---------------------------------------------------------------------------
# 4. Non-dict JSON, wrong-type fields, and Infinity across all endpoints
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("raw_body", ["123", "[1]", '"hello"'])
def test_non_dict_json_returns_400_not_500(isolated_env, raw_body):
    _, client = isolated_env
    res = resource_store.create_resource({"title": "Existing", "summary": "S"})

    endpoints = [
        ("POST", "/api/ask", {}),
        ("POST", "/api/quiz", {}),
        ("POST", "/api/admin/resources", ADMIN_HEADERS),
        ("PUT", f"/api/admin/resources/{res['id']}", ADMIN_HEADERS),
        ("POST", "/api/admin/ai-config", ADMIN_HEADERS),
    ]
    for method, url, headers in endpoints:
        resp = client.open(
            url,
            method=method,
            data=raw_body,
            content_type="application/json",
            headers=headers,
        )
        assert resp.status_code == 400, f"{method} {url} with {raw_body} returned {resp.status_code}"


def test_wrong_type_fields_and_infinity_return_400_not_500(isolated_env):
    _, client = isolated_env
    res = resource_store.create_resource({"title": "Existing", "summary": "S"})

    cases = [
        ("POST", "/api/ask", {"question": 123}, {}),
        ("POST", "/api/ask", {"question": "salom", "lang": 123}, {}),
        ("POST", "/api/ask", {"question": "salom", "system_prompt": 123}, {}),
        ("POST", "/api/ask", {"question": "salom", "history": 123}, {}),
        ("POST", "/api/quiz", {"book_id": 123}, {}),
        ("POST", "/api/quiz", {"chapter": 123}, {}),
        ("POST", "/api/quiz", {"lang": 123}, {}),
        ("POST", "/api/admin/resources", {"title": 123, "summary": "x"}, ADMIN_HEADERS),
        ("PUT", f"/api/admin/resources/{res['id']}", {"title": 123}, ADMIN_HEADERS),
        ("POST", "/api/admin/ai-config", {"apiKey": 123}, ADMIN_HEADERS),
    ]
    for method, url, body, headers in cases:
        resp = client.open(url, method=method, json=body, headers=headers)
        assert resp.status_code == 400, f"{method} {url} with {body} returned {resp.status_code}"

    # Infinity in /api/quiz count
    inf_resp = client.post(
        "/api/quiz",
        data='{"count": Infinity}',
        content_type="application/json",
    )
    assert inf_resp.status_code == 400


# ---------------------------------------------------------------------------
# 5. quiz_service.py: count=0 clamping & _parse_quiz_json prose handling
# ---------------------------------------------------------------------------
def test_quiz_count_zero_clamps_to_one(isolated_env):
    _, client = isolated_env
    with patch("services.quiz_service.get_gemini_keys", return_value=[]):
        resp = client.post(
            "/api/quiz",
            json={"book_id": "constitution", "chapter": "1-bob", "count": 0},
        )
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["success"] is True
    assert len(data["questions"]) == 1


def test_parse_quiz_json_handles_prose_wrapped_fences_and_arrays():
    prose_fenced = (
        "Mana siz so'ragan test savollari:\n"
        "```json\n"
        '[{"q": "Savol 1?", "options": ["A", "B", "C"], "answer": 1, "explanation": "Izoh"}]\n'
        "```\n"
        "Omad tilayman!"
    )
    parsed = quiz_service._parse_quiz_json(prose_fenced)
    assert len(parsed) == 1
    assert parsed[0]["q"] == "Savol 1?"
    assert parsed[0]["answer"] == 1

    prose_bare = 'Natija: [{"q": "Savol 2?", "options": ["Ha", "Yoq"], "answer": 0}] tugadi.'
    parsed_bare = quiz_service._parse_quiz_json(prose_bare)
    assert len(parsed_bare) == 1
    assert parsed_bare[0]["q"] == "Savol 2?"


# ---------------------------------------------------------------------------
# 6. POST /api/admin/resources JSON active="false" string coercion
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("active_val", ["false", "FALSE", "0", "no", False])
def test_admin_resources_json_active_false_coercion(isolated_env, active_val):
    _, client = isolated_env
    resp = client.post(
        "/api/admin/resources",
        json={"title": "Inactive Item", "summary": "Test", "active": active_val},
        headers=ADMIN_HEADERS,
    )
    assert resp.status_code == 201
    assert resp.get_json()["resource"]["active"] is False


# ---------------------------------------------------------------------------
# 7. TTS: nested-paren markdown link & >2500-char truncated flag
# ---------------------------------------------------------------------------
def test_normalize_text_for_tts_nested_paren_markdown_link():
    out = ai_service.normalize_text_for_tts(
        "See [Law](https://en.wikipedia.org/wiki/Law_(disambiguation)) now."
    )
    assert out == "See Law now."


def test_generate_speech_ai_truncated_flag_over_2500_chars():
    long_text = " ".join(["O'zbekiston Respublikasi Konstitutsiyasi fuqarolar huquqlarini himoya qiladi."] * 60)
    assert len(long_text) > 2500
    with patch("services.ai_service._synthesize_edge_tts", return_value=b"ID3-FAKE-MP3"):
        res_long = ai_service.generate_speech_ai(long_text, voice="female", lang="uz")
    assert res_long["success"] is True
    assert res_long["truncated"] is True
    assert base64.b64decode(res_long["audio_base64"]) == b"ID3-FAKE-MP3"

    short_text = "Salom, bu qisqa matn."
    with patch("services.ai_service._synthesize_edge_tts", return_value=b"ID3-FAKE-MP3"):
        res_short = ai_service.generate_speech_ai(short_text, voice="female", lang="uz")
    assert res_short["success"] is True
    assert res_short["truncated"] is False


# ---------------------------------------------------------------------------
# 8. serve_static sibling prefix defense-in-depth
# ---------------------------------------------------------------------------
def test_serve_static_blocks_sibling_prefix_and_serves_valid(tmp_path, monkeypatch):
    www_dir = tmp_path / "www"
    www_secret = tmp_path / "www_secret"
    www_dir.mkdir()
    www_secret.mkdir()
    (www_dir / "hello.txt").write_text("ok", encoding="utf-8")
    (www_secret / "secret.txt").write_text("top-secret", encoding="utf-8")

    monkeypatch.setattr(app_module, "WWW_DIR", www_dir)
    client = app_module.app.test_client()

    ok_resp = client.get("/hello.txt")
    assert ok_resp.status_code == 200
    assert ok_resp.data == b"ok"

    # Even if symlinked or resolved, sibling directory must not be served
    blocked = client.get("/../www_secret/secret.txt")
    assert blocked.status_code == 404
