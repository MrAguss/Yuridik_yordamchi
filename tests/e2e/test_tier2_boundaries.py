from .conftest import (
    http_post_multipart,
    http_raw_path_get,
    http_request,
)


# ---------------------------------------------------------------------------
# 1. Health & Static Serving Boundaries (5 tests)
# ---------------------------------------------------------------------------
class TestHealthAndStaticBoundaries:
    def test_health_post_method_not_allowed(self, live_server):
        resp = http_request(live_server, "POST", "/api/health", json_body={})
        assert resp.status == 405

    def test_unknown_api_endpoint_returns_404_json(self, live_server):
        resp = http_request(live_server, "GET", "/api/does_not_exist")
        assert resp.status == 404
        assert resp.json()["success"] is False

    def test_path_traversal_dotdot_blocked(self, live_server):
        resp = http_raw_path_get(live_server, "/../backend/app.py")
        assert resp.status == 404
        assert "Flask" not in resp.text

    def test_path_traversal_nested_js_blocked(self, live_server):
        resp = http_raw_path_get(live_server, "/js/../../backend/requirements.txt")
        assert resp.status == 404
        assert "flask==" not in resp.text

    def test_nonexistent_static_file_returns_404(self, live_server):
        resp = http_request(live_server, "GET", "/nonexistent_asset_xyz.js")
        assert resp.status == 404


# ---------------------------------------------------------------------------
# 2. Legal AI Q&A Boundaries — POST /api/ask (6 tests)
# ---------------------------------------------------------------------------
class TestAskBoundaries:
    def test_ask_empty_json_returns_400(self, live_server):
        resp = http_request(live_server, "POST", "/api/ask", json_body={})
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_ask_whitespace_only_question_returns_400(self, live_server):
        resp = http_request(live_server, "POST", "/api/ask", json_body={"question": "   \n\t  "})
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_ask_malformed_json_returns_400(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/ask",
            raw_body=b"{invalid json",
            headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400

    def test_ask_empty_txt_upload_returns_400(self, live_server):
        resp = http_post_multipart(
            live_server,
            "/api/ask",
            fields={"question": "Tahlil qiling"},
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_ask_unsupported_file_extension_returns_400(self, live_server):
        resp = http_post_multipart(
            live_server,
            "/api/ask",
            fields={"question": "Tahlil qiling"},
            files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
        )
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_ask_oversized_question_handled_without_500(self, live_server):
        big_q = "Konstitutsiya huquqlari haqida " * 800  # ~24,000 chars
        resp = http_request(
            live_server, "POST", "/api/ask", json_body={"question": big_q, "lang": "uz"}
        )
        assert resp.status in (200, 400, 413)
        assert resp.status != 500


# ---------------------------------------------------------------------------
# 3. AI TTS Boundaries — POST /api/speak (6 tests)
# ---------------------------------------------------------------------------
class TestSpeakBoundaries:
    def test_speak_empty_text_returns_400(self, live_server):
        resp = http_request(live_server, "POST", "/api/speak", json_body={"text": ""})
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_speak_whitespace_only_text_returns_400(self, live_server):
        resp = http_request(live_server, "POST", "/api/speak", json_body={"text": "   \t\n  "})
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_speak_missing_text_field_returns_400(self, live_server):
        resp = http_request(live_server, "POST", "/api/speak", json_body={"voice": "female"})
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_speak_malformed_json_returns_400(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/speak",
            raw_body=b"not-json",
            headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400

    def test_speak_unknown_voice_and_lang_graceful_handling(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/speak",
            json_body={"text": "Salom dunyo", "voice": "robot_unknown", "lang": "xx"},
            timeout=25.0,
        )
        assert resp.status == 200
        data = resp.json()
        assert isinstance(data["success"], bool)

    def test_speak_punctuation_only_text_handled_gracefully(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/speak",
            json_body={"text": "... --- !!! ***", "voice": "female", "lang": "uz"},
            timeout=25.0,
        )
        assert resp.status in (200, 400)
        assert resp.status != 500


# ---------------------------------------------------------------------------
# 4. Quiz Generation Boundaries — POST /api/quiz (6 tests)
# ---------------------------------------------------------------------------
class TestQuizBoundaries:
    def test_quiz_count_zero_clamped_to_at_least_one(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "1-bob", "count": 0},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert len(data["questions"]) >= 1

    def test_quiz_negative_count_clamped(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "1-bob", "count": -10},
        )
        assert resp.status == 200
        assert len(resp.json()["questions"]) >= 1

    def test_quiz_huge_count_100_is_bounded(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "1-bob", "count": 100},
        )
        assert resp.status == 200
        questions = resp.json()["questions"]
        assert 1 <= len(questions) <= 20

    def test_quiz_non_numeric_count_falls_back_to_default(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "constitution", "chapter": "1-bob", "count": "invalid"},
        )
        assert resp.status == 200
        assert len(resp.json()["questions"]) >= 1

    def test_quiz_unknown_book_and_chapter_graceful_fallback(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={"book_id": "nonexistent_book", "chapter": "999-bob", "count": 3},
        )
        assert resp.status == 200
        data = resp.json()
        assert data["success"] is True
        assert len(data["questions"]) == 3

    def test_quiz_empty_body_returns_default_quiz(self, live_server):
        resp = http_request(live_server, "POST", "/api/quiz", json_body={})
        assert resp.status == 200
        assert resp.json()["success"] is True


# ---------------------------------------------------------------------------
# 5. Template Parsing Boundaries — POST /api/templates/parse (6 tests)
# ---------------------------------------------------------------------------
class TestTemplateParseBoundaries:
    def test_parse_missing_file_field_returns_400(self, live_server):
        resp = http_post_multipart(live_server, "/api/templates/parse", fields={"note": "no file"})
        assert resp.status == 400
        assert resp.json()["success"] is False

    def test_parse_empty_filename_returns_400(self, live_server):
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("", b"some content", "text/plain")},
        )
        assert resp.status == 400

    def test_parse_empty_txt_file_returns_400(self, live_server):
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("empty.txt", b"   \n  ", "text/plain")},
        )
        assert resp.status == 400

    def test_parse_unsupported_extension_returns_400(self, live_server):
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("image.png", b"\x89PNG\r\n\x1a\n", "image/png")},
        )
        assert resp.status == 400

    def test_parse_corrupted_pdf_returns_400(self, live_server):
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("broken.pdf", b"not-a-real-pdf-bytes", "application/pdf")},
        )
        assert resp.status == 400

    def test_parse_oversized_txt_is_bounded_to_max_chars(self, live_server):
        big_txt = ("A" * 35000).encode("utf-8")
        resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("huge.txt", big_txt, "text/plain")},
        )
        assert resp.status == 200
        assert len(resp.json()["text"]) <= 25000


# ---------------------------------------------------------------------------
# 6. Admin Authorization & Validation Boundaries (6 tests)
# ---------------------------------------------------------------------------
class TestAdminBoundaries:
    def test_create_resource_without_token_returns_401(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            json_body={"title": "Unauthorized", "summary": "Should fail"},
        )
        assert resp.status == 401

    def test_create_resource_with_wrong_token_returns_401(self, live_server):
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers={"X-Admin-Token": "wrong-secret-token"},
            json_body={"title": "Unauthorized", "summary": "Should fail"},
        )
        assert resp.status == 401

    def test_get_ai_config_without_token_returns_401(self, live_server):
        resp = http_request(live_server, "GET", "/api/admin/ai-config")
        assert resp.status == 401

    def test_create_resource_missing_title_returns_400(self, live_server, admin_headers):
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={"title": "", "summary": "Has summary"},
        )
        assert resp.status == 400

    def test_update_and_delete_nonexistent_resource_return_404(self, live_server, admin_headers):
        put_resp = http_request(
            live_server,
            "PUT",
            "/api/admin/resources/RES-NONEXISTENT-999",
            headers=admin_headers,
            json_body={"title": "Ghost"},
        )
        assert put_resp.status == 404

        del_resp = http_request(
            live_server,
            "DELETE",
            "/api/admin/resources/RES-NONEXISTENT-999",
            headers=admin_headers,
        )
        assert del_resp.status == 404

    def test_post_ai_config_empty_api_key_returns_400(self, live_server, admin_headers):
        resp = http_request(
            live_server,
            "POST",
            "/api/admin/ai-config",
            headers=admin_headers,
            json_body={"apiKey": "   "},
        )
        assert resp.status == 400
