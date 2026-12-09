const QUIZ_BOOKS = [
    { id: "constitution", title: "O‘zR Konstitutsiyasi (Yangi tahrir)", chapters: ["1-bo‘lim: Asosiy prinsiplar", "2-bo‘lim: Inson huquqlari", "3-bo‘lim: Oila va jamiyat", "Barcha moddalar (Aralash)"] },
    { id: "davlat_huquq_8_11", title: "Davlat va huquq asoslari (8–11-sinf)", chapters: ["8-sinf: Davlat va huquq nazariyasi", "9-sinf: Konstitutsiyaviy huquq", "10-sinf: Fuqarolik va mehnat huquqi", "11-sinf: Jinoyat va ma’muriy huquq"] },
    { id: "mehnat_kodeksi", title: "O‘zR Mehnat kodeksi", chapters: ["Mehnat shartnomasi va sinov muddati", "Ish vaqti va dam olish vaqti", "Mehnat intizomi va kafolatlar"] }
];

const FALLBACK_QUESTIONS = [
    {
        q: "O‘zbekiston Respublikasi Konstitutsiyasiga ko‘ra, davlat hokimiyatining birdan-bir manbai kim?",
        options: ["Oliy Majlis", "Xalq", "Prezident", "Vazirlar Mahkamasi"],
        answer: 1,
        explanation: "O‘zR Konstitutsiyasi 7-modda: Xalq davlat hokimiyatining birdan-bir manbaidir."
    },
    {
        q: "O‘zbekiston Konstitutsiyasining nechanchi moddasida majburiy mehnat taqiqlangan?",
        options: ["29-modda", "37-modda", "42-modda", "55-modda"],
        answer: 2,
        explanation: "O‘zR Konstitutsiyasi 42-modda: Har kim munosib mehnat qilish huquqiga ega va majburiy mehnat taqiqlanadi."
    },
    {
        q: "Umumiy qoidaga ko‘ra, ishga qabul qilishda dastlabki sinov muddati ko‘pi bilan necha oy belgilanadi?",
        options: ["1 oy", "3 oy", "6 oy", "12 oy"],
        answer: 1,
        explanation: "O‘zR Mehnat kodeksi 129-modda: Dastlabki sinov muddati uch oydan oshib ketishi mumkin emas."
    },
    {
        q: "O‘zbekiston Respublikasida ma’muriy javobgarlikka tortish yoshi necha yoshdan boshlanadi?",
        options: ["14 yoshdan", "16 yoshdan", "18 yoshdan", "21 yoshdan"],
        answer: 1,
        explanation: "Ma’muriy javobgarlik to‘g‘risidagi kodeks 13-modda: Ma’muriy huquqbuzarlik sodir etgan paytda 16 yoshga to‘lgan shaxslar javobgarlikka tortiladi."
    },
    {
        q: "Iste’molchi maqbul sifatli nooziq-ovqat tovarini xarid qilgan kundan boshlab necha kun ichida shunga o‘xshash tovarga almashtirishga haqli?",
        options: ["3 kun", "7 kun", "10 kun", "14 kun"],
        answer: 2,
        explanation: "«Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun 18-modda: Maqbul sifatli nooziq-ovqat tovari 10 kun ichida (ayrim hollarda 14 kun) almashtirilishi mumkin."
    },
    {
        q: "Inson bilan davlat organlarining o‘zaro munosabatlarida qonunchilikdagi noaniqliklar kimning foydasiga talqin etiladi?",
        options: ["Davlat organi foydasiga", "Inson foydasiga", "Mansabdor shaxs foydasiga", "Soliq qo‘mitasi foydasiga"],
        answer: 1,
        explanation: "O‘zR Konstitutsiyasi 20-modda: Qonunchilikdagi barcha ziddiyatlar va noaniqliklar inson foydasiga talqin etiladi."
    },
    {
        q: "Yangi tahrirdagi O‘zbekiston Respublikasi Konstitutsiyasi qachon umumxalq referendumida qabul qilingan?",
        options: ["2022-yil 8-dekabr", "2023-yil 30-aprel", "2023-yil 1-may", "2021-yil 24-oktabr"],
        answer: 1,
        explanation: "Yangi tahrirdagi Konstitutsiya 2023-yil 30-aprelda umumxalq referendumida qabul qilingan (6 bo‘lim, 27 bob, 155 modda)."
    },
    {
        q: "Shaxs sudning qarorisiz ko‘pi bilan necha soat muddatga ushlab turilishi mumkin?",
        options: ["12 soat", "24 soat", "48 soat", "72 soat"],
        answer: 2,
        explanation: "O‘zR Konstitutsiyasi 27-modda: Shaxs sudning qarorisiz 48 soatdan ortiq muddat ushlab turilishi mumkin emas."
    },
    {
        q: "Aybsizlik prezumpsiyasiga ko‘ra, shaxs qachon jinoyat sodir etishda aybdor deb topiladi?",
        options: ["Ushlangan paytda", "Tergov xulosasi chiqqanda", "Sudning qonuniy kuchga kirgan hukmi bilan", "Prokuror ayblov qo‘yganda"],
        answer: 2,
        explanation: "O‘zR Konstitutsiyasi 28-modda: Shaxsning aybi sudning qonuniy kuchga kirgan hukmi bilan aniqlanmaguncha aybsiz hisoblanadi."
    },
    {
        q: "Uy-joyda tintuv o‘tkazishga qanday asosda yo‘l qo‘yiladi?",
        options: ["Mahalla raisi roziligi bilan", "Faqat qonunga muvofiq va sudning qaroriga asosan", "Qo‘shnilar guvohligida", "Ichki ishlar xodimi xohishi bilan"],
        answer: 1,
        explanation: "O‘zR Konstitutsiyasi 31-modda: Uy-joyda tintuv o‘tkazishga faqat qonunga muvofiq va sudning qaroriga asosan yo‘l qo‘yiladi."
    },
    {
        q: "Mehnat kodeksiga ko‘ra, xodim uchun ish vaqtining normal davomiyligi haftasiga necha soatdan ortiq bo‘lishi mumkin emas?",
        options: ["36 soat", "40 soat", "42 soat", "48 soat"],
        answer: 1,
        explanation: "Mehnat kodeksi 181-modda: Ish vaqtining normal davomiyligi haftasiga 40 soatdan ortiq bo‘lishi mumkin emas."
    },
    {
        q: "Yillik asosiy mehnat ta’tilining eng kam davomiyligi necha kalendar kunni tashkil etadi?",
        options: ["15 kun", "18 kun", "21 kun", "24 kun"],
        answer: 2,
        explanation: "Mehnat kodeksi 217-modda: Har yilgi asosiy eng kam mehnat ta’tili davomiyligi 21 kalendar kun etib belgilangan."
    },
    {
        q: "Oila kodeksiga ko‘ra, erkaklar va ayollar uchun nikoh yoshi necha yosh etib belgilangan?",
        options: ["16 yosh", "17 yosh", "18 yosh", "20 yosh"],
        answer: 2,
        explanation: "Oila kodeksi 15-modda: Nikoh yoshi erkaklar va ayollar uchun 18 yosh etib belgilanadi."
    },
    {
        q: "Oila kodeksining 99-moddasiga ko‘ra, 2 nafar voyaga yetmagan bola uchun aliment daromadning qancha qismini tashkil etadi?",
        options: ["1/4 qismi", "1/3 qismi", "1/2 qismi", "2/3 qismi"],
        answer: 1,
        explanation: "Oila kodeksi 99-modda: 1 bola uchun 1/4, 2 bola uchun 1/3, 3 va undan ortiq bola uchun 1/2 qism."
    },
    {
        q: "O‘zbekiston Respublikasi qachon Birlashgan Millatlar Tashkilotiga (BMT) a’zo bo‘lgan?",
        options: ["1991-yil 31-avgust", "1991-yil 29-dekabr", "1992-yil 2-mart", "1992-yil 8-dekabr"],
        answer: 2,
        explanation: "11-sinf darsligi: O‘zbekiston 1992-yil 2-martda BMTga teng huquqli a’zo bo‘lgan."
    },
    {
        q: "Ma’muriy huquqbuzarlik to‘g‘risidagi qaror ustidan nusxa olingan kundan necha kun ichida shikoyat berish mumkin?",
        options: ["3 kun", "5 kun", "10 kun", "30 kun"],
        answer: 2,
        explanation: "MJtK 315-modda: Qaror ustidan uning nusxasi olingan kundan 10 kun ichida shikoyat berilishi mumkin."
    },
    {
        q: "Xodim o‘z xohishiga ko‘ra nomuayyan muddatli mehnat shartnomasini bekor qilish uchun necha kun oldin ogohlantirishi kerak?",
        options: ["3 kun", "7 kun", "14 kun", "30 kun"],
        answer: 2,
        explanation: "Mehnat kodeksi 160-modda: Xodim ish beruvchini 14 kalendar kun oldin yozma ravishda ogohlantirishi kerak."
    },
    {
        q: "O‘zbekiston Respublikasi Prezidenti necha yil muddatga saylanadi?",
        options: ["4 yil", "5 yil", "7 yil", "10 yil"],
        answer: 2,
        explanation: "Yangi tahrirdagi Konstitutsiya 106-modda: O‘zbekiston Respublikasi Prezidenti 7 yil muddatga saylanadi."
    },
    {
        q: "Qarz oluvchining qo‘lda yozilgan tilxati qaysi kodeksga ko‘ra qarz shartnomasini tasdiqlovchi dalil hisoblanadi?",
        options: ["Mehnat kodeksi", "Fuqarolik kodeksi (733-modda)", "Jinoyat kodeksi", "Oila kodeksi"],
        answer: 1,
        explanation: "Fuqarolik kodeksi 733-modda: Qarz oluvchining tilxati qarz shartnomasi tuzilganligini tasdiqlaydi."
    },
    {
        q: "O‘zbekiston Respublikasida davlat hokimiyati tizimi qanday tarmoqlarga bo‘linadi (11-modda)?",
        options: [
            "Qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga",
            "Markaziy va mahalliy hokimiyatga",
            "Vazirliklar va hokimliklarga",
            "Ma’muriy va harbiy hokimiyatga"
        ],
        answer: 0,
        explanation: "O‘zR Konstitutsiyasi 11-modda: Davlat hokimiyati qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga bo‘linishi prinsipiga asoslanadi."
    }
];

let quizState = { questions: [], index: 0, score: 0, userAnswers: [], timer: null, nextTimer: null, seconds: 0 };
let quizAnswered = false;

function formatQuizTime(sec) {
    const safeSec = Math.max(0, Number(sec) || 0);
    const m = String(Math.floor(safeSec / 60)).padStart(2, "0");
    const s = String(safeSec % 60).padStart(2, "0");
    return `${m}:${s}`;
}

function escapeQuizHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function clearQuizTimers() {
    clearInterval(quizState.timer);
    clearTimeout(quizState.nextTimer);
    quizState.timer = null;
    quizState.nextTimer = null;
    quizAnswered = false;
}

function openQuizModal() {
    let modal = document.getElementById("lexpro-quiz-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "lexpro-quiz-modal";
        modal.className = "fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto";
        document.body.appendChild(modal);
    }
    modal.classList.remove("hidden");
    renderQuizSetup(modal);
}

function closeQuizModal() {
    clearQuizTimers();
    if (window.LegalGames && typeof window.LegalGames.stopAllTimers === "function") {
        window.LegalGames.stopAllTimers();
    }
    document.getElementById("lexpro-quiz-modal")?.classList.add("hidden");
}

function renderQuizSetup(modal) {
    clearQuizTimers();
    if (window.LegalGames && typeof window.LegalGames.stopAllTimers === "function") {
        window.LegalGames.stopAllTimers();
    }
    const bookOptions = QUIZ_BOOKS.map((b, i) => `<option value="${i}">${escapeQuizHtml(b.title)}</option>`).join("");
    const chapOptions = QUIZ_BOOKS[0].chapters.map(c => `<option value="${escapeQuizHtml(c)}">${escapeQuizHtml(c)}</option>`).join("");
    const modeHeader = window.LegalGames
        ? window.LegalGames.renderModeHeader("quiz")
        : `<div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                    <h2 class="text-lg font-extrabold text-emerald-400">📚 Huquqiy Testlar va Tayyorgarlik</h2>
                    <p class="text-xs text-slate-400">Abituriyentlar, talabalar va fuqarolar uchun</p>
                </div>
                <button onclick="closeQuizModal()" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 font-bold">✕</button>
            </div>`;

    modal.innerHTML = `
        <div class="w-full max-w-xl rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-emerald-500/30 p-6 text-slate-100 shadow-2xl space-y-5 my-auto max-h-[92vh] overflow-y-auto">
            ${modeHeader}
            <div>
                <h2 class="text-base font-extrabold text-emerald-400">📚 Huquqiy Testlar va Tayyorgarlik</h2>
                <p class="text-xs text-slate-400">Abituriyentlar, talabalar va fuqarolar uchun (har bir to‘g‘ri javob +10 XP)</p>
            </div>

            <div class="space-y-3">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">1. Darslik yoki Kodeksni tanlang:</label>
                    <select id="quiz-book-select" onchange="updateQuizChapters()" class="w-full rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white">
                        ${bookOptions}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">2. Bob yoki mavzuni tanlang:</label>
                    <select id="quiz-chapter-select" class="w-full rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white">
                        ${chapOptions}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">3. Savollar soni:</label>
                    <select id="quiz-count-select" class="w-full rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white">
                        <option value="5">5 ta savol (Tezkor mashq)</option>
                        <option value="10">10 ta savol (Standart)</option>
                        <option value="15">15 ta savol (Imtihon rejimi)</option>
                    </select>
                </div>
            </div>

            <button id="start-quiz-btn" onclick="startLiveQuiz()" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-sm shadow-lg transition">
                🚀 Testni boshlash
            </button>
        </div>
    `;
}

window.updateQuizChapters = function() {
    const idx = document.getElementById("quiz-book-select").value;
    const chaps = QUIZ_BOOKS[idx].chapters;
    document.getElementById("quiz-chapter-select").innerHTML = chaps.map(c => `<option value="${c}">${c}</option>`).join("");
};

window.startLiveQuiz = async function() {
    const btn = document.getElementById("start-quiz-btn");
    const bookIdx = document.getElementById("quiz-book-select").value;
    const book = QUIZ_BOOKS[bookIdx];
    const chapter = document.getElementById("quiz-chapter-select").value;
    const count = parseInt(document.getElementById("quiz-count-select").value, 10);

    btn.disabled = true;
    btn.textContent = "⏳ AI savollar tuzmoqda...";

    let questions = [];
    try {
        const apiBase = localStorage.getItem("lexpro_api_url") || (typeof AIAudioManager !== "undefined" ? AIAudioManager.getApiBase() : "http://127.0.0.1:5000");
        const lang = localStorage.getItem("lexpro_lang") || "uz";
        const res = await fetch(`${apiBase.replace(/\/$/, "")}/api/quiz`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ book_id: book.id, chapter, count, lang })
        });
        if (res.ok) {
            const data = await res.json();
            if (data && Array.isArray(data.questions) && data.questions.length > 0) {
                questions = data.questions;
            }
        }
    } catch (e) {}

    if (!questions.length) {
        const pool = [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5);
        questions = pool.slice(0, Math.min(count, pool.length));
    }

    clearQuizTimers();
    quizState = { questions, index: 0, score: 0, userAnswers: [], timer: null, nextTimer: null, seconds: count * 45 };
    quizState.timer = setInterval(() => {
        quizState.seconds--;
        const tEl = document.getElementById("quiz-timer-val");
        if (tEl) {
            tEl.textContent = formatQuizTime(quizState.seconds);
        }
        if (quizState.seconds <= 0) finishQuiz();
    }, 1000);

    renderQuizQuestion();
};

function renderQuizQuestion() {
    const modal = document.getElementById("lexpro-quiz-modal");
    const qObj = quizState.questions[quizState.index];
    const total = quizState.questions.length;
    const progressPct = total ? Math.round(((quizState.index + 1) / total) * 100) : 0;

    modal.innerHTML = `
        <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 text-slate-100 shadow-2xl space-y-4">
            <div class="flex items-center justify-between text-xs font-bold">
                <span class="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400">Savol ${quizState.index + 1} / ${total}</span>
                <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300">⏱ <span id="quiz-timer-val">${formatQuizTime(quizState.seconds)}</span></span>
                <button onclick="closeQuizModal()" class="text-slate-400 hover:text-white">✕</button>
            </div>
            <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full bg-emerald-500 transition-all duration-300" style="width:${progressPct}%"></div>
            </div>

            <div class="text-base font-bold leading-relaxed text-white">${escapeQuizHtml(qObj.q)}</div>

            <div id="quiz-options-list" class="space-y-2.5">
                ${qObj.options.map((opt, idx) => `
                    <button id="quiz-opt-${idx}" onclick="selectQuizOption(${idx})" class="w-full min-h-[48px] text-left p-3.5 rounded-2xl bg-slate-800/90 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500 text-sm transition flex items-center gap-3">
                        <span id="quiz-badge-${idx}" class="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center font-bold text-xs text-emerald-400">${String.fromCharCode(65 + idx)}</span>
                        <span class="flex-1">${escapeQuizHtml(opt)}</span>
                    </button>
                `).join("")}
            </div>
        </div>
    `;
}

window.selectQuizOption = function(optIdx) {
    if (quizAnswered) return;
    quizAnswered = true;

    const qObj = quizState.questions[quizState.index];
    quizState.userAnswers.push(optIdx);
    const isCorrect = optIdx === qObj.answer;
    if (isCorrect) quizState.score++;

    qObj.options.forEach((_, idx) => {
        const btn = document.getElementById("quiz-opt-" + idx);
        const badge = document.getElementById("quiz-badge-" + idx);
        if (!btn) return;
        btn.disabled = true;
        btn.classList.remove("hover:bg-emerald-500/20", "hover:border-emerald-500");

        if (idx === qObj.answer) {
            btn.className = "w-full text-left p-3.5 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 text-sm text-emerald-100 flex items-center gap-3 shadow-lg";
            if (badge) { badge.className = "w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-xs"; badge.textContent = "✔"; }
        } else if (idx === optIdx && !isCorrect) {
            btn.className = "w-full text-left p-3.5 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-sm text-rose-100 flex items-center gap-3 shadow-lg";
            if (badge) { badge.className = "w-7 h-7 rounded-lg bg-rose-500 text-white flex items-center justify-center font-black text-xs"; badge.textContent = "✕"; }
        } else {
            btn.classList.add("opacity-50");
        }
    });
    quizState.nextTimer = setTimeout(() => {
        quizAnswered = false;
        if (quizState.index + 1 < quizState.questions.length) {
            quizState.index++;
            renderQuizQuestion();
        } else {
            finishQuiz();
        }
    }, 1000);
};

window.goNextQuizQuestion = function() {
    clearTimeout(quizState.nextTimer);
    quizAnswered = false;
    if (quizState.index + 1 < quizState.questions.length) {
        quizState.index++;
        renderQuizQuestion();
    } else {
        finishQuiz();
    }
};

function finishQuiz() {
    clearQuizTimers();
    const modal = document.getElementById("lexpro-quiz-modal");
    const total = quizState.questions.length;
    const percent = total ? Math.round((quizState.score / total) * 100) : 0;
    const earnedXp = quizState.score * 10;
    if (window.LegalGames && typeof window.LegalGames.addXP === "function") {
        window.LegalGames.addXP(earnedXp, { gameCompleted: true });
    }

    const reviewHtml = quizState.questions.map((qObj, i) => {
        const uAns = quizState.userAnswers[i];
        const isCorrect = uAns === qObj.answer;
        return `
            <div class="p-3.5 rounded-2xl border ${isCorrect ? "bg-emerald-500/10 border-emerald-500/30" : "bg-rose-500/10 border-rose-500/30"} space-y-1.5 text-xs">
                <div class="font-bold text-slate-100">${i + 1}. ${escapeQuizHtml(qObj.q)}</div>
                <div class="${isCorrect ? "text-emerald-400" : "text-rose-400"}">
                    ${isCorrect ? "✅ To‘g‘ri:" : "❌ Sizning javobingiz:"} ${uAns !== undefined ? escapeQuizHtml(qObj.options[uAns]) : "Vaqt tugadi"}
                </div>
                ${!isCorrect ? `<div class="text-emerald-300">✔ To‘g‘ri javob: ${escapeQuizHtml(qObj.options[qObj.answer])}</div>` : ""}
                <div class="text-slate-300 pt-1 border-t border-slate-700/60">📖 <b>Manba va izoh:</b> ${escapeQuizHtml(qObj.explanation || "O‘zR Qonunchiligi")}</div>
            </div>
        `;
    }).join("");

    modal.innerHTML = `
        <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-emerald-500/40 p-6 text-slate-100 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div class="text-center space-y-1">
                <div class="text-3xl font-black text-emerald-400">${quizState.score} / ${total} (${percent}%)</div>
                <div class="text-xs font-bold text-amber-300">+${earnedXp} XP qo‘shildi!</div>
                <div class="text-xs text-slate-400">Test yakunlandi! Quyida har bir savolning qonuniy izohi bilan tanishing:</div>
            </div>

            <div class="space-y-2.5">${reviewHtml}</div>

            <div class="flex flex-wrap gap-2 pt-2">
                <button onclick="renderQuizSetup(document.getElementById('lexpro-quiz-modal'))" class="flex-1 py-3 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs">🔄 Qayta ishlash</button>
                <button onclick="window.LegalGames && LegalGames.renderHub()" class="flex-1 py-3 rounded-2xl bg-amber-400 text-slate-950 font-bold text-xs">🎮 O‘yinlar</button>
                <button onclick="closeQuizModal()" class="py-3 px-4 rounded-2xl bg-slate-800 text-slate-200 font-bold text-xs">Yopish</button>
            </div>
        </div>
    `;
}

// Pastki navigatsiya paneliga "🎓 Testlar" tugmasi index.html da bo'lmasa qo'shish
document.addEventListener("DOMContentLoaded", () => {
    const mobileNav = document.getElementById("mobile-bottom-nav") || document.querySelector("body nav:last-of-type");
    if (mobileNav && !document.getElementById("nav-quiz-btn")) {
        const btn = document.createElement("button");
        btn.id = "nav-quiz-btn";
        btn.type = "button";
        btn.onclick = openQuizModal;
        btn.className = "flex flex-col items-center justify-center gap-1 py-1 text-slate-400 hover:text-emerald-400 font-bold text-[11px] transition";
        btn.innerHTML = `<span class="text-lg">🎓</span><span>Testlar</span>`;
        mobileNav.appendChild(btn);
    }
});
