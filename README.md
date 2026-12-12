# Yurist Yordamchi (LexPro)

O'zbekiston Respublikasi qonunchiligi bo'yicha AI yuridik maslahatchi, hujjat konstruktori, qonunlar bazasi, huquqiy o'yinlar va testlar platformasi.

## Arxitektura

- **Backend (`backend/`)**: Python 3.12 + Flask + Gunicorn (`backend/app.py`)
  - `www/` statik frontend fayllarini va REST API endpointlarini taqdim etadi:
    - `GET /api/health` — server holatini tekshirish
    - `POST /api/ask` — RAG (`backend/data/knowledge_base.json` + `backend/data/admin_resources.json`) va Gemini AI orqali yuridik savol-javob hamda `.pdf`/`.docx`/`.txt` hujjat tahlili
    - `POST /api/speak` — AI matnni ovozga aylantirish (TTS)
    - `POST /api/quiz` — AI va zaxira test savollarini generatsiya qilish
    - `POST /api/templates/parse` — yuklangan shablon hujjatlaridan matn ajratib olish
    - `/api/admin/resources`, `/api/admin/ai-config` — Admin panel boshqaruvi (`X-Admin-Token` orqali)
- **Servislar (`backend/services/`)**:
  - `ai_service.py` — bilimlar bazasi qidiruvi, Gemini Q&A va TTS
  - `doc_parser.py` — `.pdf`, `.docx`, `.txt` fayllardan matn ajratish
  - `quiz_service.py` — AI test generatsiyasi va zaxira savollar
  - `resource_store.py` — `backend/data/admin_resources.json` uchun CRUD
- **Frontend (`www/`)**: Vanilla HTML/CSS/JS SPA (`www/index.html`, `www/css/style.css`, `www/js/*.js`) — Tailwind CSS, Lucide ikonkalari, `html2pdf.js` va ixtiyoriy Firebase sinxronizatsiyasi.
- **Testlar (`tests/`)**: Avtomatlashtirilgan `pytest` / `unittest` testlari.

## Ishga tushirish

1. Python virtual muhitini yarating va kutubxonalarni o'rnating:
   ```bash
   python3 -m venv .venv
   .venv/bin/pip install -r backend/requirements.txt
   ```
2. Muhit o'zgaruvchilarini sozlang (`backend/.env.example` asosida `backend/.env` yarating):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=5000
   ```
3. Lokal serverni ishga tushiring:
   ```bash
   .venv/bin/python backend/app.py
   ```
   Yoki production (Gunicorn) rejimida:
   ```bash
   gunicorn --chdir backend app:app --bind 0.0.0.0:$PORT
   ```

## Testlarni ishga tushirish

```bash
.venv/bin/pytest tests/
```
