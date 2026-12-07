// ===== E'lonlar sahifasi =====
const announcementList = document.getElementById("announcementList");
const announcementCount = document.getElementById("announcementCount");
const searchInput = document.getElementById("search");
const filterButtons = document.querySelectorAll("[data-filter]");

const state = { items: [], filter: "all", search: "" };

function render() {
    const q = state.search.trim().toLowerCase();
    const list = state.items
        .filter((a) => state.filter === "all" || a.important)
        .filter((a) => !q || [a.title, a.text, a.club && a.club.name].some((text) => (text || "").toLowerCase().includes(q)));

    announcementCount.textContent = state.items.length ? t("ann.count", { n: list.length }) : "";
    if (list.length) {
        announcementList.innerHTML = list.map(announcementCard).join("");
    } else if (q) {
        announcementList.innerHTML = emptyState(t("common.notFound"), "🔍");
    } else {
        announcementList.innerHTML = emptyState(t(state.filter === "important" ? "ann.emptyImportant" : "ann.empty"), "📭");
    }
}

async function loadAnnouncements() {
    announcementCount.textContent = "";
    announcementList.innerHTML = skeletonCards(3, "skeleton-sm");
    try {
        // Backend yangilarini birinchi qaytaradi
        state.items = toArray(await apiRequest("/announcements"));
        render();
    } catch (error) {
        announcementList.innerHTML = errorState(error.message);
    }
}

filterButtons.forEach((button) =>
    button.addEventListener("click", () => {
        state.filter = button.dataset.filter;
        filterButtons.forEach((b) => {
            b.classList.toggle("active", b === button);
            b.setAttribute("aria-pressed", b === button);
        });
        render();
    })
);

searchInput.addEventListener("input", debounce(() => {
    state.search = searchInput.value;
    render();
}, 200));

announcementList.addEventListener("click", (e) => handleCardAction(e, { onRetry: loadAnnouncements }));

loadAnnouncements();
