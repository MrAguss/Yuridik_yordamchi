import json
import random
import re
from pathlib import Path
from google import genai
from google.genai import types
from services.ai_service import get_gemini_keys, get_gemini_models
from services.resource_store import list_resources

BASE_DIR = Path(__file__).resolve().parent.parent
KB_PATH = BASE_DIR / "data" / "knowledge_base.json"

with open(KB_PATH, "r", encoding="utf-8") as f:
    KNOWLEDGE_BASE = json.load(f)

FALLBACK_QUESTIONS = [
    {
        "q": "O‘zbekiston Respublikasi Konstitutsiyasining 20-moddasiga ko‘ra, inson bilan davlat organlari munosabatlaridagi qonunchilikdagi noaniqliklar kimning foydasiga talqin etiladi?",
        "options": ["Inson foydasiga", "Davlat organi foydasiga", "Sud qaroriga bog‘liq", "Mansabdor shaxs foydasiga"],
        "answer": 0,
        "explanation": "O‘zR Konstitutsiyasi 20-modda: Inson bilan davlat organlarining o‘zaro munosabatlarida yuzaga keladigan qonunchilikdagi barcha ziddiyatlar va noaniqliklar inson foydasiga talqin etiladi."
    },
    {
        "q": "O‘zbekiston Respublikasi Konstitutsiyasining 7-moddasiga binoan davlat hokimiyatining birdan-bir manbai kim?",
        "options": ["Oliy Majlis", "Xalq", "Vazirlar Mahkamasi", "Sud hokimiyati"],
        "answer": 1,
        "explanation": "O‘zR Konstitutsiyasi 7-modda: Xalq davlat hokimiyatining birdan-bir manbaidir."
    },
    {
        "q": "O‘zbekiston Respublikasida davlat hokimiyati tizimi qanday tarmoqlarga bo‘linadi (11-modda)?",
        "options": [
            "Qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga",
            "Markaziy va mahalliy hokimiyatga",
            "Prezidentlik va parlament hokimiyatiga",
            "Ma’muriy va moliyaviy hokimiyatga"
        ],
        "answer": 0,
        "explanation": "O‘zR Konstitutsiyasi 11-modda: Davlat hokimiyati qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga bo‘linishi prinsipiga asoslanadi."
    },
    {
        "q": "Yangi tahrirdagi O‘zbekiston Respublikasi Konstitutsiyasi qachon umumxalq referendumida qabul qilingan (9-sinf darsligi)?",
        "options": ["2022-yil 8-dekabrda", "2023-yil 30-aprelda", "2021-yil 24-oktabrda", "2024-yil 1-yanvarda"],
        "answer": 1,
        "explanation": "9-sinf Konstitutsiyaviy huquq asoslari (1-bob): Yangi tahrirdagi Konstitutsiya 2023-yil 30-apreldagi umumxalq referendumida qabul qilingan (6 bo‘lim, 27 bob, 155 modda)."
    },
    {
        "q": "Mehnat kodeksiga ko‘ra, umumiy qoida bo‘yicha ishga qabul qilishga necha yoshdan yo‘l qo‘yiladi (10-sinf darsligi)?",
        "options": ["14 yoshdan", "15 yoshdan", "16 yoshdan", "18 yoshdan"],
        "answer": 2,
        "explanation": "10-sinf Davlat va huquq asoslari (1-bob) va Mehnat kodeksi: Ishga qabul qilishga 16 yoshdan (ota-ona roziligi bilan yengil ishlarga 15 yoshdan) yo‘l qo‘yiladi."
    },
    {
        "q": "Uy-joyda tintuv o‘tkazishga qanday asosda yo‘l qo‘yiladi (Konstitutsiya 31-modda)?",
        "options": [
            "Mahalla raisi ruxsati bilan",
            "Faqat qonunga muvofiq va sudning qaroriga asosan",
            "Ichki ishlar xodimining og‘zaki talabi bilan",
            "Qo‘shnilarning roziligi bilan"
        ],
        "answer": 1,
        "explanation": "O‘zR Konstitutsiyasi 31-modda: Uy-joyda tintuv o‘tkazishga faqat qonunga muvofiq va sudning qaroriga asosan yo‘l qo‘yiladi."
    },
    {
        "q": "Aybsizlik prezumpsiyasiga ko‘ra shaxs qachon aybdor deb topiladi (Konstitutsiya 28-modda)?",
        "options": [
            "Ushlangan paytda",
            "Tergov xulosasi tuzilganda",
            "Sudning qonuniy kuchga kirgan hukmi bilan",
            "OAVda e'lon qilinganda"
        ],
        "answer": 2,
        "explanation": "O‘zR Konstitutsiyasi 28-modda: Shaxsning aybi sudning qonuniy kuchga kirgan hukmi bilan aniqlanmaguncha aybsiz hisoblanadi."
    },
    {
        "q": "Mehnat kodeksiga ko‘ra, xodim uchun ish vaqtining normal davomiyligi haftasiga necha soatdan ortiq bo‘lishi mumkin emas?",
        "options": ["36 soat", "40 soat", "44 soat", "48 soat"],
        "answer": 1,
        "explanation": "Mehnat kodeksi 181-modda: Xodim uchun ish vaqtining normal davomiyligi haftasiga 40 soatdan ortiq bo‘lishi mumkin emas."
    },
    {
        "q": "Ma’muriy javobgarlik to‘g‘risidagi kodeksga ko‘ra, ma’muriy javobgarlikka tortish yoshi necha yoshdan boshlanadi?",
        "options": ["14 yoshdan", "15 yoshdan", "16 yoshdan", "18 yoshdan"],
        "answer": 2,
        "explanation": "MJtK 13-modda: Huquqbuzarlik sodir etgan paytda 16 yoshga to‘lgan shaxslar ma’muriy javobgarlikka tortiladilar."
    },
    {
        "q": "O‘zbekiston Respublikasi qachon BMTga teng huquqli a’zo bo‘lgan (11-sinf darsligi)?",
        "options": ["1991-yil 31-avgust", "1991-yil 29-dekabr", "1992-yil 2-mart", "1992-yil 8-dekabr"],
        "answer": 2,
        "explanation": "11-sinf Davlat va huquq asoslari: O‘zbekiston 1992-yil 2-martda BMTga teng huquqli a’zo bo‘lgan."
    }
]


def _collect_chapters_lines(chapters: dict, chapter_keys: list) -> list:
    lines = []
    for k in chapter_keys:
        ch = chapters.get(k)
        if not ch:
            continue
        lines.append(f"[{k} — {ch.get('title', '')}]")
        for art in ch.get("articles", []):
            lines.append(f"{art['article']}: {art['text']} ({art['summary']})")
        for top in ch.get("topics", []):
            lines.append(f"{top['topic']}: {top['content']}")
    return lines


def _get_chapter_context(book_id: str, chapter: str) -> tuple:
    norm_id = book_id.lower().replace("-", "_")
    ch_lower = (chapter or "").lower()

    if norm_id == "davlat_huquq_8_11":
        for grade in ("8", "9", "10", "11"):
            if f"{grade}-sinf" in ch_lower or f"grade_{grade}" in ch_lower:
                norm_id = f"grade_{grade}"
                break

    if norm_id == "davlat_huquq_8_11":
        lines = []
        for gk in ("grade_8", "grade_9", "grade_10", "grade_11"):
            g_book = KNOWLEDGE_BASE.get(gk, {})
            g_chaps = g_book.get("chapters", {})
            lines.extend(_collect_chapters_lines(g_chaps, list(g_chaps.keys())))
        return "Davlat va huquq asoslari (8–11-sinf)", chapter or "Barcha sinflar", "\n".join(lines)

    if norm_id in ("mehnat_kodeksi", "codes"):
        lines = []
        const_chaps = KNOWLEDGE_BASE.get("constitution", {}).get("chapters", {})
        if "9-bob" in const_chaps:
            lines.extend(_collect_chapters_lines(const_chaps, ["9-bob"]))
        for gk in ("grade_10", "grade_11"):
            g_chaps = KNOWLEDGE_BASE.get(gk, {}).get("chapters", {})
            lines.extend(_collect_chapters_lines(g_chaps, list(g_chaps.keys())))
        return "O‘zR Mehnat va asosiy kodekslari", chapter or "Mehnat huquqi", "\n".join(lines)

    book = KNOWLEDGE_BASE.get(norm_id) or KNOWLEDGE_BASE["constitution"]
    chapters = book.get("chapters", {})

    selected_keys = []
    if chapter in chapters:
        selected_keys = [chapter]
    elif "aralash" in ch_lower or "barcha" in ch_lower or ch_lower == "all":
        selected_keys = list(chapters.keys())
    elif norm_id == "constitution":
        if "1-bo" in ch_lower or "ch1" in ch_lower:
            selected_keys = [k for k in ("1-bob", "2-bob", "3-bob") if k in chapters]
        elif "2-bo" in ch_lower or "ch2" in ch_lower:
            selected_keys = [k for k in ("5-bob", "7-bob", "9-bob", "10-bob") if k in chapters]
        elif "3-bo" in ch_lower:
            selected_keys = [k for k in ("14-bob",) if k in chapters]

    if not selected_keys:
        for k, val in chapters.items():
            if k.lower() in ch_lower or ch_lower in val.get("title", "").lower():
                selected_keys.append(k)

    if not selected_keys and chapters:
        selected_keys = list(chapters.keys())

    lines = _collect_chapters_lines(chapters, selected_keys)
    admin_res = list_resources(active_only=True)
    if admin_res:
        for res in admin_res[:5]:
            snippet = (res.get("content") or res.get("summary") or "")[:1200]
            if snippet:
                lines.append(f"[Admin resurs: {res.get('title', '')}] {snippet}")
    chapter_title = chapter if chapter else (", ".join(selected_keys) or "Umumiy")
    return book["title"], chapter_title, "\n".join(lines)


def _extract_quiz_payload(raw_text: str):
    text = (raw_text or "").strip()
    if not text:
        return []

    # 1. Try fenced code blocks anywhere in the response
    for match in re.finditer(r"```(?:json)?\s*([\s\S]*?)\s*```", text, flags=re.IGNORECASE):
        candidate = match.group(1).strip()
        if not candidate:
            continue
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            pass

    # 2. Try direct JSON parse
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # 3. Fallback: scan for first valid JSON array or object using raw_decode
    decoder = json.JSONDecoder()
    for idx, ch in enumerate(text):
        if ch not in ("[", "{"):
            continue
        try:
            parsed, _ = decoder.raw_decode(text, idx)
            return parsed
        except json.JSONDecodeError:
            continue

    return []


def _parse_quiz_json(raw_text: str) -> list:
    parsed = _extract_quiz_payload(raw_text)
    if isinstance(parsed, dict) and isinstance(parsed.get("questions"), list):
        parsed = parsed["questions"]
    if not isinstance(parsed, list):
        return []

    valid = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        q_text = (item.get("q") or item.get("question") or "").strip()
        opts = item.get("options")
        if not q_text or not isinstance(opts, list) or len(opts) < 2:
            continue
        ans_raw = item.get("answer", item.get("correctIndex", 0))
        try:
            ans_idx = int(ans_raw)
        except (TypeError, ValueError, OverflowError):
            ans_idx = 0
        if ans_idx < 0 or ans_idx >= len(opts):
            ans_idx = 0
        valid.append({
            "q": q_text,
            "options": [str(o) for o in opts],
            "answer": ans_idx,
            "explanation": str(item.get("explanation") or "O‘zR Qonunchiligi")
        })
    return valid


def generate_quiz(book_id: str = "constitution", chapter: str = "1-bob", count: int = 5, lang: str = "uz") -> dict:
    """2 ta API kalit orqali kitob va bob asosida test savollarini generatsiya qiladi."""
    try:
        parsed_count = int(count if count is not None else 5)
    except (TypeError, ValueError, OverflowError):
        parsed_count = 5
    count = max(1, min(parsed_count, 15))
    book_title, chapter_title, context_text = _get_chapter_context(book_id, chapter)

    prompt = f"""Sen O‘zbekiston huquqshunoslik va abituriyentlar uchun test tuzuvchi ekspertisan.
Quyidagi manba asosida {count} ta aniq, mantiqiy va imtihon darajasidagi test savolini tuz.
Til: {lang} (uz = O‘zbek lotin, ru = Rus, en = Ingliz).
Kitob: {book_title}
Bob: {chapter_title}

MATN MANBASI:
{context_text}

QAT'IY FORMAT (faqat toza JSON massiv qaytar):
[
  {{
    "q": "Savol matni?",
    "options": ["A variant", "B variant", "C variant", "D variant"],
    "answer": 0,
    "explanation": "Aniq modda yoki darslik mavzusiga tayangan qisqa izoh"
  }}
]
"""

    models_to_try = get_gemini_models()
    for idx, api_key in enumerate(get_gemini_keys(), start=1):
        client = genai.Client(api_key=api_key)
        for model_name in models_to_try:
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        temperature=0.3,
                        response_mime_type="application/json"
                    )
                )
                valid = _parse_quiz_json(resp.text)
                if valid:
                    return {"success": True, "questions": valid[:count]}
            except Exception as e:
                print(f"[Quiz Warning] {idx}-API kalit ({model_name}) xatolik: {e}")

    pool = list(FALLBACK_QUESTIONS)
    random.shuffle(pool)
    selected = (pool * ((count // len(pool)) + 1))[:count]
    return {"success": True, "questions": selected}
