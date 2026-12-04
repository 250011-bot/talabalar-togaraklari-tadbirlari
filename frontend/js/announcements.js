// ===== E'lonlar sahifasi =====
const MONTH_NAMES = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

// Server ishlamasa ko'rsatiladigan demo ma'lumotlar
const DEMO_ANNOUNCEMENTS = [
    { _id: "a1", title: "Hackathon uchun ro'yxat ochildi!", text: "8-dekabrdagi Hackathon 2026 ga jamoalar ro'yxatdan o'tishi mumkin. Jamoa 3–4 kishidan iborat bo'ladi.", club: { name: "Dasturlash to'garagi" }, important: true, createdAt: "2026-12-03T09:00" },
    { _id: "a2", title: "Mashg'ulot vaqti o'zgardi", text: "Shu haftadan boshlab mashg'ulotlar payshanba kuni soat 16:00 da bo'ladi.", club: { name: "Shaxmat to'garagi" }, important: false, createdAt: "2026-12-02T14:30" },
    { _id: "a3", title: "Yangi a'zolar qabul qilinmoqda", text: "Koreys tilini noldan o'rganmoqchi bo'lganlar uchun yangi guruh ochildi. Joylar soni cheklangan!", club: { name: "Koreys tili to'garagi" }, important: false, createdAt: "2026-12-01T10:00" },
    { _id: "a4", title: "Final o'yinga muxlislar taklif qilinadi", text: "19-dekabr kuni fakultetlararo final bo'lib o'tadi. Jamoamizni qo'llab-quvvatlashga keling!", club: { name: "Futbol jamoasi" }, important: true, createdAt: "2026-11-30T18:00" },
    { _id: "a5", title: "Ko'rgazma uchun ishlar qabul qilinmoqda", text: "Qishki ko'rgazmaga o'z rasmlaringizni 15-dekabrgacha topshiring.", club: { name: "Rassomlik studiyasi" }, important: false, createdAt: "2026-11-28T11:00" },
    { _id: "a6", title: "Spektakl uchun kasting", text: "Yangi yil spektakliga aktyorlar tanlovi 6-dekabr kuni Katta zalda o'tadi.", club: { name: "Teatr studiyasi" }, important: true, createdAt: "2026-11-27T15:00" }
];

const announcementList = document.getElementById("announcementList");
const filterButtons = document.querySelectorAll("[data-filter]");

let announcements = [];
let currentFilter = "all";

function formatDate(dateString) {
    const date = new Date(dateString);
    return `${date.getDate()}-${MONTH_NAMES[date.getMonth()]}, ${date.toTimeString().slice(0, 5)}`;
}

function showAnnouncements() {
    const list = announcements
        .filter((a) => currentFilter === "all" || a.important)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (list.length === 0) {
        announcementList.innerHTML = '<p class="empty">Hozircha e\'lonlar yo\'q 📭</p>';
        return;
    }

    announcementList.innerHTML = list.map((a, index) => `
        <article class="announcement fade-up ${a.important ? "important" : ""}" style="animation-delay: ${index * 0.06}s">
            <div class="announcement-head">
                <span class="tag">🏷️ ${(a.club && a.club.name) || "UniClub"}</span>
                ${a.important ? '<span class="badge-important">🔥 Muhim</span>' : ""}
            </div>
            <h3>${a.title}</h3>
            <p>${a.text}</p>
            <small>🕒 ${formatDate(a.createdAt)}</small>
        </article>
    `).join("");
}

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        button.classList.add("active");
        currentFilter = button.dataset.filter;
        showAnnouncements();
    });
});

async function loadAnnouncements() {
    announcementList.innerHTML = '<div class="card skeleton"></div>'.repeat(3);
    try {
        const data = await apiRequest("/announcements");
        announcements = Array.isArray(data) ? data : data.announcements || data.data || [];
    } catch (error) {
        announcements = DEMO_ANNOUNCEMENTS;
        showToast("Server bilan aloqa yo'q — demo ma'lumotlar ko'rsatilmoqda", "error");
    }
    showAnnouncements();
}

loadAnnouncements();