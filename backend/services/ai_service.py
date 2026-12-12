import os
import io
import re
import json
import time
import wave
import base64
import asyncio
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from google import genai
from google.genai import types
from services.resource_store import list_resources

try:
    import edge_tts
except ImportError:
    edge_tts = None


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
        if not isinstance(res, dict):
            continue
        res_title = str(res.get("title") or "Admin resursi")
        res_cat = str(res.get("category") or "Resurs")
        res_url = str(res.get("source_url") or "https://lex.uz")
        raw_kw = res.get("keywords")
        if isinstance(raw_kw, str):
            kw_list = [k.strip() for k in raw_kw.split(",") if k.strip()]
        elif isinstance(raw_kw, list):
            kw_list = [str(k).strip() for k in raw_kw if isinstance(k, (str, int, float)) and not isinstance(k, bool) and str(k).strip()]
        else:
            kw_list = []
        summary = str(res.get("summary") or "")
        content = str(res.get("content") or "") or summary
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


EDGE_VOICES = {
    "uz": {"female": "uz-UZ-MadinaNeural", "male": "uz-UZ-SardorNeural"},
    "ru": {"female": "ru-RU-SvetlanaNeural", "male": "ru-RU-DmitryNeural"},
    "en": {"female": "en-US-JennyNeural", "male": "en-US-GuyNeural"},
}

_EMOJI_RE = re.compile(
    r"[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0000FE00-\U0000FE0F\U0000200D]+",
    flags=re.UNICODE,
)

_UZ_ABBR_COMMON = [
    (re.compile(r"\bO'zR\b"), "O'zbekiston Respublikasi"),
    (re.compile(r"\bMJtK\b"), "Ma'muriy javobgarlik to'g'risidagi kodeks"),
    (re.compile(r"\bFHDY\b"), "Fuqarolik holati dalolatnomalarini yozish"),
]

_UZ_ABBR_UZ_ONLY = [
    (re.compile(r"\bJK\b"), "Jinoyat kodeksi"),
    (re.compile(r"\bFK\b"), "Fuqarolik kodeksi"),
    (re.compile(r"\bMK\b"), "Mehnat kodeksi"),
    (re.compile(r"\bOK\b"), "Oila kodeksi"),
]


def normalize_text_for_tts(text: str, lang: str = "uz") -> str:
    """Matnni tabiiy ovozli o'qish uchun tozalaydi va yuridik qisqartmalarni kengaytiradi."""
    cleaned = str(text or "")
    # 1. Markdown havolalar: [label](url) -> label (ichma-ich qavslarni ham qo'llab-quvvatlaydi)
    cleaned = re.sub(r"\[([^\]]+)\]\((?:[^()]+|\([^()]*\))+\)", r"\1", cleaned)
    # 2. Yalang'och URL larni olib tashlash
    cleaned = re.sub(r"https?://\S+", " ", cleaned)
    cleaned = re.sub(r"\bwww\.\S+", " ", cleaned)
    # 3. Markdown inline kod (`text`) ni ajratib olish (apostrofdan oldin)
    cleaned = re.sub(r"`([^`]+)`", r"\1", cleaned)
    # 4. O'zbek apostroflarini birxillashtirish (o' va g' aniq o'qilishi uchun)
    cleaned = re.sub(r"[‘’ʻʼ`´]", "'", cleaned)
    # 5. Emojilar va piktogrammalarni olib tashlash
    cleaned = _EMOJI_RE.sub(" ", cleaned)
    # 6. Markdown belgilari va ro'yxat belgilarini olib tashlash
    cleaned = re.sub(r"^\s*[-+•▪◦‣⁃]+\s+", "", cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r"[•▪◦‣⁃]", " ", cleaned)
    cleaned = re.sub(r"[*_`#>]+", "", cleaned)
    # 6. Yuridik qisqartmalarni kengaytirish
    for pattern, expansion in _UZ_ABBR_COMMON:
        cleaned = pattern.sub(expansion, cleaned)
    if (lang or "uz").strip().lower() == "uz":
        for pattern, expansion in _UZ_ABBR_UZ_ONLY:
            cleaned = pattern.sub(expansion, cleaned)
    # 7. Ortiqcha bo'shliqlarni yagona bo'shliqqa keltirish
    return re.sub(r"\s+", " ", cleaned).strip()


def split_tts_chunks(text: str, max_chars: int = 700) -> list:
    """Matnni gap chegaralarida (so'zni kesmasdan) max_chars gacha bo'laklarga ajratadi."""
    text = (text or "").strip()
    if not text:
        return []
    if len(text) <= max_chars:
        return [text]

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]
    chunks = []
    cur = ""

    for sent in sentences:
        if len(sent) > max_chars:
            if cur:
                chunks.append(cur)
                cur = ""
            words = sent.split()
            word_buf = ""
            for w in words:
                if len(word_buf) + len(w) + (1 if word_buf else 0) <= max_chars:
                    word_buf = f"{word_buf} {w}".strip() if word_buf else w
                else:
                    if word_buf:
                        chunks.append(word_buf)
                    if len(w) > max_chars:
                        for i in range(0, len(w), max_chars):
                            chunks.append(w[i:i + max_chars])
                        word_buf = ""
                    else:
                        word_buf = w
            if word_buf:
                cur = word_buf
        elif len(cur) + len(sent) + (1 if cur else 0) <= max_chars:
            cur = f"{cur} {sent}".strip() if cur else sent
        else:
            if cur:
                chunks.append(cur)
            cur = sent

    if cur:
        chunks.append(cur)
    return chunks


def _pcm_to_wav(pcm_bytes: bytes, sample_rate: int = 24000, mime_type: str = "") -> bytes:
    if mime_type:
        m = re.search(r"rate=(\d+)", mime_type, re.IGNORECASE)
        if m:
            sample_rate = int(m.group(1))
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


def _merge_wav_bytes(wav_list: list) -> bytes:
    if len(wav_list) == 1:
        return wav_list[0]
    out_buf = io.BytesIO()
    params = None
    frames = []
    for wav_data in wav_list:
        with wave.open(io.BytesIO(wav_data), "rb") as wf:
            if params is None:
                params = wf.getparams()
            frames.append(wf.readframes(wf.getnframes()))
    if params is None:
        return b""
    with wave.open(out_buf, "wb") as out_wf:
        out_wf.setparams(params)
        for fr in frames:
            out_wf.writeframes(fr)
    return out_buf.getvalue()


def _run_async_coro(coro):
    try:
        asyncio.get_running_loop()
    except RuntimeError:
        return asyncio.run(coro)
    with ThreadPoolExecutor(max_workers=1) as pool:
        return pool.submit(asyncio.run, coro).result()


async def _edge_tts_stream_chunks(chunks: list, voice_id: str) -> bytes:
    audio_parts = []
    for chunk in chunks:
        communicate = edge_tts.Communicate(chunk, voice_id)
        chunk_buf = bytearray()
        async for msg in communicate.stream():
            if msg.get("type") == "audio" and msg.get("data"):
                chunk_buf.extend(msg["data"])
        if chunk_buf:
            audio_parts.append(bytes(chunk_buf))
    return b"".join(audio_parts)


def _synthesize_edge_tts(chunks: list, voice: str, lang: str) -> bytes:
    if edge_tts is None:
        raise RuntimeError("edge-tts paketi o'rnatilmagan")
    lang_key = lang if lang in EDGE_VOICES else "uz"
    voice_key = "male" if voice == "male" else "female"
    voice_id = EDGE_VOICES[lang_key][voice_key]
    return _run_async_coro(_edge_tts_stream_chunks(chunks, voice_id))


def generate_speech_ai(text: str, voice: str = "female", lang: str = "uz") -> dict:
    """2-AI: edge-tts (asosiy) va Gemini TTS (zaxira) orqali matnni tabiiy ovozga aylantiradi."""
    norm_lang = (lang or "uz").strip().lower()
    if norm_lang not in EDGE_VOICES:
        norm_lang = "uz"
    norm_voice = "male" if (voice or "female").strip().lower() == "male" else "female"

    clean_text = normalize_text_for_tts(text, lang=norm_lang)
    if not clean_text:
        return {
            "success": False,
            "audio_base64": "",
            "mime_type": "audio/mpeg",
            "message": "O'qish uchun matn topilmadi."
        }

    all_chunks = split_tts_chunks(clean_text, max_chars=700)
    chunks = []
    total_len = 0
    truncated = False
    for ch in all_chunks:
        if chunks and total_len + len(ch) > 2500:
            truncated = True
            break
        chunks.append(ch)
        total_len += len(ch)

    # 1. Asosiy tabiiy neyron ovoz: edge-tts (vaqtinchalik uzilishlarda 1 marta qayta urinish)
    for attempt in range(2):
        try:
            mp3_bytes = _synthesize_edge_tts(chunks, voice=norm_voice, lang=norm_lang)
            if mp3_bytes:
                return {
                    "success": True,
                    "audio_base64": base64.b64encode(mp3_bytes).decode("utf-8"),
                    "mime_type": "audio/mpeg",
                    "engine": "edge-tts",
                    "truncated": bool(truncated),
                }
        except Exception as e:
            print(f"[TTS Warning] edge-tts xatolik (urinish {attempt + 1}/2): {e}")
        if attempt == 0:
            time.sleep(0.2)

    # 2. Zaxira: Gemini TTS (agar API kalitlari sozlangan bo'lsa)
    voice_name = "Aoede" if norm_voice == "female" else "Puck"
    lang_names = {"uz": "Uzbek", "ru": "Russian", "en": "English"}
    lang_label = lang_names.get(norm_lang, "Uzbek")

    for idx, api_key in enumerate(get_gemini_keys(), start=1):
        try:
            client = genai.Client(api_key=api_key)
            wav_parts = []
            for chunk in chunks:
                prompt = (
                    f"Read the following {lang_label} legal text clearly, naturally, "
                    f"and at a steady pace without robotic cadence:\n\n{chunk}"
                )
                resp = client.models.generate_content(
                    model="gemini-2.5-flash-preview-tts",
                    contents=prompt,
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
                    raw = _pcm_to_wav(raw, mime_type=mime)
                wav_parts.append(raw)

            combined_wav = _merge_wav_bytes(wav_parts)
            if combined_wav:
                return {
                    "success": True,
                    "audio_base64": base64.b64encode(combined_wav).decode("utf-8"),
                    "mime_type": "audio/wav",
                    "engine": "gemini-tts",
                    "truncated": bool(truncated),
                }
        except Exception as e:
            print(f"[TTS Warning] {idx}-API kalitda xatolik: {e}")

    return {
        "success": False,
        "audio_base64": "",
        "mime_type": "audio/mpeg",
        "message": "Ovozli o'qish xizmati (edge-tts va Gemini TTS) hozircha ishlamadi. Internet aloqasi yoki GEMINI_API_KEY sozlamalarini tekshiring."
    }

