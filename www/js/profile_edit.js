document.addEventListener("DOMContentLoaded", () => {
    const profileTab = document.getElementById("tab-profile");
    if (!profileTab) return;

    // 1. Profil bo'limiga "Tahrirlash" tugmasini qo'shish
    const editBtnWrap = document.createElement("div");
    editBtnWrap.className = "mb-3 flex justify-end";
    editBtnWrap.innerHTML = `
        <button onclick="openProfileEditModal()" class="ripple-btn px-4 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30 text-xs font-bold flex items-center gap-1.5">
            ✏️ Ma'lumotlarni tahrirlash
        </button>
    `;
    profileTab.prepend(editBtnWrap);

    // 2. Tahrirlash oynasini (Modal) yaratish
    const modal = document.createElement("div");
    modal.id = "profile-edit-modal";
    modal.className = "hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4";
    modal.innerHTML = `
        <div class="glass-card w-full max-w-md rounded-3xl p-5 border border-slate-700 space-y-3 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 class="font-extrabold text-base text-white">✏️ Profilni tahrirlash</h3>
                <button onclick="closeProfileEditModal()" class="text-slate-400 hover:text-white text-lg font-bold px-2">✕</button>
            </div>
            <div class="space-y-2.5">
                <input id="edit-lastname" type="text" maxlength="25" placeholder="Familiyangiz" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none" />
                <input id="edit-firstname" type="text" maxlength="25" placeholder="Ismingiz" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none" />
                <input id="edit-patronymic" type="text" maxlength="30" placeholder="Sharifingiz" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none" />
                <input id="edit-phone" type="text" placeholder="+998 XX XXX XX XX" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none" />
                <select id="edit-region" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none"><option value="">Viloyatingizni tanlang</option></select>
                <select id="edit-district" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none"><option value="">Tumanni tanlang</option></select>
                <input id="edit-street" type="text" maxlength="80" placeholder="Ko‘cha, uy raqami" class="w-full px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 outline-none" />
            </div>
            <div class="flex gap-2 pt-2">
                <button onclick="closeProfileEditModal()" class="flex-1 py-2.5 rounded-2xl bg-slate-800 text-slate-300 font-bold text-sm">Bekor qilish</button>
                <button onclick="saveProfileEdit()" class="flex-1 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm">Saqlash</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Jonli cheklovlarni ulash
    const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("input", () => { el.value = fn(el.value); });
    };
    bind("edit-lastname", v => sanitizeSingleName(v, false).slice(0, 25));
    bind("edit-firstname", v => sanitizeSingleName(v, false).slice(0, 25));
    bind("edit-patronymic", v => sanitizeSingleName(v, true).slice(0, 30));
    bind("edit-phone", Validators.formatUzPhone);

    const regSel = document.getElementById("edit-region");
    const distSel = document.getElementById("edit-district");
    if (typeof UZ_REGIONS !== "undefined") {
        Object.keys(UZ_REGIONS).forEach(r => {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = r;
            regSel.appendChild(opt);
        });
        regSel.addEventListener("change", () => fillEditDistricts(regSel.value, ""));
    }
});

function fillEditDistricts(region, selectedDistrict) {
    const distSel = document.getElementById("edit-district");
    distSel.innerHTML = '<option value="">Tumanni tanlang</option>';
    if (region && typeof UZ_REGIONS !== "undefined" && UZ_REGIONS[region]) {
        UZ_REGIONS[region].forEach(d => {
            const opt = document.createElement("option");
            opt.value = d;
            opt.textContent = d;
            if (d === selectedDistrict) opt.selected = true;
            distSel.appendChild(opt);
        });
    }
}

window.openProfileEditModal = function() {
    const user = StorageManager.getUser();
    if (!user) return;
    const parts = (user.fio || "").split(" ");
    document.getElementById("edit-lastname").value = user.last || parts[0] || "";
    document.getElementById("edit-firstname").value = user.first || parts[1] || "";
    document.getElementById("edit-patronymic").value = user.patr || parts.slice(2).join(" ") || "";
    document.getElementById("edit-phone").value = user.phone || "+998 ";
    document.getElementById("edit-region").value = user.region || "";
    fillEditDistricts(user.region || "", user.district || "");
    document.getElementById("edit-street").value = user.street || user.address || "";
    document.getElementById("profile-edit-modal").classList.remove("hidden");
};

window.closeProfileEditModal = function() {
    document.getElementById("profile-edit-modal").classList.add("hidden");
};

window.saveProfileEdit = function() {
    const last = sanitizeSingleName(document.getElementById("edit-lastname").value, false).trim();
    const first = sanitizeSingleName(document.getElementById("edit-firstname").value, false).trim();
    const patr = sanitizeSingleName(document.getElementById("edit-patronymic").value, true).trim();
    const phone = document.getElementById("edit-phone").value.trim();
    const region = document.getElementById("edit-region").value;
    const district = document.getElementById("edit-district").value;
    const street = document.getElementById("edit-street").value.trim();

    if (last.length < 2) return showToast("Familiyangizni to‘g‘ri kiriting!", "error");
    if (first.length < 2) return showToast("Ismingizni to‘g‘ri kiriting!", "error");
    if (patr.length < 3) return showToast("Sharifingizni to‘g‘ri kiriting!", "error");
    if (!Validators.isValidUzPhone(phone)) return showToast("Telefon formati: +998 XX XXX XX XX", "error");
    if (!region) return showToast("Viloyatingizni tanlang!", "error");
    if (!district) return showToast("Tumanni tanlang!", "error");
    if (street.length < 5) return showToast("Ko‘cha va uy manzilingizni to‘liq kiriting!", "error");

    const user = StorageManager.getUser() || {};
    user.last = last;
    user.first = first;
    user.patr = patr;
    user.fio = `${last} ${first} ${patr}`;
    user.phone = phone;
    user.region = region;
    user.district = district;
    user.street = street;
    user.address = `${region}, ${district}, ${street}`;

    StorageManager.saveUser(user);
    closeProfileEditModal();
    if (typeof renderProfile === "function") renderProfile();
    showToast("Profil ma'lumotlari yangilandi ✓", "success");
};
