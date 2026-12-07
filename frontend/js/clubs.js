// ===== To'garaklar sahifasi =====
const clubList = document.getElementById("clubList");
const clubCount = document.getElementById("clubCount");
const searchInput = document.getElementById("search");
const filterButtons = document.querySelectorAll("[data-category]");

// Bosh sahifadan ?category=IT, profildan ?category=mine bilan kelish mumkin
const requested = new URLSearchParams(location.search).get("category");
const allowed = [...Object.keys(CATEGORIES), ...(getUser() ? ["mine"] : [])];
const state = {
    clubs: [],
    category: allowed.includes(requested) ? requested : "all",
    search: "",
};

// "Mening to'garaklarim" filtri faqat tizimga kirganlarga
if (getUser()) document.getElementById("mineFilter").classList.remove("hidden");

function matches(club) {
    const q = state.search.trim().toLowerCase();
    const byCategory =
        state.category === "all" ||
        (state.category === "mine" ? club.isMember || club.isLeader : club.category === state.category);
    const byText = !q || club.name.toLowerCase().includes(q) || (club.description || "").toLowerCase().includes(q);
    return byCategory && byText;
}

function render() {
    const list = state.clubs.filter(matches);
    clubCount.textContent = state.clubs.length ? t("clubs.found", { n: list.length }) : "";

    if (list.length) {
        clubList.innerHTML = list.map(clubCard).join("");
    } else if (!state.clubs.length) {
        clubList.innerHTML = emptyState(t("clubs.empty"), "🏛️");
    } else if (state.category === "mine" && !state.search.trim()) {
        clubList.innerHTML = emptyState(t("clubs.emptyMine"), "⭐");
    } else {
        clubList.innerHTML = emptyState(t("common.notFound"), "🔍");
    }
}

function setCategory(category) {
    state.category = category;
    filterButtons.forEach((b) => {
        const active = b.dataset.category === category;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", active);
    });
}

async function loadClubs() {
    clubCount.textContent = "";
    clubList.innerHTML = skeletonCards(6);
    try {
        state.clubs = toArray(await apiRequest("/clubs"));
        render();
    } catch (error) {
        clubList.innerHTML = errorState(error.message);
    }
}

// --- To'garak haqida batafsil: tavsif va yaqin tadbirlari ---
async function showDetails(id) {
    const club = state.clubs.find((c) => c._id === id);
    if (!club) return;
    const cat = categoryOf(club.category);

    const body = openDialog(`${cat.icon} ${club.name}`, `
        <div class="detail-tags cat-${cat.cls}">
            <span class="tag">${esc(categoryLabel(club.category))}</span>
            <span class="pill">${t("club.members", { n: club.membersCount || 0 })}</span>
            ${club.leader ? `<span class="pill">${esc(t("club.leader", { name: club.leader.name }))}</span>` : ""}
        </div>
        <p class="pre-line">${esc(club.description || t("club.noDescription"))}</p>
        <h3 class="dialog-subtitle">${t("club.upcoming")}</h3>
        <div id="clubEvents">${loadingSpinner()}</div>`);

    const box = body.querySelector("#clubEvents");
    try {
        const events = toArray(await apiRequest(`/events?club=${encodeURIComponent(id)}&upcoming=true&limit=5`));
        box.innerHTML = events.length
            ? `<ul class="mini-list">${events.map((e) => `
                  <li><div><strong>${esc(e.title)}</strong><span>🗓️ ${formatDate(e.date)} · 📍 ${esc(e.location)}</span></div></li>`).join("")}
               </ul>
               <a href="events.html" class="link-arrow">${t("club.toEvents")}</a>`
            : `<p class="muted">${t("club.noUpcoming")}</p>`;
    } catch (error) {
        box.innerHTML = `<p class="muted">${esc(error.message)}</p>`;
    }
}

// --- Hodisalar ---
searchInput.addEventListener("input", debounce(() => {
    state.search = searchInput.value;
    render();
}, 200));

filterButtons.forEach((button) =>
    button.addEventListener("click", () => {
        setCategory(button.dataset.category);
        render();
    })
);

clubList.addEventListener("click", (e) =>
    handleCardAction(e, {
        onClub: (club) => { replaceById(state.clubs, club); render(); },
        onDetails: showDetails,
        onRetry: loadClubs,
        onStale: loadClubs,
    })
);

setCategory(state.category);
loadClubs();
