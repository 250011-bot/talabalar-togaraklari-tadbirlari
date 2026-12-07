// ===== Bosh sahifa =====
const upcomingBox = document.getElementById("upcomingEvents");
const announcementBox = document.getElementById("latestAnnouncements");
let upcoming = [];

// Tizimga kirgan foydalanuvchiga "Ro'yxatdan o'tish" o'rniga foydali tugmalar
const currentUser = getUser();
if (currentUser) {
    const isLeader = currentUser.role === "rahbar";
    document.getElementById("heroButtons").innerHTML = `
        <a href="events.html" class="btn btn-lg">${t("home.ctaEvents")}</a>
        <a href="${isLeader ? "dashboard.html" : "profile.html"}" class="btn btn-lg btn-outline">
            ${t(isLeader ? "home.ctaDashboard" : "home.ctaProfile")}
        </a>`;
}

// --- Raqamlarni 0 dan sanab chiqarish ---
function countUp(el, target) {
    if (!target || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.textContent = target;
        return;
    }
    const start = performance.now();
    const tick = (now) => {
        const progress = Math.min((now - start) / 900, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

async function loadStats() {
    const fields = document.querySelectorAll("[data-stat]");
    try {
        const stats = await apiRequest("/stats");
        fields.forEach((el) => countUp(el, stats[el.dataset.stat] || 0));
    } catch {
        fields.forEach((el) => (el.textContent = "—"));
    }
}

async function loadUpcoming() {
    upcomingBox.innerHTML = skeletonCards(3);
    try {
        upcoming = toArray(await apiRequest("/events?upcoming=true&limit=3"));
        renderUpcoming();
    } catch (error) {
        upcomingBox.innerHTML = errorState(error.message);
    }
}

function renderUpcoming() {
    upcomingBox.innerHTML = upcoming.length
        ? upcoming.map(eventCard).join("")
        : emptyState(t("home.noUpcoming"), "📅");
}

async function loadAnnouncements() {
    announcementBox.innerHTML = skeletonCards(2, "skeleton-sm");
    try {
        const list = toArray(await apiRequest("/announcements?limit=3"));
        announcementBox.innerHTML = list.length
            ? list.map(announcementCard).join("")
            : emptyState(t("ann.empty"), "📢");
    } catch (error) {
        announcementBox.innerHTML = errorState(error.message);
    }
}

upcomingBox.addEventListener("click", (e) =>
    handleCardAction(e, {
        onEvent: (event) => { replaceById(upcoming, event); renderUpcoming(); },
        onRetry: loadUpcoming,
        onStale: loadUpcoming,
    })
);
announcementBox.addEventListener("click", (e) => handleCardAction(e, { onRetry: loadAnnouncements }));

loadStats();
loadUpcoming();
loadAnnouncements();
