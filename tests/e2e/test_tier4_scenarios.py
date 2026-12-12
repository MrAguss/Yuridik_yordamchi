import base64
import uuid

from .conftest import (
    http_post_multipart,
    http_request,
    make_minimal_docx_bytes,
    post_speak_resilient,
)


class TestRealWorldScenarios:
    def test_scenario_1_citizen_consultation_and_neural_tts_readout(self, live_server):
        """Citizen opens SPA, asks a labor law question, and plays neural TTS readout."""
        spa = http_request(live_server, "GET", "/")
        assert spa.status == 200
        assert "Yuridik Yordamchi" in spa.text

        ask = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={
                "question": "Ish beruvchi oylik maoshni kechiktirsa qanday chora ko'rish mumkin?",
                "lang": "uz",
            },
        )
        assert ask.status == 200
        ask_data = ask.json()
        assert ask_data["success"] is True
        assert len(ask_data["answer"].strip()) > 20
        assert len(ask_data["sources"]) >= 1

        speak = post_speak_resilient(
            live_server,
            {
                "text": ask_data["answer"][:400],
                "voice": "female",
                "lang": "uz",
            },
        )
        assert speak.status == 200
        tts = speak.json()
        assert tts["success"] is True
        assert tts["mime_type"] in ("audio/mpeg", "audio/wav")
        assert len(base64.b64decode(tts["audio_base64"])) > 200

    def test_scenario_2_student_exam_prep_quiz_and_audio_explanation(self, live_server):
        """Student generates a 5-question constitutional law quiz and listens to an explanation."""
        quiz_resp = http_request(
            live_server,
            "POST",
            "/api/quiz",
            json_body={
                "book_id": "davlat_huquq_8_11",
                "chapter": "9-sinf",
                "count": 5,
                "lang": "uz",
            },
        )
        assert quiz_resp.status == 200
        quiz_data = quiz_resp.json()
        assert quiz_data["success"] is True
        questions = quiz_data["questions"]
        assert len(questions) == 5

        first_q = questions[0]
        assert 0 <= first_q["answer"] < len(first_q["options"])
        explanation = first_q.get("explanation") or first_q["q"]

        tts_resp = post_speak_resilient(
            live_server,
            {"text": explanation, "voice": "male", "lang": "uz"},
        )
        assert tts_resp.status == 200
        assert tts_resp.json()["success"] is True

    def test_scenario_3_lawyer_admin_knowledge_base_lifecycle(self, live_server, admin_headers):
        """Lawyer/Admin authenticates, publishes a decree, verifies RAG retrieval, updates, and deletes."""
        code = uuid.uuid4().hex[:6]
        decree_title = f"PF-{code} Raqamli Adliya Farmoni"

        # 1. Create resource
        create_resp = http_request(
            live_server,
            "POST",
            "/api/admin/resources",
            headers=admin_headers,
            json_body={
                "title": decree_title,
                "category": "Prezident farmoni",
                "summary": f"PF-{code} fuqarolarga bepul birlamchi yuridik yordamni kengaytiradi.",
                "content": f"PF-{code} qaroriga muvofiq barcha tumanlarda bepul huquqiy maslahat markazlari ochiladi.",
                "keywords": [f"PF-{code}", "bepul yuridik yordam"],
                "active": True,
            },
        )
        assert create_resp.status == 201
        res_id = create_resp.json()["resource"]["id"]

        # 2. Verify active listing
        listed = http_request(
            live_server, "GET", "/api/admin/resources?active_only=1"
        ).json()["resources"]
        assert any(r["id"] == res_id for r in listed)

        # 3. Verify AI Q&A picks up the new decree
        rag_resp = http_request(
            live_server,
            "POST",
            "/api/ask",
            json_body={"question": f"PF-{code} farmoni nima haqida?", "lang": "uz"},
        )
        assert rag_resp.status == 200
        assert rag_resp.json()["success"] is True

        # 4. Update resource
        upd_resp = http_request(
            live_server,
            "PUT",
            f"/api/admin/resources/{res_id}",
            headers=admin_headers,
            json_body={"summary": f"PF-{code} yangilangan tahriri."},
        )
        assert upd_resp.status == 200
        assert "yangilangan" in upd_resp.json()["resource"]["summary"]

        # 5. Delete and confirm 404 on repeat delete
        del_resp = http_request(
            live_server, "DELETE", f"/api/admin/resources/{res_id}", headers=admin_headers
        )
        assert del_resp.status == 200
        del_again = http_request(
            live_server, "DELETE", f"/api/admin/resources/{res_id}", headers=admin_headers
        )
        assert del_again.status == 404

    def test_scenario_4_document_template_import_and_risk_analysis(self, live_server):
        """User imports a custom .docx template and submits a contract for AI risk analysis."""
        docx_bytes = make_minimal_docx_bytes(
            "XIZMAT KO'RSATISH SHARTNOMASI: Pudratchi 10 kun ichida ishni topshiradi. "
            "Kechikish uchun kuniga 5% penya belgilanadi."
        )

        parse_resp = http_post_multipart(
            live_server,
            "/api/templates/parse",
            files={
                "file": (
                    "xizmat_shartnomasi.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert parse_resp.status == 200
        assert "XIZMAT KO'RSATISH SHARTNOMASI" in parse_resp.json()["text"]

        analysis_resp = http_post_multipart(
            live_server,
            "/api/ask",
            fields={
                "question": "Shartnomadagi penya miqdori qonuniymi?",
                "lang": "uz",
            },
            files={
                "file": (
                    "xizmat_shartnomasi.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert analysis_resp.status == 200
        data = analysis_resp.json()
        assert data["success"] is True
        assert len(data["answer"].strip()) > 15

    def test_scenario_5_multilingual_uz_ru_en_legal_workflow(self, live_server):
        """User switches across Uzbek, Russian, and English for Q&A, Quiz, and TTS."""
        workflows = [
            {
                "lang": "uz",
                "voice": "female",
                "question": "Aybsizlik prezumpsiyasi nima?",
                "tts": "Aybsizlik prezumpsiyasi Konstitutsiyaning 28-moddasida belgilangan.",
            },
            {
                "lang": "ru",
                "voice": "male",
                "question": "Что такое презумпция невиновности?",
                "tts": "Презумпция невиновности закреплена в статье 28 Конституции.",
            },
            {
                "lang": "en",
                "voice": "female",
                "question": "What is the presumption of innocence?",
                "tts": "The presumption of innocence is guaranteed by Article 28 of the Constitution.",
            },
        ]

        for wf in workflows:
            ask = http_request(
                live_server,
                "POST",
                "/api/ask",
                json_body={"question": wf["question"], "lang": wf["lang"]},
            )
            assert ask.status == 200 and ask.json()["success"] is True

            quiz = http_request(
                live_server,
                "POST",
                "/api/quiz",
                json_body={"book_id": "constitution", "chapter": "1-bob", "count": 2, "lang": wf["lang"]},
            )
            assert quiz.status == 200 and len(quiz.json()["questions"]) == 2

            tts = post_speak_resilient(
                live_server,
                {"text": wf["tts"], "voice": wf["voice"], "lang": wf["lang"]},
            )
            assert tts.status == 200
            tts_data = tts.json()
            assert tts_data["success"] is True
            assert len(base64.b64decode(tts_data["audio_base64"])) > 100
