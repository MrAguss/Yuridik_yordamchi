import os
import io
import re
import json
import wave
import base64
from pathlib import Path
from google import genai
from google.genai import types
from services.resource_store import list_resources

BASE_DIR = Path(__file__).resolve().parent.parent
KB_PATH = BASE_DIR / "data" / "knowledge_base.json"

with open(KB_PATH, "r", encoding="utf-8") as f:
    KNOWLEDGE_BASE = json.load(f)


def _norm(text: str) -> str:
    return re.sub(r"[‘’`´ʻʼ']", "'", (text or "").lower())


def _tokenize(text: str) -> list:
    cleaned = re.sub(r"[^\w\s']", " ", _norm(text))
    return [w for w in cleaned.split() if len(w) > 2]


def _chunk_text(text: str, max_len: int = 900) -> list:
    text = (text or "").strip()
    if not text:
        return []
    if len(text) <= max_len:
        return [text]
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    chunks = []
    cur = ""
    for p in paragraphs:
        if len(cur) + len(p) + 2 <= max_len:
            cur = f"{cur}\n\n{p}".strip() if cur else p
        else:
            if cur:
                chunks.append(cur)
            if len(p) > max_len:
                for i in range(0, len(p), max_len):
                    chunks.append(p[i:i + max_len])
                cur = ""
            else:
                cur = p
    if cur:
        chunks.append(cur)
    return chunks


def get_gemini_keys() -> list:
    """Mavjud barcha haqiqiy Gemini API kalitlarini ro'yxat qilib qaytaradi."""
    raw_keys = [
        os.getenv("GEMINI_API_KEY", "").strip(),
        os.getenv("GEMINI_API_KEY_1", "").strip(),
        os.getenv("GEMINI_API_KEY_2", "").strip(),
    ]
    placeholders = {"", "your_gemini_api_key_here", "birinchi_api_kalit_shu_yerga", "ikkinchi_api_kalit_shu_yerga"}
    valid = []
    for k in raw_keys:
        if k not in placeholders and k not in valid:
            valid.append(k)
    return valid


def get_gemini_models() -> list:
    candidates = [
        os.getenv("GEMINI_MODEL", "").strip(),
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-3.5-flash-lite",
    ]
    out = []
    for m in candidates:
        if m and m not in out:
            out.append(m)
    return out


def search_knowledge_base(question: str, top_k: int = 5) -> list:
    """Savolga mos Konstitutsiya, darslik va Admin resurslaridan kontekst topadi."""
    q_norm = _norm(question)
    q_words = _tokenize(question)
    scored = []

    for book_id, book in KNOWLEDGE_BASE.items():
        for ch_key, ch_val in book.get("chapters", {}).items():
            for art in ch_val.get("articles", []):
                art_text = _norm(art.get("text", "") + " " + art.get("summary", ""))
                score = sum(3 for kw in art.get("keywords", []) if _norm(kw) in q_norm)
                score += sum(1 for w in q_words if w in art_text)
                if score > 0:
                    scored.append((score, {
                        "title": f"{book['title']} — {art['article']}",
                        "content": f"{art['text']} (Izoh: {art['summary']})",
                        "url": book.get("source_url", "https://constitution.uz")
                    }))
            for top in ch_val.get("topics", []):
                top_text = _norm(top.get("topic", "") + " " + top.get("content", ""))
                score = sum(3 for kw in top.get("keywords", []) if _norm(kw) in q_norm)
                score += sum(1 for w in q_words if w in top_text)
                if score > 0:
                    scored.append((score, {
                        "title": f"{book['title']} ({ch_key}) — {top['topic']}",
                        "content": top["content"],
                        "url": book.get("source_url", "https://lex.uz")
                    }))

    for res in list_resources(active_only=True):
        res_title = res.get("title", "Admin resursi")
        res_cat = res.get("category", "Resurs")
        res_url = res.get("source_url") or "https://lex.uz"
        kw_list = res.get("keywords") or []
        summary = res.get("summary", "")
        content = res.get("content", "") or summary
        chunks = _chunk_text(content, max_len=900) or [summary]

        title_norm = _norm(res_title + " " + summary)
        kw_score = sum(4 for kw in kw_list if _norm(kw) in q_norm)
        title_word_score = sum(2 for w in q_words if w in title_norm)

        best_chunk = chunks[0]
        best_chunk_score = 0
        for ch in chunks:
            ch_norm = _norm(ch)
            c_score = sum(2 for w in q_words if w in ch_norm)
            if c_score > best_chunk_score:
                best_chunk_score = c_score
                best_chunk = ch

        total_score = kw_score + title_word_score + best_chunk_score
        if total_score > 0:
            snippet = best_chunk
            if summary and summary not in snippet:
                snippet = f"{summary}\n{snippet}"
            scored.append((total_score + 1, {
                "title": f"[{res_cat}] {res_title}",
                "content": snippet[:1200],
                "url": res_url
            }))

    scored.sort(key=lambda x: x[0], reverse=True)
    results = [item for _, item in scored[:top_k]]
    if not results:
        const_chapters = KNOWLEDGE_BASE.get("constitution", {}).get("chapters", {})
        fallback_ch = const_chapters.get("5-bob") or (next(iter(const_chapters.values())) if const_chapters else {})
        articles = fallback_ch.get("articles", [])
        if articles:
            const_ch = articles[0]
            results = [{
                "title": f"O‘zR Konstitutsiyasi — {const_ch['article']}",
                "content": f"{const_ch['text']} ({const_ch['summary']})",
                "url": "https://constitution.uz"
            }]
    return results


def ask_legal_ai(question: str, lang: str = "uz", doc_text: str = "", system_prompt_override: str = "", history: list = None) -> dict:
    """1-AI: 2 ta API kalit orqali Yuridik maslahatchi va hujjat tahlilchisi."""
    matches = search_knowledge_base(question + " " + doc_text[:500])
    rag_context = "\n".join(f"- {m['title']}: {m['content']}" for m in matches)

    sources = [{"title": m["title"], "url": m["url"]} for m in matches]
    sources.extend([
        {"title": "Lex.uz — Qonunchilik ma'lumotlari milliy bazasi", "url": "https://lex.uz"},
        {"title": "Advice.uz — Huquqiy axborot portali", "url": "https://advice.uz"}
    ])

    lang_map = {
        "uz": "Javobni O‘zbek tilida (Lotin alifbosida) yoz.",
        "ru": "Отвечай строго на русском языке по законодательству Республики Узбекистан.",
        "en": "Respond strictly in English according to the legislation of the Republic of Uzbekistan."
    }
    lang_rule = lang_map.get(lang, lang_map["uz"])

    base_instruction = system_prompt_override.strip() if system_prompt_override.strip() else """Sen LexPro («Yurist Yordamchi») — O‘zbekiston Respublikasi qonunchiligiga asoslangan rasmiy AI Yuridik Maslahatchisan.
QAT'IY QOIDA: Faqat O‘zbekiston Respublikasi Konstitutsiyasi, kodekslari, lex.uz, advice.uz va 8–11-sinf «Davlat va huquq asoslari» darsliklariga tayan. Taxminiy yoki uydirma modda yozma!

Javobni aniq va tushunarli strukturada ber:
1. Huquqiy asos (Konstitutsiya va tegishli kodeksning aniq moddasi).
2. Sodda xalq tilida tushuntirish va amaliy tavsiya.
Agar foydalanuvchi hujjat matni yuklagan bo‘lsa, shartnomadagi xavfli bandlar, jarimalar va majburiyatlarni alohida tahlil qilib ber."""

    history_lines = []
    if isinstance(history, list):
        for msg in history[-6:]:
            if not isinstance(msg, dict):
                continue
            role = "Foydalanuvchi" if msg.get("role") == "user" else "AI Yurist"
            txt = str(msg.get("text") or "").strip()[:600]
            if txt:
                history_lines.append(f"{role}: {txt}")
    history_block = ("\n\nOLDINGI SUHBAT TARIXI:\n" + "\n".join(history_lines)) if history_lines else ""

    system_prompt = f"""{base_instruction}
{lang_rule}

BAZA KONTEKSTI:
{rag_context}{history_block}
"""

    user_content = question
    if doc_text:
        user_content += f"\n\n[YUKLANGAN HUJJAT MATNI]:\n{doc_text}"

    last_error = ""
    models_to_try = get_gemini_models()
    for idx, api_key in enumerate(get_gemini_keys(), start=1):
        client = genai.Client(api_key=api_key)
        for model_name in models_to_try:
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=user_content,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=0.2
                    )
                )
                if resp and resp.text:
                    return {"success": True, "answer": resp.text, "sources": sources}
            except Exception as e:
                last_error = str(e)
                print(f"[AI Warning] {idx}-API kalit ({model_name}) xatolik: {e}")

    bullets = "\n\n".join(
        f"**{i}. {m['title']}**\n{m['content']}"
        for i, m in enumerate(matches[:3], start=1)
    )
    if not bullets:
        bullets = "**1. O‘zR Konstitutsiyasi**\nFuqarolarning huquq va erkinliklari qonun bilan himoyalanadi."
    doc_note = "\n\n📄 Yuklangan hujjat matni qabul qilindi." if doc_text else ""
    key_note = (
        "\n\n⚠️ **Eslatma:** Jonli Gemini AI kaliti ishlamadi (API kalit muddati o‘tgan yoki ruxsat yo‘q). "
        "Yuqoridagi javob mahalliy bilimlar bazasi va Admin resurslaridan olindi. "
        "To‘liq AI tahlili uchun Admin Panel → **AI & API** bo‘limiga ishlaydigan Gemini API kalitini kiriting."
        if last_error or not get_gemini_keys() else ""
    )
    fallback = f"📚 **Bilimlar bazasi va Admin resurslari bo‘yicha topilgan asoslar:**\n\n{bullets}{doc_note}{key_note}"
    return {"success": True, "answer": fallback, "sources": sources}


def _pcm_to_wav(pcm_bytes: bytes, sample_rate: int = 24000) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


def generate_speech_ai(text: str, voice: str = "female") -> dict:
    """2-AI: 2 ta API kalit orqali matnni tabiiy inson ovoziga aylantiradi."""
    voice_name = "Aoede" if voice == "female" else "Puck"
    clean_text = re.sub(r"[*_`#]+", "", text or "").strip()[:750]

    for idx, api_key in enumerate(get_gemini_keys(), start=1):
        try:
            client = genai.Client(api_key=api_key)
            resp = client.models.generate_content(
                model="gemini-2.5-flash-preview-tts",
                contents=clean_text,
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(
                            prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice_name)
                        )
                    )
                )
            )
            candidates = getattr(resp, "candidates", None) or []
            parts = candidates[0].content.parts if candidates and candidates[0].content else []
            inline = getattr(parts[0], "inline_data", None) if parts else None
            if not inline or not inline.data:
                raise ValueError("Audio ma'lumot qaytarilmadi")
            raw = inline.data
            mime = inline.mime_type or "audio/wav"
            if "pcm" in mime.lower() or not raw.startswith(b"RIFF"):
                raw = _pcm_to_wav(raw)
                mime = "audio/wav"
            return {
                "success": True,
                "audio_base64": base64.b64encode(raw).decode("utf-8"),
                "mime_type": mime
            }
        except Exception as e:
            print(f"[TTS Warning] {idx}-API kalitda xatolik: {e}")

    return {
        "success": False,
        "audio_base64": "",
        "mime_type": "audio/wav",
        "message": "GEMINI_API_KEY_1 va GEMINI_API_KEY_2 sozlanmagan yoki limit tugagan."
    }
