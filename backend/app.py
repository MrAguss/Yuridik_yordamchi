import os
import sys
import json
import hmac
import hashlib
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
WWW_DIR = BASE_DIR.parent / "www"
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

load_dotenv(BASE_DIR / ".env")

from services.doc_parser import extract_text_from_file
from services.ai_service import ask_legal_ai, generate_speech_ai, get_gemini_keys
from services.quiz_service import generate_quiz
from services.resource_store import (
    list_resources,
    create_resource,
    update_resource,
    delete_resource,
)

app = Flask(__name__)
CORS(app)


@app.route("/", methods=["GET"])
def serve_index():
    if WWW_DIR.is_dir():
        return send_from_directory(WWW_DIR, "index.html")
    return jsonify({"success": True, "service": "LexPro Backend AI"})


@app.route("/<path:path>", methods=["GET"])
def serve_static(path):
    if path.startswith("api/"):
        return jsonify({"success": False, "error": "Endpoint topilmadi"}), 404
    if WWW_DIR.is_dir():
        www_root = WWW_DIR.resolve()
        target = (WWW_DIR / path).resolve()
        try:
            is_inside = target.is_relative_to(www_root)
        except AttributeError:
            is_inside = os.path.commonpath([str(www_root), str(target)]) == str(www_root)
        if is_inside and target.is_file():
            return send_from_directory(WWW_DIR, path)
    return jsonify({"success": False, "error": "Fayl topilmadi"}), 404


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"success": True, "status": "running", "service": "LexPro Backend AI"})


@app.route("/api/ask", methods=["POST"])
def api_ask():
    """
    1-AI Savol va Hujjat tahlili: POST /api/ask
    Qabul qiladi: JSON yoki multipart/form-data (question, lang, file, system_prompt)
    Qaytaradi: {"success": true, "answer": "...", "sources": [...]}
    """
    doc_text = ""
    system_prompt = ""
    history = []
    if request.content_type and "multipart/form-data" in request.content_type:
        question = (request.form.get("question") or "").strip()
        lang = (request.form.get("lang") or "uz").strip().lower()
        system_prompt = (request.form.get("system_prompt") or "").strip()
        raw_hist = request.form.get("history") or ""
        if raw_hist:
            try:
                parsed_hist = json.loads(raw_hist)
                history = parsed_hist if isinstance(parsed_hist, list) else []
            except Exception:
                history = []
        uploaded_file = request.files.get("file")
        if uploaded_file and uploaded_file.filename:
            try:
                doc_text = extract_text_from_file(uploaded_file)
            except ValueError as err:
                return jsonify({"success": False, "answer": str(err), "sources": []}), 400
            except Exception as err:
                return jsonify({"success": False, "answer": f"Faylni o'qishda xatolik: {err}", "sources": []}), 400
            if not doc_text:
                return jsonify({
                    "success": False,
                    "answer": "Yuklangan fayldan matn ajratib bo‘lmadi (hujjat bo‘sh yoki faqat skanerlangan rasm bo‘lishi mumkin).",
                    "sources": []
                }), 400
    else:
        data = request.get_json(silent=True)
        if data is None:
            data = {}
        if not isinstance(data, dict):
            return jsonify({"success": False, "answer": "Invalid JSON body", "sources": []}), 400
        for field in ("question", "lang", "system_prompt"):
            val = data.get(field)
            if val is not None and not isinstance(val, str):
                return jsonify({"success": False, "answer": f"Field '{field}' must be a string", "sources": []}), 400
        raw_history = data.get("history")
        if raw_history is not None and not isinstance(raw_history, list):
            return jsonify({"success": False, "answer": "Field 'history' must be a list", "sources": []}), 400
        question = (data.get("question") or "").strip()
        lang = (data.get("lang") or "uz").strip().lower()
        system_prompt = (data.get("system_prompt") or "").strip()
        history = raw_history or []

    if not question and not doc_text:
        return jsonify({
            "success": False,
            "answer": "Iltimos, yuridik savol kiriting yoki .pdf/.docx hujjat yuklang.",
            "sources": []
        }), 400

    if not question and doc_text:
        question = "Yuklangan hujjatni yuridik jihatdan tahlil qilib, xavfli bandlari va majburiyatlarini tushuntirib ber."

    result = ask_legal_ai(question=question, lang=lang, doc_text=doc_text, system_prompt_override=system_prompt, history=history)
    return jsonify(result), 200


@app.route("/api/speak", methods=["POST"])
def api_speak():
    """
    2-AI Tabiiy ovoz: POST /api/speak
    Qabul qiladi: {"text": "...", "voice": "female" | "male", "lang": "uz" | "ru" | "en"}
    Qaytaradi: {"success": true, "audio_base64": "...", "mime_type": "audio/mpeg" | "audio/wav", "engine": "..."}
    """
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "audio_base64": "",
            "mime_type": "audio/mpeg",
            "message": "Invalid JSON body",
        }), 400

    raw_text = data.get("text")
    if raw_text is None:
        raw_text = ""
    if not isinstance(raw_text, str):
        return jsonify({
            "success": False,
            "audio_base64": "",
            "mime_type": "audio/mpeg",
            "message": "Field 'text' must be a string",
        }), 400
    text = raw_text.strip()
    if not text:
        return jsonify({
            "success": False,
            "audio_base64": "",
            "mime_type": "audio/mpeg",
            "message": "Matn bo'sh bo'lishi mumkin emas",
        }), 400

    raw_voice = data.get("voice")
    if raw_voice is None:
        voice = "female"
    elif isinstance(raw_voice, str):
        voice = raw_voice.strip().lower() or "female"
    else:
        return jsonify({
            "success": False,
            "audio_base64": "",
            "mime_type": "audio/mpeg",
            "message": "Field 'voice' must be a string",
        }), 400

    raw_lang = data.get("lang")
    if raw_lang is None:
        lang = "uz"
    elif isinstance(raw_lang, str):
        lang = raw_lang.strip().lower() or "uz"
    else:
        return jsonify({
            "success": False,
            "audio_base64": "",
            "mime_type": "audio/mpeg",
            "message": "Field 'lang' must be a string",
        }), 400

    result = generate_speech_ai(text=text, voice=voice, lang=lang)
    return jsonify(result), 200



@app.route("/api/quiz", methods=["POST"])
def api_quiz():
    """
    Ta'limiy Test moduli: POST /api/quiz
    Qabul qiladi: {"book_id": "constitution", "chapter": "1-bob", "count": 5}
    Qaytaradi: {"success": true, "questions": [...]}
    """
    data = request.get_json(silent=True)
    if data is None:
        data = {}
    if not isinstance(data, dict):
        return jsonify({"success": False, "message": "Invalid JSON body", "questions": []}), 400
    for field in ("book_id", "chapter", "chapter_id", "lang"):
        val = data.get(field)
        if val is not None and not isinstance(val, str):
            return jsonify({"success": False, "message": f"Field '{field}' must be a string", "questions": []}), 400

    book_id = (data.get("book_id") or "constitution").strip()
    chapter = (data.get("chapter") or data.get("chapter_id") or "1-bob").strip()
    raw_count = data.get("count", 5)
    if raw_count is None:
        count = 5
    elif isinstance(raw_count, bool):
        return jsonify({"success": False, "message": "Field 'count' must be an integer", "questions": []}), 400
    else:
        try:
            count = int(raw_count)
        except OverflowError:
            return jsonify({"success": False, "message": "Field 'count' is out of range", "questions": []}), 400
        except (TypeError, ValueError):
            count = 5
    lang = (data.get("lang") or "uz").strip().lower()

    result = generate_quiz(book_id=book_id, chapter=chapter, count=count, lang=lang)
    return jsonify(result), 200


DEFAULT_ADMIN_HASH = "c849f3de71f860e8d53606a921750d939a6a5495c68ef6fc01f4edd6fa40fac7"


def _is_admin_authorized() -> bool:
    token = (request.headers.get("X-Admin-Token") or "").strip()
    if not token:
        return False
    env_secret = (os.getenv("ADMIN_SECRET") or "").strip()
    if env_secret:
        env_hash = hashlib.sha256(env_secret.encode("utf-8")).hexdigest()
        return hmac.compare_digest(token, env_secret) or hmac.compare_digest(token, env_hash)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    return hmac.compare_digest(token_hash, DEFAULT_ADMIN_HASH) or hmac.compare_digest(token, DEFAULT_ADMIN_HASH)


def _parse_active_flag(raw_val, default: bool = True) -> bool:
    if raw_val is None:
        return default
    if isinstance(raw_val, bool):
        return raw_val
    if isinstance(raw_val, str):
        return raw_val.strip().lower() not in {"false", "0", "no", "off", ""}
    return bool(raw_val)


@app.route("/api/admin/resources", methods=["GET", "POST"])
def api_admin_resources():
    if request.method == "GET":
        active_only = request.args.get("active_only") == "1"
        return jsonify({"success": True, "resources": list_resources(active_only=active_only)}), 200

    if not _is_admin_authorized():
        return jsonify({"success": False, "message": "Ruxsat yo'q (Admin token noto'g'ri)."}), 401

    if request.content_type and "multipart/form-data" in request.content_type:
        title = (request.form.get("title") or "").strip()
        category = (request.form.get("category") or "Konstitutsiya").strip()
        summary = (request.form.get("summary") or "").strip()
        content = (request.form.get("content") or "").strip()
        keywords = (request.form.get("keywords") or "").strip()
        active = _parse_active_flag(request.form.get("active"), default=True)
        file_name = "Admin Baza"
        uploaded_file = request.files.get("file")
        if uploaded_file and uploaded_file.filename:
            file_name = uploaded_file.filename
            try:
                extracted = extract_text_from_file(uploaded_file, max_chars=120000)
                if extracted:
                    content = f"{content}\n\n{extracted}".strip() if content else extracted
            except ValueError as err:
                return jsonify({"success": False, "message": str(err)}), 400
            except Exception as err:
                return jsonify({"success": False, "message": f"Faylni o'qishda xatolik: {err}"}), 400
    else:
        data = request.get_json(silent=True)
        if data is None:
            data = {}
        if not isinstance(data, dict):
            return jsonify({"success": False, "message": "Invalid JSON body"}), 400
        for field in ("title", "category", "summary", "content", "fileName", "source_url"):
            val = data.get(field)
            if val is not None and not isinstance(val, str):
                return jsonify({"success": False, "message": f"Field '{field}' must be a string"}), 400
        title = (data.get("title") or "").strip()
        category = (data.get("category") or "Konstitutsiya").strip()
        summary = (data.get("summary") or "").strip()
        content = (data.get("content") or "").strip()
        keywords = data.get("keywords")
        active = _parse_active_flag(data.get("active"), default=True)
        file_name = (data.get("fileName") or "Admin Baza").strip()

    if not title:
        return jsonify({"success": False, "message": "Resurs nomini kiriting."}), 400
    if not summary and not content:
        return jsonify({"success": False, "message": "Resurs matni, izoh yoki fayl kiriting."}), 400
    if not summary:
        summary = content[:240] + ("..." if len(content) > 240 else "")

    item = create_resource({
        "title": title,
        "category": category,
        "summary": summary,
        "content": content or summary,
        "keywords": keywords,
        "fileName": file_name,
        "active": active,
    })
    return jsonify({"success": True, "resource": item}), 201


@app.route("/api/admin/resources/<res_id>", methods=["PUT", "DELETE"])
def api_admin_resource_item(res_id):
    if not _is_admin_authorized():
        return jsonify({"success": False, "message": "Ruxsat yo'q (Admin token noto'g'ri)."}), 401
    if request.method == "DELETE":
        ok = delete_resource(res_id)
        if not ok:
            return jsonify({"success": False, "message": "Resurs topilmadi."}), 404
        return jsonify({"success": True}), 200

    if request.content_type and "multipart/form-data" in request.content_type:
        payload = {
            "title": request.form.get("title"),
            "category": request.form.get("category"),
            "summary": request.form.get("summary"),
            "content": request.form.get("content"),
            "keywords": request.form.get("keywords"),
        }
        if "active" in request.form:
            payload["active"] = _parse_active_flag(request.form.get("active"), default=True)
        uploaded_file = request.files.get("file")
        if uploaded_file and uploaded_file.filename:
            payload["fileName"] = uploaded_file.filename
            try:
                extracted = extract_text_from_file(uploaded_file, max_chars=120000)
                if extracted:
                    existing_content = (payload.get("content") or "").strip()
                    payload["content"] = f"{existing_content}\n\n{extracted}".strip() if existing_content else extracted
            except Exception as err:
                return jsonify({"success": False, "message": f"Faylni o'qishda xatolik: {err}"}), 400
    else:
        payload = request.get_json(silent=True)
        if payload is None:
            payload = {}
        if not isinstance(payload, dict):
            return jsonify({"success": False, "message": "Invalid JSON body"}), 400
        for field in ("title", "category", "summary", "content", "fileName", "source_url"):
            val = payload.get(field)
            if val is not None and not isinstance(val, str):
                return jsonify({"success": False, "message": f"Field '{field}' must be a string"}), 400

    updated = update_resource(res_id, payload)
    if not updated:
        return jsonify({"success": False, "message": "Resurs topilmadi."}), 404
    return jsonify({"success": True, "resource": updated}), 200


@app.route("/api/templates/parse", methods=["POST"])
def api_parse_template():
    """Shablon importi uchun .txt, .docx, .pdf fayldan matn ajratib beradi."""
    uploaded_file = request.files.get("file")
    if not uploaded_file or not uploaded_file.filename:
        return jsonify({"success": False, "message": "Fayl tanlanmagan."}), 400
    try:
        text = extract_text_from_file(uploaded_file, max_chars=25000)
    except ValueError as err:
        return jsonify({"success": False, "message": str(err)}), 400
    except Exception as err:
        return jsonify({"success": False, "message": f"Faylni o'qishda xatolik: {err}"}), 400
    if not text:
        return jsonify({"success": False, "message": "Fayldan matn ajratib bo'lmadi."}), 400
    return jsonify({"success": True, "filename": uploaded_file.filename, "text": text}), 200


@app.route("/api/admin/ai-config", methods=["GET", "POST"])
def api_admin_ai_config():
    if not _is_admin_authorized():
        return jsonify({"success": False, "message": "Ruxsat yo'q (Admin token noto'g'ri)."}), 401
    env_path = BASE_DIR / ".env"
    if request.method == "GET":
        keys = get_gemini_keys()
        return jsonify({
            "success": True,
            "hasKeys": len(keys) > 0,
            "keysCount": len(keys),
        }), 200

    data = request.get_json(silent=True)
    if data is None:
        data = {}
    if not isinstance(data, dict):
        return jsonify({"success": False, "message": "Invalid JSON body"}), 400
    raw_key = data.get("apiKey")
    if raw_key is not None and not isinstance(raw_key, str):
        return jsonify({"success": False, "message": "Field 'apiKey' must be a string"}), 400
    new_key = (raw_key or "").strip()
    if not new_key:
        return jsonify({"success": False, "message": "API kalit bo'sh bo'lishi mumkin emas."}), 400
    if "\r" in new_key or "\n" in new_key:
        return jsonify({"success": False, "message": "API kalitda yangi qator belgilari bo'lishi mumkin emas."}), 400

    os.environ["GEMINI_API_KEY"] = new_key
    lines = []
    if env_path.exists():
        lines = env_path.read_text(encoding="utf-8").splitlines()
    lines = [ln for ln in lines if not ln.startswith("GEMINI_API_KEY=")]
    lines.insert(0, f"GEMINI_API_KEY={new_key}")
    env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return jsonify({"success": True, "keysCount": len(get_gemini_keys())}), 200


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    debug_mode = os.getenv("FLASK_DEBUG", "0") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
