const Validators = {
    // 1. F.I.O: faqat harf, probel va faqat o'/g' harflaridan keyin apostrof
    sanitizeFIO(val) {
        let out = "";
        for (let i = 0; i < val.length; i++) {
            const ch = val[i];
            if (/[a-zA-Zа-яА-ЯёЁ\s]/.test(ch)) {
                out += ch;
            } else if ((ch === "'" || ch === "‘" || ch === "’" || ch === "ʻ") && out.length > 0) {
                const prev = out[out.length - 1];
                if (/[oOgG]/.test(prev)) out += "'";
            }
        }
        return out.replace(/\s{2,}/g, " ");
    },

    // 2. Telefon maskasi: +998 XX XXX XX XX
    formatUzPhone(val) {
        let digits = val.replace(/\D/g, "");
        if (digits.startsWith("998")) digits = digits.slice(3);
        digits = digits.slice(0, 9);
        let res = "+998";
        if (digits.length > 0) res += " " + digits.slice(0, 2);
        if (digits.length > 2) res += " " + digits.slice(2, 5);
        if (digits.length > 5) res += " " + digits.slice(5, 7);
        if (digits.length > 7) res += " " + digits.slice(7, 9);
        return res;
    },

    isValidUzPhone(val) {
        return /^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(val.trim());
    },

    // 3. Tug'ilgan sana: 1920-yildan bugungacha, mavjud sana
    isValidDOB(dobStr) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) return false;
        const [y, m, d] = dobStr.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return false;
        const now = new Date();
        return y >= 1920 && dt <= now;
    },

    // 4. Faqat raqam qoldirish (Pasport raqami va JSHSHIR uchun)
    onlyDigits(val, maxLen) {
        return val.replace(/\D/g, "").slice(0, maxLen);
    },

    // 5. Oson PIN-kodlarni tekshirish
    isWeakPin(pin) {
        const weak = ["0000","1111","2222","3333","4444","5555","6666","7777","8888","9999","1234","4321","0123","3210","2580","1212","2024","2025","2026"];
        return weak.includes(pin);
    }
};
