/**
 * LexPro — Interaktiv Huquqiy O'yinlar Markazi (100% Client-Side, Serverga yuksiz)
 * 1. Sudya Bo'l! (Kazuslar simulyatori)
 * 2. Qonuniy yoki Noqonuniy? (60 soniyalik Blits)
 * 3. Modda va Ma'no (Juftlikni top)
 * 4. Qonun Detektivi (Hujjatdagi xatoni top)
 */
(function () {
    "use strict";

    const STATS_KEY = "lexpro_games_stats_v1";

    const RANKS = [
        { min: 0, title: "Tinglovchi", icon: "🎓", color: "text-slate-300" },
        { min: 100, title: "Stajyor Yurist", icon: "📘", color: "text-sky-400" },
        { min: 300, title: "Advokat", icon: "⚖️", color: "text-emerald-400" },
        { min: 600, title: "Prokuror", icon: "🛡️", color: "text-amber-400" },
        { min: 1000, title: "Oliy Sudya", icon: "🏛️", color: "text-rose-400" }
    ];

    const CASES_DATA = [
        {
            id: "case-1",
            category: "Mehnat huquqi",
            title: "5 oylik sinov muddati nizosi",
            facts: "Fuqaro A. IT kompaniyaga dasturchi sifatida ishga kirdi. Ish beruvchi shartnomaga 5 oylik dastlabki sinov muddati yozdi va 4-oyda «sinovdan o‘tmadingiz» deb ishdan bo‘shatdi.",
            question: "Sudya sifatida qanday qaror chiqarasiz?",
            options: [
                "Ish beruvchi haq, chunki shartnomada 5 oy yozilgan",
                "Xodim haq: umumiy sinov muddati 3 oydan oshmasligi kerak (MK 129-modda)",
                "Sinov muddati faqat 6 oy bo‘lishi mumkin",
                "Dasturchilarga sinov muddati qo‘llanilmaydi"
            ],
            answer: 1,
            basis: "O‘zR Mehnat kodeksi 129-modda: Dastlabki sinov muddati umumiy qoida bo‘yicha 3 oydan oshib ketishi mumkin emas (rahbarlar va bosh buxgalterlar uchun 6 oygacha)."
        },
        {
            id: "case-2",
            category: "Iste’molchi huquqi",
            title: "Sifatli kiyimni almashtirish",
            facts: "Xaridor do‘kondan kurtka sotib oldi, lekin uyga kelib o‘lchami biroz noqulay ekanini ko‘rdi. 6 kundan so‘ng cheki va yorlig‘i bilan do‘konga qaytib keldi. Sotuvchi «sifatli tovar qaytarilmaydi» deb rad etdi.",
            question: "Qonun bo‘yicha kim haq?",
            options: [
                "Sotuvchi haq, sifatli tovar almashtirilmaydi",
                "Xaridor haq: 10 kun ichida shunga o‘xshash tovarga almashtirishga haqli",
                "Faqat 24 soat ichida almashtirish mumkin",
                "Xaridor faqat 50% pulini qaytarib oladi"
            ],
            answer: 1,
            basis: "«Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun 18-modda: Maqbul sifatli nooziq-ovqat tovari 10 kun ichida (foydalanilmagan va cheki saqlangan bo‘lsa) almashtirilishi mumkin."
        },
        {
            id: "case-3",
            category: "Konstitutsiyaviy huquq",
            title: "Sud qarorisiz tintuv",
            facts: "Tergovchi gumonlanuvchining uyiga kelib, «tezkor vaziyat» degan bahona bilan sud qarorisiz uy ichini tintuv qilishni boshladi. Uy egasi bunga e’tiroz bildirdi.",
            question: "Tergovchining harakati qonuniymi?",
            options: [
                "Ha, tergovchi istagan paytda tintuv o‘tkaza oladi",
                "Ha, agar mahalla raisi guvoh bo‘lsa yetarli",
                "Yo‘q: uy-joyda tintuv faqat qonunga muvofiq va sud qaroriga asosan o‘tkaziladi",
                "Ha, faqat kunduz kuni ruxsat etiladi"
            ],
            answer: 2,
            basis: "O‘zR Konstitutsiyasi 31-modda: Uy-joy daxlsizdir. Uy-joyda tintuv o‘tkazishga faqat qonunga muvofiq va sudning qaroriga asosan yo‘l qo‘yiladi."
        },
        {
            id: "case-4",
            category: "Fuqarolik huquqi",
            title: "Qo‘lda yozilgan tilxat",
            facts: "Fuqaro B. tanishiga 15 mln so‘m qarz berdi va notariusga bormasdan oddiy oq qog‘ozga tilxat yozdirib oldi. Qarzdor «notarius tasdiqlamagan, bu qog‘oz o‘tmaydi» deb pulni bermayapti.",
            question: "Sud tilxatni dalil sifatida qabul qiladimi?",
            options: [
                "Yo‘q, notarius tasdiqlamagan tilxat haqiqiy emas",
                "Ha: oddiy yozma shakldagi tilxat qarz shartnomasi tuzilganini tasdiqlaydi",
                "Faqat bank o‘tkazmasi bo‘lsagina qabul qilinadi",
                "Tilxat faqat 1 mln so‘mgacha amal qiladi"
            ],
            answer: 1,
            basis: "O‘zR Fuqarolik kodeksi 733-modda: Qarz oluvchining tilxati qarz shartnomasi tuzilganligini va uning shartlarini tasdiqlovchi yozma dalil hisoblanadi."
        },
        {
            id: "case-5",
            category: "Ma’muriy huquq",
            title: "YPX kamerasi jarimasi muddati",
            facts: "Haydovchiga kamera orqali noto‘g‘ri jarima qarori keldi. Haydovchi qaror nusxasini olgan kundan 7 kun o‘tib sudga/organlarga shikoyat berdi. Xodim «3 kun o‘tib ketgan» deb qabul qilmoqchi emas.",
            question: "Shikoyat berish muddati o‘tganmi?",
            options: [
                "Ha, shikoyat muddati 3 kun",
                "Yo‘q: qaror nusxasi olingan kundan boshlab 10 kun ichida shikoyat berish mumkin",
                "Ha, kamera jarimalariga shikoyat qilib bo‘lmaydi",
                "Shikoyat muddati 24 soat"
            ],
            answer: 1,
            basis: "O‘zR Ma’muriy javobgarlik to‘g‘risidagi kodeks (MJtK) 315-modda: Qaror ustidan uning nusxasi olingan kundan e’tiboran 10 kun ichida shikoyat berilishi mumkin."
        },
        {
            id: "case-6",
            category: "Mehnat huquqi",
            title: "15 yoshli o‘smirni ishga olish",
            facts: "15 yoshli maktab o‘quvchisi yozgi ta’tilda ota-onasining yozma roziligi bilan o‘qishdan bo‘sh vaqtda yengil (kuryerlik/kitob do‘koni) ishiga kirmoqchi.",
            question: "Qonun bunga ruxsat beradimi?",
            options: [
                "Yo‘q, 18 yoshgacha ishlash qat’iyan taqiqlanadi",
                "Ha: ota-onasidan birining yozma roziligi bilan yengil ishlarga 15 yoshdan ruxsat etiladi",
                "Ha, hatto 12 yoshdan ham roziliksiz mumkin",
                "Faqat tungi smenada ishlash mumkin"
            ],
            answer: 1,
            basis: "O‘zR Mehnat kodeksi 118-modda: Umumiy yosh 16 yosh, biroq ota-onadan birining yozma roziligi bilan sog‘lig‘iga zarar yetkazmaydigan yengil ishlarga 15 yoshdan yo‘l qo‘yiladi."
        },
        {
            id: "case-7",
            category: "Konstitutsiyaviy huquq",
            title: "Qonundagi noaniqlik kimga ishlaydi?",
            facts: "Soliq to‘lovchi va soliq organi o‘rtasidagi nizoda qonun hujjatining bir bandi ikki xil talqin qilinmoqda. Soliq organi talqinni davlat byudjeti foydasiga hal qilmoqchi.",
            question: "Konstitutsiyaga ko‘ra noaniqlik kimning foydasiga hal qilinadi?",
            options: [
                "Har doim davlat organi foydasiga",
                "Inson (fuqaro/tadbirkor) foydasiga",
                "Katta soliq to‘lagan tomon foydasiga",
                "Qonun bekor qilinadi"
            ],
            answer: 1,
            basis: "O‘zR Konstitutsiyasi 20-modda: Inson bilan davlat organlarining o‘zaro munosabatlarida yuzaga keladigan qonunchilikdagi barcha ziddiyatlar va noaniqliklar inson foydasiga talqin etiladi."
        }
    ];

    const BLITZ_DATA = [
        { text: "O‘zbekistonda o‘lim jazosi taqiqlangan (Konstitutsiya 25-modda).", isTrue: true, note: "To‘g‘ri! Konstitutsiyaning 25-moddasiga ko‘ra O‘zbekistonda o‘lim jazosi taqiqlanadi." },
        { text: "YPX xodimi to‘xtatganda haydovchi avtomobildan tushishga majbur.", isTrue: false, note: "Noto‘g‘ri! Haydovchi mashinadan tushmasdan muloqot qilish huquqiga ega (ayrim maxsus holatlardan tashqari)." },
        { text: "Ma’muriy javobgarlikka tortish umumiy qoida bo‘yicha 16 yoshdan boshlanadi.", isTrue: true, note: "To‘g‘ri! MJtK 13-moddasiga ko‘ra 16 yoshga to‘lgan shaxslar ma’muriy javobgarlikka tortiladi." },
        { text: "Shaxs tergov xulosasi tuzilgan zahoti aybdor deb topiladi.", isTrue: false, note: "Noto‘g‘ri! Aybsizlik prezumpsiyasi (Konstitutsiya 28-modda): faqat sudning qonuniy kuchga kirgan hukmi bilan aybdor deb topiladi." },
        { text: "Xodim uchun haftalik normal ish vaqti 40 soatdan oshmasligi kerak.", isTrue: true, note: "To‘g‘ri! Mehnat kodeksi 181-moddasiga ko‘ra normal ish vaqti haftasiga 40 soatdan ortiq bo‘lishi mumkin emas." },
        { text: "Notarius tasdiqlamagan oddiy tilxat sudda umuman kuchga ega emas.", isTrue: false, note: "Noto‘g‘ri! Fuqarolik kodeksi 733-moddasiga ko‘ra oddiy tilxat ham yozma dalil hisoblanadi." },
        { text: "Har kim o‘ziga va yaqin qarindoshlariga qarshi guvohlik bermaslik huquqiga ega.", isTrue: true, note: "To‘g‘ri! O‘zR Konstitutsiyasi 28-moddasi bu huquqni kafolatlaydi." },
        { text: "O‘zbekiston Respublikasi 1992-yil 2-martda BMTga a’zo bo‘lgan.", isTrue: true, note: "To‘g‘ri! 1992-yil 2-mart kuni O‘zbekiston BMTga teng huquqli a’zo bo‘lgan." },
        { text: "Yangi tahrirdagi Konstitutsiya 2022-yil 8-dekabrda qabul qilingan.", isTrue: false, note: "Noto‘g‘ri! Yangi tahrirdagi Konstitutsiya 2023-yil 30-aprelda umumxalq referendumida qabul qilingan." },
        { text: "Davlat hokimiyatining birdan-bir manbai — xalqdir (7-modda).", isTrue: true, note: "To‘g‘ri! Konstitutsiyaning 7-moddasi shunday belgilaydi." },
        { text: "Nikoh yoshi erkaklar va ayollar uchun 17 yosh etib belgilangan.", isTrue: false, note: "Noto‘g‘ri! Oila kodeksi 15-moddasiga ko‘ra nikoh yoshi erkaklar va ayollar uchun 18 yosh." },
        { text: "Majburiy mehnatga faqat sud qarori yoki qonunda belgilangan alohida hollardagina yo‘l qo‘yiladi.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 42-modda: majburiy mehnat taqiqlanadi (sud hukmi va favqulodda holatlar bundan mustasno)." },
        { text: "Iste’molchi cheksiz ham nuqsonli tovarni qaytarishga umuman haqli emas.", isTrue: false, note: "Noto‘g‘ri! Chek yo‘qolgan taqdirda ham guvohlar yoki boshqa dalillar bilan xaridni isbotlash mumkin." },
        { text: "Konstitutsiya mamlakatning butun hududida oliy yuridik kuchga ega.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 15-moddasi oliy yuridik kuchni belgilaydi." }
    ];

    const MATCH_SETS = [
        [
            { id: "m1", left: "Konstitutsiya 7-modda", right: "Xalq — davlat hokimiyatining birdan-bir manbai" },
            { id: "m2", left: "Konstitutsiya 28-modda", right: "Aybsizlik prezumpsiyasi (sud hukmisiz aybsiz)" },
            { id: "m3", left: "Konstitutsiya 31-modda", right: "Uy-joy daxlsizligi va tintuvga sud qarori" },
            { id: "m4", left: "Mehnat kodeksi 181-modda", right: "Haftalik normal ish vaqti — 40 soatgacha" },
            { id: "m5", left: "MJtK 13-modda", right: "Ma’muriy javobgarlik yoshi — 16 yoshdan" }
        ],
        [
            { id: "m6", left: "Konstitutsiya 20-modda", right: "Qonundagi noaniqliklar inson foydasiga" },
            { id: "m7", left: "Konstitutsiya 25-modda", right: "Yashash huquqi va o‘lim jazosining taqiqlanishi" },
            { id: "m8", left: "Konstitutsiya 42-modda", right: "Munosib mehnat va majburiy mehnat taqiqi" },
            { id: "m9", left: "Oila kodeksi 15-modda", right: "Nikoh yoshi — 18 yosh" },
            { id: "m10", left: "Fuqarolik kodeksi 733-m.", right: "Tilxat qarz shartnomasining yozma dalili" }
        ],
        [
            { id: "m11", left: "Suverenitet", right: "Davlatning ichki va tashqi mustaqilligi" },
            { id: "m12", left: "Referendum", right: "Muhim masalalar bo‘yicha umumxalq ovoz berishi" },
            { id: "m13", left: "Pretenziya", right: "Sudgacha yuboriladigan rasmiy yozma talabnoma" },
            { id: "m14", left: "Aliment", right: "Voyaga yetmagan farzand ta’minoti uchun to‘lov" },
            { id: "m15", left: "Apellyatsiya", right: "Sud qarori ustidan yuqori sudga shikoyat" }
        ]
    ];

    const DETECTIVE_DATA = [
        {
            id: "det-1",
            title: "Mehnat shartnomasi loyihasidan parcha",
            instruction: "Qonunga ZID (noqonuniy) bandni topib bosing:",
            clauses: [
                { text: "1. Xodim dasturchi lavozimiga 16 yoshdan katta fuqaro sifatida qabul qilinadi.", isIllegal: false },
                { text: "2. Xodimning normal ish vaqti haftasiga 40 soatni tashkil etadi.", isIllegal: false },
                { text: "3. Xodim kasal bo‘lib qolsa yoki kechiksa, pasporti olib qo‘yiladi va 1 yil tekin ishlaydi.", isIllegal: true },
                { text: "4. Ish haqi har oyda kamida ikki marta to‘lab boriladi.", isIllegal: false }
            ],
            explanation: "3-band qonunga zid! Pasportni olib qo‘yish (MJtK 223-modda) va majburiy/tekin mehnat (Konstitutsiya 42-modda) qat’iyan taqiqlanadi."
        },
        {
            id: "det-2",
            title: "Ijara shartnomasidan parcha",
            instruction: "Qonunga ZID bandni topib bosing:",
            clauses: [
                { text: "1. Ijaraga oluvchi oylik to‘lovni har oyning 5-sanasigacha to‘laydi.", isIllegal: false },
                { text: "2. Uy egasi istagan vaqtda ogohlantirishsiz va sud qarorisiz ijarachining narsalarini ko‘chaga uloqtirib chiqarib yuborishga haqli.", isIllegal: true },
                { text: "3. Kommunal to‘lovlar hisoblagich ko‘rsatkichiga qarab to‘lanadi.", isIllegal: false },
                { text: "4. Shartnoma muddati 1 yil etib belgilanadi.", isIllegal: false }
            ],
            explanation: "2-band noqonuniy! O‘zboshimchalik bilan uy-joydan chiqarish mumkin emas — nizolar sud tartibida hal qilinadi (Uy-joy kodeksi va Konstitutsiya 31-modda)."
        },
        {
            id: "det-3",
            title: "Do‘kon ichki qoidalaridan parcha",
            instruction: "Iste’molchi huquqini buzadigan bandni toping:",
            clauses: [
                { text: "1. Do‘kon har kuni soat 09:00 dan 21:00 gacha ishlaydi.", isIllegal: false },
                { text: "2. Barcha tovarlar narxi so‘mda aniq ko‘rsatilgan.", isIllegal: false },
                { text: "3. Sotib olingan nuqsonli texnika ham hech qanday holatda qaytarilmaydi va almashtirilmaydi.", isIllegal: true },
                { text: "4. Naqd va bank kartasi orqali to‘lovlar qabul qilinadi.", isIllegal: false }
            ],
            explanation: "3-band noqonuniy! «Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun 13-moddasiga ko‘ra nuqsonli tovar almashtirilishi, ta’mirlanishi yoki puli qaytarilishi shart."
        },
        {
            id: "det-4",
            title: "Kredit shartnomasi eslatmasi",
            instruction: "Qonunga ZID bandni topib bosing:",
            clauses: [
                { text: "1. Qarz oluvchi pasport nusxasini taqdim etadi.", isIllegal: false },
                { text: "2. To‘lov kechiksa, bank qarzdorning barcha qarindoshlaridan majburan pul undiradi, hatto ular kafil bo‘lmasa ham.", isIllegal: true },
                { text: "3. Kredit muddatidan oldin so‘ndirilishi mumkin.", isIllegal: false },
                { text: "4. Foiz stavkasi shartnomada aniq ko‘rsatiladi.", isIllegal: false }
            ],
            explanation: "2-band qonunga zid! Kafil bo‘lmagan qarindoshlar boshqa shaxsning krediti uchun javobgar emas (Fuqarolik kodeksi)."
        }
    ];

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getStats() {
        try {
            const raw = localStorage.getItem(STATS_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            return {
                xp: Number(parsed.xp) || 0,
                gamesPlayed: Number(parsed.gamesPlayed) || 0,
                bestStreak: Number(parsed.bestStreak) || 0,
                casesSolved: Number(parsed.casesSolved) || 0
            };
        } catch {
            return { xp: 0, gamesPlayed: 0, bestStreak: 0, casesSolved: 0 };
        }
    }

    function saveStats(st) {
        try {
            localStorage.setItem(STATS_KEY, JSON.stringify(st));
        } catch {}
    }

    function getRank(xp) {
        let current = RANKS[0];
        for (const r of RANKS) {
            if (xp >= r.min) current = r;
        }
        return current;
    }

    function addXP(amount, extra = {}) {
        const st = getStats();
        st.xp += Math.max(0, Number(amount) || 0);
        if (extra.gameCompleted) st.gamesPlayed += 1;
        if (extra.caseSolved) st.casesSolved += 1;
        if (extra.streak && extra.streak > st.bestStreak) st.bestStreak = extra.streak;
        saveStats(st);
        return st;
    }

    let activeTimer = null;
    function stopAllTimers() {
        if (activeTimer) {
            clearInterval(activeTimer);
            activeTimer = null;
        }
    }

    function getModal() {
        return document.getElementById("lexpro-quiz-modal");
    }

    function renderModeHeader(activeMode) {
        const st = getStats();
        const rank = getRank(st.xp);
        return `
            <div class="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div class="flex items-center gap-2">
                    <span class="text-xl">${rank.icon}</span>
                    <div>
                        <div class="text-xs font-extrabold ${rank.color}">${rank.title} • ${st.xp} XP</div>
                        <div class="text-[11px] text-slate-400">O‘yinlar: ${st.gamesPlayed} | Kazuslar: ${st.casesSolved}</div>
                    </div>
                </div>
                <button onclick="closeQuizModal()" class="w-8 h-8 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 font-bold text-xs">✕</button>
            </div>
            <div class="grid grid-cols-2 gap-2 bg-slate-950/70 p-1 rounded-2xl border border-slate-800">
                <button type="button" onclick="LegalGames.switchToQuiz()" class="py-2 rounded-xl text-xs font-extrabold transition ${activeMode === "quiz" ? "bg-emerald-500 text-slate-950 shadow" : "text-slate-300 hover:text-white"}">📝 Klassik Test</button>
                <button type="button" onclick="LegalGames.renderHub()" class="py-2 rounded-xl text-xs font-extrabold transition ${activeMode === "games" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-300 hover:text-white"}">🎮 Huquqiy O‘yinlar</button>
            </div>
        `;
    }

    function renderHub() {
        stopAllTimers();
        if (typeof clearQuizTimers === "function") clearQuizTimers();
        const modal = getModal();
        if (!modal) return;

        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-amber-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto">
                ${renderModeHeader("games")}
                <div>
                    <h2 class="text-base font-extrabold text-amber-300">🎮 Interaktiv Huquqiy O‘yinlar</h2>
                    <p class="text-xs text-slate-400">O‘ynab o‘rganing, XP yig‘ing va «Oliy Sudya» unvoniga erishing!</p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button type="button" onclick="LegalGames.startJudgeGame()" class="text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 transition space-y-1.5">
                        <div class="text-2xl">⚖️</div>
                        <div class="font-extrabold text-sm text-white">Sudya Bo‘l!</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Hayotiy nizolarni o‘qing va qonuniy hukm chiqaring (+25 XP).</p>
                    </button>

                    <button type="button" onclick="LegalGames.startBlitzGame()" class="text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-emerald-400 transition space-y-1.5">
                        <div class="text-2xl">⚡</div>
                        <div class="font-extrabold text-sm text-white">60s Huquqiy Blits</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Qonuniy yoki noqonuniy? 3 ta yurak bilan tezkor sinov!</p>
                    </button>

                    <button type="button" onclick="LegalGames.startMatchGame()" class="text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-sky-400 transition space-y-1.5">
                        <div class="text-2xl">🧩</div>
                        <div class="font-extrabold text-sm text-white">Modda va Ma’no</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Moddalar va yuridik atamalarni to‘g‘ri juftlang (+30 XP).</p>
                    </button>

                    <button type="button" onclick="LegalGames.startDetectiveGame()" class="text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-rose-400 transition space-y-1.5">
                        <div class="text-2xl">🔍</div>
                        <div class="font-extrabold text-sm text-white">Qonun Detektivi</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Shartnoma va hujjatdagi noqonuniy bandni toping (+25 XP).</p>
                    </button>
                </div>
            </div>
        `;
    }

    // ==================== 1. SUDYA BO'L! ====================
    let judgeState = { list: [], idx: 0, score: 0, answered: false };

    function startJudgeGame() {
        stopAllTimers();
        judgeState = {
            list: [...CASES_DATA].sort(() => Math.random() - 0.5).slice(0, 5),
            idx: 0,
            score: 0,
            answered: false
        };
        renderJudgeCase();
    }

    function renderJudgeCase() {
        const modal = getModal();
        const item = judgeState.list[judgeState.idx];
        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-amber-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← O‘yinlar</button>
                    <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300">⚖️ Kazus ${judgeState.idx + 1} / ${judgeState.list.length}</span>
                    <button onclick="closeQuizModal()" class="text-slate-400 hover:text-white">✕</button>
                </div>

                <div class="p-4 rounded-2xl bg-slate-800/70 border border-slate-700 space-y-2">
                    <span class="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">${esc(item.category)}</span>
                    <h3 class="font-extrabold text-sm text-white">${esc(item.title)}</h3>
                    <p class="text-xs text-slate-300 leading-relaxed">${esc(item.facts)}</p>
                </div>

                <div class="text-xs font-extrabold text-emerald-300">${esc(item.question)}</div>

                <div class="space-y-2">
                    ${item.options.map((opt, i) => `
                        <button id="judge-opt-${i}" onclick="LegalGames.answerJudge(${i})" class="w-full text-left p-3 rounded-2xl bg-slate-800 hover:bg-amber-500/15 border border-slate-700 hover:border-amber-400 text-xs transition flex items-center gap-2.5">
                            <span class="w-6 h-6 rounded-lg bg-slate-700 flex items-center justify-center font-bold text-amber-300 shrink-0">${String.fromCharCode(65 + i)}</span>
                            <span>${esc(opt)}</span>
                        </button>
                    `).join("")}
                </div>

                <div id="judge-feedback" class="hidden p-3.5 rounded-2xl text-xs space-y-2"></div>
            </div>
        `;
    }

    function answerJudge(optIdx) {
        if (judgeState.answered) return;
        judgeState.answered = true;
        const item = judgeState.list[judgeState.idx];
        const ok = optIdx === item.answer;
        if (ok) {
            judgeState.score++;
            addXP(25, { caseSolved: true });
        }

        item.options.forEach((_, i) => {
            const btn = document.getElementById(`judge-opt-${i}`);
            if (!btn) return;
            btn.disabled = true;
            if (i === item.answer) {
                btn.className = "w-full text-left p-3 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 text-xs text-emerald-100 flex items-center gap-2.5";
            } else if (i === optIdx && !ok) {
                btn.className = "w-full text-left p-3 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-xs text-rose-100 flex items-center gap-2.5";
            } else {
                btn.classList.add("opacity-50");
            }
        });

        const fb = document.getElementById("judge-feedback");
        fb.className = `p-3.5 rounded-2xl text-xs space-y-2 border ${ok ? "bg-emerald-500/10 border-emerald-500/40" : "bg-rose-500/10 border-rose-500/40"}`;
        fb.innerHTML = `
            <div class="font-extrabold ${ok ? "text-emerald-400" : "text-rose-400"}">${ok ? "✅ To‘g‘ri hukm! (+25 XP)" : "❌ Noto‘g‘ri qaror"}</div>
            <div class="text-slate-200 leading-relaxed">📖 ${esc(item.basis)}</div>
            <button onclick="LegalGames.nextJudge()" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
                ${judgeState.idx + 1 < judgeState.list.length ? "Keyingi kazus →" : "Natijani ko‘rish 🏆"}
            </button>
        `;
    }

    function nextJudge() {
        judgeState.answered = false;
        if (judgeState.idx + 1 < judgeState.list.length) {
            judgeState.idx++;
            renderJudgeCase();
        } else {
            addXP(0, { gameCompleted: true });
            renderGameEnd("⚖️ Sudya Bo‘l! Yakunlandi", `${judgeState.score} / ${judgeState.list.length} ta kazusda to‘g‘ri hukm chiqardingiz!`, judgeState.score * 25, "LegalGames.startJudgeGame()");
        }
    }

    // ==================== 2. 60s BLITS ====================
    let blitzState = { list: [], idx: 0, lives: 3, score: 0, streak: 0, xpEarned: 0, sec: 60, locked: false };

    function startBlitzGame() {
        stopAllTimers();
        blitzState = {
            list: [...BLITZ_DATA].sort(() => Math.random() - 0.5),
            idx: 0,
            lives: 3,
            score: 0,
            streak: 0,
            xpEarned: 0,
            sec: 60,
            locked: false
        };
        activeTimer = setInterval(() => {
            blitzState.sec--;
            const el = document.getElementById("blitz-timer");
            if (el) el.textContent = `${blitzState.sec}s`;
            if (blitzState.sec <= 0) finishBlitz();
        }, 1000);
        renderBlitzCard();
    }

    function renderBlitzCard() {
        if (blitzState.idx >= blitzState.list.length) {
            blitzState.list = [...BLITZ_DATA].sort(() => Math.random() - 0.5);
            blitzState.idx = 0;
        }
        const modal = getModal();
        const item = blitzState.list[blitzState.idx];
        const hearts = "❤️".repeat(blitzState.lives) + "🖤".repeat(Math.max(0, 3 - blitzState.lives));

        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-emerald-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← Chiqish</button>
                    <span>${hearts}</span>
                    <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300">⏱ <span id="blitz-timer">${blitzState.sec}s</span></span>
                </div>

                <div class="flex items-center justify-between text-xs text-slate-400">
                    <span>Ball: <b class="text-emerald-400">${blitzState.score}</b></span>
                    <span>🔥 Combo: <b class="text-amber-300">${blitzState.streak}x</b></span>
                </div>

                <div class="p-5 rounded-2xl bg-slate-800/80 border border-slate-700 min-h-[120px] flex items-center justify-center text-center">
                    <p class="text-sm font-bold leading-relaxed text-white">${esc(item.text)}</p>
                </div>

                <div id="blitz-note" class="hidden p-3 rounded-xl text-xs leading-relaxed"></div>

                <div class="grid grid-cols-2 gap-3">
                    <button onclick="LegalGames.answerBlitz(true)" class="py-3.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500 text-emerald-300 font-extrabold text-sm">✅ Qonuniy / To‘g‘ri</button>
                    <button onclick="LegalGames.answerBlitz(false)" class="py-3.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500 text-rose-300 font-extrabold text-sm">❌ Noqonuniy / Xato</button>
                </div>
            </div>
        `;
    }

    function answerBlitz(choice) {
        if (blitzState.locked) return;
        blitzState.locked = true;
        const item = blitzState.list[blitzState.idx];
        const ok = choice === item.isTrue;
        const noteEl = document.getElementById("blitz-note");

        if (ok) {
            blitzState.streak++;
            const gain = 10 + Math.min(15, (blitzState.streak - 1) * 5);
            blitzState.score += 1;
            blitzState.xpEarned += gain;
            addXP(gain, { streak: blitzState.streak });
            noteEl.className = "p-3 rounded-xl text-xs leading-relaxed bg-emerald-500/15 border border-emerald-500/40 text-emerald-200";
            noteEl.textContent = `✅ +${gain} XP! ${item.note}`;
        } else {
            blitzState.streak = 0;
            blitzState.lives--;
            noteEl.className = "p-3 rounded-xl text-xs leading-relaxed bg-rose-500/15 border border-rose-500/40 text-rose-200";
            noteEl.textContent = `❌ ${item.note}`;
        }

        setTimeout(() => {
            blitzState.locked = false;
            if (blitzState.lives <= 0 || blitzState.sec <= 0) {
                finishBlitz();
            } else {
                blitzState.idx++;
                renderBlitzCard();
            }
        }, 1250);
    }

    function finishBlitz() {
        stopAllTimers();
        addXP(0, { gameCompleted: true });
        renderGameEnd("⚡ 60s Huquqiy Blits Yakunlandi", `To‘g‘ri javoblar: ${blitzState.score} ta`, blitzState.xpEarned, "LegalGames.startBlitzGame()");
    }

    // ==================== 3. MODDA VA MA'NO (MATCHING) ====================
    let matchState = { pairs: [], leftOrder: [], rightOrder: [], selLeft: null, matchedIds: new Set(), mistakes: 0, sec: 0 };

    function startMatchGame() {
        stopAllTimers();
        const set = MATCH_SETS[Math.floor(Math.random() * MATCH_SETS.length)];
        matchState = {
            pairs: set,
            leftOrder: [...set].sort(() => Math.random() - 0.5),
            rightOrder: [...set].sort(() => Math.random() - 0.5),
            selLeft: null,
            matchedIds: new Set(),
            mistakes: 0,
            sec: 0
        };
        activeTimer = setInterval(() => {
            matchState.sec++;
            const el = document.getElementById("match-timer");
            if (el) el.textContent = `${matchState.sec}s`;
        }, 1000);
        renderMatchBoard();
    }

    function renderMatchBoard() {
        const modal = getModal();
        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-sky-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← O‘yinlar</button>
                    <span class="text-sky-300">🧩 ${matchState.matchedIds.size} / ${matchState.pairs.length}</span>
                    <span class="px-3 py-1 rounded-full bg-slate-800 text-amber-300">⏱ <span id="match-timer">${matchState.sec}s</span></span>
                </div>
                <p class="text-xs text-slate-400">Chapdan moddani, o‘ngdan uning mazmunini tanlang:</p>

                <div class="grid grid-cols-2 gap-2.5">
                    <div class="space-y-2">
                        ${matchState.leftOrder.map(p => {
                            const done = matchState.matchedIds.has(p.id);
                            const sel = matchState.selLeft === p.id;
                            return `<button onclick="LegalGames.pickMatchLeft('${p.id}')" ${done ? "disabled" : ""} class="w-full p-2.5 rounded-xl text-left text-xs font-bold border transition ${done ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 opacity-60" : sel ? "bg-sky-500/25 border-sky-400 text-white" : "bg-slate-800 border-slate-700 text-slate-200 hover:border-sky-400"}">${esc(p.left)}</button>`;
                        }).join("")}
                    </div>
                    <div class="space-y-2">
                        ${matchState.rightOrder.map(p => {
                            const done = matchState.matchedIds.has(p.id);
                            return `<button onclick="LegalGames.pickMatchRight('${p.id}')" ${done ? "disabled" : ""} class="w-full p-2.5 rounded-xl text-left text-[11px] border transition ${done ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 opacity-60" : "bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-400"}">${esc(p.right)}</button>`;
                        }).join("")}
                    </div>
                </div>
                <div id="match-msg" class="text-xs text-center text-slate-400">Xatolar: ${matchState.mistakes}</div>
            </div>
        `;
    }

    function pickMatchLeft(id) {
        if (matchState.matchedIds.has(id)) return;
        matchState.selLeft = id;
        renderMatchBoard();
    }

    function pickMatchRight(id) {
        if (!matchState.selLeft || matchState.matchedIds.has(id)) return;
        if (matchState.selLeft === id) {
            matchState.matchedIds.add(id);
            matchState.selLeft = null;
            if (matchState.matchedIds.size === matchState.pairs.length) {
                stopAllTimers();
                const xp = Math.max(15, 35 - matchState.mistakes * 5);
                addXP(xp, { gameCompleted: true });
                renderGameEnd("🧩 Barcha juftliklar topildi!", `Vaqt: ${matchState.sec} soniya | Xatolar: ${matchState.mistakes} ta`, xp, "LegalGames.startMatchGame()");
                return;
            }
        } else {
            matchState.mistakes++;
            matchState.selLeft = null;
            renderMatchBoard();
            const msg = document.getElementById("match-msg");
            if (msg) msg.innerHTML = `<span class="text-rose-400 font-bold">❌ Mos kelmadi! Qayta urinib ko‘ring. (Xatolar: ${matchState.mistakes})</span>`;
            return;
        }
        renderMatchBoard();
    }

    // ==================== 4. QONUN DETEKTIVI ====================
    let detState = { list: [], idx: 0, score: 0, answered: false };

    function startDetectiveGame() {
        stopAllTimers();
        detState = {
            list: [...DETECTIVE_DATA].sort(() => Math.random() - 0.5),
            idx: 0,
            score: 0,
            answered: false
        };
        renderDetectiveCard();
    }

    function renderDetectiveCard() {
        const modal = getModal();
        const item = detState.list[detState.idx];
        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-rose-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← O‘yinlar</button>
                    <span class="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300">🔍 Hujjat ${detState.idx + 1} / ${detState.list.length}</span>
                    <button onclick="closeQuizModal()" class="text-slate-400 hover:text-white">✕</button>
                </div>

                <div>
                    <h3 class="font-extrabold text-sm text-white">${esc(item.title)}</h3>
                    <p class="text-xs text-amber-300 font-semibold">${esc(item.instruction)}</p>
                </div>

                <div class="space-y-2">
                    ${item.clauses.map((c, i) => `
                        <button id="det-cl-${i}" onclick="LegalGames.answerDetective(${i})" class="w-full text-left p-3.5 rounded-2xl bg-slate-800 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-400 text-xs leading-relaxed transition">${esc(c.text)}</button>
                    `).join("")}
                </div>

                <div id="det-feedback" class="hidden p-3.5 rounded-2xl text-xs space-y-2"></div>
            </div>
        `;
    }

    function answerDetective(idx) {
        if (detState.answered) return;
        detState.answered = true;
        const item = detState.list[detState.idx];
        const ok = item.clauses[idx].isIllegal;
        if (ok) {
            detState.score++;
            addXP(25);
        }

        item.clauses.forEach((c, i) => {
            const btn = document.getElementById(`det-cl-${i}`);
            if (!btn) return;
            btn.disabled = true;
            if (c.isIllegal) {
                btn.className = "w-full text-left p-3.5 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 text-xs text-emerald-100 leading-relaxed";
            } else if (i === idx && !ok) {
                btn.className = "w-full text-left p-3.5 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-xs text-rose-100 leading-relaxed";
            } else {
                btn.classList.add("opacity-50");
            }
        });

        const fb = document.getElementById("det-feedback");
        fb.className = `p-3.5 rounded-2xl text-xs space-y-2 border ${ok ? "bg-emerald-500/10 border-emerald-500/40" : "bg-rose-500/10 border-rose-500/40"}`;
        fb.innerHTML = `
            <div class="font-extrabold ${ok ? "text-emerald-400" : "text-rose-400"}">${ok ? "✅ Qonunbuzarlik topildi! (+25 XP)" : "❌ Bu band qonuniy edi"}</div>
            <div class="text-slate-200 leading-relaxed">📖 ${esc(item.explanation)}</div>
            <button onclick="LegalGames.nextDetective()" class="w-full py-2.5 rounded-xl bg-rose-500 text-white font-extrabold text-xs">
                ${detState.idx + 1 < detState.list.length ? "Keyingi hujjat →" : "Natijani ko‘rish 🏆"}
            </button>
        `;
    }

    function nextDetective() {
        detState.answered = false;
        if (detState.idx + 1 < detState.list.length) {
            detState.idx++;
            renderDetectiveCard();
        } else {
            addXP(0, { gameCompleted: true });
            renderGameEnd("🔍 Qonun Detektivi Yakunlandi", `${detState.score} / ${detState.list.length} ta hujjatdagi xatoni topdingiz!`, detState.score * 25, "LegalGames.startDetectiveGame()");
        }
    }

    // ==================== YAKUNIY EKRAN ====================
    function renderGameEnd(title, subtitle, xpEarned, replayFn) {
        stopAllTimers();
        const modal = getModal();
        const st = getStats();
        const rank = getRank(st.xp);
        modal.innerHTML = `
            <div class="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-500/40 p-6 text-slate-100 shadow-2xl text-center space-y-4 my-auto">
                <div class="text-4xl">${rank.icon}</div>
                <h3 class="text-lg font-extrabold text-white">${esc(title)}</h3>
                <p class="text-xs text-slate-300">${esc(subtitle)}</p>
                <div class="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div class="text-2xl font-black text-amber-400">+${xpEarned} XP</div>
                    <div class="text-xs text-slate-300">Jami: <b>${st.xp} XP</b> • Unvon: <b class="${rank.color}">${rank.title}</b></div>
                </div>
                <div class="flex gap-2">
                    <button onclick="${replayFn}" class="flex-1 py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-xs">🔄 Yana o‘ynash</button>
                    <button onclick="LegalGames.renderHub()" class="flex-1 py-3 rounded-2xl bg-slate-800 text-slate-200 font-bold text-xs">🎮 O‘yinlar</button>
                </div>
            </div>
        `;
    }

    function switchToQuiz() {
        stopAllTimers();
        const modal = getModal();
        if (modal && typeof renderQuizSetup === "function") {
            renderQuizSetup(modal);
        }
    }

    window.LegalGames = {
        renderModeHeader,
        renderHub,
        switchToQuiz,
        stopAllTimers,
        addXP,
        getStats,
        startJudgeGame,
        answerJudge,
        nextJudge,
        startBlitzGame,
        answerBlitz,
        startMatchGame,
        pickMatchLeft,
        pickMatchRight,
        startDetectiveGame,
        answerDetective,
        nextDetective
    };
})();
