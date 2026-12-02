const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const db = require("../www/js/laws_db.js");
const quiz = require("../www/js/quiz_module.js");

async function extractText(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".txt") {
    return fs.readFileSync(filePath, "utf8");
  }
  if (ext === ".pdf") {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  }
  if (ext === ".docx") {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }
  return "";
}

async function runImport() {
  let addedBooks = 0, addedLaws = 0, addedQuizzes = 0;

  // 1. Kitoblar va darsliklar (.txt, .pdf, .docx, .json)
  const booksDir = path.join(__dirname, "../import_sources/books");
  for (const file of fs.existsSync(booksDir) ? fs.readdirSync(booksDir) : []) {
    const fullPath = path.join(booksDir, file);
    const ext = path.extname(file).toLowerCase();

    if (ext === ".json") {
      const items = JSON.parse(fs.readFileSync(fullPath, "utf8"));
      (Array.isArray(items) ? items : [items]).forEach(item => {
        if (!db.textbooks.some(t => t.id === item.id)) {
          db.textbooks.push(item);
          addedBooks++;
        }
      });
    } else if ([".txt", ".pdf", ".docx"].includes(ext)) {
      const raw = (await extractText(fullPath)).trim();
      if (!raw) continue;

      const baseName = path.basename(file, ext);
      const gradeMatch = baseName.match(/(8|9|10|11)/);
      const grade = gradeMatch ? Number(gradeMatch[1]) : 9;
      const chunks = raw.split(/\n\s*\n/).map(c => c.trim()).filter(c => c.length > 15);

      chunks.forEach((chunk, i) => {
        const lines = chunk.split("\n").map(l => l.trim()).filter(Boolean);
        const topic = lines[0].slice(0, 120);
        const summary = lines.slice(1).join(" ").trim() || lines[0];
        const id = `tb-imp-${baseName}-${i + 1}`;

        if (!db.textbooks.some(t => t.id === id)) {
          db.textbooks.push({
            id,
            grade,
            bookTitle: `${baseName} (${grade}-sinf)`,
            chapter: `${i + 1}-mavzu`,
            topic,
            summary,
            keyTerms: []
          });
          addedBooks++;
        }
      });
    }
  }

  // 2. Qonun va Kodekslar (.json)
  const lawsDir = path.join(__dirname, "../import_sources/laws");
  for (const file of fs.existsSync(lawsDir) ? fs.readdirSync(lawsDir) : []) {
    if (!file.endsWith(".json")) continue;
    const items = JSON.parse(fs.readFileSync(path.join(lawsDir, file), "utf8"));
    (Array.isArray(items) ? items : [items]).forEach(item => {
      const target = item.section ? db.constitution : db.codes;
      if (!target.some(x => x.id === item.id)) {
        target.push(item);
        addedLaws++;
      }
    });
  }

  // 3. Test savollari (.json)
  const quizDir = path.join(__dirname, "../import_sources/quizzes");
  for (const file of fs.existsSync(quizDir) ? fs.readdirSync(quizDir) : []) {
    if (!file.endsWith(".json")) continue;
    const items = JSON.parse(fs.readFileSync(path.join(quizDir, file), "utf8"));
    (Array.isArray(items) ? items : [items]).forEach(q => {
      if (!quiz.questionBank.some(x => x.id === q.id)) {
        quiz.questionBank.push(q);
        addedQuizzes++;
      }
    });
  }

  // LawsDB saqlash
  const dbOut = `/**
 * «Yurist Yordamchi» (LexPro) — Huquqiy Baza, Darsliklar, Ariza Shablonlari va SOS Ma'lumotlar Bazasi
 */
const LawsDB = {
  meta: ${JSON.stringify(db.meta, null, 2)},
  constitution: ${JSON.stringify(db.constitution, null, 2)},
  codes: ${JSON.stringify(db.codes, null, 2)},
  textbooks: ${JSON.stringify(db.textbooks, null, 2)},
  templates: ${JSON.stringify(db.templates, null, 2)},
  sosGuides: ${JSON.stringify(db.sosGuides, null, 2)},
  ${db.search.toString()}
};

if (typeof module !== "undefined" && module.exports) module.exports = LawsDB;
else if (typeof window !== "undefined") window.LawsDB = LawsDB;
`;
  fs.writeFileSync(path.join(__dirname, "../www/js/laws_db.js"), dbOut, "utf8");

  // QuizModule saqlash
  const quizPath = path.join(__dirname, "../www/js/quiz_module.js");
  let quizFile = fs.readFileSync(quizPath, "utf8");
  const qbRegex = /questionBank:\s*\[[\s\S]*?\],\r?\n\s*startQuiz/;
  if (!qbRegex.test(quizFile)) {
    throw new Error("quiz_module.js ichida questionBank bloki topilmadi!");
  }
  quizFile = quizFile.replace(qbRegex, `questionBank: ${JSON.stringify(quiz.questionBank, null, 2)},\n  startQuiz`);
  fs.writeFileSync(quizPath, quizFile, "utf8");

  console.log(`✅ Import yakunlandi! Qo'shildi -> Kitob mavzulari: +${addedBooks}, Qonunlar: +${addedLaws}, Testlar: +${addedQuizzes}`);
}

runImport().catch(err => {
  console.error("❌ Xatolik yuz berdi:", err.message);
  process.exit(1);
});
