// ===== To'garaklar sahifasi =====
const CATEGORY_ICONS = { IT: "💻", Sport: "⚽", Til: "🗣️", "San'at": "🎨", Fan: "🔬" };

// Har bir kategoriya uchun rang klassi
const CATEGORY_STYLES = { IT: "it", Sport: "sport", Til: "til", "San'at": "art", Fan: "science" };

// Server ishlamasa ko'rsatiladigan demo ma'lumotlar
const DEMO_CLUBS = [
    { _id: "d1", name: "Dasturlash to'garagi", description: "Web va mobil ilovalar yaratishni noldan o'rganamiz", category: "IT" },
    { _id: "d2", name: "Robototexnika", description: "Arduino yordamida aqlli robotlar yasaymiz", category: "IT" },
    { _id: "d3", name: "Kiberxavfsizlik klubi", description: "Tarmoq xavfsizligi va CTF musobaqalariga tayyorgarlik", category: "IT" },
    { _id: "d4", name: "Shaxmat to'garagi", description: "Har payshanba soat 15:00 da mashg'ulot", category: "Sport" },
    { _id: "d5", name: "Futbol jamoasi", description: "Universitet chempionatiga tayyorgarlik", category: "Sport" },
    { _id: "d6", name: "Stol tennisi", description: "Boshlovchilar va tajribalilar uchun guruhlar", category: "Sport" },
    { _id: "d7", name: "Ingliz tili klubi", description: "Speaking va debatlar orqali tilni rivojlantiramiz", category: "Til" },
    { _id: "d8", name: "Koreys tili to'garagi", description: "Hangul alifbosidan TOPIK imtihonigacha", category: "Til" },
    { _id: "d9", name: "Rassomlik studiyasi", description: "Akvarel, grafika va raqamli rasm chizish", category: "San'at" },
    { _id: "d10", name: "Teatr studiyasi", description: "Sahna nutqi, aktyorlik mahorati va spektakllar", category: "San'at" },
    { _id: "d11", name: "Yosh fiziklar klubi", description: "Qiziqarli tajribalar va olimpiadalarga tayyorgarlik", category: "Fan" },
    { _id: "d12", name: "Ekologiya klubi", description: "Daraxt ekish aksiyalari va tabiatni asrash loyihalari", category: "Fan" }
];

const clubList = document.getElementById("clubList");
const searchInput = document.getElementById("search");
const filterButtons = document.querySelectorAll(".filter-btn");

let clubs = [];
let currentCategory = "all";

// --- Yuklanish holati (skeleton) ---
function showSkeleton() {
    clubList.innerHTML = '<div class="card skeleton"></div>'.repeat(6);
}

// --- To'garaklarni chiqarish ---
function showClubs(list) {
    if (list.length === 0) {
        clubList.innerHTML = '<p class="empty">Hech narsa topilmadi 😕</p>';
        return;
    }

    clubList.innerHTML = list.map((club, index) => `
        <div class="card fade-up cat-${CATEGORY_STYLES[club.category] || "default"}" style="animation-delay: ${index * 0.05}s">
            <div class="card-top">
                <div class="card-icon">${CATEGORY_ICONS[club.category] || "🏛️"}</div>
                <span class="tag">${club.category || "Umumiy"}</span>
            </div>
            <h3>${club.name}</h3>
            <p>${club.description || "Tavsif qo'shilmagan"}</p>
            <div class="card-footer">
                <span>✨ A'zolik ochiq</span>
                <button class="btn btn-sm" onclick="joinClub(this)">A'zo bo'lish</button>
            </div>
        </div>
    `).join("");
}

// --- Qidiruv va filtr ---
function applyFilters() {
    const text = searchInput.value.toLowerCase();

    const filtered = clubs.filter((club) => {
        const matchCategory = currentCategory === "all" || club.category === currentCategory;
        const matchText = club.name.toLowerCase().includes(text);
        return matchCategory && matchText;
    });

    showClubs(filtered);
}

searchInput.addEventListener("input", applyFilters);

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        button.classList.add("active");
        currentCategory = button.dataset.category;
        applyFilters();
    });
});

// --- A'zo bo'lish (faqat tizimga kirganlar uchun) ---
function joinClub(button) {
    if (!getUser()) {
        showToast("A'zo bo'lish uchun avval tizimga kiring", "error");
        setTimeout(() => (window.location.href = "login.html"), 1200);
        return;
    }
    button.textContent = "✅ A'zosiz";
    button.disabled = true;
    showToast("To'garakka a'zo bo'ldingiz! 🎉");
}

// --- Backenddan yuklash ---
async function loadClubs() {
    showSkeleton();
    try {
        const data = await apiRequest("/clubs");
        clubs = Array.isArray(data) ? data : data.clubs || data.data || [];
    } catch (error) {
        clubs = DEMO_CLUBS;
        showToast("Server bilan aloqa yo'q — demo ma'lumotlar ko'rsatilmoqda", "error");
    }
    applyFilters();
}

loadClubs();