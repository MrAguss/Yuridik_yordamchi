/**
 * LexPro — Chatlar Tarixi (Multi-session Chat History in localStorage)
 */
(function () {
    "use strict";

    const SESSIONS_KEY = "lexpro_chat_sessions_v1";
    const ACTIVE_KEY = "lexpro_active_chat_id";
    const MAX_SESSIONS = 25;

    function loadSessions() {
        try {
            const raw = localStorage.getItem(SESSIONS_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch {
            return [];
        }
    }

    function saveSessions(sessions) {
        try {
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)));
            if (window.FirebaseSync) window.FirebaseSync.scheduleSync();
        } catch {}
    }

    function getActiveId() {
        return localStorage.getItem(ACTIVE_KEY) || "";
    }

    function setActiveId(id) {
        localStorage.setItem(ACTIVE_KEY, id);
    }

    function createSessionObj() {
        return {
            id: "chat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
            title: "Yangi suhbat",
            updatedAt: new Date().toISOString(),
            messages: []
        };
    }

    function ensureActiveSession() {
        let sessions = loadSessions();
        let activeId = getActiveId();
        let active = sessions.find(s => s.id === activeId);
        if (!active) {
            if (sessions.length > 0) {
                active = sessions[0];
            } else {
                active = createSessionObj();
                sessions.unshift(active);
                saveSessions(sessions);
            }
            setActiveId(active.id);
        }
        return { sessions, active };
    }

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatAnswerHtml(text) {
        const safe = esc(text || "");
        return safe
            .replace(/\*\*(.*?)\*\*/g, '<strong class="text-brand-secondary font-extrabold">$1</strong>')
            .replace(/\n/g, "<br>");
    }

    function renderHistoryBar() {
        const bar = document.getElementById("chat-history-list");
        if (!bar) return;
        const { sessions, active } = ensureActiveSession();
        const searchEl = document.getElementById("chat-history-search");
        const query = searchEl ? searchEl.value.trim().toLowerCase() : "";
        const filtered = query
            ? sessions.filter(s => (s.title || "").toLowerCase().includes(query))
            : sessions;

        if (!filtered.length) {
            bar.innerHTML = `<div class="px-2.5 py-3 text-xs text-slate-400">Mos suhbat topilmadi</div>`;
            return;
        }

        bar.innerHTML = filtered.map(s => {
            const isActive = s.id === active.id;
            return `
                <div onclick="ChatHistory.selectChat('${s.id}')" class="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl cursor-pointer transition ${isActive ? "bg-brand-primary text-white font-bold shadow-sm" : "text-slate-700 hover:bg-stone-100 font-medium"}">
                    <span class="text-xs truncate flex-1">${esc(s.title)}</span>
                    <button type="button" onclick="ChatHistory.deleteChat('${s.id}', event)" title="O‘chirish" class="w-5 h-5 rounded-md flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition shrink-0 ${isActive ? "hover:bg-white/20 text-white" : "hover:bg-rose-100 text-rose-500"}">✕</button>
                </div>
            `;
        }).join("");
    }

    function toggleSearch() {
        const el = document.getElementById("chat-history-search");
        if (!el) return;
        el.classList.toggle("hidden");
        if (!el.classList.contains("hidden")) el.focus();
        else {
            el.value = "";
            renderHistoryBar();
        }
    }

    function toggleMobileSidebar() {
        const panel = document.getElementById("chat-sidebar-panel");
        if (!panel) return;
        panel.classList.toggle("hidden");
        panel.classList.toggle("flex");
    }

    function renderWelcomeCard() {
        return `
            <div class="glass-card rounded-3xl p-5 border border-stone-200/90 space-y-2 shadow-sm">
                <div class="flex items-center gap-2">
                    <span class="w-8 h-8 rounded-xl bg-brand-primary text-amber-300 flex items-center justify-center text-sm font-bold">⚖️</span>
                    <div>
                        <p class="text-xs font-extrabold text-brand-secondary">Yuridik Yordamchi — AI Maslahatchi</p>
                        <p class="text-[11px] text-slate-400">O‘zbekiston qonunchiligi asosida tezkor tahlil</p>
                    </div>
                </div>
                <p class="text-sm leading-relaxed text-slate-700">Assalomu alaykum! Huquqiy muammoingizni oddiy tilda yozing yoki 📎 tugmasi orqali <code>.pdf</code>/<code>.docx</code> hujjat yuklang. Suhbat tarixingiz avtomatik saqlanadi.</p>
            </div>
        `;
    }

    function renderActiveMessages() {
        const box = document.getElementById("chat-messages");
        if (!box) return;
        const { active } = ensureActiveSession();

        if (!active.messages.length) {
            box.innerHTML = renderWelcomeCard();
            return;
        }

        box.innerHTML = "";
        active.messages.forEach(msg => {
            if (msg.role === "user") {
                const userBubble = document.createElement("div");
                userBubble.className = "ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-brand-primary text-white font-medium text-sm p-3.5 shadow-sm whitespace-pre-wrap";
                userBubble.textContent = msg.fileName ? `📎 ${msg.fileName}\n${msg.text}` : msg.text;
                box.appendChild(userBubble);
            } else {
                const aiCard = document.createElement("div");
                aiCard.className = "glass-card rounded-3xl rounded-bl-md p-4 border border-stone-200 space-y-2.5 shadow-sm";
                const linksHtml = (msg.sources || []).map(s => {
                    const safeUrl = /^https?:\/\//i.test(s.url || "") ? esc(s.url) : "#";
                    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="text-[11px] px-2.5 py-1 rounded-xl bg-stone-100 border border-stone-200 text-brand-secondary font-semibold hover:underline">🔗 ${esc(s.title)}</a>`;
                }).join("");
                const tplId = msg.suggestedTplId || "t20";
                aiCard.innerHTML = `
                    <div class="flex items-center justify-between">
                        <p class="text-xs font-extrabold text-brand-secondary">⚖️ Yuridik Yordamchi AI</p>
                        <button type="button" class="copy-trigger text-[11px] px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-600 font-semibold">📋 Nusxa</button>
                    </div>
                    <div class="ai-text text-sm leading-relaxed text-slate-800">${formatAnswerHtml(msg.text)}</div>
                    <div class="ai-actions pt-2 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap gap-1.5">${linksHtml}</div>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="openSuggestedDoc('${esc(tplId)}')" class="ripple-btn px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 font-bold text-xs">📄 Ariza yaratish</button>
                            <button type="button" class="speak-trigger ripple-btn px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs">🔊 Eshitish</button>
                        </div>
                    </div>
                `;
                aiCard.querySelector(".speak-trigger").onclick = () => {
                    if (typeof startAudioPlayer === "function") startAudioPlayer(msg.text);
                };
                aiCard.querySelector(".copy-trigger").onclick = () => {
                    navigator.clipboard?.writeText(msg.text).then(() => {
                        if (typeof showToast === "function") showToast("Javob nusxalandi ✓", "success");
                    }).catch(() => {});
                };
                box.appendChild(aiCard);
            }
        });
        box.scrollTop = box.scrollHeight;
    }

    function newChat() {
        const sessions = loadSessions();
        const emptyExisting = sessions.find(s => s.messages.length === 0);
        if (emptyExisting) {
            setActiveId(emptyExisting.id);
        } else {
            const fresh = createSessionObj();
            sessions.unshift(fresh);
            saveSessions(sessions);
            setActiveId(fresh.id);
        }
        renderHistoryBar();
        renderActiveMessages();
        document.getElementById("chat-input")?.focus();
    }

    function selectChat(id) {
        const sessions = loadSessions();
        if (!sessions.some(s => s.id === id)) return;
        setActiveId(id);
        renderHistoryBar();
        renderActiveMessages();
    }

    function deleteChat(id, ev) {
        if (ev) ev.stopPropagation();
        let sessions = loadSessions().filter(s => s.id !== id);
        if (!sessions.length) {
            const fresh = createSessionObj();
            sessions = [fresh];
            setActiveId(fresh.id);
        } else if (getActiveId() === id) {
            setActiveId(sessions[0].id);
        }
        saveSessions(sessions);
        renderHistoryBar();
        renderActiveMessages();
    }

    function appendMessage(msgObj) {
        const { sessions, active } = ensureActiveSession();
        const target = sessions.find(s => s.id === active.id);
        if (!target) return;
        target.messages.push({
            ...msgObj,
            createdAt: new Date().toISOString()
        });
        if (msgObj.role === "user" && target.messages.filter(m => m.role === "user").length === 1) {
            const raw = (msgObj.text || "Yangi suhbat").trim();
            target.title = raw.length > 36 ? raw.slice(0, 36) + "…" : raw;
        }
        target.updatedAt = new Date().toISOString();
        const reordered = [target, ...sessions.filter(s => s.id !== target.id)];
        saveSessions(reordered);
        renderHistoryBar();
    }

    function getRecentHistory(limit = 6) {
        const { active } = ensureActiveSession();
        return active.messages
            .slice(-limit)
            .map(m => ({ role: m.role, text: m.text }));
    }

    function init() {
        ensureActiveSession();
        renderHistoryBar();
        renderActiveMessages();
    }

    document.addEventListener("DOMContentLoaded", init);

    window.ChatHistory = {
        init,
        newChat,
        selectChat,
        deleteChat,
        appendMessage,
        getRecentHistory,
        renderHistoryBar,
        renderActiveMessages,
        toggleSearch,
        toggleMobileSidebar
    };
})();
