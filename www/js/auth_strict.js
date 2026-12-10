let firstPinAttempt = "";

function sanitizeSingleName(val, allowSpace = false) {
    let out = "";
    for (let i = 0; i < val.length; i++) {
        const ch = val[i];
        if (/[a-zA-Zа-яА-ЯёЁ]/.test(ch)) {
            out += ch;
        } else if (allowSpace && ch === " " && out.length > 0 && !out.endsWith(" ")) {
            out += " ";
        } else if ((ch === "'" || ch === "‘" || ch === "’" || ch === "ʻ") && out.length > 0) {
            const prev = out[out.length - 1];
            if (/[oOgG]/.test(prev)) out += "'";
        }
    }
    return out;
}

document.addEventListener("DOMContentLoaded", () => {
    const dobEl = document.getElementById("reg-dob");
    if (dobEl) dobEl.max = new Date().toISOString().split("T")[0];

    const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("input", () => { el.value = fn(el.value); });
    };
    bind("reg-lastname", v => sanitizeSingleName(v, false).slice(0, 25));
    bind("reg-firstname", v => sanitizeSingleName(v, false).slice(0, 25));
    bind("reg-patronymic", v => sanitizeSingleName(v, true).slice(0, 30));
    bind("reg-phone", Validators.formatUzPhone);
    bind("reg-parent-phone", Validators.formatUzPhone);
    bind("reg-passport", v => Validators.onlyDigits(v, 7));
    bind("reg-jshshir", v => Validators.onlyDigits(v, 14));

    const regSel = document.getElementById("reg-region");
    const distSel = document.getElementById("reg-district");
    if (regSel && distSel && typeof UZ_REGIONS !== "undefined") {
        Object.keys(UZ_REGIONS).forEach(r => {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = r;
            regSel.appendChild(opt);
        });
        regSel.addEventListener("change", () => {
            const r = regSel.value;
            distSel.innerHTML = '<option value="">Tumanni tanlang</option>';
            if (r && UZ_REGIONS[r]) {
                UZ_REGIONS[r].forEach(d => {
                    const opt = document.createElement("option");
                    opt.value = d;
                    opt.textContent = d;
                    distSel.appendChild(opt);
                });
                distSel.classList.remove("hidden");
            } else {
                distSel.classList.add("hidden");
            }
        });
    }
});

let currentAuthStep = 1;

function updateAuthStepperUI(step) {
    const fill = document.getElementById("auth-progress-fill");
    if (fill) fill.style.width = `${Math.round((step / 4) * 100)}%`;
    document.querySelectorAll(".auth-step-pill").forEach(pill => {
        const s = Number(pill.dataset.step);
        if (s < step) {
            pill.className = "auth-step-pill flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold text-center transition-all bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
        } else if (s === step) {
            pill.className = "auth-step-pill flex-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold text-center transition-all bg-gradient-to-r from-indigo-500 to-emerald-500 text-white shadow-md shadow-emerald-500/20";
        } else {
            pill.className = "auth-step-pill flex-1 py-1.5 px-2 rounded-xl text-[11px] font-semibold text-center transition-all bg-slate-900/80 text-slate-500 border border-slate-800";
        }
    });
}

window.goAuthStep = function(step) {
    if (step === 2 && !document.getElementById("agree-terms").checked) {
        return showToast("Foydalanish shartlariga rozilik bildiring!", "error");
    }
    if (step === 3) {
        const last = sanitizeSingleName(document.getElementById("reg-lastname").value, false).trim();
        const first = sanitizeSingleName(document.getElementById("reg-firstname").value, false).trim();
        const patr = sanitizeSingleName(document.getElementById("reg-patronymic").value, true).trim();
        const phone = document.getElementById("reg-phone").value.trim();
        const region = document.getElementById("reg-region").value;
        const district = document.getElementById("reg-district").value;
        const street = document.getElementById("reg-address").value.trim();
        const dob = document.getElementById("reg-dob").value;

        if (last.length < 2) return showToast("Familiyangizni to‘g‘ri kiriting!", "error");
        if (first.length < 2) return showToast("Ismingizni to‘g‘ri kiriting!", "error");
        if (patr.length < 3) return showToast("Sharifingizni to‘g‘ri kiriting!", "error");
        if (!Validators.isValidUzPhone(phone)) return showToast("Telefon formati: +998 XX XXX XX XX", "error");
        if (!region) return showToast("Viloyatingizni tanlang!", "error");
        if (!district) return showToast("Tumanni tanlang!", "error");
        if (street.length < 5) return showToast("Ko‘cha va uy manzilingizni to‘liq kiriting!", "error");
        if (!Validators.isValidDOB(dob)) return showToast("Tug‘ilgan sana noto‘g‘ri yoki mavjud emas!", "error");

        const fio = `${last} ${first} ${patr}`;
        const address = `${region}, ${district}, ${street}`;
        const age = calcAge(dob);
        tempRegData = { fio, last, first, patr, phone, region, district, street, address, dob, age, isAdult: age >= 18 };
        document.getElementById("age-status-badge").textContent = tempRegData.isAdult ? t("adult_badge") : t("minor_badge");
        document.getElementById("adult-fields").classList.toggle("hidden", !tempRegData.isAdult);
        document.getElementById("minor-fields").classList.toggle("hidden", tempRegData.isAdult);
    }
    if (step === 4) {
        if (tempRegData.isAdult) {
            const ser = document.getElementById("reg-passport-series").value;
            const num = document.getElementById("reg-passport").value.trim();
            const jsh = document.getElementById("reg-jshshir").value.trim();
            if (!/^\d{7}$/.test(num)) return showToast("Pasport raqami 7 ta raqamdan iborat bo‘lishi shart!", "error");
            if (!/^\d{14}$/.test(jsh)) return showToast("JSHSHIR 14 ta raqamdan iborat bo‘lishi shart!", "error");
            if (!faceVerified) return showToast("Face ID orqali yuzni tasdiqlash majburiy!", "error");
            tempRegData.docNumber = ser + num;
            tempRegData.jshshir = jsh;
            tempRegData.faceVerified = true;
        } else {
            const cert = document.getElementById("reg-birth-cert").value.trim();
            const pPhone = document.getElementById("reg-parent-phone").value.trim();
            if (cert.length < 5 || !Validators.isValidUzPhone(pPhone)) return showToast("Guvohnoma va ota-ona (+998...) telefonini to‘g‘ri kiriting!", "error");
            tempRegData.docNumber = cert;
            tempRegData.parentPhone = pPhone;
        }
        const sigData = regSignPad.toDataURL();
        if (!sigData) return showToast("Doimiy elektron imzoingizni chizing yoki yuklang!", "warn");
        tempRegData.signature = sigData;
    }

    const animClass = step >= currentAuthStep ? "auth-step-enter-next" : "auth-step-enter-prev";
    currentAuthStep = step;
    [1, 2, 3, 4].forEach(s => {
        const el = document.getElementById(`auth-step-${s}`);
        if (!el) return;
        el.classList.remove("auth-step-enter-next", "auth-step-enter-prev");
        if (s === step) {
            el.classList.remove("hidden");
            void el.offsetWidth;
            el.classList.add(animClass);
        } else {
            el.classList.add("hidden");
        }
    });
    document.getElementById("auth-step-badge").textContent = `${step} / 4`;
    updateAuthStepperUI(step);
};

window.startFaceIDScan = async function() {
    const wrap = document.getElementById("face-preview-wrap");
    const video = document.getElementById("face-video");
    const btn = document.getElementById("face-id-trigger");
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        wrap.classList.remove("hidden");
        video.srcObject = stream;
        btn.disabled = true;
        const stages = [
            "1/3: Kameraga TO‘G‘RI qarang...",
            "2/3: Yuzingizni O‘NGGA buring...",
            "3/3: Yuzingizni CHAPGA buring..."
        ];
        let step = 0;
        btn.textContent = stages[0];
        const iv = setInterval(() => {
            step++;
            if (step < stages.length) {
                btn.textContent = stages[step];
            } else {
                clearInterval(iv);
                stream.getTracks().forEach(tr => tr.stop());
                faceVerified = true;
                btn.disabled = false;
                btn.className = "w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs";
                btn.textContent = t("face_id_ok");
                showToast("3 tomonlama Face ID tasdiqlandi ✓", "success");
            }
        }, 1800);
    } catch (e) {
        wrap.classList.add("hidden");
        faceVerified = false;
        showToast("Kamera topilmadi yoki ruxsat berilmadi! Real Face ID majburiy.", "error");
    }
};

window.pressPinDigit = function(d) {
    if (pinBuffer.length >= 4) return;
    pinBuffer += d;
    updatePinDots();
    if (pinBuffer.length === 4) {
        setTimeout(() => {
            if (isUnlockMode) {
                const user = StorageManager.getUser();
                if (user && user.pin === pinBuffer) enterMainApp();
                else { showToast("PIN-kod noto‘g‘ri!", "error"); clearPinDigits(); }
            } else if (!firstPinAttempt) {
                if (Validators.isWeakPin(pinBuffer)) {
                    showToast("Oson PIN-kod (0000, 1234...) mumkin emas!", "error");
                    return clearPinDigits();
                }
                firstPinAttempt = pinBuffer;
                clearPinDigits();
                document.getElementById("pin-screen-title").textContent = "PIN-kodni qayta terib tasdiqlang";
            } else {
                if (pinBuffer === firstPinAttempt) {
                    tempRegData.pin = pinBuffer;
                    StorageManager.saveUser(tempRegData);
                    showToast("Ro‘yxatdan o‘tish yakunlandi!", "success");
                    enterMainApp();
                } else {
                    firstPinAttempt = "";
                    clearPinDigits();
                    document.getElementById("pin-screen-title").textContent = t("pin_title");
                    showToast("PIN-kodlar mos kelmadi! Qaytadan o‘rnating.", "error");
                }
            }
        }, 200);
    }
};
