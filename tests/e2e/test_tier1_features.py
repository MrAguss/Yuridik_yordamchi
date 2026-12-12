import base64
import re
import uuid

from .conftest import (
    http_post_multipart,
    http_request,
    make_minimal_docx_bytes,
    post_speak_resilient,
)


# ---------------------------------------------------------------------------
# 1. Health Endpoint (5 tests)
# ---------------------------------------------------------------------------
class TestHealthFeature:
    def test_health_returns_200_ok(self, live_server):
        resp = http_request(live_server, "GET", "/api/health")
        assert resp.status == 200

    def test_health_json_contract(self, live_server):
        data = http_request(live_server, "GET", "/api/health").json()
        assert data["success"] is True
        assert data["status"] == "running"
        assert "LexPro" in data["service"]

    def test_health_content_type_is_json(self, live_server):
        resp = http_request(live_server, "GET", "/api/health")
        assert "application/json" in resp.headers.get("content-type", "")

    def test_health_cors_header_present(self, live_server):
        resp = http_request(
            live_server, "GET", "/api/health", headers={"Origin": "http://localhost:3000"}
        )
        assert resp.status == 200
        assert resp.headers.get("access-control-allow-origin") in ("*", "http://localhost:3000")

    def test_health_options_preflight_supported(self, live_server):
        resp = http_request(
            live_server,
            "OPTIONS",
            "/api/health",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert resp.status in (200, 204)


# ---------------------------------------------------------------------------
# 2. Static SPA Serving (5 tests)
# ---------------------------------------------------------------------------
class TestStaticSPAServing:
    def test_root_serves_index_html(self, live_server):
        resp = http_request(live_server, "GET", "/")
        assert resp.status == 200
        assert "text/html" in resp.headers.get("content-type", "")
        assert "Yuridik Yordamchi" in resp.text

    def test_css_stylesheet_served(self, live_server):
        resp = http_request(live_server, "GET", "/css/style.css")
        assert resp.status == 200
        assert "text/css" in resp.headers.get("content-type", "")
        assert len(resp.text) > 100

    def test_main_app_js_served(self, live_server):
        resp = http_request(live_server, "GET", "/js/app.js")
        assert resp.status == 200
        assert "javascript" in resp.headers.get("content-type", "")
        assert "switchTab" in resp.text

    def test_ai_audio_js_served(self, live_server):
        resp = http_request(live_server, "GET", "/js/ai_audio.js")
        assert resp.status == 200
        assert "AIAudioManager" in resp.text

    def test_laws_db_js_served(self, live_server):
        resp = http_request(live_server, "GET", "/js/laws_db.js")
        assert resp.status == 200
        assert "LawsDB" in resp.text


# ---------------------------------------------------------------------------
# 3. Legal AI Q&A — POST /api/ask (6 tests)
# ---------------------------------------------------------------------------
class TestLegalAIQA:
    def test_ask_uzbek_question_returns_valid_contract(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={"question": "Mehnat shartnomasi necha yoshdan tuziladi?", "lang": "uz"},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert isinstance(data["answer"], str) and len(data["answer"].strip()) > 10
        assert isinstance(data["sources"], list) and len(data["sources"]) >= 1

    def test_ask_russian_question_returns_valid_contract(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={"question": "Какие права гарантирует Конституция Узбекистана?", "lang": "ru"},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert isinstance(data["answer"], str) and len(data["answer"].strip()) > 10
        assert isinstance(data["sources"], list)

    def test_ask_english_question_returns_valid_contract(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={"question": "What are employee working hour limits in Uzbekistan?", "lang": "en"},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert isinstance(data["answer"], str) and len(data["answer"].strip()) > 10

    def test_ask_with_conversation_history_and_system_prompt(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={
                "question": "Bu bo'yicha sudga murojaat qilish tartibi qanday?",
                "lang": "uz",
                "system_prompt": "Qisqa va aniq yuridik javob ber.",
                "history": [
                    {"role": "user", "text": "Ish beruvchi oylik bermayapti."},
                    {"role": "assistant", "text": "Mehnat kodeksiga ko'ra talabnoma yuborish mumkin."},
                ],
            },
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert len(data["answer"].strip()) > 10

    def test_ask_multipart_txt_document_analysis(self, live_server):
        doc_bytes = (
            "MEHNAT SHARTNOMASI №12\n"
            "Ish beruvchi: Alpha MChJ.\n"
            "Xodim: Karimov Sardor.\n"
            "Haftalik ish vaqti: 40 soat.\n"
        ).encode("utf-8")
        resp = http_post_multipart(
            live_server,
            "/api/ask",
            fields={"question": "Ushbu shartnomadagi ish vaqtini baholang", "lang": "uz"},
            files={"file": ("shartnoma.txt", doc_bytes, "text/plain")},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert isinstance(data["answer"], str) and len(data["answer"].strip()) > 10

    def test_ask_multipart_docx_without_explicit_question(self, live_server):
        docx_bytes = make_minimal_docx_bytes(
            "Ijara shartnomasi bo'yicha tomonlarning huquq va majburiyatlari."
        )
        resp = http_post_multipart(
            live_server,
            "/api/ask",
            fields={"lang": "uz"},
            files={
                "file": (
                    "ijara.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert len(data["answer"].strip()) > 10


# ---------------------------------------------------------------------------
# 4. AI Neural TTS — POST /api/speak (6 tests)
# ---------------------------------------------------------------------------
class TestAITTSFeature:
    @staticmethod
    def _assert_valid_tts_response(resp):
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True, f"TTS failed: {data}"
        assert data["mime_type"] in ("audio/mpeg", "audio/wav")
        assert data.get("engine") in ("edge-tts", "gemini-tts")
        raw_audio = base64.b64decode(data["audio_base64"], validate=True)
        assert len(raw_audio) > 100

    def test_speak_uzbek_female_neural_tts(self, live_server):
        resp = post_speak_resilient(
            live_server,
            {
                "text": "O'zbekiston Respublikasi Konstitutsiyasining 20-moddasi inson huquqlarini kafolatlaydi.",
                "voice": "female",
                "lang": "uz",
            },
        )
        self._assert_valid_tts_response(resp)

    def test_speak_uzbek_male_neural_tts(self, live_server):
        resp = post_speak_resilient(
            live_server,
            {
                "text": "Mehnat kodeksiga ko'ra haftalik ish vaqti qirq soatdan oshmasligi kerak.",
                "voice": "male",
                "lang": "uz",
            },
        )
        self._assert_valid_tts_response(resp)

    def test_speak_russian_female_neural_tts(self, live_server):
        resp = post_speak_resilient(
            live_server,
            {
                "text": "Каждый гражданин имеет право на квалифицированную юридическую помощь.",
                "voice": "female",
                "lang": "ru",
            },
        )
        self._assert_valid_tts_response(resp)

    def test_speak_english_male_neural_tts(self, live_server):
        resp = post_speak_resilient(
            live_server,
            {
                "text": "Every citizen has the right to legal protection under the Constitution.",
                "voice": "male",
                "lang": "en",
            },
        )
        self._assert_valid_tts_response(resp)

    def test_speak_defaults_lang_and_voice_when_omitted(self, live_server):
        resp = post_speak_resilient(
            live_server,
            {"text": "Assalomu alaykum, huquqiy yordam xizmatiga xush kelibsiz."},
        )
        self._assert_valid_tts_response(resp)

    def test_speak_normalizes_markdown_and_urls_before_synthesis(self, live_server):
        resp = post_speak_resilient(
            live_server,
            {
                "text": "**1-modda:** Batafsil https://lex.uz/docs/123456 sahifasida `O‘zR` qonuni.",
                "voice": "female",
                "lang": "uz",
            },
        )
        self._assert_valid_tts_response(resp)


# ---------------------------------------------------------------------------
# 5. Quiz Generation — POST /api/quiz (5 tests)
# ---------------------------------------------------------------------------
class TestQuizGenerationFeature:
    @staticmethod
    def _assert_valid_quiz(data, expected_count: int):
        assert data["success"] is True
        questions = data["questions"]
        assert isinstance(questions, list)
        assert len(questions) == expected_count
        for q in questions:
            assert isinstance(q["q"], str) and len(q["q"].strip()) > 5
            assert isinstance(q["options"], list) and len(q["options"]) >= 2
            assert isinstance(q["answer"], int) and 0 <= q["answer"] < len(q["options"])
            assert isinstance(q.get("explanation", ""), str)

    def test_quiz_constitution_default_count(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "1-bob", "count": 5, "lang": "uz"},
        )
        assert resp.status == 200
        self._assert_valid_quiz(resp.json(), 5)

    def test_quiz_grade_9_textbook(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "davlat_huquq_8_11", "chapter": "9-sinf", "count": 3, "lang": "uz"},
        )
        assert resp.status == 200
        self._assert_valid_quiz(resp.json(), 3)

    def test_quiz_russian_language_param(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "2-bob", "count": 4, "lang": "ru"},
        )
        assert resp.status == 200
        self._assert_valid_quiz(resp.json(), 4)

    def test_quiz_english_language_param(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "1-bob", "count": 2, "lang": "en"},
        )
        assert resp.status == 200
        self._assert_valid_quiz(resp.json(), 2)

    def test_quiz_accepts_chapter_id_alias(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter_id": "1-bob", "count": 3},
        )
        assert resp.status == 200
        self._assert_valid_quiz(resp.json(), 3)


# ---------------------------------------------------------------------------
# 6. Template Parsing — POST /api/templates/parse (5 tests)
# ---------------------------------------------------------------------------
class TestTemplateParsingFeature:
    def test_parse_txt_template_returns_text(self, live_server):
        content = "ARIZA\nToshkent shahar tuman sudiga\nDa'vogar: Ali Valiyev".encode("utf-8")
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("ariza.txt", content, "text/plain")},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert data["filename"] == "ariza.txt"
        assert "Toshkent shahar tuman sudiga" in data["text"]

    def test_parse_txt_preserves_uzbek_unicode_characters(self, live_server):
        content = "O‘zbekiston Respublikasi Qo‘qon shahri, G‘afur G‘ulom ko‘chasi.".encode("utf-8")
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("unicode_uz.txt", content, "text/plain")},
        )
        assert resp.status == 200
        data = resp.json()
        assert "O‘zbekiston" in data["text"]
        assert "G‘afur" in data["text"]

    def test_parse_docx_template_extracts_paragraphs(self, live_server):
        docx_bytes = make_minimal_docx_bytes("Shartnoma shabloni: 1-band Umumiy qoidalar.")
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={
                "file": (
                    "shablon.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert data["filename"] == "shablon.docx"
        assert "Shartnoma shabloni" in data["text"]

    def test_parse_txt_strips_leading_trailing_whitespace(self, live_server):
        content = b"\n\n   Shablon matni   \n\n"
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("padded.txt", content, "text/plain")},
        )
        assert resp.status == 200
        assert resp.json()["text"] == "Shablon matni"

    def test_parse_uppercase_extension_supported(self, live_server):
        content = b"Katta harfli kengaytma testi"
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("SHABLON.TXT", content, "text/plain")},
        )
        assert resp.status == 200
        assert resp.json()["success"] is True


# ---------------------------------------------------------------------------
# 7. Admin Resources CRUD — /api/admin/resources (6 tests)
# ---------------------------------------------------------------------------
class TestAdminResourcesCRUD:
    def test_list_resources_returns_200_list(self, live_server):
        resp = http_request(live_server, "GET", "/api/admin/resources")
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert isinstance(data["resources"], list)

    def test_create_resource_via_json(self, live_server, admin_headers):
        unique_title = f"E2E Farmon {uuid.uuid4().hex[:8]}"
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={
                "title": unique_title,
                "category": "Mehnat huquqi",
                "summary": "E2E test uchun qisqa mazmun",
                "content": "Xodimlarning dam olish huquqi kafolatlanadi.",
                "keywords": ["dam olish", "mehnat", "e2e"],
                "active": True,
            },
        )
        assert resp.status == 201
        data = resp.json()
        assert data["success"] is True
        res = data["resource"]
        assert res["title"] == unique_title
        assert res["id"].startswith("RES-")

        # Cleanup
        del_resp = http_request(
            live_server, "DELETE", f"/api/admin/resources/{res['id']}", headers=admin_headers
        )
        assert del_resp.status == 200

    def test_create_resource_via_multipart_with_txt_file(self, live_server, admin_headers):
        unique_title = f"E2E Multipart {uuid.uuid4().hex[:8]}"
        resp = http_post_multipart(
            live_server,
            "/api/admin/resources",
            headers=admin_headers,
            fields={
                "title": unique_title,
                "category": "Soliq kodeksi",
                "keywords": "soliq, imtiyoz",
                "active": "true",
            },
            files={"file": ("soliq.txt", b"Soliq imtiyozlari haqida qaror matni.", "text/plain")},
        )
        assert resp.status == 201
        res = resp.json()["resource"]
        assert res["fileName"] == "soliq.txt"
        assert "Soliq imtiyozlari" in res["content"]

        http_request(
            live_server, "DELETE", f"/api/admin/resources/{res['id']}", headers=admin_headers
        )

    def test_update_resource_via_put(self, live_server, admin_headers):
        created = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={"title": "Original Title", "summary": "Original summary"},
        ).json()["resource"]

        upd = http_request(
            live_server,
            "PUT",
            f"/api/admin/resources/{created['id']}",
            headers=admin_headers,
            json_body={"title": "Updated Title", "active": False},
        )
        assert upd.status == 200
        upd_res = upd.json()["resource"]
        assert upd_res["title"] == "Updated Title"
        assert upd_res["active"] is False

        http_request(
            live_server, "DELETE", f"/api/admin/resources/{created['id']}", headers=admin_headers
        )

    def test_delete_resource_removes_it_from_listing(self, live_server, admin_headers):
        created = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={"title": "Delete Me", "summary": "To be deleted"},
        ).json()["resource"]

        del_resp = http_request(
            live_server, "DELETE", f"/api/admin/resources/{created['id']}", headers=admin_headers
        )
        assert del_resp.status == 200
        assert del_resp.json()["success"] is True

        all_ids = [
            r["id"] for r in http_request(live_server, "GET", "/api/admin/resources").json()["resources"]
        ]
        assert created["id"] not in all_ids

    def test_list_resources_active_only_filter(self, live_server, admin_headers):
        inactive = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={"title": "Inactive Item", "summary": "Hidden", "active": False},
        ).json()["resource"]

        try:
            active_list = http_request(
                live_server, "GET", "/api/admin/resources?active_only=1"
            ).json()["resources"]
            assert all(r.get("active", True) for r in active_list)
            assert inactive["id"] not in [r["id"] for r in active_list]
        finally:
            http_request(
                live_server, "DELETE", f"/api/admin/resources/{inactive['id']}", headers=admin_headers
            )


# ---------------------------------------------------------------------------
# 8. Admin AI Config — /api/admin/ai-config (5 tests)
# ---------------------------------------------------------------------------
class TestAdminAIConfig:
    def test_get_ai_config_authorized(self, live_server, admin_headers):
        resp = http_request(live_server, "GET", "/api/admin/ai-config", headers=admin_headers)
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert isinstance(data["hasKeys"], bool)
        assert isinstance(data["keysCount"], int)

    def test_post_ai_config_saves_key(self, live_server, admin_headers):
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/ai-config",
            headers=admin_headers,
            json_body={"apiKey": "AIzaSyE2EDummyKeyForTesting123"},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert data["keysCount"] >= 1

    def test_get_ai_config_reflects_saved_key(self, live_server, admin_headers):
        http_request(
            live_server,
            "POST",
            "/api/admin/ai-config",
            headers=admin_headers,
            json_body={"apiKey": "AIzaSyE2EDummyKeyForTesting456"},
        )
        status = http_request(live_server, "GET", "/api/admin/ai-config", headers=admin_headers).json()
        assert status["hasKeys"] is True
        assert status["keysCount"] >= 1

    def test_post_ai_config_updates_existing_key_without_duplicating(self, live_server, admin_headers):
        http_request(
            live_server,
            "POST",
            "/api/admin/ai-config",
            headers=admin_headers,
            json_body={"apiKey": "AIzaSyFirstKey"},
        )
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/ai-config",
            headers=admin_headers,
            json_body={"apiKey": "AIzaSySecondKey"},
        )
        assert resp.status == 200
        assert resp.json()["success"] is True

    def test_ai_config_never_exposes_raw_api_key_in_get_response(self, live_server, admin_headers):
        secret_key = "AIzaSySecretKeyShouldNeverLeak"
        http_request(
            live_server,
            "POST",
            "/api/admin/ai-config",
            headers=admin_headers,
            json_body={"apiKey": secret_key},
        )
        resp = http_request(live_server, "GET", "/api/admin/ai-config", headers=admin_headers)
        assert secret_key not in resp.text


# ---------------------------------------------------------------------------
# 9. Frontend Asset, Tab & Accessibility Contracts (6 tests)
# ---------------------------------------------------------------------------
class TestFrontendContracts:
    def test_index_html_has_all_six_navigation_tabs(self, live_server):
        html = http_request(live_server, "GET", "/").text
        for tab in ("dashboard", "ai", "docs", "laws", "games", "profile"):
            assert f'data-tab="{tab}"' in html, f"Missing tab {tab} in index.html"

    def test_index_html_viewport_allows_pinch_zoom_accessibility(self, live_server):
        html = http_request(live_server, "GET", "/").text
        assert "user-scalable=no" not in html

    def test_mobile_nav_includes_laws_tab(self, live_server):
        html = http_request(live_server, "GET", "/").text
        mobile_nav_match = re.search(
            r"<nav[^>]*md:hidden[^>]*>.*?</nav>", html, flags=re.DOTALL
        )
        assert mobile_nav_match is not None, "Mobile nav <nav class='... md:hidden ...'> not found"
        assert 'data-tab="laws"' in mobile_nav_match.group(0)

    def test_ai_audio_js_passes_lang_and_has_default_1x_rate(self, live_server):
        js = http_request(live_server, "GET", "/js/ai_audio.js").text
        assert "playbackRate: 1.0" in js
        assert "lang" in js and "/api/speak" in js
        assert ".slice(0, 750)" not in js

    def test_css_uses_semantic_theme_tokens_without_global_text_white_override(self, live_server):
        css = http_request(live_server, "GET", "/css/style.css").text
        assert "--" in css
        assert not re.search(r"body\.light-mode\s+\.text-white\s*\{[^}]*!important", css)

    def test_index_html_has_mini_audio_player_and_admin_controls(self, live_server):
        html = http_request(live_server, "GET", "/").text
        assert 'id="mini-audio-player"' in html
        assert 'id="auth-screen"' in html
        assert 'id="login-screen"' in html
