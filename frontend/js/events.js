// ===== Tadbirlar sahifasi: ro'yxat va kalendar =====
const listView = document.getElementById("listView");
const calendarView = document.getElementById("calendarView");
const eventList = document.getElementById("eventList");
const eventCount = document.getElementById("eventCount");
const calendarGrid = document.getElementById("calendarGrid");
const monthTitle = document.getElementById("monthTitle");
const dayEvents = document.getElementById("dayEvents");
const searchInput = document.getElementById("search");

const today = new Date();
const state = {
    events: [],
    error: null,
    view: "list",
    filter: "upcoming",
    search: "",
    month: new Date(today.getFullYear(), today.getMonth(), 1),
    selected: today,
};

document.getElementById("weekdays").innerHTML = DATE.weekdays.map((d) => `<span>${d}</span>`).join("");
if (getUser()) document.getElementById("mineFilter").classList.remove("hidden");

// --- Saralash ---
function bySearch(event) {
    const q = state.search.trim().toLowerCase();
    if (!q) return true;
    return [event.title, event.location, event.description, event.club && event.club.name]
        .some((text) => (text || "").toLowerCase().includes(q));
}

const isPast = (event) => new Date(event.date) < new Date();
const FILTERS = {
    upcoming: (e) => !isPast(e),
    mine: (e) => e.isRegistered,
    past: isPast,
};
const EMPTY = {
    upcoming: ["home.noUpcoming", "📭"],
    mine: ["events.emptyMine", "🎟️"],
    past: ["events.emptyPast", "🕘"],
};

function filteredEvents() {
    const list = state.events.filter(FILTERS[state.filter]).filter(bySearch);
    // O'tganlar — eng yangisi birinchi, qolganlari — eng yaqini birinchi
    const direction = state.filter === "past" ? -1 : 1;
    return list.sort((a, b) => direction * (new Date(a.date) - new Date(b.date)));
}

// --- Ro'yxat ko'rinishi ---
function renderList() {
    if (state.error) {
        eventCount.textContent = "";
        eventList.innerHTML = errorState(state.error);
        return;
    }
    const list = filteredEvents();
    eventCount.textContent = state.events.length ? t("events.count", { n: list.length }) : "";
    if (list.length) {
        eventList.innerHTML = list.map(eventCard).join("");
    } else {
        const [key, icon] = state.search.trim() ? ["common.notFound", "🔍"] : EMPTY[state.filter];
        eventList.innerHTML = emptyState(t(key), icon);
    }
}

// --- Kalendar ko'rinishi ---
function renderCalendar() {
    const year = state.month.getFullYear();
    const month = state.month.getMonth();
    monthTitle.textContent = `${DATE.titles[month]} ${year}`;

    // Oy qaysi hafta kunidan boshlanadi (dushanba = 0)
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const visible = state.events.filter(bySearch);

    let html = '<span class="day day-blank"></span>'.repeat(offset);
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const count = visible.filter((e) => isSameDay(new Date(e.date), date)).length;
        const selected = isSameDay(date, state.selected);
        const classes = ["day"];
        if (count) classes.push("has-event");
        if (isSameDay(date, today)) classes.push("today");
        if (selected) classes.push("selected");

        const label = formatDate(date, false) + (count ? `: ${t("events.count", { n: count })}` : "");
        html += `
            <button class="${classes.join(" ")}" data-day="${day}" aria-label="${esc(label)}" aria-pressed="${selected}">
                <span class="day-num">${day}</span>
                ${count ? `<span class="day-count">${count}</span>` : ""}
            </button>`;
    }
    calendarGrid.innerHTML = html;
    renderDay();
}

// Tanlangan kun tadbirlari
function renderDay() {
    if (state.error) {
        dayEvents.innerHTML = errorState(state.error);
        return;
    }
    const list = state.events
        .filter((e) => isSameDay(new Date(e.date), state.selected))
        .filter(bySearch)
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    dayEvents.innerHTML = `<h3 class="day-title">${formatDate(state.selected, false)}</h3>` +
        (list.length
            ? `<div class="grid grid-events">${list.map(eventCard).join("")}</div>`
            : emptyState(t("cal.noEvents"), "🗓️"));
}

function render() {
    if (state.view === "list") renderList();
    else renderCalendar();
}

async function loadEvents() {
    eventCount.textContent = "";
    eventList.innerHTML = skeletonCards(4);
    try {
        state.events = toArray(await apiRequest("/events"));
        state.error = null;
    } catch (error) {
        state.events = [];
        state.error = error.message;
    }
    render();
}

// --- Hodisalar ---
function setActive(buttons, attr, value) {
    buttons.forEach((b) => {
        const active = b.dataset[attr] === value;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", active);
    });
}

const viewButtons = document.querySelectorAll("[data-view]");
viewButtons.forEach((button) =>
    button.addEventListener("click", () => {
        state.view = button.dataset.view;
        setActive(viewButtons, "view", state.view);
        listView.classList.toggle("hidden", state.view !== "list");
        calendarView.classList.toggle("hidden", state.view !== "calendar");
        render();
    })
);

const filterButtons = document.querySelectorAll("[data-filter]");
filterButtons.forEach((button) =>
    button.addEventListener("click", () => {
        state.filter = button.dataset.filter;
        setActive(filterButtons, "filter", state.filter);
        renderList();
    })
);

searchInput.addEventListener("input", debounce(() => {
    state.search = searchInput.value;
    render();
}, 200));

function changeMonth(step) {
    state.month = new Date(state.month.getFullYear(), state.month.getMonth() + step, 1);
    renderCalendar();
}
document.getElementById("prevMonth").addEventListener("click", () => changeMonth(-1));
document.getElementById("nextMonth").addEventListener("click", () => changeMonth(1));
document.getElementById("todayBtn").addEventListener("click", () => {
    state.month = new Date(today.getFullYear(), today.getMonth(), 1);
    state.selected = today;
    renderCalendar();
});

calendarGrid.addEventListener("click", (e) => {
    const cell = e.target.closest("[data-day]");
    if (!cell) return;
    state.selected = new Date(state.month.getFullYear(), state.month.getMonth(), Number(cell.dataset.day));
    renderCalendar();
    calendarGrid.querySelector(`[data-day="${cell.dataset.day}"]`).focus();
    dayEvents.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// Yozilish / bekor qilish tugmalari (ro'yxatda ham, kalendarda ham)
document.getElementById("main").addEventListener("click", (e) =>
    handleCardAction(e, {
        onEvent: (event) => { replaceById(state.events, event); render(); },
        onRetry: loadEvents,
        onStale: loadEvents,
    })
);

loadEvents();
