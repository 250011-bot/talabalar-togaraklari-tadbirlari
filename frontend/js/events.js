// ===== Tadbirlar sahifasi: ro'yxat va kalendar =====
const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
const WEEKDAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

// Server ishlamasa ko'rsatiladigan demo ma'lumotlar
const DEMO_EVENTS = [
    { _id: "e1", title: "Hackathon 2026", description: "24 soatlik dasturlash musobaqasi, g'oliblarga sovrinlar", date: "2026-12-08T10:00", location: "2-10PC xona", club: { name: "Dasturlash to'garagi" } },
    { _id: "e2", title: "Speaking Club: Future Tech", description: "Texnologiyalar haqida ingliz tilida suhbat", date: "2026-12-10T16:00", location: "3-05 xona", club: { name: "Ingliz tili klubi" } },
    { _id: "e3", title: "Shaxmat turniri", description: "Universitet chempionligi uchun bellashuv", date: "2026-12-12T15:00", location: "Aktlar zali", club: { name: "Shaxmat to'garagi" } },
    { _id: "e4", title: "CTF musobaqasi", description: "Jamoaviy kiberxavfsizlik bellashuvi", date: "2026-12-15T11:00", location: "2-13PC xona", club: { name: "Kiberxavfsizlik klubi" } },
    { _id: "e5", title: "Rasm ko'rgazmasi", description: "Talabalarning qishki ijod namunalari", date: "2026-12-17T14:00", location: "Kutubxona foyesi", club: { name: "Rassomlik studiyasi" } },
    { _id: "e6", title: "Futbol: fakultetlararo final", description: "FIT va Iqtisodiyot fakultetlari o'yini", date: "2026-12-19T17:00", location: "Universitet stadioni", club: { name: "Futbol jamoasi" } },
    { _id: "e7", title: "Debat kechasi", description: "Ingliz tilida qizg'in bahslar", date: "2026-12-20T16:00", location: "3-05 xona", club: { name: "Ingliz tili klubi" } },
    { _id: "e8", title: "Robotlar ko'rgazmasi", description: "Talabalar yasagan robotlar namoyishi", date: "2026-12-24T11:00", location: "A-blok foyesi", club: { name: "Robototexnika" } },
    { _id: "e9", title: "Yangi yil spektakli", description: "Teatr studiyasining bayramona premyerasi", date: "2026-12-28T18:00", location: "Katta zal", club: { name: "Teatr studiyasi" } },
    { _id: "e10", title: "Ekologik aksiya", description: "Kampus hududiga 100 ta ko'chat ekamiz", date: "2027-01-10T09:00", location: "Kampus bog'i", club: { name: "Ekologiya klubi" } }
];

const eventList = document.getElementById("eventList");
const calendarView = document.getElementById("calendarView");
const calendarGrid = document.getElementById("calendarGrid");
const monthTitle = document.getElementById("monthTitle");
const dayEvents = document.getElementById("dayEvents");
const viewButtons = document.querySelectorAll("[data-view]");

let events = [];
let viewDate = new Date();

// --- Yordamchi funksiyalar ---
function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
           a.getMonth() === b.getMonth() &&
           a.getDate() === b.getDate();
}

function formatTime(date) {
    return date.toTimeString().slice(0, 5);
}

function clubName(event) {
    return (event.club && event.club.name) || "To'garak";
}

// --- Bitta tadbir kartochkasi ---
function eventCard(event, index) {
    const date = new Date(event.date);
    return `
        <div class="card event-card fade-up" style="animation-delay: ${index * 0.06}s">
            <div class="date-badge">
                <strong>${date.getDate()}</strong>
                <span>${MONTHS[date.getMonth()].slice(0, 3)}</span>
            </div>
            <div class="event-body">
                <h3>${event.title}</h3>
                <p>${event.description || ""}</p>
                <div class="event-meta">
                    <span>🕒 ${formatTime(date)}</span>
                    <span>📍 ${event.location || "—"}</span>
                    <span>🏷️ ${clubName(event)}</span>
                </div>
                <button class="btn btn-sm" onclick="registerEvent(this)">Ro'yxatdan o'tish</button>
            </div>
        </div>
    `;
}

// --- Ro'yxat ko'rinishi ---
function renderList() {
    const sorted = [...events].sort((a, b) => new Date(a.date) - new Date(b.date));
    eventList.innerHTML = sorted.length
        ? sorted.map(eventCard).join("")
        : '<p class="empty">Hozircha tadbirlar yo\'q 📭</p>';
}

// --- Kalendar ko'rinishi ---
function renderCalendar() {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    monthTitle.textContent = `${MONTHS[month]} ${year}`;

    // Oy qaysi hafta kunidan boshlanadi (dushanba = 0)
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();

    let html = WEEKDAYS.map((w) => `<div class="weekday">${w}</div>`).join("");
    html += '<div class="day empty"></div>'.repeat(offset);

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const count = events.filter((e) => isSameDay(new Date(e.date), date)).length;

        const classes = ["day"];
        if (count) classes.push("has-event");
        if (isSameDay(date, today)) classes.push("today");

        html += `
            <div class="${classes.join(" ")}" onclick="showDay(${year}, ${month}, ${day}, this)">
                <span>${day}</span>
                ${count ? `<small>${count} ta tadbir</small>` : ""}
            </div>
        `;
    }

    calendarGrid.innerHTML = html;
    dayEvents.innerHTML = '<p class="hint">Tadbirlarni ko\'rish uchun kunni tanlang 👆</p>';
}

// --- Tanlangan kun tadbirlari ---
function showDay(year, month, day, cell) {
    document.querySelectorAll(".day.selected").forEach((c) => c.classList.remove("selected"));
    cell.classList.add("selected");

    const date = new Date(year, month, day);
    const list = events.filter((e) => isSameDay(new Date(e.date), date));

    dayEvents.innerHTML = `<h3 class="day-title">${day}-${MONTHS[month].toLowerCase()}</h3>` +
        (list.length
            ? `<div class="grid">${list.map(eventCard).join("")}</div>`
            : '<p class="empty">Bu kunda tadbir yo\'q</p>');
}

// --- Oylarni almashtirish ---
document.getElementById("prevMonth").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    renderCalendar();
});

// --- Ro'yxat / Kalendar almashtirish ---
viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
        viewButtons.forEach((b) => b.classList.remove("active"));
        button.classList.add("active");

        const isCalendar = button.dataset.view === "calendar";
        eventList.classList.toggle("hidden", isCalendar);
        calendarView.classList.toggle("hidden", !isCalendar);
        if (isCalendar) renderCalendar();
    });
});

// --- Tadbirga yozilish (faqat tizimga kirganlar uchun) ---
function registerEvent(button) {
    if (!getUser()) {
        showToast("Ro'yxatdan o'tish uchun avval tizimga kiring", "error");
        setTimeout(() => (window.location.href = "login.html"), 1200);
        return;
    }
    button.textContent = "✅ Ro'yxatdasiz";
    button.disabled = true;
    showToast("Tadbirga muvaffaqiyatli yozildingiz! 🎉");
}

// --- Backenddan yuklash ---
async function loadEvents() {
    eventList.innerHTML = '<div class="card skeleton"></div>'.repeat(4);
    try {
        const data = await apiRequest("/events");
        events = Array.isArray(data) ? data : data.events || data.data || [];
    } catch (error) {
        events = DEMO_EVENTS;
        showToast("Server bilan aloqa yo'q — demo ma'lumotlar ko'rsatilmoqda", "error");
    }
    renderList();
}

loadEvents();