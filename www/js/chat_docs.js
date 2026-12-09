let attachedChatFile = null;

document.addEventListener("DOMContentLoaded", () => {
    const chatInput = document.getElementById("chat-input");
    if (!chatInput || !chatInput.parentElement) return;

    const formRow = chatInput.parentElement;
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.id = "chat-doc-input";
    fileInput.accept = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    fileInput.className = "hidden";

    const attachBtn = document.createElement("button");
    attachBtn.type = "button";
    attachBtn.id = "chat-attach-btn";
    attachBtn.title = "PDF yoki DOCX yuklash";
    attachBtn.className = "ripple-btn px-3.5 py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-slate-700 text-sm font-bold shrink-0";
    attachBtn.textContent = "📎";
    attachBtn.onclick = () => fileInput.click();

    const badge = document.createElement("div");
    badge.id = "chat-file-badge";
    badge.className = "hidden mb-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between";
    badge.innerHTML = `<span id="chat-file-name" class="truncate font-semibold"></span><button type="button" onclick="clearChatDoc()" class="ml-2 text-rose-500 font-bold">✕</button>`;

    formRow.parentElement.insertBefore(badge, formRow);
    formRow.prepend(attachBtn);
    formRow.prepend(fileInput);

    fileInput.addEventListener("change", () => {
        const f = fileInput.files[0];
        if (!f) return;
        const ext = f.name.split(".").pop().toLowerCase();
        if (!["pdf", "docx"].includes(ext)) {
            fileInput.value = "";
            return showToast("Faqat .pdf yoki .docx fayl yuklash mumkin!", "error");
        }
        if (f.size > 15 * 1024 * 1024) {
            fileInput.value = "";
            return showToast("Fayl hajmi 15 MB dan oshmasin!", "error");
        }
        attachedChatFile = f;
        document.getElementById("chat-file-name").textContent = `📄 ${f.name} (${(f.size / 1024).toFixed(1)} KB)`;
        badge.classList.remove("hidden");
    });
});

window.clearChatDoc = function() {
    attachedChatFile = null;
    const inp = document.getElementById("chat-doc-input");
    if (inp) inp.value = "";
    document.getElementById("chat-file-badge").classList.add("hidden");
};

// Xabar yuborilganda biriktirilgan PDF/DOCX faylni Backend'ga jo'natish ko'prigi
window.sendChatWithDoc = async function(questionText, history = []) {
    const apiBase = localStorage.getItem("lexpro_api_url") || (typeof AIAudioManager !== "undefined" ? AIAudioManager.getApiBase() : "http://127.0.0.1:5000");
    if (!apiBase) {
        return { success: false, answer: "Backend server havolasi (URL) ulanmagan!", sources: [] };
    }
    const formData = new FormData();
    formData.append("question", questionText || "Ushbu hujjatni yuridik tahlil qilib bering.");
    formData.append("lang", localStorage.getItem("lexpro_lang") || "uz");
    if (Array.isArray(history) && history.length) {
        formData.append("history", JSON.stringify(history));
    }
    if (typeof AIAudioManager !== "undefined" && typeof AIAudioManager.getCustomPrompt === "function") {
        const customPrompt = AIAudioManager.getCustomPrompt();
        if (customPrompt) formData.append("system_prompt", customPrompt);
    }
    if (typeof attachedChatFile !== "undefined" && attachedChatFile) {
        formData.append("file", attachedChatFile);
    }
    try {
        const res = await fetch(`${apiBase.replace(/\/$/, "")}/api/ask`, {
            method: "POST",
            body: formData
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
            return {
                success: false,
                answer: (data && data.answer) ? data.answer : `Server xatoligi (${res.status}).`,
                sources: []
            };
        }
        return data;
    } catch (err) {
        return {
            success: false,
            answer: `⚠️ Backend serverga ulanib bo‘lmadi (${apiBase}). Server ishlayotganini tekshiring.`,
            sources: []
        };
    } finally {
        if (typeof clearChatDoc === "function") clearChatDoc();
    }
};
