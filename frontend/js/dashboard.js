// ===== Rahbar boshqaruv paneli =====
const user = getUser();

let clubs = [];
let events = [];

// Backend massiv yoki obyekt qaytarsa ham ishlashi uchun
function toArray(data, key) {
    return Array.isArray(data) ? data : data[key] || data.data || [];
}

// --- Statistika ---
function renderStats() {
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcoming = events.filter((e) => {
        const date = new Date(e.date);
        return date >= now && date <= weekLater;
    });

    document.getElementById("statClubs").textContent = clubs.length;
    document.getElementById("statEvents").textContent = events.length;
    document.getElementById("statUpcoming").textContent = upcoming.length;
}

// --- To'garaklar jadvali ---
function renderClubTable() {
    const table = document.getElementById("clubTable");

    if (clubs.length === 0) {
        table.innerHTML = '<tr><td colspan="3" class="table-empty">Hozircha to\'garaklar yo\'q</td></tr>';
        return;
    }

    table.innerHTML = clubs.map((club) => `
        <tr>
            <td><strong>${club.name}</strong></td>
            <td><span class="tag">${club.category || "—"}</span></td>
            <td><button class="btn btn-sm btn-danger" onclick="deleteClub('${club._id}')">🗑️ O'chirish</button></td>
        </tr>
    `).join("");
}

// --- Tadbir formasidagi to'garaklar ro'yxati ---
function fillClubSelect() {
    const select = document.getElementById("eventClub");
    select.innerHTML = clubs.length
        ? clubs.map((club) => `<option value="${club._id}">${club.name}</option>`).join("")
        : '<option value="">Avval to\'garak qo\'shing</option>';
}

// --- Ma'lumotlarni yuklash ---
async function loadData() {
    try {
        const [clubData, eventData] = await Promise.all([
            apiRequest("/clubs"),
            apiRequest("/events")
        ]);
        clubs = toArray(clubData, "clubs");
        events = toArray(eventData, "events");
    } catch (error) {
        showToast(error.message, "error");
    }
    renderStats();
    renderClubTable();
    fillClubSelect();
}

// --- Bo'limlarni almashtirish ---
function setupTabs() {
    const tabButtons = document.querySelectorAll("[data-tab]");
    tabButtons.forEach((button) => {
        button.addEventListener("click", () => {
            tabButtons.forEach((b) => b.classList.remove("active"));
            button.classList.add("active");

            ["clubPanel", "eventPanel", "announcementPanel"].forEach((id) => {
                document.getElementById(id).classList.toggle("hidden", id !== button.dataset.tab);
            });
        });
    });
}

// --- Formani yuborish uchun umumiy funksiya ---
function handleForm(formId, path, getData, successText) {
    const form = document.getElementById(formId);
    const button = form.querySelector("button[type='submit']");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Saqlanmoqda...";

        try {
            await apiRequest(path, { method: "POST", body: JSON.stringify(getData()) });
            showToast(successText);
            form.reset();
            loadData();
        } catch (error) {
            showToast(error.message, "error");
        } finally {
            button.disabled = false;
            button.textContent = originalText;
        }
    });
}

// --- To'garakni o'chirish ---
async function deleteClub(id) {
    if (!confirm("Rostdan ham bu to'garakni o'chirmoqchimisiz?")) return;

    try {
        await apiRequest(`/clubs/${id}`, { method: "DELETE" });
        showToast("To'garak o'chirildi");
        loadData();
    } catch (error) {
        showToast(error.message, "error");
    }
}

// --- Sahifani ishga tushirish ---
function init() {
    document.getElementById("welcomeText").textContent =
        `Xush kelibsiz, ${user.name}! To'garaklar, tadbirlar va e'lonlarni boshqaring`;

    setupTabs();

    handleForm("clubForm", "/clubs", () => ({
        name: document.getElementById("clubName").value.trim(),
        category: document.getElementById("clubCategory").value,
        description: document.getElementById("clubDescription").value.trim()
    }), "To'garak qo'shildi! 🎉");

    handleForm("eventForm", "/events", () => ({
        title: document.getElementById("eventTitle").value.trim(),
        club: document.getElementById("eventClub").value,
        date: document.getElementById("eventDate").value,
        location: document.getElementById("eventLocation").value.trim(),
        description: document.getElementById("eventDescription").value.trim()
    }), "Tadbir qo'shildi! 📅");

    handleForm("announcementForm", "/announcements", () => ({
        title: document.getElementById("announcementTitle").value.trim(),
        text: document.getElementById("announcementText").value.trim(),
        important: document.getElementById("announcementImportant").checked
    }), "E'lon joylandi! 📢");

    loadData();
}

// --- Faqat rahbar kira oladi ---
if (!user || user.role !== "rahbar") {
    showToast("Bu sahifa faqat to'garak rahbarlari uchun", "error");
    setTimeout(() => (window.location.href = "login.html"), 1500);
} else {
    init();
}