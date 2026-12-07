// ===== Backend bilan aloqa, sessiya va umumiy yordamchilar =====

// Lokal tarmoqda backend shu kompyuterning 5000-portida ishlaydi
// (sayt 127.0.0.1, localhost yoki 192.168.x.x orqali ochilsa ham).
// Deploy qilinganda backend manzilini shu yerga yozing: "https://<nom>.onrender.com/api"
const PRODUCTION_API_URL = "";
const API_URL = PRODUCTION_API_URL || `http://${location.hostname || "localhost"}:5000/api`;

// --- Sessiya (token va foydalanuvchi) ---
function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch {
        return null;
    }
}

function saveSession(token, user) {
    if (token) localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}

function logout() {
    clearSession();
    flash(t("common.loggedOut"));
    location.href = "index.html";
}

// --- Sahifalar orasida xabar uzatish (keyingi sahifada toast bo'lib chiqadi) ---
function flash(text, type = "success") {
    sessionStorage.setItem("flash", JSON.stringify({ text, type }));
}

function showFlash() {
    const saved = sessionStorage.getItem("flash");
    if (!saved) return;
    sessionStorage.removeItem("flash");
    try {
        const { text, type } = JSON.parse(saved);
        showToast(text, type);
    } catch { /* buzilgan yozuv — e'tiborsiz */ }
}

// --- Yo'naltirish ---
function currentPage() {
    return location.pathname.split("/").pop() || "index.html";
}

// Kirgandan keyin foydalanuvchi shu sahifaga qaytadi
function goToLogin(message) {
    if (message) flash(message, "error");
    const next = encodeURIComponent(currentPage() + location.search);
    location.href = `login.html?next=${next}`;
}

// Faqat o'z saytimizdagi sahifaga qaytaramiz (begona saytga yo'naltirishdan himoya)
function safeNext(value) {
    return /^[a-z-]+\.html(\?[\w=&%.-]*)?$/i.test(value || "") ? value : null;
}

function homeFor(user) {
    return user && user.role === "rahbar" ? "dashboard.html" : "index.html";
}

// --- Backendga so'rov yuborish ---
// body — oddiy obyekt (JSON ga o'zi aylantiriladi).
// keepSession — 401 kelsa ham sessiyani o'chirmaslik (masalan, joriy parol noto'g'ri bo'lsa)
async function apiRequest(path, { method = "GET", body, keepSession = false } = {}) {
    const headers = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let response;
    try {
        response = await fetch(API_URL + path, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new Error(t("common.offline"));
    }

    const data = await response.json().catch(() => ({}));

    // Token eskirgan yoki foydalanuvchi o'chirilgan — qaytadan kirish kerak
    if (response.status === 401 && token && !keepSession) {
        clearSession();
        goToLogin(t("common.sessionExpired"));
    }

    // Backend xabari tanlangan tilga o'giriladi
    if (data.message) data.message = translateServer(data.message);

    if (!response.ok) {
        const error = new Error(data.message || t("common.error"));
        error.status = response.status;
        throw error;
    }
    return data;
}

// Backend massiv yoki { data: [...] } (sahifalash) qaytarishi mumkin
function toArray(data) {
    return Array.isArray(data) ? data : (data && data.data) || [];
}

// --- Xavfsizlik: matnni HTML ga qo'yishdan oldin zararsizlantirish (XSS dan himoya) ---
const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

// --- Sana va vaqt (oy nomlari tanlangan tilda — i18n.js dagi DATE) ---
const pad = (n) => String(n).padStart(2, "0");

function formatTime(value) {
    const d = new Date(value);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "7-dekabr, 16:00" / "7 декабря, 16:00" / "December 7, 16:00" (boshqa yil bo'lsa yil ham)
function formatDate(value, withTime = true) {
    const d = new Date(value);
    const year = d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() : "";
    const date = DATE.format(d.getDate(), DATE.months[d.getMonth()], year);
    return withTime ? `${date}, ${formatTime(d)}` : date;
}

// "5 daqiqa oldin", "3 soat oldin", "2 kun oldin" yoki to'liq sana
function timeAgo(value) {
    const minutes = Math.round((Date.now() - new Date(value)) / 60000);
    if (minutes < 1) return t("time.now");
    if (minutes < 60) return t("time.minutes", { n: minutes });
    if (minutes < 60 * 24) return t("time.hours", { n: Math.floor(minutes / 60) });
    if (minutes < 60 * 24 * 7) return t("time.days", { n: Math.floor(minutes / 1440) });
    return formatDate(value);
}

// <input type="datetime-local"> uchun: "2026-12-10T16:00"
function toInputDate(value) {
    const d = new Date(value);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${formatTime(d)}`;
}

function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// --- To'garak kategoriyalari (backenddagi ro'yxat bilan bir xil) ---
const CATEGORIES = {
    IT: { icon: "💻", cls: "it" },
    Sport: { icon: "⚽", cls: "sport" },
    Til: { icon: "🗣️", cls: "til" },
    "San'at": { icon: "🎨", cls: "art" },
    Fan: { icon: "🔬", cls: "science" },
};

function categoryOf(name) {
    return CATEGORIES[name] || { icon: "🏛️", cls: "default" };
}

// --- Bildirishnoma (toast) ---
function showToast(text, type = "success") {
    let box = document.getElementById("toasts");
    if (!box) {
        box = document.createElement("div");
        box.id = "toasts";
        box.className = "toasts";
        box.setAttribute("role", "status");
        box.setAttribute("aria-live", "polite");
        document.body.appendChild(box);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = text;
    box.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// --- Tugma bosilganda "yuklanmoqda" holati ---
async function withBusy(button, busyText, task) {
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = busyText;
    try {
        return await task();
    } finally {
        button.disabled = false;
        button.innerHTML = original;
    }
}

// --- Formalar: o'zbekcha xabarlar bilan tekshirish ---
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setFieldError(input, message) {
    const field = input.closest(".field") || input.parentElement;
    let el = field.querySelector(".field-error");
    if (!el) {
        el = document.createElement("small");
        el.className = "field-error";
        el.id = `${input.id}-error`;
        field.appendChild(el);
        input.setAttribute("aria-describedby", el.id);
    }
    el.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
}

// Xato bo'lsa birinchi xatoli maydonga o'tadi va false qaytaradi
function validateForm(form) {
    let firstInvalid = null;
    form.querySelectorAll("input[id], textarea[id], select[id]").forEach((input) => {
        if (input.closest(".hidden") || input.type === "checkbox") return;
        const value = input.type === "password" ? input.value : input.value.trim();
        let message = "";
        if (input.required && !value) message = t("form.required");
        else if (input.type === "email" && value && !EMAIL_REGEX.test(value)) message = t("form.email");
        else if (value && input.minLength > 0 && value.length < input.minLength) message = t("form.minLength", { n: input.minLength });
        else if (input.type === "number" && !input.checkValidity()) message = t("form.number");
        setFieldError(input, message);
        if (message && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
}

// Yozishni boshlaganda xato xabari o'chadi
document.addEventListener("input", (e) => {
    if (e.target.getAttribute && e.target.getAttribute("aria-invalid") === "true") setFieldError(e.target, "");
});

// 👁️ tugmasi — parolni ko'rsatish/yashirish
document.addEventListener("click", (e) => {
    const button = e.target.closest("[data-toggle-password]");
    if (!button) return;
    const input = button.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.textContent = show ? "🙈" : "👁️";
    button.setAttribute("aria-label", t(show ? "password.hide" : "password.show"));
});

// Qidiruvda har harfda emas, yozib bo'lgach ishlash uchun
function debounce(fn, ms = 250) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
}
