// LexPro Local-First Encrypted Storage Adapter
// Kelajakda Cloud Server + 24h Backup Server ulash uchun tayyor tuzilma
const StorageManager = {
    MODE: "LOCAL", // "LOCAL" | "CLOUD_BACKUP_READY"
    KEYS: {
        USER: "lexpro_user_profile_v1",
        DOCS: "lexpro_saved_docs_v1",
        CUSTOM_TEMPLATES: "lexpro_custom_templates_v1",
        LANG: "lexpro_lang",
        THEME: "lexpro_theme",
        VOICE: "lexpro_voice_gender"
    },

    // Oddiy Base64 + UTF-8 shifrlash qatlami (qurilma xotirasida ochiq matn turmasligi uchun)
    encode(obj) {
        try {
            const json = JSON.stringify(obj);
            return btoa(unescape(encodeURIComponent(json)));
        } catch (e) {
            return null;
        }
    },

    decode(str) {
        try {
            if (!str) return null;
            const json = decodeURIComponent(escape(atob(str)));
            return JSON.parse(json);
        } catch (e) {
            return null;
        }
    },

    saveUser(userObj) {
        userObj.updatedAt = new Date().toISOString();
        const encoded = this.encode(userObj);
        localStorage.setItem(this.KEYS.USER, encoded);
        if (window.FirebaseSync) window.FirebaseSync.scheduleSync();
    },

    getUser() {
        const raw = localStorage.getItem(this.KEYS.USER);
        return this.decode(raw);
    },

    saveDocument(docObj) {
        const docs = this.getDocuments();
        docObj.id = "DOC-" + Date.now();
        docObj.createdAt = new Date().toISOString();
        // Qonuniy javob kutish muddati (15 kun)
        const deadline = new Date();
        deadline.setDate(deadline.getDate() + 15);
        docObj.deadlineDate = deadline.toLocaleDateString("uz-UZ");
        docObj.status = "Tayyorlandi";
        docs.unshift(docObj);
        localStorage.setItem(this.KEYS.DOCS, this.encode(docs));
        if (window.FirebaseSync) window.FirebaseSync.scheduleSync();
        return docObj;
    },

    getDocuments() {
        const raw = localStorage.getItem(this.KEYS.DOCS);
        return this.decode(raw) || [];
    },

    getCustomTemplates() {
        const raw = localStorage.getItem(this.KEYS.CUSTOM_TEMPLATES);
        return this.decode(raw) || [];
    },

    saveCustomTemplate(tplObj) {
        const list = this.getCustomTemplates();
        const item = {
            id: tplObj.id || ("custom-" + Date.now()),
            cat: (tplObj.cat || "Shaxsiy").trim(),
            title: (tplObj.title || "Nomsiz shablon").trim(),
            basis: (tplObj.basis || "O‘zR Qonunchiligi").trim(),
            toLabel: (tplObj.toLabel || "Kimga (Tashkilot / Sud / F.I.O)").trim(),
            extraLabel: (tplObj.extraLabel || "Asosiy tafsilotlar").trim(),
            amountLabel: (tplObj.amountLabel || "Summa (so‘m, ixtiyoriy)").trim(),
            bodyTemplate: (tplObj.bodyTemplate || "").trim(),
            isCustom: true,
            updatedAt: new Date().toISOString()
        };
        const idx = list.findIndex(x => x.id === item.id);
        if (idx !== -1) list[idx] = item;
        else list.unshift(item);
        localStorage.setItem(this.KEYS.CUSTOM_TEMPLATES, this.encode(list));
        if (window.FirebaseSync) window.FirebaseSync.scheduleSync();
        return item;
    },

    deleteCustomTemplate(id) {
        const list = this.getCustomTemplates().filter(x => x.id !== id);
        localStorage.setItem(this.KEYS.CUSTOM_TEMPLATES, this.encode(list));
        if (window.FirebaseSync) window.FirebaseSync.scheduleSync();
    },

    clearAll() {
        Object.values(this.KEYS).forEach(k => localStorage.removeItem(k));
    }
};
