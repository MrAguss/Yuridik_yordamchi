(function () {
    "use strict";

    // Sof JavaScript SHA-256 (HTTP/HTTPS farqisiz 100% ishlaydi)
    function sha256(ascii) {
        function rightRotate(value, amount) {
            return (value >>> amount) | (value << (32 - amount));
        }
        const mathPow = Math.pow;
        const maxWord = mathPow(2, 32);
        let result = "";
        const words = [];
        const asciiBitLength = ascii.length * 8;
        const hash = [];
        const k = [];
        let primeCounter = 0;
        const isComposite = {};

        for (let candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
                hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
                k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
            }
        }

        ascii += "\x80";
        while ((ascii.length % 64) - 56) ascii += "\x00";
        for (let i = 0; i < ascii.length; i++) {
            const j = ascii.charCodeAt(i);
            words[i >> 2] |= j << (((3 - i) % 4) * 8);
        }
        words[words.length] = (asciiBitLength / maxWord) | 0;
        words[words.length] = asciiBitLength;

        for (let j = 0; j < words.length;) {
            const w = words.slice(j, (j += 16));
            const oldHash = hash.slice(0);
            for (let i = 0; i < 64; i++) {
                const w15 = w[i - 15], w2 = w[i - 2];
                const a = hash[0], e = hash[4];
                const temp1 = hash[7] +
                    (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
                    ((e & hash[5]) ^ (~e & hash[6])) +
                    k[i] +
                    (w[i] = i < 16 ? w[i] : (
                        w[i - 16] +
                        (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                        w[i - 7] +
                        (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                    ) | 0);
                const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
                    ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
                hash.unshift((temp1 + temp2) | 0);
                hash.pop();
                hash[4] = (hash[4] + temp1) | 0;
            }
            for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
        }
        for (let i = 0; i < 8; i++) {
            for (let j = 3; j + 1; j--) {
                const b = (hash[i] >> (j * 8)) & 255;
                result += (b < 16 ? "0" : "") + b.toString(16);
            }
        }
        return result;
    }

    function hashStr(str) {
        return sha256(unescape(encodeURIComponent(str)));
    }

    const OWNER_HASHES = new Set([
        "7e1fb84d33d819fe6c0765cdbac454982ede97519fe4b5a486833640b1447e9a",
        "7cf8a9c388538665f28367f6b24c10610b5a436c9729e8e307ed8356b857d335"
    ]);
    const SECRET_CODE_HASH = "c849f3de71f860e8d53606a921750d939a6a5495c68ef6fc01f4edd6fa40fac7";

    const KEYS = {
        SESSION_UNLOCKED: "lexpro_admin_session_ok",
        ADMIN_TOKEN: "lexpro_admin_token",
        DISMISSED_ONCE: "lexpro_admin_prompt_dismissed",
        RESOURCES: "lexpro_admin_resources_v1",
        QUIZZES: "lexpro_admin_quizzes_v1",
        AI_CFG: "lexpro_admin_ai_config_v1"
    };

    function escAdm(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getAdminToken() {
        const stored = localStorage.getItem(KEYS.ADMIN_TOKEN);
        if (stored) return stored;
        return isAdminUnlocked() ? SECRET_CODE_HASH : "";
    }

    const DEFAULT_PROMPT = `Sen LexPro («Yurist Yordamchi») — O‘zbekiston Respublikasi qonunchiligiga asoslangan rasmiy AI Yuridik Maslahatchisan.
QAT'IY QOIDA: Faqat O‘zbekiston Respublikasi Konstitutsiyasi, kodekslari, lex.uz, advice.uz va 8–11-sinf «Davlat va huquq asoslari» darsliklariga tayan.
Javobni ikki qismda ber:
1. Huquqiy asos (Konstitutsiya va tegishli kodeksning aniq moddasi).
2. Sodda xalq tilida tushuntirish va amaliy tavsiya.`;

    function cleanWord(str) {
        return String(str || "")
            .toLowerCase()
            .replace(/[‘’`´ʻʼ']/g, "")
            .replace(/\b(viloyati|viloyat|tumani|tuman|shahri|shahar)\b/g, "")
            .replace(/\s+/g, " ")
            .trim();
    }

    function cleanDate(str) {
        const s = String(str || "").trim();
        const m = s.match(/^(\d{4})[-\/\.](\d{2})[-\/\.](\d{2})$/);
        if (m) return `${m[3]}.${m[2]}.${m[1]}`;
        return s.replace(/[\/\-]/g, ".");
    }

    function cleanPhone(str) {
        return String(str || "").replace(/\D/g, "").slice(-9);
    }

    function verifyOwnerTuple(fio, dob, phone, region, district) {
        const canonical = [
            cleanWord(fio),
            cleanDate(dob),
            cleanPhone(phone),
            cleanWord(region),
            cleanWord(district)
        ].join("|");
        return OWNER_HASHES.has(hashStr(canonical));
    }

    function verifySecretCode(code) {
        return hashStr(String(code || "").trim()) === SECRET_CODE_HASH;
    }

    function detectOwnerEverywhere() {
        for (const store of [localStorage, sessionStorage]) {
            for (let i = 0; i < store.length; i++) {
                try {
                    const raw = store.getItem(store.key(i));
                    if (!raw || raw[0] !== "{") continue;
                    const obj = JSON.parse(raw);
                    if (!obj || typeof obj !== "object") continue;

                    const fio = obj.fullName || [
                        obj.lastName || obj.surname || obj.familiya || obj.lName,
                        obj.firstName || obj.name || obj.ism || obj.fName,
                        obj.middleName || obj.patronymic || obj.sharif || obj.mName
                    ].filter(Boolean).join(" ");

                    const dob = obj.birthDate || obj.dob || obj.birthday || obj.birth || obj.date || "";
                    const phone = obj.phone || obj.tel || obj.phoneNumber || obj.mobile || "";
                    const region = obj.region || obj.viloyat || obj.oblast || "";
                    const district = obj.district || obj.tuman || obj.city || obj.rayon || "";

                    if (fio && dob && verifyOwnerTuple(fio, dob, phone, region, district)) {
                        return true;
                    }
                } catch {}
            }
        }

        const fields = Array.from(document.querySelectorAll("input, select"))
            .filter(el => el.offsetParent !== null && el.type !== "password" && el.type !== "file");

        if (fields.length >= 5) {
            const texts = fields.filter(el => el.tagName === "INPUT" && el.type !== "date");
            const selects = fields.filter(el => el.tagName === "SELECT");
            const dateEl = fields.find(el => el.type === "date" || /\d{2}[\.\-\/]\d{2}[\.\-\/]\d{4}|\d{4}-\d{2}-\d{2}/.test(el.value));

            if (texts.length >= 4 && dateEl) {
                const fio = `${texts[0].value} ${texts[1].value} ${texts[2].value}`;
                const phone = texts[3].value;
                const region = selects[0]?.value || "";
                const district = selects[1]?.value || texts[4]?.value || "";
                const dob = dateEl.value;

                if (verifyOwnerTuple(fio, dob, phone, region, district)) {
                    return true;
                }
            }
        }
        return false;
    }

    function isAdminUnlocked() {
        return localStorage.getItem(KEYS.SESSION_UNLOCKED) === "1" || sessionStorage.getItem(KEYS.SESSION_UNLOCKED) === "1";
    }

    function promptSecretCodeModal(forceOpen = false) {
        if (isAdminUnlocked()) {
            localStorage.setItem(KEYS.SESSION_UNLOCKED, "1");
            enableAdminWorkspace();
            return;
        }
        if (!forceOpen && sessionStorage.getItem(KEYS.DISMISSED_ONCE) === "1") return;
        if (document.getElementById("lexpro-secret-gate-modal")) return;

        const modal = document.createElement("div");
        modal.id = "lexpro-secret-gate-modal";
        modal.className = "fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4";
        modal.innerHTML = `
            <div class="w-full max-w-sm rounded-3xl bg-[#0F172A] border border-emerald-500/40 p-6 shadow-2xl space-y-4">
                <div class="text-center space-y-1">
                    <div class="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-xl">🛡️</div>
                    <h3 class="text-base font-extrabold text-white">Admin kirish</h3>
                    <p class="text-xs text-slate-400">Admin rejimini ochish uchun maxfiy kodni kiriting</p>
                </div>
                <form id="secret-gate-form" class="space-y-3">
                    <input id="secret-gate-input" type="password" autocomplete="off" placeholder="Maxfiy kod..." required
                        class="w-full px-4 py-3 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none" />
                    <p id="secret-gate-err" class="hidden text-xs text-rose-400 font-semibold text-center">Maxfiy kod noto‘g‘ri!</p>
                    <div class="flex gap-2">
                        <button type="button" id="secret-gate-skip" class="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Oddiy rejim</button>
                        <button type="submit" class="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold">Tasdiqlash</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
        setTimeout(() => document.getElementById("secret-gate-input")?.focus(), 50);

        document.getElementById("secret-gate-skip").onclick = () => {
            sessionStorage.setItem(KEYS.DISMISSED_ONCE, "1");
            modal.remove();
        };

        document.getElementById("secret-gate-form").onsubmit = (e) => {
            e.preventDefault();
            const val = document.getElementById("secret-gate-input").value;
            if (verifySecretCode(val)) {
                localStorage.setItem(KEYS.SESSION_UNLOCKED, "1");
                sessionStorage.setItem(KEYS.SESSION_UNLOCKED, "1");
                localStorage.setItem(KEYS.ADMIN_TOKEN, hashStr(String(val || "").trim()));
                sessionStorage.removeItem(KEYS.DISMISSED_ONCE);
                modal.remove();
                enableAdminWorkspace();
                if (typeof showToast === "function") showToast("Admin rejimi doimiy faollashtirildi ✓", "success");
            } else {
                document.getElementById("secret-gate-err").classList.remove("hidden");
            }
        };
    }

    let editingResourceId = null;

    function getBackendBase() {
        const cfg = getAIConfig();
        return (cfg.apiUrl || "http://127.0.0.1:5000").replace(/\/$/, "");
    }

    function applyAdminResourcesToLaws(adminRes) {
        if (!Array.isArray(adminRes) || typeof LEXPRO_DATA === "undefined" || !Array.isArray(LEXPRO_DATA.laws)) return;
        for (let i = LEXPRO_DATA.laws.length - 1; i >= 0; i--) {
            if (LEXPRO_DATA.laws[i]._fromAdmin) {
                LEXPRO_DATA.laws.splice(i, 1);
            }
        }
        adminRes.filter(r => r.active !== false).forEach(r => {
            LEXPRO_DATA.laws.unshift({
                id: r.id,
                _fromAdmin: true,
                code: r.category || "Konstitutsiya",
                article: r.fileName && r.fileName !== "Admin Baza" ? r.fileName : "Admin Resurs",
                title: r.title,
                official: r.summary || (r.content || "").slice(0, 220),
                simple: r.summary || (r.content || "").slice(0, 220),
                url: r.source_url || "https://lex.uz"
            });
        });
        if (typeof renderLawsList === "function") renderLawsList();
    }

    async function fetchBackendResources() {
        try {
            const res = await fetch(`${getBackendBase()}/api/admin/resources`);
            if (!res.ok) return null;
            const data = await res.json();
            if (data && data.success && Array.isArray(data.resources)) {
                localStorage.setItem(KEYS.RESOURCES, JSON.stringify(data.resources));
                applyAdminResourcesToLaws(data.resources);
                return data.resources;
            }
        } catch {}
        return null;
    }

    function syncAdminDataToApp() {
        try {
            const adminRes = JSON.parse(localStorage.getItem(KEYS.RESOURCES) || "[]");
            applyAdminResourcesToLaws(adminRes);
        } catch {}

        try {
            const adminQuizzes = JSON.parse(localStorage.getItem(KEYS.QUIZZES) || "[]");
            if (Array.isArray(adminQuizzes) && typeof FALLBACK_QUESTIONS !== "undefined" && Array.isArray(FALLBACK_QUESTIONS)) {
                adminQuizzes.forEach(q => {
                    if (!FALLBACK_QUESTIONS.some(x => x.q === q.q)) {
                        FALLBACK_QUESTIONS.unshift({
                            id: q.id,
                            q: q.q,
                            options: q.options,
                            answer: q.answer,
                            explanation: q.explanation
                        });
                    }
                });
            }
        } catch {}
    }

    function enableAdminWorkspace() {
        if (document.getElementById("admin-mode-floating-btn")) return;
        const btn = document.createElement("button");
        btn.id = "admin-mode-floating-btn";
        btn.type = "button";
        btn.setAttribute("aria-label", "Admin Panelni ochish");
        btn.className = "fixed top-20 right-4 md:top-auto md:bottom-24 z-[9000] px-4 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-xs shadow-2xl border border-emerald-300 flex items-center gap-1.5 hover:bg-emerald-400 transition";
        btn.innerHTML = "🛡️ <span>Admin Panel</span>";
        btn.onclick = openAdminDrawer;
        document.body.appendChild(btn);
    }

    function getAIConfig() {
        const defaultUrl = (typeof AIAudioManager !== "undefined" && typeof AIAudioManager.getApiBase === "function")
            ? AIAudioManager.getApiBase()
            : "http://127.0.0.1:5000";
        try {
            const s = JSON.parse(localStorage.getItem(KEYS.AI_CFG) || "{}");
            return {
                apiUrl: s.apiUrl || localStorage.getItem("lexpro_api_url") || defaultUrl,
                systemPrompt: s.systemPrompt || DEFAULT_PROMPT
            };
        } catch {
            return { apiUrl: defaultUrl, systemPrompt: DEFAULT_PROMPT };
        }
    }

    function openAdminDrawer() {
        let drawer = document.getElementById("lexpro-admin-drawer");
        if (drawer) {
            drawer.classList.remove("hidden");
            renderDrawerLists();
            return;
        }

        const cfg = getAIConfig();
        drawer = document.createElement("div");
        drawer.id = "lexpro-admin-drawer";
        drawer.className = "fixed inset-0 z-[9500] bg-slate-950/90 backdrop-blur-md overflow-y-auto p-3 md:p-6";
        drawer.innerHTML = `
            <div class="max-w-3xl mx-auto rounded-3xl bg-[#0B1120] border border-emerald-500/35 p-5 md:p-6 space-y-5 shadow-2xl text-slate-100">
                <div class="flex items-center justify-between border-b border-slate-800 pb-3.5">
                    <div class="flex items-center gap-2.5">
                        <span class="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 font-black flex items-center justify-center">🛡️</span>
                        <div>
                            <h2 class="text-base font-extrabold text-white">Yuridik Yordamchi Admin Boshqaruvi</h2>
                            <p class="text-[11px] text-emerald-400">Shaxsiy himoyalangan seans • Oddiy ilova bilan jonli ulangan</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        <button id="logout-admin-drawer" class="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-xs font-bold text-rose-300">🚪 Chiqish</button>
                        <button id="close-admin-drawer" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">✕ Yopish</button>
                    </div>
                </div>

                <div class="grid grid-cols-3 gap-2">
                    <button data-admtab="res" class="adm-d-tab py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold">📚 Resurslar</button>
                    <button data-admtab="quiz" class="adm-d-tab py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-bold">📝 Testlar</button>
                    <button data-admtab="ai" class="adm-d-tab py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-bold">🤖 AI & API</button>
                </div>

                <div id="admpane-res" class="adm-pane space-y-4">
                    <form id="adm-res-form" class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                        <div class="flex items-center justify-between">
                            <div id="adm-res-form-title" class="text-xs font-extrabold text-white">➕ Yangi qonun / darslik resursi qo‘shish</div>
                            <span id="adm-file-status" class="text-[11px] text-emerald-400 font-semibold"></span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <input id="adm-res-title" type="text" required placeholder="Resurs nomi (masalan: Mehnat kodeksi 105-modda)"
                                class="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-500" />
                            <select id="adm-res-cat" class="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none">
                                <option value="Konstitutsiya">O‘zR Konstitutsiyasi</option>
                                <option value="Mehnat">Mehnat kodeksi</option>
                                <option value="Fuqarolik">Fuqarolik / Iste'molchi</option>
                                <option value="Ma'muriy">Ma'muriy / Jinoyat</option>
                                <option value="Oila">Oila kodeksi</option>
                                <option value="Darslik">8–11-sinf Darslik</option>
                            </select>
                        </div>
                        <input id="adm-res-keywords" type="text" placeholder="Kalit so‘zlar (vergul bilan, masalan: oylik, maosh, mehnat, 253-modda)"
                            class="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-500" />
                        <label class="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/90 border border-dashed border-emerald-500/45 hover:border-emerald-400 cursor-pointer transition">
                            <div class="flex items-center gap-2.5">
                                <span class="text-lg">📎</span>
                                <div>
                                    <div id="adm-file-label" class="text-xs font-bold text-slate-200">PDF, DOCX yoki TXT fayl yuklash (AI o‘qib oladi)</div>
                                    <div class="text-[10px] text-slate-400">Fayl yuklasangiz, AI uning ichidagi matndan javob topadi</div>
                                </div>
                            </div>
                            <span class="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 text-[11px] font-extrabold">Fayl tanlash</span>
                            <input id="adm-res-file" type="file" accept=".pdf,.docx,.txt" class="hidden" />
                        </label>
                        <textarea id="adm-res-summary" rows="2" placeholder="Qisqa izoh (Qonunlar bo‘limida ko‘rinadi)..."
                            class="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-500"></textarea>
                        <textarea id="adm-res-content" rows="4" placeholder="To‘liq matn / modda matni (AI shu matndan foydalanib javob beradi)..."
                            class="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-500"></textarea>
                        <div class="flex gap-2">
                            <button id="adm-res-submit-btn" type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs">Saqlash va AI bazasiga qo‘shish</button>
                            <button id="adm-res-cancel-btn" type="button" class="hidden px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs">Bekor qilish</button>
                        </div>
                    </form>
                    <div id="adm-res-list" class="space-y-2"></div>
                </div>

                <div id="admpane-quiz" class="adm-pane hidden space-y-4">
                    <form id="adm-quiz-form" class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                        <div class="text-xs font-extrabold text-white">➕ Yangi test savoli qo‘shish</div>
                        <input id="adm-q-text" type="text" required placeholder="Savol matni..."
                            class="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <input id="adm-q-o0" type="text" required placeholder="A variant" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                            <input id="adm-q-o1" type="text" required placeholder="B variant" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                            <input id="adm-q-o2" type="text" required placeholder="C variant" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                            <input id="adm-q-o3" type="text" required placeholder="D variant" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <select id="adm-q-ans" class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-emerald-400 font-bold">
                                <option value="0">To‘g‘ri javob: A</option>
                                <option value="1">To‘g‘ri javob: B</option>
                                <option value="2">To‘g‘ri javob: C</option>
                                <option value="3">To‘g‘ri javob: D</option>
                            </select>
                            <input id="adm-q-exp" type="text" required placeholder="Huquqiy asos (modda izohi)..."
                                class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                        </div>
                        <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs">Testni saqlash</button>
                    </form>
                    <div id="adm-quiz-list" class="space-y-2"></div>
                </div>

                <div id="admpane-ai" class="adm-pane hidden space-y-3 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-extrabold text-white">Backend AI Server & Prompt</span>
                        <button type="button" id="adm-health-btn" class="px-3 py-1.5 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-bold">🔄 Health Check</button>
                    </div>
                    <input id="adm-api-url" type="url" value="${cfg.apiUrl}" placeholder="Backend URL (masalan: http://127.0.0.1:5000)"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                    <div class="flex gap-2">
                        <input id="adm-gemini-key" type="password" placeholder="Yangi Gemini API Key (AIza... yoki AQ....)"
                            class="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" />
                        <button type="button" id="adm-save-key-btn" class="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs shrink-0">🔑 Kalitni saqlash</button>
                    </div>
                    <textarea id="adm-sys-prompt" rows="4" class="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200">${cfg.systemPrompt}</textarea>
                    <div class="flex items-center justify-between">
                        <span id="adm-health-res" class="text-xs text-slate-400"></span>
                        <button type="button" id="adm-save-ai" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs">💾 Sozlamalarni saqlash</button>
                    </div>
                    <div class="pt-3 border-t border-slate-800 space-y-2">
                        <div class="text-xs font-extrabold text-amber-300">🔥 Firebase Config (Auth + Firestore sinxronizatsiya)</div>
                        <textarea id="adm-fb-config" rows="4" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}' class="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-[11px] font-mono text-slate-200">${localStorage.getItem("lexpro_firebase_config_v1") || ""}</textarea>
                        <button type="button" id="adm-save-fb-btn" class="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs">🔥 Firebase ulash</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(drawer);

        document.getElementById("close-admin-drawer").onclick = () => drawer.classList.add("hidden");
        document.getElementById("logout-admin-drawer").onclick = () => {
            localStorage.removeItem(KEYS.SESSION_UNLOCKED);
            sessionStorage.removeItem(KEYS.SESSION_UNLOCKED);
            localStorage.removeItem(KEYS.ADMIN_TOKEN);
            drawer.classList.add("hidden");
            document.getElementById("admin-mode-floating-btn")?.remove();
            if (typeof showToast === "function") showToast("Admin rejimidan chiqildi", "info");
        };
        drawer.querySelectorAll(".adm-d-tab").forEach(t => {
            t.onclick = () => {
                drawer.querySelectorAll(".adm-pane").forEach(p => p.classList.add("hidden"));
                document.getElementById(`admpane-${t.dataset.admtab}`).classList.remove("hidden");
                drawer.querySelectorAll(".adm-d-tab").forEach(x => {
                    x.className = x === t
                        ? "adm-d-tab py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold"
                        : "adm-d-tab py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-bold";
                });
            };
        });

        let pendingFile = null;
        let pendingFileMeta = { name: "", sizeLabel: "" };

        function resetResForm() {
            editingResourceId = null;
            pendingFile = null;
            pendingFileMeta = { name: "", sizeLabel: "" };
            document.getElementById("adm-res-form").reset();
            document.getElementById("adm-res-form-title").textContent = "➕ Yangi qonun / darslik resursi qo‘shish";
            document.getElementById("adm-res-submit-btn").textContent = "Saqlash va AI bazasiga qo‘shish";
            document.getElementById("adm-res-cancel-btn").classList.add("hidden");
            document.getElementById("adm-file-label").textContent = "PDF, DOCX yoki TXT fayl yuklash (AI o‘qib oladi)";
            document.getElementById("adm-file-status").textContent = "";
        }

        document.getElementById("adm-res-cancel-btn").onclick = resetResForm;

        document.getElementById("adm-res-file").onchange = (e) => {
            const file = e.target.files && e.target.files[0];
            const statusEl = document.getElementById("adm-file-status");
            const labelEl = document.getElementById("adm-file-label");
            const titleEl = document.getElementById("adm-res-title");

            if (!file) {
                pendingFile = null;
                pendingFileMeta = { name: "", sizeLabel: "" };
                labelEl.textContent = "PDF, DOCX yoki TXT fayl yuklash (AI o‘qib oladi)";
                statusEl.textContent = "";
                return;
            }

            const sizeKB = (file.size / 1024).toFixed(1) + " KB";
            pendingFile = file;
            pendingFileMeta = { name: file.name, sizeLabel: sizeKB };
            labelEl.textContent = `📎 ${file.name} (${sizeKB})`;
            statusEl.textContent = "✅ Fayl biriktirildi (server matnini ajratib oladi)";

            if (!titleEl.value.trim()) {
                titleEl.value = file.name.replace(/\.(pdf|docx?|txt)$/i, "");
            }
        };

        document.getElementById("adm-res-form").onsubmit = async (e) => {
            e.preventDefault();
            const title = document.getElementById("adm-res-title").value.trim();
            const cat = document.getElementById("adm-res-cat").value;
            const keywords = document.getElementById("adm-res-keywords").value.trim();
            const summaryInput = document.getElementById("adm-res-summary").value.trim();
            const contentInput = document.getElementById("adm-res-content").value.trim();
            const hasFile = Boolean(pendingFile);

            if (!hasFile && !summaryInput && !contentInput) {
                document.getElementById("adm-res-content").focus();
                if (typeof showToast === "function") {
                    showToast("Fayl yuklanmasa, izoh yoki to‘liq matn kiriting!", "error");
                }
                return;
            }

            const btn = document.getElementById("adm-res-submit-btn");
            btn.disabled = true;
            btn.textContent = "⏳ Saqlanmoqda...";

            const formData = new FormData();
            formData.append("title", title);
            formData.append("category", cat);
            formData.append("keywords", keywords);
            formData.append("summary", summaryInput);
            formData.append("content", contentInput);
            if (pendingFile) formData.append("file", pendingFile);

            const base = getBackendBase();
            let savedOnBackend = false;
            try {
                const url = editingResourceId
                    ? `${base}/api/admin/resources/${encodeURIComponent(editingResourceId)}`
                    : `${base}/api/admin/resources`;
                const method = editingResourceId ? "PUT" : "POST";
                const resp = await fetch(url, {
                    method,
                    headers: { "X-Admin-Token": getAdminToken() },
                    body: formData
                });
                const data = await resp.json().catch(() => null);
                if (!resp.ok || !data || !data.success) {
                    throw new Error((data && data.message) || "Server xatosi");
                }
                savedOnBackend = true;
                await fetchBackendResources();
            } catch (err) {
                const list = JSON.parse(localStorage.getItem(KEYS.RESOURCES) || "[]");
                const fallbackSummary = summaryInput || (contentInput ? contentInput.slice(0, 200) : `Yuklangan hujjat: ${pendingFileMeta.name}`);
                if (editingResourceId) {
                    const idx = list.findIndex(x => x.id === editingResourceId);
                    if (idx !== -1) {
                        list[idx] = {
                            ...list[idx],
                            title,
                            category: cat,
                            keywords: keywords.split(",").map(s => s.trim()).filter(Boolean),
                            summary: fallbackSummary,
                            content: contentInput || fallbackSummary,
                            fileName: pendingFileMeta.name || list[idx].fileName,
                        };
                    }
                } else {
                    list.unshift({
                        id: "RES-" + Date.now(),
                        title,
                        category: cat,
                        keywords: keywords.split(",").map(s => s.trim()).filter(Boolean),
                        summary: fallbackSummary,
                        content: contentInput || fallbackSummary,
                        fileName: pendingFileMeta.name || "Admin Baza",
                        active: true
                    });
                }
                localStorage.setItem(KEYS.RESOURCES, JSON.stringify(list));
                syncAdminDataToApp();
            } finally {
                btn.disabled = false;
            }

            resetResForm();
            renderDrawerLists();
            if (typeof showToast === "function") {
                showToast(savedOnBackend ? "Resurs saqlandi va AI bazasiga ulandi ✓" : "Resurs lokal saqlandi (server oflayn)", savedOnBackend ? "success" : "warn");
            }
        };

        document.getElementById("adm-quiz-form").onsubmit = (e) => {
            e.preventDefault();
            const list = JSON.parse(localStorage.getItem(KEYS.QUIZZES) || "[]");
            list.unshift({
                id: "Q-" + Date.now(),
                q: document.getElementById("adm-q-text").value.trim(),
                options: [
                    document.getElementById("adm-q-o0").value.trim(),
                    document.getElementById("adm-q-o1").value.trim(),
                    document.getElementById("adm-q-o2").value.trim(),
                    document.getElementById("adm-q-o3").value.trim()
                ],
                answer: parseInt(document.getElementById("adm-q-ans").value, 10),
                explanation: document.getElementById("adm-q-exp").value.trim()
            });
            localStorage.setItem(KEYS.QUIZZES, JSON.stringify(list));
            e.target.reset();
            syncAdminDataToApp();
            renderDrawerLists();
            if (typeof showToast === "function") showToast("Test savoli qo‘shildi ✓", "success");
        };

        document.getElementById("adm-save-ai").onclick = () => {
            const url = document.getElementById("adm-api-url").value.trim().replace(/\/$/, "");
            const prompt = document.getElementById("adm-sys-prompt").value.trim();
            localStorage.setItem(KEYS.AI_CFG, JSON.stringify({ apiUrl: url, systemPrompt: prompt }));
            if (url) localStorage.setItem("lexpro_api_url", url);
            if (typeof showToast === "function") showToast("AI sozlamalari saqlandi ✓", "success");
        };

        document.getElementById("adm-save-key-btn").onclick = async () => {
            const key = document.getElementById("adm-gemini-key").value.trim();
            if (!key) {
                if (typeof showToast === "function") showToast("API kalitni kiriting!", "warn");
                return;
            }
            const url = (document.getElementById("adm-api-url").value.trim() || getBackendBase()).replace(/\/$/, "");
            try {
                const r = await fetch(`${url}/api/admin/ai-config`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Admin-Token": getAdminToken()
                    },
                    body: JSON.stringify({ apiKey: key })
                });
                const d = await r.json();
                if (d.success) {
                    document.getElementById("adm-gemini-key").value = "";
                    if (typeof showToast === "function") showToast("Gemini API kaliti saqlandi ✓", "success");
                } else {
                    if (typeof showToast === "function") showToast(d.message || "Xatolik", "error");
                }
            } catch {
                if (typeof showToast === "function") showToast("Serverga ulanib bo‘lmadi!", "error");
            }
        };

        document.getElementById("adm-save-fb-btn").onclick = () => {
            const raw = (document.getElementById("adm-fb-config").value || "").trim();
            if (!raw) {
                if (window.FirebaseSync) window.FirebaseSync.clearConfig();
                if (typeof showToast === "function") showToast("Firebase sozlamasi o‘chirildi", "info");
                return;
            }
            try {
                const parsed = JSON.parse(raw);
                if (window.FirebaseSync) window.FirebaseSync.saveConfig(parsed);
                if (typeof showToast === "function") showToast("Firebase ulandi ✓", "success");
            } catch (err) {
                if (typeof showToast === "function") showToast("Noto‘g‘ri JSON format: " + err.message, "error");
            }
        };

        document.getElementById("adm-health-btn").onclick = async () => {
            const resEl = document.getElementById("adm-health-res");
            const url = document.getElementById("adm-api-url").value.trim().replace(/\/$/, "");
            if (!url) { resEl.textContent = "⚠️ URL kiritilmagan"; return; }
            resEl.textContent = "⏳ Tekshirilmoqda...";
            try {
                const r = await fetch(`${url}/api/health`);
                const d = await r.json();
                resEl.innerHTML = d.success ? `<span class="text-emerald-400 font-bold">🟢 Server ishlamoqda!</span>` : "🔴 Xatolik";
            } catch {
                resEl.innerHTML = `<span class="text-rose-400 font-bold">🔴 Ulanmadi</span>`;
            }
        };

        fetchBackendResources().then(() => renderDrawerLists());
    }

    function renderDrawerLists() {
        const resBox = document.getElementById("adm-res-list");
        if (resBox) {
            const list = JSON.parse(localStorage.getItem(KEYS.RESOURCES) || "[]");
            resBox.innerHTML = list.length ? list.map(r => `
                <div class="p-3 rounded-xl bg-slate-900 border ${r.active === false ? "border-slate-800/60 opacity-60" : "border-slate-800"} flex items-center justify-between gap-2 text-xs">
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-emerald-400 font-bold">[${escAdm(r.category)}]</span>
                            <b>${escAdm(r.title)}</b>
                            ${r.fileName && r.fileName !== "Admin Baza" ? `<span class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold">📎 ${escAdm(r.fileName)}</span>` : ""}
                        </div>
                        <div class="text-[11px] text-slate-400 line-clamp-2 mt-0.5">${escAdm(r.summary || "")}</div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" title="Faol/Nofaol" onclick="window._toggleAdmRes('${escAdm(r.id)}')" class="px-2 py-1 rounded-lg bg-slate-800 text-xs">${r.active === false ? "⏸️" : "✅"}</button>
                        <button type="button" title="Tahrirlash" onclick="window._editAdmRes('${escAdm(r.id)}')" class="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold">✏️</button>
                        <button type="button" title="O‘chirish" onclick="window._delAdmRes('${escAdm(r.id)}')" class="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-400 font-bold">🗑️</button>
                    </div>
                </div>
            `).join("") : `<div class="text-xs text-slate-500">Hozircha qo‘shimcha resurs yo‘q.</div>`;
        }

        const qBox = document.getElementById("adm-quiz-list");
        if (qBox) {
            const list = JSON.parse(localStorage.getItem(KEYS.QUIZZES) || "[]");
            qBox.innerHTML = list.length ? list.map(q => `
                <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div><b>${escAdm(q.q)}</b><div class="text-[11px] text-emerald-400">✔ ${escAdm((q.options || [])[q.answer])}</div></div>
                    <button onclick="window._delAdmQuiz('${escAdm(q.id)}')" class="text-rose-400 font-bold px-2">🗑️</button>
                </div>
            `).join("") : `<div class="text-xs text-slate-500">Hozircha qo‘shimcha test yo‘q.</div>`;
        }
    }

    window._editAdmRes = function (id) {
        const list = JSON.parse(localStorage.getItem(KEYS.RESOURCES) || "[]");
        const item = list.find(x => x.id === id);
        if (!item) return;
        editingResourceId = id;
        document.getElementById("adm-res-title").value = item.title || "";
        document.getElementById("adm-res-cat").value = item.category || "Konstitutsiya";
        document.getElementById("adm-res-keywords").value = Array.isArray(item.keywords) ? item.keywords.join(", ") : (item.keywords || "");
        document.getElementById("adm-res-summary").value = item.summary || "";
        document.getElementById("adm-res-content").value = item.content || "";
        document.getElementById("adm-res-form-title").textContent = `✏️ Tahrirlash: ${item.title}`;
        document.getElementById("adm-res-submit-btn").textContent = "💾 O‘zgarishlarni saqlash";
        document.getElementById("adm-res-cancel-btn").classList.remove("hidden");
        document.getElementById("adm-res-title").focus();
    };

    window._toggleAdmRes = async function (id) {
        const list = JSON.parse(localStorage.getItem(KEYS.RESOURCES) || "[]");
        const item = list.find(x => x.id === id);
        if (!item) return;
        const nextActive = item.active === false;
        try {
            await fetch(`${getBackendBase()}/api/admin/resources/${encodeURIComponent(id)}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "X-Admin-Token": getAdminToken()
                },
                body: JSON.stringify({ active: nextActive })
            });
            await fetchBackendResources();
        } catch {
            item.active = nextActive;
            localStorage.setItem(KEYS.RESOURCES, JSON.stringify(list));
            syncAdminDataToApp();
        }
        renderDrawerLists();
    };

    window._delAdmRes = async function (id) {
        try {
            await fetch(`${getBackendBase()}/api/admin/resources/${encodeURIComponent(id)}`, {
                method: "DELETE",
                headers: { "X-Admin-Token": getAdminToken() }
            });
        } catch {}
        const list = JSON.parse(localStorage.getItem(KEYS.RESOURCES) || "[]").filter(x => x.id !== id);
        localStorage.setItem(KEYS.RESOURCES, JSON.stringify(list));
        if (typeof LEXPRO_DATA !== "undefined" && Array.isArray(LEXPRO_DATA.laws)) {
            const idx = LEXPRO_DATA.laws.findIndex(l => l.id === id);
            if (idx !== -1) LEXPRO_DATA.laws.splice(idx, 1);
            if (typeof renderLawsList === "function") renderLawsList();
        }
        renderDrawerLists();
        if (typeof showToast === "function") showToast("Resurs o‘chirildi", "info");
    };

    window._delAdmQuiz = function (id) {
        const prev = JSON.parse(localStorage.getItem(KEYS.QUIZZES) || "[]");
        const removed = prev.find(x => x.id === id);
        const list = prev.filter(x => x.id !== id);
        localStorage.setItem(KEYS.QUIZZES, JSON.stringify(list));
        if (removed && typeof FALLBACK_QUESTIONS !== "undefined" && Array.isArray(FALLBACK_QUESTIONS)) {
            const idx = FALLBACK_QUESTIONS.findIndex(x => x.id === id || x.q === removed.q);
            if (idx !== -1) FALLBACK_QUESTIONS.splice(idx, 1);
        }
        renderDrawerLists();
    };

    function runCheck(forceModal = false) {
        if (isAdminUnlocked()) {
            localStorage.setItem(KEYS.SESSION_UNLOCKED, "1");
            enableAdminWorkspace();
            return;
        }
        if (detectOwnerEverywhere()) {
            promptSecretCodeModal(forceModal);
        }
    }

    function bindSecretLogoAndShortcut() {
        let tapCount = 0;
        let tapTimer = null;

        document.addEventListener("click", (e) => {
            const target = e.target;
            const logoZone = target.closest && (
                target.closest("#auth-screen .flex.items-center.gap-2\\.5") ||
                target.closest("aside .flex.items-center.gap-3") ||
                target.closest("header .flex.items-center.gap-2\\.5")
            );
            if (!logoZone) return;
            tapCount++;
            clearTimeout(tapTimer);
            tapTimer = setTimeout(() => { tapCount = 0; }, 2500);
            if (tapCount >= 5) {
                tapCount = 0;
                clearTimeout(tapTimer);
                promptSecretCodeModal(true);
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a")) {
                e.preventDefault();
                promptSecretCodeModal(true);
            }
        });
    }


    function mapCodeFilterName(codeName) {
        const lower = String(codeName || "").toLowerCase();
        if (lower.includes("mehnat")) return "Mehnat";
        if (lower.includes("fuqarolik") || lower.includes("iste'molchi")) return "Fuqarolik";
        if (lower.includes("ma'muriy") || lower.includes("jinoyat")) return "Ma'muriy";
        if (lower.includes("oila")) return "Oila";
        return "Kodeks";
    }

    // 3-dasturchining LawsDB va QuizModule bazalarini ilovaga jonli ulash
    (function mergeThirdDevData() {
        try {
            if (typeof LawsDB !== "undefined" && typeof LEXPRO_DATA !== "undefined" && Array.isArray(LEXPRO_DATA.laws)) {
                (LawsDB.constitution || []).forEach(c => {
                    const artLabel = c.title || (c.article + "-modda");
                    if (!LEXPRO_DATA.laws.some(l => l.id === c.id || l.article === artLabel)) {
                        LEXPRO_DATA.laws.push({
                            id: c.id || ("db-" + Math.random()),
                            code: "Konstitutsiya",
                            article: artLabel,
                            title: (c.section ? c.section + ", " : "") + (c.chapter || "Konstitutsiya"),
                            official: c.officialText || "",
                            simple: c.simpleExplanation || "",
                            url: "https://constitution.uz"
                        });
                    }
                });
                (LawsDB.codes || []).forEach(c => {
                    const artLabel = `${c.codeName}, ${c.article}-modda`;
                    if (!LEXPRO_DATA.laws.some(l => l.id === c.id || l.article === artLabel)) {
                        LEXPRO_DATA.laws.push({
                            id: c.id || ("code-" + Math.random()),
                            code: mapCodeFilterName(c.codeName),
                            article: artLabel,
                            title: c.title || c.codeName,
                            official: c.officialText || "",
                            simple: c.simpleExplanation || "",
                            url: "https://lex.uz"
                        });
                    }
                });
                (LawsDB.textbooks || []).forEach(tb => {
                    const artLabel = `${tb.grade}-sinf (${tb.chapter})`;
                    if (!LEXPRO_DATA.laws.some(l => l.id === tb.id || l.title === tb.topic)) {
                        LEXPRO_DATA.laws.push({
                            id: tb.id || ("tb-" + Math.random()),
                            code: "Darslik",
                            article: artLabel,
                            title: tb.topic || tb.bookTitle,
                            official: tb.bookTitle || "Davlat va huquq asoslari",
                            simple: tb.summary || "",
                            url: "https://lex.uz"
                        });
                    }
                });
                if (typeof renderLawsList === "function") renderLawsList();
            }
            if (typeof QuizModule !== "undefined" && Array.isArray(QuizModule.questionBank) && typeof FALLBACK_QUESTIONS !== "undefined") {
                QuizModule.questionBank.forEach(item => {
                    if (!FALLBACK_QUESTIONS.some(f => f.q === item.question)) {
                        FALLBACK_QUESTIONS.push({
                            q: item.question,
                            options: item.options,
                            answer: item.correctIndex,
                            explanation: item.explanation
                        });
                    }
                });
            }
        } catch (e) { console.warn("Merge data warning:", e); }
    })();

    document.addEventListener("DOMContentLoaded", () => {
        syncAdminDataToApp();
        fetchBackendResources();
        bindSecretLogoAndShortcut();
        runCheck(false);

        document.addEventListener("click", () => setTimeout(() => runCheck(true), 120), true);
        document.addEventListener("input", () => setTimeout(() => runCheck(false), 180), true);
        document.addEventListener("change", () => setTimeout(() => runCheck(false), 180), true);
    });
})();
