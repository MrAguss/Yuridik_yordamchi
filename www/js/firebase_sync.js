/**
 * LexPro — Firebase Auth + Cloud Firestore Sinxronizatsiya Moduli
 * Agar Firebase konfiguratsiyasi kiritilmagan bo'lsa, ilova oddiy localStorage rejimida xatosiz ishlayveradi.
 */
(function () {
    "use strict";

    const CFG_KEY = "lexpro_firebase_config_v1";
    const SYNC_KEYS = [
        "lexpro_user_profile_v1",
        "lexpro_saved_docs_v1",
        "lexpro_custom_templates_v1",
        "lexpro_chat_sessions_v1",
        "lexpro_games_stats_v1"
    ];

    const FB_SCRIPTS = [
        "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
        "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js",
        "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"
    ];

    let app = null;
    let auth = null;
    let db = null;
    let currentUser = null;
    let syncTimer = null;
    let sdkLoadPromise = null;
    let authListenerBound = false;

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function loadFirebaseScripts() {
        if (typeof firebase !== "undefined" && firebase.auth && firebase.firestore) {
            return Promise.resolve(true);
        }
        if (sdkLoadPromise) return sdkLoadPromise;
        sdkLoadPromise = FB_SCRIPTS.reduce((chain, src) => {
            return chain.then(() => new Promise((resolve, reject) => {
                if (document.querySelector(`script[src="${src}"]`)) return resolve();
                const s = document.createElement("script");
                s.src = src;
                s.async = false;
                s.onload = () => resolve();
                s.onerror = () => reject(new Error("Firebase SDK yuklanmadi: " + src));
                document.head.appendChild(s);
            }));
        }, Promise.resolve()).then(() => true).catch((err) => {
            console.warn("[Firebase] SDK yuklashda xatolik:", err);
            sdkLoadPromise = null;
            return false;
        });
        return sdkLoadPromise;
    }

    function getStoredConfig() {
        try {
            const raw = localStorage.getItem(CFG_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.apiKey && parsed.projectId) return parsed;
            }
        } catch {}
        if (window.LEXPRO_FIREBASE_CONFIG && window.LEXPRO_FIREBASE_CONFIG.apiKey && window.LEXPRO_FIREBASE_CONFIG.projectId) {
            return window.LEXPRO_FIREBASE_CONFIG;
        }
        return null;
    }

    function saveConfig(cfgObj) {
        if (!cfgObj || !cfgObj.apiKey || !cfgObj.projectId) {
            throw new Error("apiKey va projectId majburiy!");
        }
        localStorage.setItem(CFG_KEY, JSON.stringify(cfgObj));
        init();
    }

    function clearConfig() {
        localStorage.removeItem(CFG_KEY);
        currentUser = null;
        auth = null;
        db = null;
        app = null;
        authListenerBound = false;
        updateUI();
    }

    function isConfigured() {
        return Boolean(getStoredConfig() && typeof firebase !== "undefined");
    }

    function init() {
        const cfg = getStoredConfig();
        if (!cfg) {
            updateUI();
            return false;
        }
        if (typeof firebase === "undefined" || !firebase.auth || !firebase.firestore) {
            updateUI();
            loadFirebaseScripts().then((loaded) => {
                if (loaded) init();
            });
            return false;
        }
        try {
            if (!firebase.apps || !firebase.apps.length) {
                app = firebase.initializeApp(cfg);
            } else {
                app = firebase.app();
            }
            auth = firebase.auth();
            db = firebase.firestore();

            if (!authListenerBound) {
                authListenerBound = true;
                auth.onAuthStateChanged(async (user) => {
                    currentUser = user || null;
                    if (currentUser) {
                        await pullFromCloud();
                    }
                    updateUI();
                });
            }
            updateUI();
            return true;
        } catch (err) {
            console.warn("[Firebase] Init xatoligi:", err);
            updateUI();
            return false;
        }
    }

    async function signInWithGoogle() {
        if (!getStoredConfig()) {
            if (typeof showToast === "function") {
                showToast("Avval Admin Panel → AI & API bo‘limida Firebase Config kiriting!", "warn");
            }
            return;
        }
        if (!auth) {
            const loaded = await loadFirebaseScripts();
            if (!loaded || !init() || !auth) {
                if (typeof showToast === "function") {
                    showToast("Firebase SDK yuklanmadi (internet aloqasini tekshiring).", "error");
                }
                return;
            }
        }
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            await auth.signInWithPopup(provider);
            if (typeof showToast === "function") showToast("Google hisob bilan kirdingiz ✓", "success");
        } catch (err) {
            if (typeof showToast === "function") showToast("Kirishda xatolik: " + (err.message || err), "error");
        }
    }

    async function signOut() {
        if (!auth) return;
        try {
            await auth.signOut();
            currentUser = null;
            updateUI();
            if (typeof showToast === "function") showToast("Bulutli hisobdan chiqildi", "info");
        } catch {}
    }

    async function syncAllToCloud() {
        if (!db || !currentUser) return false;
        try {
            const payload = {
                updatedAt: new Date().toISOString(),
                email: currentUser.email || "",
                displayName: currentUser.displayName || "",
                data: {}
            };
            SYNC_KEYS.forEach(k => {
                const v = localStorage.getItem(k);
                if (v !== null) payload.data[k] = v;
            });
            await db.collection("lexpro_users").doc(currentUser.uid).set(payload, { merge: true });
            updateUI();
            return true;
        } catch (err) {
            console.warn("[Firebase] Push xatoligi:", err);
            return false;
        }
    }

    async function pullFromCloud() {
        if (!db || !currentUser) return false;
        try {
            const snap = await db.collection("lexpro_users").doc(currentUser.uid).get();
            if (snap.exists) {
                const doc = snap.data() || {};
                const remoteData = doc.data || {};
                let changed = false;
                SYNC_KEYS.forEach(k => {
                    if (typeof remoteData[k] === "string" && remoteData[k] !== localStorage.getItem(k)) {
                        localStorage.setItem(k, remoteData[k]);
                        changed = true;
                    }
                });
                if (changed) {
                    if (typeof updateDashboardMetrics === "function") updateDashboardMetrics();
                    if (typeof renderProfile === "function") renderProfile();
                    if (window.ChatHistory && typeof ChatHistory.init === "function") ChatHistory.init();
                }
            } else {
                await syncAllToCloud();
            }
            return true;
        } catch (err) {
            console.warn("[Firebase] Pull xatoligi:", err);
            return false;
        }
    }

    function scheduleSync() {
        if (!db || !currentUser) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
            syncAllToCloud();
        }, 1200);
    }

    function updateUI() {
        const slot = document.getElementById("firebase-sync-slot");
        if (!slot) return;
        if (!getStoredConfig()) {
            slot.innerHTML = `
                <div class="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>🔥 Firebase ulanmagan (Faqat qurilmada saqlanadi)</span>
                </div>
            `;
            return;
        }
        if (currentUser) {
            const safeLabel = esc(currentUser.email || currentUser.displayName || "Google");
            slot.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                    <div class="min-w-0">
                        <div class="font-bold text-emerald-800 truncate">🔥 Bulut ulangan: ${safeLabel}</div>
                        <div class="text-[10px] text-emerald-600">Chatlar, hujjatlar va XP sinxronlanmoqda</div>
                    </div>
                    <div class="flex gap-1.5 shrink-0">
                        <button type="button" onclick="FirebaseSync.syncAllToCloud().then(()=>showToast('Sinxronlandi ✓','success'))" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]">🔄 Sinxronlash</button>
                        <button type="button" onclick="FirebaseSync.signOut()" class="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold text-[11px]">Chiqish</button>
                    </div>
                </div>
            `;
        } else {
            slot.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                    <span class="font-semibold text-amber-900">🔥 Bulutli saqlash uchun Google bilan kiring:</span>
                    <button type="button" onclick="FirebaseSync.signInWithGoogle()" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px]">Google bilan kirish</button>
                </div>
            `;
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        init();
    });

    window.FirebaseSync = {
        init,
        isConfigured,
        getStoredConfig,
        saveConfig,
        clearConfig,
        signInWithGoogle,
        signOut,
        syncAllToCloud,
        pullFromCloud,
        scheduleSync,
        updateUI,
        getUser: () => currentUser
    };
})();
