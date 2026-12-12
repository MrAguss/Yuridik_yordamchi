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
    playbackRate: 1.0,
    audioCache: new Map(),
    _playSessionId: 0,
    _activeAbortController: null,
    _typingTimer: null,
    _usingSpeechSynthesis: false,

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
        if (this._typingTimer) {
            clearInterval(this._typingTimer);
            this._typingTimer = null;
        }
        if (element && element._typeTimer) {
            clearInterval(element._typeTimer);
            element._typeTimer = null;
        }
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
                if (this._typingTimer === timer) this._typingTimer = null;
                if (element._typeTimer === timer) element._typeTimer = null;
                if (onComplete) onComplete();
            } else {
                element.textContent = String(text || "").slice(0, i) + " ▍";
            }
        }, speed);
        this._typingTimer = timer;
        if (element) element._typeTimer = timer;
    },

    _getCachedAudio(key) {
        if (!this.audioCache.has(key)) return null;
        const val = this.audioCache.get(key);
        this.audioCache.delete(key);
        this.audioCache.set(key, val);
        return val;
    },

    _setCachedAudio(key, val) {
        if (this.audioCache.has(key)) {
            this.audioCache.delete(key);
        } else if (this.audioCache.size >= 20) {
            const oldestKey = this.audioCache.keys().next().value;
            if (oldestKey !== undefined) this.audioCache.delete(oldestKey);
        }
        this.audioCache.set(key, val);
    },

    splitSpeechChunks(text, maxChars = 600) {
        const cleaned = String(text || "")
            .replace(/\[([^\]]+)\]\((?:[^()]+|\((?:[^()]+|\([^()]*\))*\))*\)/g, "$1")
            .replace(/https?:\/\/\S+/g, " ")
            .replace(/[*_`#>]+/g, "")
            .replace(/\s+/g, " ")
            .trim();
        if (!cleaned) return [];
        if (cleaned.length <= maxChars) return [cleaned];

        const sentences = cleaned.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
        const chunks = [];
        let cur = "";

        for (const sent of sentences) {
            if (sent.length > maxChars) {
                if (cur) {
                    chunks.push(cur);
                    cur = "";
                }
                const words = sent.split(/\s+/);
                let wordBuf = "";
                for (const w of words) {
                    if (wordBuf.length + w.length + (wordBuf ? 1 : 0) <= maxChars) {
                        wordBuf = wordBuf ? `${wordBuf} ${w}` : w;
                    } else {
                        if (wordBuf) {
                            chunks.push(wordBuf);
                            wordBuf = "";
                        }
                        if (w.length > maxChars) {
                            for (let i = 0; i < w.length; i += maxChars) {
                                const part = w.slice(i, i + maxChars);
                                if (i + maxChars < w.length) {
                                    chunks.push(part);
                                } else {
                                    wordBuf = part;
                                }
                            }
                        } else {
                            wordBuf = w;
                        }
                    }
                }
                if (wordBuf) cur = wordBuf;
            } else if (cur.length + sent.length + (cur ? 1 : 0) <= maxChars) {
                cur = cur ? `${cur} ${sent}` : sent;
            } else {
                if (cur) chunks.push(cur);
                cur = sent;
            }
        }
        if (cur) chunks.push(cur);
        return chunks;
    },

    async _fetchChunkAudio(chunkText, voice, lang, sessionId) {
        const cacheKey = `${voice}:${lang}:${chunkText}`;
        const cached = this._getCachedAudio(cacheKey);
        if (cached) return cached;

        const controller = new AbortController();
        this._activeAbortController = controller;
        const timeoutId = setTimeout(() => controller.abort(), 20000);
        try {
            const res = await fetch(`${this.getApiBase()}/api/speak`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: chunkText, voice, lang }),
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            if (sessionId !== this._playSessionId) return null;
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (data.success && data.audio_base64) {
                const audioSrc = `data:${data.mime_type || "audio/mpeg"};base64,${data.audio_base64}`;
                this._setCachedAudio(cacheKey, audioSrc);
                return audioSrc;
            }
            throw new Error(data.message || "TTS engine unavailable");
        } finally {
            clearTimeout(timeoutId);
            if (this._activeAbortController === controller) {
                this._activeAbortController = null;
            }
        }
    },

    _notifyFallback(msg, type = "warn") {
        if (typeof showToast === "function") {
            showToast(msg, type);
        }
    },

    _playBrowserFallback(text, appLang, onStateChange) {
        if (!("speechSynthesis" in window)) {
            this._notifyFallback("AI ovoz xizmati vaqtincha mavjud emas. Internet aloqasini tekshiring.", "warn");
            this.isPlaying = false;
            if (onStateChange) onStateChange("stopped");
            return;
        }
        const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const langPrefix = appLang === "en" ? "en" : appLang === "ru" ? "ru" : "uz";
        const matchingVoice = voices.find(v => (v.lang || "").toLowerCase().startsWith(langPrefix));

        if (langPrefix === "uz" && !matchingVoice) {
            this._notifyFallback("AI ovoz xizmati vaqtincha mavjud emas. Internet aloqasini tekshiring.", "warn");
            this.isPlaying = false;
            if (onStateChange) onStateChange("stopped");
            return;
        }
        if ((langPrefix === "ru" || langPrefix === "en") && voices.length > 0 && !matchingVoice) {
            this._notifyFallback("AI ovoz xizmati vaqtincha mavjud emas.", "warn");
            this.isPlaying = false;
            if (onStateChange) onStateChange("stopped");
            return;
        }

        this._notifyFallback("AI ovoz serveri javob bermadi — brauzer ovozi ishlatilmoqda.", "info");
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        if (matchingVoice) utter.voice = matchingVoice;
        utter.lang = matchingVoice ? matchingVoice.lang : (appLang === "en" ? "en-US" : "ru-RU");
        utter.rate = this.playbackRate;
        utter.onend = () => {
            this._usingSpeechSynthesis = false;
            this.isPlaying = false;
            if (onStateChange) onStateChange("stopped");
        };
        utter.onerror = () => {
            this._usingSpeechSynthesis = false;
            this.isPlaying = false;
            if (onStateChange) onStateChange("stopped");
        };
        this._usingSpeechSynthesis = true;
        window.speechSynthesis.speak(utter);
        this.isPlaying = true;
        if (onStateChange) onStateChange("playing");
    },

    async playSpeech(text, onStateChange) {
        this.stop();
        const sessionId = ++this._playSessionId;
        const voice = localStorage.getItem("lexpro_voice_gender") || "female";
        const lang = (localStorage.getItem("lexpro_lang") || "uz").trim().toLowerCase();
        const chunks = this.splitSpeechChunks(text, 600);
        if (!chunks.length) {
            if (onStateChange) onStateChange("stopped");
            return;
        }

        const playChunkAt = async (idx, prefetchedPromise = null) => {
            if (sessionId !== this._playSessionId) return;
            if (idx >= chunks.length) {
                this.isPlaying = false;
                this.currentAudio = null;
                if (onStateChange) onStateChange("stopped");
                return;
            }

            if (idx === 0 && !this._getCachedAudio(`${voice}:${lang}:${chunks[0]}`)) {
                if (onStateChange) onStateChange("loading");
            }

            let audioSrc;
            try {
                if (prefetchedPromise) {
                    const prefetched = await prefetchedPromise;
                    if (!prefetched || !prefetched.ok) {
                        throw (prefetched && prefetched.err) || new Error("Prefetch failed");
                    }
                    audioSrc = prefetched.src;
                } else {
                    audioSrc = await this._fetchChunkAudio(chunks[idx], voice, lang, sessionId);
                }
            } catch (err) {
                if (sessionId !== this._playSessionId) return;
                this.currentAudio = null;
                this._playBrowserFallback(chunks.slice(idx).join(" "), lang, onStateChange);
                return;
            }

            if (sessionId !== this._playSessionId) return;
            if (!audioSrc) {
                this.isPlaying = false;
                this.currentAudio = null;
                if (onStateChange) onStateChange("stopped");
                return;
            }

            let nextPromise = null;
            if (idx + 1 < chunks.length) {
                nextPromise = this._fetchChunkAudio(chunks[idx + 1], voice, lang, sessionId)
                    .then((src) => ({ ok: true, src }))
                    .catch((err) => ({ ok: false, err }));
            }

            const audio = new Audio(audioSrc);
            this.currentAudio = audio;
            audio.playbackRate = this.playbackRate;
            audio.onended = () => {
                if (sessionId !== this._playSessionId) return;
                playChunkAt(idx + 1, nextPromise);
            };
            audio.onerror = () => {
                if (sessionId !== this._playSessionId) return;
                this.isPlaying = false;
                this.currentAudio = null;
                if (onStateChange) onStateChange("stopped");
            };

            try {
                const playPromise = audio.play();
                if (playPromise && typeof playPromise.then === "function") {
                    await playPromise;
                }
                if (sessionId !== this._playSessionId) {
                    audio.pause();
                    return;
                }
                this.isPlaying = true;
                if (onStateChange) onStateChange("playing");
            } catch (playErr) {
                if (sessionId !== this._playSessionId) return;
                this.isPlaying = false;
                this.currentAudio = null;
                this._notifyFallback(
                    playErr && playErr.name === "NotAllowedError"
                        ? "Brauzer avtomatik ovozni blokladi. Tinglash tugmasini qayta bosing."
                        : "Audio ijro etishda xatolik yuz berdi.",
                    "warn"
                );
                if (onStateChange) onStateChange("stopped");
            }
        };

        await playChunkAt(0);
    },

    togglePause(onStateChange) {
        if (this.currentAudio) {
            if (this.isPlaying) {
                this.currentAudio.pause();
                this.isPlaying = false;
                if (onStateChange) onStateChange("paused");
            } else {
                const playPromise = this.currentAudio.play();
                if (playPromise && typeof playPromise.catch === "function") {
                    playPromise.catch(() => {
                        this.isPlaying = false;
                        if (onStateChange) onStateChange("stopped");
                    });
                }
                this.isPlaying = true;
                if (onStateChange) onStateChange("playing");
            }
        } else if (this._usingSpeechSynthesis && "speechSynthesis" in window && (window.speechSynthesis.speaking || window.speechSynthesis.paused)) {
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
        this._playSessionId += 1;
        this._usingSpeechSynthesis = false;
        if (this._activeAbortController) {
            try { this._activeAbortController.abort(); } catch {}
            this._activeAbortController = null;
        }
        if (this.currentAudio) {
            this.currentAudio.onended = null;
            this.currentAudio.onerror = null;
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
        const speeds = [1.0, 1.15, 1.35, 1.6];
        const idx = speeds.indexOf(this.playbackRate);
        this.playbackRate = speeds[(idx + 1) % speeds.length];
        if (this.currentAudio) this.currentAudio.playbackRate = this.playbackRate;
        return this.playbackRate;
    }
};

