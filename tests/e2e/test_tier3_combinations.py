import base64
import uuid

from .conftest import http_post_multipart, http_request, post_speak_resilient


class TestCrossFeatureCombinations:
    def test_admin_resource_creation_surfaces_in_ask_rag_and_cleanup(
        self, live_server, admin_headers
    ):
        marker = f"KiberxavfsizlikMarkeri{uuid.uuid4().hex[:6]}"
        created = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={
                "title": f"Kiberxavfsizlik Qonuni ({marker})",
                "category": "Axborot huquqi",
                "summary": f"{marker} bo'yicha raqamli huquqiy norma.",
                "content": f"{marker}: Shaxsiy ma'lumotlarni himoya qilish majburiydir.",
                "keywords": [marker, "kiberxavfsizlik"],
                "active": True,
            },
        )
        assert created.status == 201
        res_id = created.json()["resource"]["id"]

        try:
            active = http_request(
                live_server, "GET", "/api/admin/resources?active_only=1"
            ).json()["resources"]
            assert any(r["id"] == res_id for r in active)

            ask_resp = http_request(
                live_server,
                "POST",
                "/api/ask",
                json_body={"question": f"{marker} haqida ma'lumot bering", "lang": "uz"},
            )
            assert ask_resp.status == 200
            ask_data = ask_resp.json()
            assert ask_data["success"] is True
            source_titles = " ".join(s.get("title", "") for s in ask_data.get("sources", []))
            assert marker in source_titles or marker in ask_data.get("answer", "")
        finally:
            http_request(
                live_server, "DELETE", f"/api/admin/resources/{res_id}", headers=admin_headers
            )

    def test_deactivated_admin_resource_excluded_from_active_list_and_rag(
        self, live_server, admin_headers
    ):
        marker = f"NofaolNorma{uuid.uuid4().hex[:6]}"
        res_id = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={
                "title": f"Nofaol {marker}",
                "summary": f"{marker} vaqtincha to'xtatilgan.",
                "keywords": [marker],
                "active": True,
            },
        ).json()["resource"]["id"]

        try:
            upd = http_request(
                live_server,
                "PUT",
                f"/api/admin/resources/{res_id}",
                headers=admin_headers,
                json_body={"active": False},
            )
            assert upd.status == 200

            active = http_request(
                live_server, "GET", "/api/admin/resources?active_only=1"
            ).json()["resources"]
            assert all(r["id"] != res_id for r in active)

            ask_data = http_request(
                live_server,
                "POST",
                "/api/ask",
                json_body={"question": f"{marker} nima?", "lang": "uz"},
            ).json()
            source_titles = " ".join(s.get("title", "") for s in ask_data.get("sources", []))
            assert marker not in source_titles
        finally:
            http_request(
                live_server, "DELETE", f"/api/admin/resources/{res_id}", headers=admin_headers
            )

    def test_language_switching_across_ask_quiz_and_tts(self, live_server):
        samples = [
            ("uz", "Fuqarolik huquqlari nima?", "Huquqiy maslahat tayyor."),
            ("ru", "Что гарантирует Конституция?", "Юридическая консультация готова."),
            ("en", "What are constitutional rights?", "Legal consultation is ready."),
        ]
        for lang, question, tts_text in samples:
            ask = http_request(
                live_server, "POST", "/api/ask", json_body={"question": question, "lang": lang}
            )
            assert ask.status == 200 and ask.json()["success"] is True

            quiz = http_request(
                live_server,
                "POST",
                "/api/quiz",
                json_body={"book_id": "constitution", "chapter": "1-bob", "count": 2, "lang": lang},
            )
            assert quiz.status == 200 and len(quiz.json()["questions"]) == 2

            speak = post_speak_resilient(
                live_server,
                {"text": tts_text, "voice": "female", "lang": lang},
            )
            assert speak.status == 200
            s_data = speak.json()
            assert s_data["success"] is True
            assert len(base64.b64decode(s_data["audio_base64"])) > 100

    def test_template_parse_to_ai_analysis_to_tts_pipeline(self, live_server):
        template_bytes = (
            "DA'VO ARIZASI\n"
            "Da'vogar: Dilshodov Aziz.\n"
            "Javobgar: Beta Savdo MChJ.\n"
            "Mavzu: Sifatsiz tovar pulini qaytarish to'g'risida.\n"
        ).encode("utf-8")

        parsed = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={"file": ("davo.txt", template_bytes, "text/plain")},
        )
        assert parsed.status == 200
        extracted_text = parsed.json()["text"]

        ask = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={
                "question": f"Quyidagi arizani baholang:\n{extracted_text}",
                "lang": "uz",
            },
        )
        assert ask.status == 200
        answer = ask.json()["answer"]
        assert len(answer.strip()) > 10

        speak = post_speak_resilient(
            live_server,
            {"text": answer[:300], "voice": "male", "lang": "uz"},
        )
        assert speak.status == 200
        assert speak.json()["success"] is True

    def test_error_recovery_across_endpoints(self, live_server, admin_headers):
        # Trigger 400, 401, 404 errors first
        assert http_request(live_server, "POST", "/api/ask", json_body={}).status == 400
        assert http_request(live_server, "POST", "/api/speak", json_body={"text": ""}).status == 400
        assert (
            http_request(
                live_server, "POST", "/api/admin/resources", json_body={"title": "NoAuth"}
            ).status
            == 401
        )
        assert http_request(live_server, "GET", "/api/nonexistent").status == 404

        # Verify subsequent valid requests recover cleanly
        assert http_request(live_server, "GET", "/api/health").status == 200
        valid_ask = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={"question": "Konstitutsiya 7-moddasi", "lang": "uz"},
        )
        assert valid_ask.status == 200 and valid_ask.json()["success"] is True
        valid_admin = http_request(
            live_server, "GET", "/api/admin/ai-config", headers=admin_headers
        )
        assert valid_admin.status == 200 and valid_admin.json()["success"] is True
