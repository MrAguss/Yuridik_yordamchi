# Yurist Yordamchi (LexPro) — Bilimlar Bazasi va Test Moduli

## Modullar (`feature/knowledge-quiz`)
- `www/js/laws_db.js` — Konstitutsiya, Kodekslar, 8–11-sinf darsliklari, 20 ta ariza shabloni va SOS qo'llanmalari (`window.LawsDB`).
- `www/js/quiz_module.js` — Interaktiv test moduli (`window.QuizModule`).
- `backend/data/books_index.json` — `POST /api/quiz` uchun kitob va boblar indeksi.
- `scripts/import_data.js` — `.pdf`, `.docx`, `.txt` va `.json` fayllarni bazaga avtomatik yuklovchi skript.

## Yangi kitob yoki test yuklash
1. Fayllarni `import_sources/books/`, `import_sources/laws/` yoki `import_sources/quizzes/` papkasiga tashlang.
2. Ishga tushiring: `npm install && node scripts/import_data.js`
