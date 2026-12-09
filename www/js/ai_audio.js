const AIAudioManager = {
    getApiBase() {
        const saved = (localStorage.getItem("lexpro_api_url") || "").trim().replace(/\/$/, "");
        if (saved) return saved;
        if (typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)) {
            const { origin, hostname, port } = window.location;
            if (port === "5000") return origin;
            if (hostname === "localhost" || hostname === "127.0.0.1") return `http://${hostname}:5000`;
            return origin;
        }
        return "http://127.0.0.1:5000";
    },
    get API_BASE() { return this.getApiBase(); },
    currentAudio: null,
    isPlaying: false,
    playbackRate: 1.15,
    audioCache: new Map(),

    getCustomPrompt() {
        try {
            const cfg = JSON.parse(localStorage.getItem("lexpro_admin_ai_config_v1") || "{}");
            return (cfg.systemPrompt || "").trim();
        } catch {
            return "";
        }
    },

    async askLegalQuestion(question, lang = "uz", history = []) {
        try {
            const payload = { question, lang };
            if (Array.isArray(history) && history.length) payload.history = history;
            const customPrompt = this.getCustomPrompt();
            if (customPrompt) payload.system_prompt = customPrompt;

            const res = await fetch(`${this.getApiBase()}/api/ask`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error("Server offline");
            return await res.json();
        } catch (err) {
            const base = this.getApiBase();
            const warnNote = !base
                ? "⚠️ **Eslatma (Backend ulanmagan):** Admin Panel -> AI & API bo‘limiga backend havolasini kiriting.\n\n"
                : `⚠️ **Eslatma (${base} serveriga ulanib bo‘lmadi — backend ishlayotganini tekshiring):**\n\n`;
            const qEncoded = encodeURIComponent(question.slice(0, 50));
            return {
                success: true,
                answer: `${warnNote}**1. Konstitutsiyaviy kafolat:** O‘zbekiston Respublikasi Konstitutsiyasining 29 va 55-moddalariga ko‘ra, har bir shaxs malakali yuridik yordam olish hamda o‘z huquq va erkinliklarini sud orqali himoya qilish huquqiga ega.\n\n**2. Qonuniy mexanizm (Lex.uz):** Sizning "${question}" murojaatingiz bo‘yicha tegishli kodeks moddasiga asosan rasmiy talabnoma (pretenziya) yuborish huquqingiz mavjud.\n\n**3. Sodda tushuntirish (Advice.uz):** Avvalo ikkinchi tomonga yozma ravishda rasmiy ariza topshiring. Agar 15 kun ichida javob berilmasa, ilovamizdagi «Hujjatlar» bo‘limidan tayyor A4 ariza shakllantirib, tegishli organga murojaat qilishingiz mumkin.`,
                sources: [
                    { title: "Constitution.uz — O‘zR Konstitutsiyasi", url: "https://constitution.uz" },
                    { title: "Lex.uz — Rasmiy qonunchilik bazasi", url: `https://lex.uz/search/all?query=${qEncoded}` },
                    { title: "Advice.uz — Huquqiy tushuntirishlar", url: `https://advice.uz/oz/search?q=${qEncoded}` }
                ]
            };
        }
    },

    typeText(element, text, onComplete) {
        element.innerHTML = "";
        let i = 0;
        const speed = 12;
        const safeText = String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
        const formatted = safeText.replace(/\*\*(.*?)\*\*/g, '<strong class="text-brand-secondary font-extrabold">$1</strong>').replace(/\n/g, "<br>");
        const plainLength = String(text || "").length;

        const timer = setInterval(() => {
            i += 3;
            if (i >= plainLength) {
                element.innerHTML = formatted;
                clearInterval(timer);
                if (onComplete) onComplete();
            } else {
                element.textContent = String(text || "").slice(0, i) + " ▍";
            }
        }, speed);
    },

    async playSpeech(text, onStateChange) {
        this.stop();
        const voice = localStorage.getItem("lexpro_voice_gender") || "female";
        const cleanText = String(text || "").replace(/[*_`#]+/g, "").trim().slice(0, 750);
        if (!cleanText) return;

        const cacheKey = `${voice}:${cleanText.slice(0, 120)}`;
        const startAudio = async (audioSrc) => {
            this.currentAudio = new Audio(audioSrc);
            this.currentAudio.playbackRate = this.playbackRate;
            this.currentAudio.onended = () => {
                this.isPlaying = false;
                if (onStateChange) onStateChange("stopped");
            };
            await this.currentAudio.play();
            this.isPlaying = true;
            if (onStateChange) onStateChange("playing");
        };

        if (this.audioCache.has(cacheKey)) {
            try {
                await startAudio(this.audioCache.get(cacheKey));
                return;
            } catch {}
        }

        if (onStateChange) onStateChange("loading");

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3800);
            const res = await fetch(`${this.getApiBase()}/api/speak`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: cleanText, voice }),
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            const data = await res.json();
            if (data.success && data.audio_base64) {
                const audioSrc = `data:${data.mime_type || "audio/wav"};base64,${data.audio_base64}`;
                this.audioCache.set(cacheKey, audioSrc);
                await startAudio(audioSrc);
                return;
            }
            throw new Error("Fallback speech");
        } catch (e) {
            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
                const utter = new SpeechSynthesisUtterance(cleanText);
                const appLang = localStorage.getItem("lexpro_lang") || "uz";
                utter.lang = appLang === "en" ? "en-US" : "ru-RU";
                utter.rate = Math.max(1.0, this.playbackRate);
                utter.onend = () => {
                    this.isPlaying = false;
                    if (onStateChange) onStateChange("stopped");
                };
                window.speechSynthesis.speak(utter);
                this.isPlaying = true;
                if (onStateChange) onStateChange("playing");
            } else if (onStateChange) {
                onStateChange("stopped");
            }
        }
    },

    togglePause(onStateChange) {
        if (this.currentAudio) {
            if (this.isPlaying) {
                this.currentAudio.pause();
                this.isPlaying = false;
                if (onStateChange) onStateChange("paused");
            } else {
                this.currentAudio.play();
                this.isPlaying = true;
                if (onStateChange) onStateChange("playing");
            }
        } else if ("speechSynthesis" in window) {
            if (this.isPlaying) {
                window.speechSynthesis.pause();
                this.isPlaying = false;
                if (onStateChange) onStateChange("paused");
            } else {
                window.speechSynthesis.resume();
                this.isPlaying = true;
                if (onStateChange) onStateChange("playing");
            }
        }
    },

    stop(onStateChange) {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio = null;
        }
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        this.isPlaying = false;
        if (onStateChange) onStateChange("stopped");
    },

    cycleSpeed() {
        const speeds = [1.15, 1.35, 1.6, 1.0];
        const idx = speeds.indexOf(this.playbackRate);
        this.playbackRate = speeds[(idx + 1) % speeds.length];
        if (this.currentAudio) this.currentAudio.playbackRate = this.playbackRate;
        return this.playbackRate;
    }
};
