// ===== Backend bilan ishlash uchun umumiy funksiyalar =====
const API_URL = "http://localhost:5000/api";

// --- Sessiya (token va foydalanuvchi) ---
function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
}

function saveSession(token, user) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "index.html";
}

// --- Backendga so'rov yuborish ---
async function apiRequest(path, options = {}) {
    const headers = { "Content-Type": "application/json" };

    const token = getToken();
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(API_URL + path, { ...options, headers });
    } catch (error) {
        throw new Error("Serverga ulanib bo'lmadi. Backend ishlayotganini tekshiring.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Xatolik yuz berdi");
    }
    return data;
}

// --- Bildirishnoma (toast) ---
function showToast(text, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = text;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add("show"), 10);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}