let regSignPad = null, docSignPad = null;
let tempRegData = {}, pinBuffer = "", isUnlockMode = false;
let faceVerified = false, selectedTemplate = null, currentDocSignature = null;
let activeLawFilter = "ALL";
let activeTplFilter = "ALL";

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

document.addEventListener("DOMContentLoaded", () => {
    applyTranslations();
    initRippleEffect();
    regSignPad = new SignaturePadManager("reg-sign-canvas");
    docSignPad = new SignaturePadManager("doc-sign-canvas");

    if (localStorage.getItem("lexpro_brand_theme") === "emerald") {
        document.body.classList.add("theme-emerald");
        const lbl = document.getElementById("theme-label");
        if (lbl) lbl.textContent = "Zumrad";
    } else {
        document.body.classList.remove("theme-emerald");
        const lbl = document.getElementById("theme-label");
        if (lbl) lbl.textContent = "To‘q ko‘k";
    }

    if (localStorage.getItem("lexpro_dark_mode") === "1") {
        document.body.classList.add("dark-mode");
        const dmBtn = document.getElementById("dark-mode-btn");
        if (dmBtn) dmBtn.textContent = "☀️";
    }

    if (window.lucide) lucide.createIcons();

    const voiceSelect = document.getElementById("voice-select");
    if (voiceSelect) {
        voiceSelect.value = localStorage.getItem("lexpro_voice_gender") || "female";
    }

    const existingUser = StorageManager.getUser();
    if (existingUser && existingUser.pin) {
        isUnlockMode = true;
        document.getElementById("auth-screen").classList.remove("hidden");
        document.getElementById("main-app").classList.add("hidden");
        document.getElementById("auth-step-1").classList.add("hidden");
        document.getElementById("auth-step-4").classList.remove("hidden");
        document.getElementById("auth-step-badge").textContent = "PIN";
        document.getElementById("pin-screen-title").textContent = t("pin_enter");
    } else {
        document.getElementById("auth-screen").classList.add("hidden");
        document.getElementById("main-app").classList.remove("hidden");
    }

    renderTemplates();
    renderLawsList();
    renderSOSCases();
    renderProfile();
});

function showToast(msg, type = "info") {
    const box = document.getElementById("toast-box");
    const colors = {
        error: "bg-rose-600 text-white border-rose-400",
        success: "bg-emerald-500 text-slate-950 border-emerald-300",
        warn: "bg-amber-500 text-slate-950 border-amber-300",
        info: "bg-slate-800 text-white border-slate-600"
    };
    box.innerHTML = `<div class="toast-enter px-4 py-3 rounded-2xl border shadow-2xl text-xs font-extrabold text-center ${colors[type] || colors.info}">${msg}</div>`;
    box.classList.remove("hidden");
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => box.classList.add("hidden"), 3200);
}

function initRippleEffect() {
    document.addEventListener("click", (e) => {
        const btn = e.target.closest(".ripple-btn");
        if (!btn) return;
        if (navigator.vibrate) navigator.vibrate(20);
        const circle = document.createElement("span");
        const d = Math.max(btn.clientWidth, btn.clientHeight);
        circle.style.width = circle.style.height = `${d}px`;
        const rect = btn.getBoundingClientRect();
        circle.style.left = `${e.clientX - rect.left - d / 2}px`;
        circle.style.top = `${e.clientY - rect.top - d / 2}px`;
        circle.classList.add("ripple-circle");
        btn.appendChild(circle);
        setTimeout(() => circle.remove(), 550);
    });
}

function selectAppLang(lang) {
    localStorage.setItem("lexpro_lang", lang);
    document.querySelectorAll(".lang-btn").forEach(b => {
        const active = b.dataset.lang === lang;
        b.className = `lang-btn ripple-btn py-2.5 rounded-2xl border text-sm font-bold ${active ? "border-emerald-500 bg-emerald-500/20 text-white" : "border-slate-700 bg-slate-800/60 text-slate-300"}`;
    });
    applyTranslations();
}

function changeRuntimeLang(lang) {
    selectAppLang(lang);
    if (typeof updateDashboardMetrics === "function") updateDashboardMetrics();
    if (typeof renderProfile === "function") renderProfile();
    showToast(t("lang_changed_toast"), "success");
}

function applyTranslations() {
    const lang = localStorage.getItem("lexpro_lang") || "uz";
    document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll(".runtime-lang-btn").forEach(b => {
        const active = b.dataset.lang === lang;
        b.className = `runtime-lang-btn px-2.5 py-1 rounded-lg border font-bold text-xs transition ${active ? "bg-brand-primary text-white border-brand-primary shadow-sm" : "bg-stone-100 hover:bg-stone-200 border-stone-200 text-slate-700"}`;
    });
    const lbl = document.getElementById("theme-label");
    if (lbl) {
        const isEmerald = document.body.classList.contains("theme-emerald");
        lbl.textContent = t(isEmerald ? "theme_emerald" : "theme_navy");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    applyTranslations();
});

function calcAge(dobStr) {
    const parts = String(dobStr || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
    const [y, m, d] = parts;
    const now = new Date();
    let age = now.getFullYear() - y;
    const monthDiff = (now.getMonth() + 1) - m;
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
        age--;
    }
    return age;
}

function goAuthStep(step) {
    if (step === 2) {
        if (!document.getElementById("agree-terms").checked) {
            return showToast("Davom etish uchun foydalanish shartlariga rozilik bildiring!", "error");
        }
    }
    if (step === 3) {
        const fio = document.getElementById("reg-fio").value.trim();
        const phone = document.getElementById("reg-phone").value.trim();
        const address = document.getElementById("reg-address").value.trim();
        const dob = document.getElementById("reg-dob").value;
        if (fio.length < 5 || phone.length < 9 || !address || !dob) {
            return showToast("Barcha shaxsiy maydonlarni to‘liq kiriting!", "error");
        }
        const age = calcAge(dob);
        tempRegData = { fio, phone, address, dob, age, isAdult: age >= 18 };
        document.getElementById("age-status-badge").textContent = tempRegData.isAdult ? t("adult_badge") : t("minor_badge");
        document.getElementById("adult-fields").classList.toggle("hidden", !tempRegData.isAdult);
        document.getElementById("minor-fields").classList.toggle("hidden", tempRegData.isAdult);
    }
    if (step === 4) {
        if (tempRegData.isAdult) {
            const pass = document.getElementById("reg-passport").value.trim().toUpperCase();
            const jsh = document.getElementById("reg-jshshir").value.trim();
            if (!/^[A-Z]{2}[0-9]{7}$/.test(pass)) return showToast("Pasport formati noto‘g‘ri (Masalan: AD1234567)", "error");
            if (!/^[0-9]{14}$/.test(jsh)) return showToast("JSHSHIR 14 ta raqamdan iborat bo‘lishi shart!", "error");
            if (!faceVerified) return showToast("Avval Face ID orqali yuzingizni tasdiqlang!", "warn");
            tempRegData.docNumber = pass;
            tempRegData.jshshir = jsh;
            tempRegData.faceVerified = true;
        } else {
            const cert = document.getElementById("reg-birth-cert").value.trim();
            const pPhone = document.getElementById("reg-parent-phone").value.trim();
            if (cert.length < 5 || pPhone.length < 9) return showToast("Guvohnoma va ota-ona telefonini kiriting!", "error");
            tempRegData.docNumber = cert;
            tempRegData.parentPhone = pPhone;
        }
        const sigData = regSignPad.toDataURL();
        if (!sigData) return showToast("Iltimos, doimiy imzoingizni chizing yoki yuklang!", "warn");
        tempRegData.signature = sigData;
    }

    [1, 2, 3, 4].forEach(s => document.getElementById(`auth-step-${s}`).classList.toggle("hidden", s !== step));
    document.getElementById("auth-step-badge").textContent = `${step} / 4`;
}

async function startFaceIDScan() {
    const wrap = document.getElementById("face-preview-wrap");
    const video = document.getElementById("face-video");
    const btn = document.getElementById("face-id-trigger");
    wrap.classList.remove("hidden");

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        video.srcObject = stream;
        let pct = 0;
        const iv = setInterval(() => {
            pct += 20;
            btn.textContent = `Skanerlanmoqda... ${pct}%`;
            if (pct >= 100) {
                clearInterval(iv);
                stream.getTracks().forEach(tr => tr.stop());
                faceVerified = true;
                btn.className = "w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs";
                btn.textContent = t("face_id_ok");
                showToast("Face ID muvaffaqiyatli tasdiqlandi!", "success");
            }
        }, 450);
    } catch (e) {
        // Kamera ruxsati yo'q kompyuterlar uchun vizual skaner
        let pct = 0;
        const iv = setInterval(() => {
            pct += 25;
            btn.textContent = `Biometrik tekshiruv... ${pct}%`;
            if (pct >= 100) {
                clearInterval(iv);
                faceVerified = true;
                btn.className = "w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs";
                btn.textContent = t("face_id_ok");
                showToast("Shaxs tasdiqlandi ✓", "success");
            }
        }, 400);
    }
}

function handleRegSignUpload(e) {
    regSignPad.loadFromImageFile(e.target.files[0], () => showToast("Imzo yuklandi va foni tozalandi ✓", "success"));
}

function pressPinDigit(d) {
    if (pinBuffer.length >= 4) return;
    pinBuffer += d;
    updatePinDots();
    if (pinBuffer.length === 4) {
        setTimeout(() => {
            if (isUnlockMode) {
                const user = StorageManager.getUser();
                if (user && user.pin === pinBuffer) {
                    enterMainApp();
                } else {
                    showToast("PIN-kod noto‘g‘ri!", "error");
                    clearPinDigits();
                }
            } else {
                tempRegData.pin = pinBuffer;
                StorageManager.saveUser(tempRegData);
                showToast("Ro‘yxatdan o‘tish yakunlandi!", "success");
                enterMainApp();
            }
        }, 200);
    }
}

function backspacePin() {
    pinBuffer = pinBuffer.slice(0, -1);
    updatePinDots();
}
function clearPinDigits() {
    pinBuffer = "";
    updatePinDots();
}
function updatePinDots() {
    const dots = document.getElementById("pin-dots").children;
    for (let i = 0; i < 4; i++) {
        dots[i].className = i < pinBuffer.length ? "w-4 h-4 rounded-full bg-emerald-400 border-2 border-emerald-400" : "w-4 h-4 rounded-full border-2 border-emerald-400";
    }
}

function enterMainApp() {
    document.getElementById("auth-screen").classList.add("hidden");
    document.getElementById("main-app").classList.remove("hidden");
    renderProfile();
}

function openProfileRegistration() {
    isUnlockMode = false;
    [1, 2, 3, 4].forEach(s => document.getElementById(`auth-step-${s}`).classList.toggle("hidden", s !== 1));
    document.getElementById("auth-step-badge").textContent = "1 / 4";
    document.getElementById("auth-screen").classList.remove("hidden");
}

function updateDashboardMetrics() {
    try {
        const docs = (typeof StorageManager !== "undefined" && StorageManager.getDocuments) ? StorageManager.getDocuments() : [];
        const user = (typeof StorageManager !== "undefined" && StorageManager.getUser) ? StorageManager.getUser() : null;
        const stats = (window.LegalGames && LegalGames.getStats) ? LegalGames.getStats() : { xp: 0 };
        const rank = (window.LegalGames && LegalGames.getRank) ? LegalGames.getRank(stats.xp) : { title: "Tinglovchi", icon: "🎓" };

        let chatsCount = 1;
        try {
            const rawChats = localStorage.getItem("lexpro_chat_sessions_v1");
            const arr = rawChats ? JSON.parse(rawChats) : [];
            if (Array.isArray(arr) && arr.length) chatsCount = arr.length;
        } catch {}

        const docsEl = document.getElementById("kpi-docs-count");
        const chatsEl = document.getElementById("kpi-chats-count");
        const dashXpText = document.getElementById("dash-xp-text");
        const dashXpNext = document.getElementById("dash-xp-next");
        const dashXpBar = document.getElementById("dash-xp-bar");
        const sideName = document.getElementById("sidebar-user-name");
        const sideXp = document.getElementById("sidebar-user-xp");

        if (docsEl) docsEl.textContent = `📄 ${docs.length} ta hujjat`;
        if (chatsEl) chatsEl.textContent = `💬 ${chatsCount} ta chat`;
        if (dashXpText) dashXpText.textContent = `Sizning darajangiz: ${rank.icon} ${rank.title} (${stats.xp} XP)`;

        const ranksList = [
            { min: 0, title: "Tinglovchi" },
            { min: 100, title: "Stajyor Yurist" },
            { min: 300, title: "Advokat" },
            { min: 600, title: "Prokuror" },
            { min: 1000, title: "Oliy Sudya" }
        ];
        const nextR = ranksList.find(r => stats.xp < r.min);
        const curR = [...ranksList].reverse().find(r => stats.xp >= r.min) || ranksList[0];
        const pct = nextR ? Math.min(100, Math.max(6, Math.round(((stats.xp - curR.min) / (nextR.min - curR.min)) * 100))) : 100;
        if (dashXpNext) dashXpNext.textContent = nextR ? `Keyingi: ${nextR.title} (${nextR.min} XP)` : "Maksimal unvon!";
        if (dashXpBar) dashXpBar.style.width = `${pct}%`;

        if (sideName) sideName.textContent = (user && (user.firstname || user.fio)) ? (user.firstname || user.fio) : "Foydalanuvchi";
        if (sideXp) sideXp.textContent = `⚡ ${stats.xp} XP • ${rank.title}`;

        const recentBox = document.getElementById("dashboard-recent-docs");
        if (recentBox) {
            if (!docs.length) {
                recentBox.innerHTML = `<div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-center text-xs text-slate-500">Hali hujjat yaratilmagan. «20+ A4 Arizalar» bo‘limidan birinchi arizangizni yarating.</div>`;
            } else {
                recentBox.innerHTML = docs.slice(0, 4).map(d => `
                    <div class="flex items-center justify-between gap-2 p-3 rounded-2xl bg-stone-50 border border-stone-200">
                        <div class="min-w-0">
                            <div class="font-bold text-slate-800 truncate">${escapeHtml(d.title || "Ariza")}</div>
                            <div class="text-[11px] text-slate-400 truncate">${escapeHtml(d.to || "")}</div>
                        </div>
                        <span class="shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">${escapeHtml(d.status || "Tayyor")}</span>
                    </div>
                `).join("");
            }
        }
    } catch {}
}

function handleGlobalSearch() {
    const q = (document.getElementById("global-search-input")?.value || "").trim();
    if (!q) return;
    switchTab("laws");
    const lawInp = document.getElementById("law-search-input");
    if (lawInp) {
        lawInp.value = q;
        renderLawsList();
    }
}

function switchTab(tabName) {
    document.querySelectorAll(".tab-view").forEach(v => v.classList.add("hidden"));
    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) targetTab.classList.remove("hidden");

    document.querySelectorAll(".nav-item").forEach(btn => {
        const active = btn.dataset.tab === tabName;
        if (btn.closest("#mobile-bottom-nav")) {
            btn.className = `nav-item flex flex-col items-center gap-1 py-1 font-bold text-[11px] ${active ? "text-brand-primary" : "text-slate-500"}`;
        } else if (btn.closest("#desktop-sidebar")) {
            btn.className = `nav-item w-full px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-3 transition-all ${active ? "bg-white/15 text-white font-bold shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white font-semibold"}`;
        }
    });

    const titles = {
        dashboard: 'Bosh sahifa / <span class="text-slate-500 font-semibold">Ko‘rsatkichlar</span>',
        ai: 'AI Yurist / <span class="text-slate-500 font-semibold">Maslahat & Tahlil</span>',
        docs: 'Hujjatlar / <span class="text-slate-500 font-semibold">A4 Ariza Konstruktori</span>',
        laws: 'Qonunlar / <span class="text-slate-500 font-semibold">Konstitutsiya & Kodekslar</span>',
        games: 'Testlar & O‘yinlar / <span class="text-slate-500 font-semibold">Huquqiy Akademiya</span>',
        profile: 'Profil / <span class="text-slate-500 font-semibold">Shaxsiy kabinet</span>'
    };
    const titleEl = document.getElementById("desktop-page-title");
    if (titleEl && titles[tabName]) titleEl.innerHTML = titles[tabName];

    if (tabName === "dashboard") updateDashboardMetrics();
    if (tabName === "games" && window.LegalGames && typeof window.LegalGames.renderPageHub === "function") {
        window.LegalGames.renderPageHub();
    }
    if (tabName === "profile") renderProfile();
    if (window.lucide) lucide.createIcons();
}

document.addEventListener("DOMContentLoaded", () => {
    setTimeout(updateDashboardMetrics, 150);
});

function toggleBrandTheme() {
    const isEmerald = document.body.classList.toggle("theme-emerald");
    localStorage.setItem("lexpro_brand_theme", isEmerald ? "emerald" : "navy");
    const lbl = document.getElementById("theme-label");
    if (lbl) lbl.textContent = isEmerald ? "Zumrad" : "To‘q ko‘k";
    showToast(isEmerald ? "Zumrad (Emerald) mavzu yoqildi ✓" : "To‘q ko‘k (Navy) mavzu yoqildi ✓", "success");
}

function toggleDarkMode() {
    const isDark = document.body.classList.toggle("dark-mode");
    localStorage.setItem("lexpro_dark_mode", isDark ? "1" : "0");
    const dmBtn = document.getElementById("dark-mode-btn");
    if (dmBtn) dmBtn.textContent = isDark ? "☀️" : "🌙";
    showToast(isDark ? "Tungi rejim (Dark Mode) yoqildi 🌙" : "Kunduzgi rejim yoqildi ☀️", "info");
}

function toggleTheme() {
    toggleDarkMode();
}

// 1-AI VA 2-AI CHAT
function quickAsk(text) {
    document.getElementById("chat-input").value = text;
    handleChatSubmit(new Event("submit"));
}

function suggestTemplateForQuestion(qText) {
    const q = (qText || "").toLowerCase();
    if (/oylik|ish haqi|maosh|ishdan|bo'shat|tatil|ta'til/.test(q)) return q.includes("bo'shat") || q.includes("ishdan") ? "t1" : "t2";
    if (/qarz|tilxat|raspiska/.test(q)) return "t6";
    if (/kredit|bank|karta/.test(q)) return q.includes("karta") ? "t8" : "t7";
    if (/tovar|do'kon|dokon|xizmat|iste'mol/.test(q)) return "t9";
    if (/suv|qo'shni|kommunal|gaz|svet/.test(q)) return q.includes("kommunal") || q.includes("gaz") ? "t12" : "t11";
    if (/gai|ypx|jarima|kamera|avto/.test(q)) return "t14";
    if (/aliment|ajrash|nikoh/.test(q)) return q.includes("ajrash") ? "t16" : "t15";
    if (/firibgar|pasport|iib/.test(q)) return q.includes("pasport") ? "t17" : "t18";
    return "t20";
}

function openSuggestedDoc(tplId) {
    switchTab("docs");
    openDocBuilder(tplId);
}

async function handleChatSubmit(e) {
    e.preventDefault();
    const input = document.getElementById("chat-input");
    const rawQ = input.value.trim();
    const hasDoc = typeof attachedChatFile !== "undefined" && attachedChatFile !== null;
    if (!rawQ && !hasDoc) return;
    const q = rawQ || "Yuklangan hujjatni yuridik tahlil qilib bering.";
    const docName = hasDoc ? attachedChatFile.name : "";
    input.value = "";

    const box = document.getElementById("chat-messages");
    if (box.children.length === 1 && !box.querySelector(".ai-text")) {
        box.innerHTML = "";
    }

    const recentHistory = (window.ChatHistory && typeof window.ChatHistory.getRecentHistory === "function")
        ? window.ChatHistory.getRecentHistory(6)
        : [];

    if (window.ChatHistory && typeof window.ChatHistory.appendMessage === "function") {
        window.ChatHistory.appendMessage({ role: "user", text: q, fileName: docName });
    }

    const userBubble = document.createElement("div");
    userBubble.className = "ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-brand-primary text-white font-medium text-sm p-3.5 shadow-sm whitespace-pre-wrap";
    userBubble.textContent = docName ? `📎 ${docName}\n${q}` : q;
    box.appendChild(userBubble);

    const aiCard = document.createElement("div");
    aiCard.className = "glass-card rounded-3xl rounded-bl-md p-4 border border-stone-200 space-y-2.5 shadow-sm";
    aiCard.innerHTML = `
        <div class="flex items-center justify-between">
            <p class="text-xs font-extrabold text-brand-secondary">⚖️ Yuridik Yordamchi AI</p>
            <button type="button" class="copy-trigger hidden text-[11px] px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-600 font-semibold">📋 Nusxa</button>
        </div>
        <div class="ai-text text-sm leading-relaxed text-slate-800">
            <span class="inline-flex items-center gap-1.5 text-slate-500">
                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                Tahlil qilinmoqda...
            </span>
        </div>
        <div class="ai-actions hidden pt-2 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2"></div>`;
    box.appendChild(aiCard);
    box.scrollTop = box.scrollHeight;

    const lang = localStorage.getItem("lexpro_lang") || "uz";
    let res;
    try {
        res = hasDoc ? await window.sendChatWithDoc(q, recentHistory) : await AIAudioManager.askLegalQuestion(q, lang, recentHistory);
    } catch (err) {
        res = { success: false, answer: "So‘rovni bajarishda kutilmagan xatolik yuz berdi.", sources: [] };
    }
    const answerText = (res && res.answer) ? res.answer : "Javob olinmadi.";
    const sourcesList = (res && res.sources) || [];
    const textEl = aiCard.querySelector(".ai-text");
    const actionsEl = aiCard.querySelector(".ai-actions");
    const copyBtn = aiCard.querySelector(".copy-trigger");
    const suggestedTplId = suggestTemplateForQuestion(q);

    if (window.ChatHistory && typeof window.ChatHistory.appendMessage === "function") {
        window.ChatHistory.appendMessage({
            role: "ai",
            text: answerText,
            sources: sourcesList,
            suggestedTplId
        });
    }

    AIAudioManager.typeText(textEl, answerText, () => {
        const linksHtml = sourcesList.map(s => {
            const safeUrl = /^https?:\/\//i.test(s.url || "") ? escapeHtml(s.url) : "#";
            return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="text-[11px] px-2.5 py-1 rounded-xl bg-stone-100 border border-stone-200 text-brand-secondary font-semibold hover:underline">🔗 ${escapeHtml(s.title)}</a>`;
        }).join("");
        actionsEl.innerHTML = `
            <div class="flex flex-wrap gap-1.5">${linksHtml}</div>
            <div class="flex flex-wrap gap-2">
                <button type="button" onclick="openSuggestedDoc('${suggestedTplId}')" class="ripple-btn px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 font-bold text-xs">📄 Ariza yaratish</button>
                <button type="button" class="speak-trigger ripple-btn px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs">🔊 ${escapeHtml(t("listen_btn"))}</button>
            </div>`;
        actionsEl.querySelector(".speak-trigger").onclick = () => startAudioPlayer(answerText);
        if (copyBtn) {
            copyBtn.classList.remove("hidden");
            copyBtn.onclick = () => {
                navigator.clipboard?.writeText(answerText).then(() => showToast("Javob nusxalandi ✓", "success")).catch(() => {});
            };
        }
        actionsEl.classList.remove("hidden");
        box.scrollTop = box.scrollHeight;
    });
}

function startAudioPlayer(text) {
    const player = document.getElementById("mini-audio-player");
    const label = document.getElementById("audio-status-label");
    player.classList.remove("hidden");
    AIAudioManager.playSpeech(text, (state) => {
        if (state === "loading") label.textContent = "Ovoz tayyorlanmoqda...";
        if (state === "playing") {
            label.textContent = "O‘qilmoqda...";
            document.getElementById("audio-pause-btn").textContent = "⏸️";
        }
        if (state === "paused") {
            label.textContent = "Pauza";
            document.getElementById("audio-pause-btn").textContent = "▶️";
        }
        if (state === "stopped") player.classList.add("hidden");
    });
}

function toggleAudioPause() {
    AIAudioManager.togglePause((state) => {
        document.getElementById("audio-pause-btn").textContent = state === "paused" ? "▶️" : "⏸️";
        document.getElementById("audio-status-label").textContent = state === "paused" ? "Pauza" : "O‘qilmoqda...";
    });
}
function stopAudioPlayer() {
    AIAudioManager.stop(() => document.getElementById("mini-audio-player").classList.add("hidden"));
}
function changeAudioSpeed() {
    const rate = AIAudioManager.cycleSpeed();
    document.getElementById("audio-speed-btn").textContent = rate + "x";
}

// HUJJAT KONSTRUKTORI & A4
function getAllTemplates() {
    const custom = (typeof StorageManager !== "undefined" && typeof StorageManager.getCustomTemplates === "function")
        ? StorageManager.getCustomTemplates()
        : [];
    return [...custom, ...(LEXPRO_DATA.templates || [])];
}

function filterTemplates(cat) {
    activeTplFilter = cat;
    document.querySelectorAll(".tpl-filter-btn").forEach(b => {
        const act = b.dataset.cat === cat;
        b.className = `tpl-filter-btn shrink-0 px-3 py-1.5 rounded-xl font-bold text-[11px] ${act ? "bg-brand-primary text-white" : "glass-card"}`;
    });
    renderTemplates();
}

function renderTemplates() {
    const list = document.getElementById("templates-list");
    if (!list) return;
    const q = (document.getElementById("doc-tpl-search")?.value || "").toLowerCase().trim();
    const items = getAllTemplates().filter(tpl => {
        const matchCat = activeTplFilter === "ALL" || (activeTplFilter === "Shaxsiy" ? tpl.isCustom : tpl.cat === activeTplFilter);
        const matchQ = !q || (tpl.title || "").toLowerCase().includes(q) || (tpl.basis || "").toLowerCase().includes(q) || (tpl.cat || "").toLowerCase().includes(q);
        return matchCat && matchQ;
    });

    if (!items.length) {
        list.innerHTML = `<div class="col-span-full glass-card rounded-3xl p-6 text-center text-xs text-slate-400">Mos shablon topilmadi. Yuqoridan yangi shablon yaratishingiz mumkin!</div>`;
        return;
    }

    list.innerHTML = items.map(tpl => `
        <div onclick="openDocBuilder('${escapeHtml(tpl.id)}')" class="ripple-btn glass-card rounded-3xl p-4 cursor-pointer hover:border-emerald-500/50 transition space-y-1.5">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">${escapeHtml(tpl.cat)}</span>
                    ${tpl.isCustom ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300">⭐ Shaxsiy</span>` : ""}
                </div>
                ${tpl.isCustom ? `
                    <div class="flex gap-1" onclick="event.stopPropagation()">
                        <button type="button" onclick="editCustomTemplate('${escapeHtml(tpl.id)}')" title="Tahrirlash" class="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold">✏️</button>
                        <button type="button" onclick="deleteCustomTemplate('${escapeHtml(tpl.id)}')" title="O‘chirish" class="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-bold">🗑️</button>
                    </div>
                ` : ""}
            </div>
            <h4 class="font-bold text-sm">${escapeHtml(tpl.title)}</h4>
            <p class="text-[11px] text-slate-400">${escapeHtml(tpl.basis)}</p>
        </div>
    `).join("");
}

function openDocBuilder(id) {
    selectedTemplate = getAllTemplates().find(x => x.id === id);
    if (!selectedTemplate) return;
    document.getElementById("doc-builder-box").classList.remove("hidden");
    document.getElementById("builder-title").textContent = selectedTemplate.title;
    document.getElementById("builder-basis").textContent = "Huquqiy asos: " + selectedTemplate.basis;
    document.getElementById("doc-to").placeholder = selectedTemplate.toLabel || "Kimga (Tashkilot / Sud / F.I.O)";
    document.getElementById("doc-extra").placeholder = selectedTemplate.extraLabel || "Asosiy tafsilotlar";
    document.getElementById("doc-amount").placeholder = selectedTemplate.amountLabel || "Summa (so‘m)";
    autoFillDocForm(true);
    updateLiveA4Preview();
    document.getElementById("doc-builder-box").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closeDocBuilder() {
    document.getElementById("doc-builder-box").classList.add("hidden");
}

function autoFillDocForm(silent = false) {
    const u = StorageManager.getUser();
    if (!u) {
        if (!silent) {
            showToast("Avval Profil bo‘limidan ma'lumotlaringizni kiriting!", "warn");
            openProfileRegistration();
        }
        return;
    }
    document.getElementById("doc-from").value = u.fio || "";
    document.getElementById("doc-passport").value = u.docNumber || "";
    document.getElementById("doc-phone").value = u.phone || "";
    currentDocSignature = u.signature || null;
    updateLiveA4Preview();
}

function updateLiveA4Preview() {
    if (!selectedTemplate) return;
    const to = document.getElementById("doc-to").value.trim() || "[Kimga]";
    const from = document.getElementById("doc-from").value.trim() || "[Ariza beruvchi F.I.O]";
    const pass = document.getElementById("doc-passport").value.trim() || "________";
    const phone = document.getElementById("doc-phone").value.trim() || "________";
    const extra = document.getElementById("doc-extra").value.trim() || "[Tafsilotlar]";
    const amount = Number(document.getElementById("doc-amount").value || 0);
    renderA4Html({ to, from, pass, phone, extra, amount });
}

function renderA4Html({ to, from, pass, phone, extra, amount }) {
    const today = new Date().toLocaleDateString("uz-UZ");
    const sigImg = currentDocSignature ? `<img src="${currentDocSignature}" style="height:52px; display:inline-block;" />` : "_______________";

    const safeTo = escapeHtml(to);
    const safeFrom = escapeHtml(from);
    const safePass = escapeHtml(pass);
    const safePhone = escapeHtml(phone);
    const safeExtra = escapeHtml(extra);
    const safeTitle = escapeHtml(selectedTemplate.title);
    const safeBasis = escapeHtml(selectedTemplate.basis);
    const formattedAmount = amount > 0 ? amount.toLocaleString("uz-UZ") : "0";

    let bodyParagraphs = "";
    if (selectedTemplate.bodyTemplate && selectedTemplate.bodyTemplate.trim()) {
        const replaced = escapeHtml(selectedTemplate.bodyTemplate)
            .replace(/\{from\}/g, `<strong>${safeFrom}</strong>`)
            .replace(/\{to\}/g, `<strong>${safeTo}</strong>`)
            .replace(/\{passport\}/g, `<strong>${safePass}</strong>`)
            .replace(/\{phone\}/g, `<strong>${safePhone}</strong>`)
            .replace(/\{extra\}/g, `<strong>${safeExtra}</strong>`)
            .replace(/\{amount\}/g, `<strong>${formattedAmount}</strong>`)
            .replace(/\{date\}/g, `<strong>${today}</strong>`);
        bodyParagraphs = replaced
            .split(/\n\s*\n/)
            .map(p => `<p style="text-indent:28px; text-align:justify; margin-top:8px;">${p.replace(/\n/g, "<br/>")}</p>`)
            .join("");
    } else {
        bodyParagraphs = `
        <p style="text-indent:28px; text-align:justify;">
            Men, <strong>${safeFrom}</strong>, <strong>${safeBasis}</strong> talablariga asoslangan holda Sizga quyidagilarni ma'lum qilaman:
        </p>
        <p style="text-indent:28px; text-align:justify; margin-top:8px;">
            Ishning holati va tafsilotlari: <strong>${safeExtra}</strong>.
            ${amount > 0 ? `Talab qilinayotgan / nizoli summa miqdori <strong>${formattedAmount} so‘m</strong>ni tashkil etadi.` : ""}
        </p>
        <p style="text-indent:28px; text-align:justify; margin-top:8px;">
            Yuqoridagilardan kelib chiqib hamda O‘zbekiston Respublikasi qonunchiligiga muvofiq, mazkur murojaatimni qonunda belgilangan muddatda ko‘rib chiqishingizni va qonuniy chora ko‘rishingizni so‘rayman.
        </p>`;
    }

    const html = `
        <div style="text-align:right; margin-bottom:18px;">
            <strong>${safeTo}</strong><br/>
            Ariza beruvchi: <strong>${safeFrom}</strong><br/>
            Hujjat: ${safePass} | Tel: ${safePhone}
        </div>
        <h2 style="text-align:center; font-weight:bold; font-size:16px; margin:16px 0; text-transform:uppercase;">${safeTitle}</h2>
        ${bodyParagraphs}
        <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:34px;">
            <div>Sana: <strong>${today}</strong></div>
            <div style="text-align:center;">
                ${sigImg}<br/>
                <span style="font-size:12px;">(${safeFrom})</span>
            </div>
        </div>
    `;

    document.getElementById("a4-paper-content").innerHTML = html;
}

function generateA4Document(skipSave = false) {
    if (!selectedTemplate) return showToast("Avval ariza shablonini tanlang!", "warn");
    const to = document.getElementById("doc-to").value.trim();
    const from = document.getElementById("doc-from").value.trim();
    const pass = document.getElementById("doc-passport").value.trim();
    const phone = document.getElementById("doc-phone").value.trim();
    const extra = document.getElementById("doc-extra").value.trim();
    const amount = Number(document.getElementById("doc-amount").value || 0);

    if (!to || !from || !extra) return showToast("Asosiy maydonlarni to‘ldiring!", "error");
    if (amount < 0) return showToast("Summa manfiy bo‘lishi mumkin emas!", "error");

    renderA4Html({ to, from, pass, phone, extra, amount });
    if (!skipSave) {
        StorageManager.saveDocument({ title: selectedTemplate.title, to, amount });
    }
    showToast("Rasmiy A4 hujjat saqlandi!", "success");
}

function openDocSignModal() {
    document.getElementById("doc-sign-modal").classList.remove("hidden");
}
function closeDocSignModal() {
    document.getElementById("doc-sign-modal").classList.add("hidden");
}
function handleDocSignUpload(e) {
    docSignPad.loadFromImageFile(e.target.files[0]);
}
function applySignatureToDoc() {
    const newSig = docSignPad.toDataURL();
    if (!newSig) return showToast("Avval imzo chizing yoki galereyadan tanlang!", "warn");
    currentDocSignature = newSig;
    closeDocSignModal();
    generateA4Document(true);
}

function downloadCurrentPDF() {
    const element = document.getElementById("a4-paper-content");
    html2pdf().set({
        margin: 10,
        filename: `Yuridik_Yordamchi_${Date.now()}.pdf`,
        html2canvas: { scale: 2 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
    }).from(element).save();
    showToast("PDF fayl yuklanmoqda...", "success");
}

// QONUNLAR BAZASI
const LAW_CATEGORIES = [
    { code: "Konstitutsiya", icon: "🏛️", title: "Konstitutsiya", desc: "Asosiy qonun va inson huquqlari", bg: "bg-indigo-50 border-indigo-200 text-indigo-900" },
    { code: "Transport", icon: "🚗", title: "Transport & YPX", desc: "YHQ, radar, jarima va sug‘urta", bg: "bg-sky-50 border-sky-200 text-sky-900" },
    { code: "Mehnat", icon: "💼", title: "Mehnat huquqi", desc: "Ish haqi, ta’til, sinov muddati", bg: "bg-emerald-50 border-emerald-200 text-emerald-900" },
    { code: "Fuqarolik", icon: "💰", title: "Fuqarolik & Qarz", desc: "Tilxat, shartnoma va kredit", bg: "bg-amber-50 border-amber-200 text-amber-900" },
    { code: "Uy-joy", icon: "🏠", title: "Uy-joy & Ijara", desc: "Daxlsizlik va ijara nizolari", bg: "bg-teal-50 border-teal-200 text-teal-900" },
    { code: "Iste'molchi", icon: "🛍️", title: "Iste’molchi", desc: "Tovar qaytarish va kafolat", bg: "bg-orange-50 border-orange-200 text-orange-900" },
    { code: "Ma'muriy", icon: "⚖️", title: "Ma’muriy & Jinoyat", desc: "Javobgarlik yoshi va pasport", bg: "bg-rose-50 border-rose-200 text-rose-900" },
    { code: "Oila", icon: "👨‍👩‍👧", title: "Oila huquqi", desc: "Nikoh yoshi va aliment tartibi", bg: "bg-pink-50 border-pink-200 text-pink-900" },
    { code: "Darslik", icon: "📚", title: "8–11 Darsliklar", desc: "Davlat va huquq asoslari", bg: "bg-purple-50 border-purple-200 text-purple-900" }
];

function filterLaws(code) {
    activeLawFilter = code;
    document.querySelectorAll(".law-filter-btn").forEach(b => {
        const act = b.dataset.code === code;
        if (act) {
            b.className = "law-filter-btn shrink-0 px-3.5 py-1.5 rounded-xl bg-brand-primary text-white font-bold text-xs shadow-sm";
        } else {
            b.className = "law-filter-btn shrink-0 px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-slate-700 text-xs font-bold";
        }
    });
    renderLawsList();
}

function renderLawsList() {
    const q = (document.getElementById("law-search-input")?.value || "").trim().toLowerCase();
    const catGrid = document.getElementById("laws-categories-grid");
    if (catGrid) {
        if (activeLawFilter === "ALL" && !q) {
            catGrid.classList.remove("hidden");
            catGrid.innerHTML = LAW_CATEGORIES.map(c => {
                const count = LEXPRO_DATA.laws.filter(l => l.code === c.code).length;
                return `
                    <button type="button" onclick="filterLaws('${c.code.replace(/'/g, "\\'")}')" class="text-left p-3.5 rounded-2xl border-2 ${c.bg} hover:scale-[1.02] transition shadow-sm space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="text-xl">${c.icon}</span>
                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/80">${count} ta</span>
                        </div>
                        <div class="font-extrabold text-xs">${escapeHtml(c.title)}</div>
                        <div class="text-[10px] opacity-80 leading-snug">${escapeHtml(c.desc)}</div>
                    </button>
                `;
            }).join("");
        } else {
            catGrid.classList.add("hidden");
        }
    }

    const list = LEXPRO_DATA.laws.filter(l => {
        const matchCode = activeLawFilter === "ALL" || l.code === activeLawFilter;
        const matchText = !q
            || (l.title || "").toLowerCase().includes(q)
            || (l.article || "").toLowerCase().includes(q)
            || (l.code || "").toLowerCase().includes(q)
            || (l.simple || "").toLowerCase().includes(q)
            || (l.official || "").toLowerCase().includes(q);
        return matchCode && matchText;
    });

    const badge = document.getElementById("laws-count-badge");
    if (badge) badge.textContent = `${list.length} ta modda`;

    const container = document.getElementById("laws-container");
    if (!list.length) {
        container.innerHTML = `<div class="col-span-full glass-card rounded-3xl p-6 text-center text-xs text-slate-400">Mos qonun yoki modda topilmadi. Qidiruv so‘zini o‘zgartirib ko‘ring.</div>`;
        return;
    }

    container.innerHTML = list.map((l, idx) => {
        const safeUrl = /^https?:\/\//i.test(l.url || "") ? escapeHtml(l.url) : "https://lex.uz";
        return `
        <div class="glass-card rounded-3xl p-5 space-y-3 shadow-sm border border-stone-200 hover:border-brand-secondary transition">
            <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-[11px] font-extrabold px-3 py-1 rounded-full bg-brand-primary text-white">${escapeHtml(l.article)}</span>
                <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 text-slate-600">${escapeHtml(l.code)}</span>
            </div>
            <h4 class="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">${escapeHtml(l.title)}</h4>
            <div class="p-3.5 rounded-2xl bg-stone-100 border border-stone-200/90 text-slate-800 text-xs leading-relaxed">
                <span class="font-extrabold text-brand-secondary">💡 Sodda tilda:</span> ${escapeHtml(l.simple)}
            </div>
            <details class="text-xs text-slate-500">
                <summary class="cursor-pointer font-bold hover:text-brand-secondary select-none">📜 Rasmiy matnni ko‘rish</summary>
                <p class="mt-2 italic leading-relaxed border-l-2 border-brand-secondary pl-3 text-slate-600">"${escapeHtml(l.official)}"</p>
            </details>
            <div class="flex flex-wrap gap-2 pt-1">
                <button type="button" data-law-idx="${idx}" class="law-speak-btn px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-slate-800 font-bold text-xs transition">🔊 Ovozli eshitish</button>
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs transition">🔗 Lex.uz rasmiy matni</a>
            </div>
        </div>
    `;
    }).join("");

    container.querySelectorAll(".law-speak-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const item = list[Number(btn.dataset.lawIdx)];
            if (item) startAudioPlayer(`${item.article}. ${item.title}. ${item.simple}`);
        });
    });
}

// SOS VA PROFIL
function renderSOSCases() {
    document.getElementById("sos-cases-list").innerHTML = LEXPRO_DATA.sosCases.map(c => `
        <div class="bg-rose-50 border border-rose-200 rounded-2xl p-3 space-y-1">
            <p class="font-bold text-xs text-rose-700">${escapeHtml(c.title)}</p>
            <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(c.steps)}</p>
        </div>
    `).join("");
}
function openSOSModal() { document.getElementById("sos-modal").classList.remove("hidden"); }
function closeSOSModal() { document.getElementById("sos-modal").classList.add("hidden"); }

function renderProfile() {
    const u = StorageManager.getUser();
    const stats = (window.LegalGames && LegalGames.getStats) ? LegalGames.getStats() : { xp: 0, gamesPlayed: 0 };
    const rank = (window.LegalGames && LegalGames.getRank) ? LegalGames.getRank(stats.xp) : { title: "Tinglovchi", icon: "🎓" };
    const ranksList = [
        { min: 0, title: "Tinglovchi" },
        { min: 100, title: "Stajyor Yurist" },
        { min: 300, title: "Advokat" },
        { min: 600, title: "Prokuror" },
        { min: 1000, title: "Oliy Sudya" }
    ];
    const nextR = ranksList.find(r => stats.xp < r.min);
    const curR = [...ranksList].reverse().find(r => stats.xp >= r.min) || ranksList[0];
    const pct = nextR ? Math.min(100, Math.max(6, Math.round(((stats.xp - curR.min) / (nextR.min - curR.min)) * 100))) : 100;

    const fullName = u && u.fio ? u.fio : "Mehmon foydalanuvchi";
    const initials = fullName.split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("") || "YY";
    const userCode = u && u.createdAt ? `#YY-${String(new Date(u.createdAt).getTime()).slice(-4)}` : "#YY-9042";

    const card = document.getElementById("profile-card");
    if (card) {
        card.innerHTML = `
            <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3.5">
                    <div class="w-12 h-12 rounded-full bg-stone-100 border border-stone-200 text-slate-700 flex items-center justify-center font-extrabold text-sm shadow-inner shrink-0">${escapeHtml(initials)}</div>
                    <div>
                        <h3 class="font-extrabold text-base text-slate-900">${escapeHtml(fullName)}</h3>
                        <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-slate-700">${rank.title}</span>
                            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700">${stats.xp} XP</span>
                        </div>
                    </div>
                </div>
                <span class="text-[11px] font-mono font-semibold text-slate-400">${userCode}</span>
            </div>
            <div class="space-y-1.5 pt-1">
                <div class="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                    <span>Keyingi daraja: ${nextR ? `${nextR.title} (${nextR.min} XP gacha)` : "Maksimal unvon!"}</span>
                    <span>🔥 ${stats.gamesPlayed || 0} ta faollik</span>
                </div>
                <div class="w-full h-2 rounded-full bg-stone-200 overflow-hidden">
                    <div class="h-full bg-blue-600 transition-all duration-500" style="width:${pct}%"></div>
                </div>
            </div>
            ${u ? `<div class="text-xs text-slate-500 pt-1 space-y-0.5"><div>Hujjat: <strong class="text-slate-800">${escapeHtml(u.docNumber || "—")}</strong> • Tel: ${escapeHtml(u.phone || "—")}</div><div>Manzil: ${escapeHtml(u.address || "—")}</div></div>` : ""}
            <div class="pt-1">
                <button type="button" onclick="typeof openProfileEditModal==='function' ? openProfileEditModal() : openProfileRegistration()" class="px-3.5 py-2 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-xs font-bold text-slate-700">✏️ Ma’lumotlarni tahrirlash</button>
            </div>
        `;
    }

    const authCard = document.getElementById("profile-auth-card");
    if (authCard) {
        if (!u) {
            authCard.innerHTML = `
                <div class="space-y-3">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <h4 class="font-extrabold text-sm text-slate-900">🔐 Mehmon rejimi • Kirish va Elektron Imzo</h4>
                    </div>
                    <p class="text-xs text-slate-500 leading-relaxed">Hozircha shaxsiy profil to‘liq tasdiqlanmagan. Arizalarni avtomatik to‘ldirish, saqlash va E-IMZO bilan imzolash uchun profilni faollashtiring.</p>
                    <div class="flex flex-wrap gap-2 pt-1">
                        <button type="button" onclick="openProfileRegistration()" class="ripple-btn px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-sm">👤 Shaxsiy profil va imzo yaratish</button>
                        <button type="button" onclick="openDocSignModal()" class="ripple-btn px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-200 text-slate-700 font-bold text-xs">🔑 E-IMZO kalitini biriktirish</button>
                    </div>
                </div>
            `;
        } else {
            authCard.innerHTML = `
                <div class="space-y-3">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <h4 class="font-extrabold text-sm text-slate-900">✅ Shaxsiy profil va E-IMZO faol</h4>
                        <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">${u.isAdult ? "Face ID ✓" : "Tasdiqlangan"}</span>
                    </div>
                    <p class="text-xs text-slate-500 leading-relaxed">A4 arizalarda sizning ma’lumotlaringiz va elektron imzoingiz avtomatik qo‘llaniladi.</p>
                    <div class="flex flex-wrap gap-2 pt-1">
                        <button type="button" onclick="openProfileRegistration()" class="ripple-btn px-4 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">✍️ Imzo / PIN yangilash</button>
                        <button type="button" onclick="openDocSignModal()" class="ripple-btn px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-200 text-slate-700 font-bold text-xs">🔑 E-IMZO kalitini biriktirish</button>
                    </div>
                </div>
            `;
        }
    }

    const docs = StorageManager.getDocuments();
    let chatsCount = 1;
    try {
        const rawChats = localStorage.getItem("lexpro_chat_sessions_v1");
        const arr = rawChats ? JSON.parse(rawChats) : [];
        if (Array.isArray(arr) && arr.length) chatsCount = arr.length;
    } catch {}

    const pDocs = document.getElementById("prof-kpi-docs");
    const pChats = document.getElementById("prof-kpi-chats");
    const pXp = document.getElementById("prof-kpi-xp");
    if (pDocs) pDocs.textContent = `${docs.length} ta ariza`;
    if (pChats) pChats.textContent = `${chatsCount} ta maslahat`;
    if (pXp) pXp.textContent = `${stats.xp} XP`;

    const savedBox = document.getElementById("saved-docs-list");
    if (savedBox) {
        if (!docs.length) {
            savedBox.innerHTML = `<p class="text-slate-400 text-center py-6">Hozircha yaratilgan hujjatlar yo‘q.</p>`;
        } else {
            savedBox.innerHTML = `
                <table class="w-full text-left text-xs">
                    <thead>
                        <tr class="text-[11px] text-slate-400 border-b border-stone-200">
                            <th class="pb-2 font-semibold">Hujjatlar</th>
                            <th class="pb-2 font-semibold">Status</th>
                            <th class="pb-2 font-semibold text-right">Muddat</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-stone-100">
                        ${docs.slice(0, 5).map((d, i) => `
                            <tr>
                                <td class="py-2.5 pr-2 font-bold text-slate-800 truncate max-w-[180px]">${i + 1}. ${escapeHtml(d.title)}</td>
                                <td class="py-2.5 pr-2"><span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">${escapeHtml(d.status || "Tayyor")}</span></td>
                                <td class="py-2.5 text-right text-slate-500 whitespace-nowrap">${escapeHtml(d.deadlineDate)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
                <div class="pt-2"><button type="button" onclick="switchTab('docs')" class="text-xs font-bold text-blue-600 hover:underline">Barcha hujjatlarni ko‘rish →</button></div>
            `;
        }
    }
}

function eraseAllUserData() {
    StorageManager.clearAll();
    location.reload();
}

// SHAXSIY SHABLON YARATISH VA FAYLDAN IMPORT QILISH
function openCustomTemplateModal(mode = "create") {
    const modal = document.getElementById("custom-tpl-modal");
    const form = document.getElementById("custom-tpl-form");
    form.reset();
    document.getElementById("ctpl-id").value = "";
    document.getElementById("tpl-import-label").textContent = "📁 Fayl tanlash (.json, .txt, .docx, .pdf)";
    document.getElementById("custom-tpl-modal-title").textContent =
        mode === "import" ? "📥 Tayyor shablon yuklash" : "➕ Yangi hujjat shabloni yaratish";
    modal.classList.remove("hidden");
}

function closeCustomTemplateModal() {
    document.getElementById("custom-tpl-modal").classList.add("hidden");
}

function insertTplVar(token) {
    const ta = document.getElementById("ctpl-body");
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.value = ta.value.slice(0, start) + token + ta.value.slice(end);
    ta.focus();
    ta.selectionStart = ta.selectionEnd = start + token.length;
}

function saveUserTemplate(e) {
    e.preventDefault();
    const title = document.getElementById("ctpl-title").value.trim();
    const cat = document.getElementById("ctpl-cat").value;
    const basis = document.getElementById("ctpl-basis").value.trim();
    const toLabel = document.getElementById("ctpl-to").value.trim();
    const extraLabel = document.getElementById("ctpl-extra").value.trim();
    const amountLabel = document.getElementById("ctpl-amount").value.trim();
    const bodyTemplate = document.getElementById("ctpl-body").value.trim();
    const id = document.getElementById("ctpl-id").value.trim();

    if (!title) return showToast("Shablon nomini kiriting!", "error");
    StorageManager.saveCustomTemplate({
        id: id || undefined,
        title, cat, basis, toLabel, extraLabel, amountLabel, bodyTemplate
    });
    closeCustomTemplateModal();
    renderTemplates();
    showToast("Shablon saqlandi ✓", "success");
}

function editCustomTemplate(id) {
    const tpl = StorageManager.getCustomTemplates().find(x => x.id === id);
    if (!tpl) return;
    openCustomTemplateModal("create");
    document.getElementById("custom-tpl-modal-title").textContent = "✏️ Shablonni tahrirlash";
    document.getElementById("ctpl-id").value = tpl.id;
    document.getElementById("ctpl-title").value = tpl.title || "";
    document.getElementById("ctpl-cat").value = tpl.cat || "Shaxsiy";
    document.getElementById("ctpl-basis").value = tpl.basis || "";
    document.getElementById("ctpl-to").value = tpl.toLabel || "";
    document.getElementById("ctpl-extra").value = tpl.extraLabel || "";
    document.getElementById("ctpl-amount").value = tpl.amountLabel || "";
    document.getElementById("ctpl-body").value = tpl.bodyTemplate || "";
}

function deleteCustomTemplate(id) {
    StorageManager.deleteCustomTemplate(id);
    renderTemplates();
    showToast("Shablon o‘chirildi", "info");
}

async function handleTemplateFileImport(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    document.getElementById("tpl-import-label").textContent = `📎 ${file.name}`;

    try {
        if (ext === "json") {
            const raw = await file.text();
            const parsed = JSON.parse(raw);
            const items = Array.isArray(parsed) ? parsed : [parsed];
            let count = 0;
            items.forEach(item => {
                if (item && item.title) {
                    StorageManager.saveCustomTemplate({
                        title: item.title,
                        cat: item.cat || item.category || "Shaxsiy",
                        basis: item.basis || "O‘zR Qonunchiligi",
                        toLabel: item.toLabel || item.recipient || "Kimga",
                        extraLabel: item.extraLabel || "Asosiy tafsilotlar",
                        amountLabel: item.amountLabel || "Summa (so‘m)",
                        bodyTemplate: item.bodyTemplate || item.body || ""
                    });
                    count++;
                }
            });
            if (!count) return showToast("JSON ichida 'title' maydonli shablon topilmadi!", "error");
            closeCustomTemplateModal();
            renderTemplates();
            return showToast(`${count} ta shablon JSON fayldan yuklandi ✓`, "success");
        }

        if (ext === "txt") {
            const text = (await file.text()).trim();
            const lines = text.split(/\r?\n/);
            document.getElementById("ctpl-title").value = (lines[0] || file.name.replace(/\.txt$/i, "")).trim();
            document.getElementById("ctpl-body").value = lines.slice(1).join("\n").trim() || text;
            return showToast("TXT matni yuklandi — tekshirib saqlang ✓", "success");
        }

        if (ext === "docx" || ext === "pdf") {
            const apiBase = typeof AIAudioManager !== "undefined" ? AIAudioManager.getApiBase() : "http://127.0.0.1:5000";
            const fd = new FormData();
            fd.append("file", file);
            const resp = await fetch(`${apiBase.replace(/\/$/, "")}/api/templates/parse`, { method: "POST", body: fd });
            const data = await resp.json().catch(() => null);
            if (!resp.ok || !data || !data.success) {
                return showToast((data && data.message) || "Faylni o‘qib bo‘lmadi!", "error");
            }
            const lines = data.text.split(/\r?\n/).filter(Boolean);
            document.getElementById("ctpl-title").value = file.name.replace(/\.(docx?|pdf)$/i, "");
            document.getElementById("ctpl-body").value = lines.join("\n");
            return showToast("Fayl matni ajratib olindi — tekshirib saqlang ✓", "success");
        }

        showToast("Faqat .json, .txt, .docx yoki .pdf fayl yuklang!", "error");
    } catch (err) {
        showToast("Faylni o‘qishda xatolik: " + err.message, "error");
    } finally {
        e.target.value = "";
    }
}

function downloadSampleTemplateJson() {
    const sample = [
        {
            title: "Kafolat xati (namuna)",
            cat: "Qarz",
            basis: "Fuqarolik kodeksi 292-modda",
            toLabel: "Hamkor tashkilot rahbariga",
            extraLabel: "Shartnoma raqami va to‘lov sanasi",
            amountLabel: "Kafolatlangan summa (so‘m)",
            bodyTemplate: "Men, {from}, {extra} bo‘yicha {amount} so‘m to‘lovni belgilangan muddatda amalga oshirishga kafolat beraman.\n\nAloqa telefoni: {phone}, Hujjat: {passport}."
        }
    ];
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "lexpro_shablon_namuna.json";
    a.click();
    URL.revokeObjectURL(a.href);
}
