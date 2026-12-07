// ===== Rahbar boshqaruv paneli =====
// Uch bo'lim (to'garaklar, tadbirlar, e'lonlar) bitta umumiy mantiq bilan ishlaydi:
// qo'shish, tahrirlash, o'chirish va a'zolar/ishtirokchilar ro'yxati.
const user = getUser();
const data = { clubs: [], events: [], announcements: [] };
const $ = (id) => document.getElementById(id);
const val = (id) => $(id).value;

// Amallar tugmalari (jadval qatori oxirida)
function rowActions(type, id, peopleKey) {
    const btn = (action, icon, label, cls = "") =>
        `<button class="icon-btn ${cls}" data-row="${action}" data-type="${type}" data-id="${esc(id)}"
                 aria-label="${esc(label)}" title="${esc(label)}">${icon}</button>`;
    return `<div class="row-actions">
        ${peopleKey ? btn("people", "👥", t(peopleKey)) : ""}
        ${btn("edit", "✏️", t("common.edit"))}
        ${btn("delete", "🗑️", t("common.delete"), "icon-btn-danger")}
    </div>`;
}

const ENTITIES = {
    clubs: {
        path: "/clubs",
        cols: 4,
        titles: ["dash.newClub", "dash.editClub", "dash.addClub", "dash.clubCreated"],
        empty: "dash.noClubs",
        confirmDelete: "confirm.deleteClub",
        nameOf: (c) => c.name,
        people: { path: "members", title: "dash.membersOf", empty: "dash.noMembers", label: "dash.members" },
        read: () => ({
            name: val("clubName").trim(),
            category: val("clubCategory"),
            description: val("clubDescription").trim(),
        }),
        fill: (c) => {
            $("clubName").value = c.name;
            $("clubCategory").value = c.category;
            $("clubDescription").value = c.description || "";
        },
        row: (c) => {
            const cat = categoryOf(c.category);
            return `<tr>
                <td data-label="${t("th.name")}"><strong>${esc(c.name)}</strong></td>
                <td data-label="${t("th.category")}"><span class="tag tag-${cat.cls}">${cat.icon} ${esc(categoryLabel(c.category))}</span></td>
                <td data-label="${t("th.members")}">${c.membersCount || 0}</td>
                <td class="actions">${rowActions("clubs", c._id, "dash.members")}</td>
            </tr>`;
        },
    },

    events: {
        path: "/events",
        cols: 5,
        titles: ["dash.newEvent", "dash.editEvent", "dash.addEvent", "dash.eventCreated"],
        empty: "dash.noEvents",
        confirmDelete: "confirm.deleteEvent",
        nameOf: (e) => e.title,
        people: { path: "participants", title: "dash.participantsOf", empty: "dash.noParticipants", label: "dash.participants" },
        read: (form) => {
            const capacity = val("eventCapacity").trim();
            const body = {
                title: val("eventTitle").trim(),
                club: val("eventClub"),
                location: val("eventLocation").trim(),
                description: val("eventDescription").trim(),
                capacity: capacity === "" ? null : Number(capacity),
            };
            // Tahrirlashda sana o'zgarmagan bo'lsa yubormaymiz — o'tgan tadbirni ham tahrirlash mumkin bo'ladi
            const date = val("eventDate");
            if (!form.dataset.editId || date !== form.dataset.originalDate) body.date = new Date(date).toISOString();
            return body;
        },
        fill: (e, form) => {
            $("eventTitle").value = e.title;
            $("eventClub").value = e.club ? e.club._id : "";
            $("eventDate").value = form.dataset.originalDate = toInputDate(e.date);
            $("eventDate").removeAttribute("min");
            $("eventCapacity").value = e.capacity ?? "";
            $("eventLocation").value = e.location || "";
            $("eventDescription").value = e.description || "";
        },
        row: (e) => `<tr class="${new Date(e.date) < new Date() ? "row-past" : ""}">
                <td data-label="${t("th.name")}"><strong>${esc(e.title)}</strong></td>
                <td data-label="${t("th.date")}">${formatDate(e.date)}</td>
                <td data-label="${t("th.club")}">${esc(e.club ? e.club.name : "—")}</td>
                <td data-label="${t("th.participants")}">${e.participantsCount || 0}${e.capacity ? ` / ${e.capacity}` : ""}</td>
                <td class="actions">${rowActions("events", e._id, "dash.participants")}</td>
            </tr>`,
    },

    announcements: {
        path: "/announcements",
        cols: 4,
        titles: ["dash.newAnnouncement", "dash.editAnnouncement", "dash.addAnnouncement", "dash.announcementCreated"],
        empty: "dash.noAnnouncements",
        confirmDelete: "confirm.deleteAnnouncement",
        nameOf: (a) => a.title,
        read: () => ({
            title: val("annTitle").trim(),
            text: val("annText").trim(),
            important: $("annImportant").checked,
            club: val("annClub") || null,
        }),
        fill: (a) => {
            $("annTitle").value = a.title;
            $("annText").value = a.text;
            $("annImportant").checked = Boolean(a.important);
            $("annClub").value = a.club ? a.club._id : "";
        },
        row: (a) => `<tr>
                <td data-label="${t("th.title")}"><strong>${a.important ? "🔥 " : ""}${esc(a.title)}</strong></td>
                <td data-label="${t("th.club")}">${a.club ? esc(a.club.name) : t("announcement.general")}</td>
                <td data-label="${t("th.date")}">${formatDate(a.createdAt)}</td>
                <td class="actions">${rowActions("announcements", a._id)}</td>
            </tr>`,
    },
};

const formOf = (type) => $(`${type}Form`);

// --- Jadvallar va statistika ---
function tableState(type, html) {
    $(`${type}Table`).innerHTML = `<tr><td colspan="${ENTITIES[type].cols}" class="table-state">${html}</td></tr>`;
}

function renderTable(type) {
    const items = data[type];
    if (!items.length) return tableState(type, emptyState(t(ENTITIES[type].empty), "📭"));
    $(`${type}Table`).innerHTML = items.map(ENTITIES[type].row).join("");
}

function renderStats() {
    const now = new Date();
    $("statClubs").textContent = data.clubs.length;
    $("statMembers").textContent = data.clubs.reduce((sum, c) => sum + (c.membersCount || 0), 0);
    $("statUpcoming").textContent = data.events.filter((e) => new Date(e.date) >= now).length;
    $("statAnnouncements").textContent = data.announcements.length;
}

// Tadbir va e'lon formalaridagi to'garaklar ro'yxati
function fillClubSelects() {
    const options = data.clubs.map((c) => `<option value="${esc(c._id)}">${esc(c.name)}</option>`).join("");
    const eventClub = $("eventClub");
    const annClub = $("annClub");
    const keep = [eventClub.value, annClub.value];

    eventClub.innerHTML = options || `<option value="">${t("dash.noClubsForEvent")}</option>`;
    eventClub.disabled = !data.clubs.length;
    formOf("events").querySelector("[type='submit']").disabled = !data.clubs.length;
    annClub.innerHTML = `<option value="">${t("option.general")}</option>${options}`;

    if (keep[0] && data.clubs.some((c) => c._id === keep[0])) eventClub.value = keep[0];
    if (keep[1] && data.clubs.some((c) => c._id === keep[1])) annClub.value = keep[1];
}

async function loadAll() {
    Object.keys(ENTITIES).forEach((type) => tableState(type, loadingSpinner()));
    try {
        const [clubs, events, announcements] = await Promise.all([
            apiRequest("/clubs?mine=true"),
            apiRequest("/events"),
            apiRequest("/announcements"),
        ]);
        // Faqat o'zim rahbar bo'lgan to'garaklar va ularning tadbirlari, o'zim yozgan e'lonlar
        data.clubs = toArray(clubs).filter((c) => c.isLeader);
        const myClubIds = new Set(data.clubs.map((c) => c._id));
        data.events = toArray(events)
            .filter((e) => (e.club && myClubIds.has(e.club._id)) || (e.createdBy && e.createdBy._id === user.id))
            .sort((a, b) => new Date(b.date) - new Date(a.date));
        data.announcements = toArray(announcements).filter((a) => a.author && a.author._id === user.id);

        Object.keys(ENTITIES).forEach(renderTable);
        renderStats();
        fillClubSelects();
    } catch (error) {
        Object.keys(ENTITIES).forEach((type) => tableState(type, errorState(error.message)));
    }
}

// --- Formalar: qo'shish va tahrirlash ---
function resetForm(type) {
    const cfg = ENTITIES[type];
    const form = formOf(type);
    form.reset();
    delete form.dataset.editId;
    delete form.dataset.originalDate;
    form.querySelectorAll("[aria-invalid='true']").forEach((input) => setFieldError(input, ""));
    $(`${type}FormTitle`).textContent = t(cfg.titles[0]);
    form.querySelector("[type='submit']").textContent = t(cfg.titles[2]);
    form.querySelector("[data-cancel]").classList.add("hidden");
    form.closest(".panel").classList.remove("editing");
    if (type === "events") $("eventDate").min = toInputDate(new Date());
    if (type !== "clubs") fillClubSelects();
}

function startEdit(type, id) {
    const cfg = ENTITIES[type];
    const item = data[type].find((x) => x._id === id);
    if (!item) return;
    const form = formOf(type);
    resetForm(type);
    form.dataset.editId = id;
    cfg.fill(item, form);
    $(`${type}FormTitle`).textContent = t(cfg.titles[1]);
    form.querySelector("[type='submit']").textContent = t("common.save");
    form.querySelector("[data-cancel]").classList.remove("hidden");
    const panel = form.closest(".panel");
    panel.classList.add("editing");
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    form.querySelector("input, select, textarea").focus({ preventScroll: true });
}

function setupForm(type) {
    const cfg = ENTITIES[type];
    const form = formOf(type);
    const submit = form.querySelector("[type='submit']");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!validateForm(form)) return;
        const id = form.dataset.editId;
        try {
            await withBusy(submit, t("common.saving"), () =>
                apiRequest(id ? `${cfg.path}/${id}` : cfg.path, { method: id ? "PATCH" : "POST", body: cfg.read(form) })
            );
            showToast(t(id ? "dash.saved" : cfg.titles[3]));
            resetForm(type);
            await loadAll();
        } catch (error) {
            showToast(error.message, "error");
        }
    });
    form.querySelector("[data-cancel]").addEventListener("click", () => resetForm(type));
}

// --- O'chirish va ro'yxatlar ---
async function removeItem(type, id) {
    const cfg = ENTITIES[type];
    const item = data[type].find((x) => x._id === id);
    if (!item || !confirm(t(cfg.confirmDelete, { name: cfg.nameOf(item) }))) return;
    try {
        const result = await apiRequest(`${cfg.path}/${id}`, { method: "DELETE" });
        showToast(result.message);
        if (formOf(type).dataset.editId === id) resetForm(type);
        await loadAll();
    } catch (error) {
        showToast(error.message, "error");
    }
}

async function showPeople(type, id) {
    const cfg = ENTITIES[type];
    const item = data[type].find((x) => x._id === id);
    if (!item) return;
    const body = openDialog(t(cfg.people.title, { name: cfg.nameOf(item) }), loadingSpinner());
    try {
        const people = await apiRequest(`${cfg.path}/${id}/${cfg.people.path}`);
        body.innerHTML = peopleList(people, t(cfg.people.empty));
    } catch (error) {
        body.innerHTML = `<p class="muted">${esc(error.message)}</p>`;
    }
}

// --- Bo'limlar (tablar) ---
const tabs = [...document.querySelectorAll("[role='tab']")];

function switchTab(type, focus = false) {
    tabs.forEach((tab) => {
        const active = tab.dataset.tab === type;
        tab.setAttribute("aria-selected", active);
        tab.tabIndex = active ? 0 : -1;
        $(`panel-${tab.dataset.tab}`).classList.toggle("hidden", !active);
        if (active && focus) tab.focus();
    });
    history.replaceState(null, "", `#${type}`);
}

function init() {
    $("welcomeText").textContent = t("dash.welcome", { name: user.name });

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => switchTab(tab.dataset.tab));
        // Klaviatura: ← → bilan tablar orasida yurish
        tab.addEventListener("keydown", (e) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            switchTab(tabs[(index + step + tabs.length) % tabs.length].dataset.tab, true);
        });
    });

    Object.keys(ENTITIES).forEach((type) => {
        setupForm(type);
        resetForm(type);
    });

    $("main").addEventListener("click", (e) => {
        if (e.target.closest("[data-action='retry']")) return loadAll();
        const button = e.target.closest("[data-row]");
        if (!button) return;
        const { row, type, id } = button.dataset;
        if (row === "edit") startEdit(type, id);
        if (row === "delete") removeItem(type, id);
        if (row === "people") showPeople(type, id);
    });

    const fromHash = location.hash.slice(1);
    switchTab(ENTITIES[fromHash] ? fromHash : "clubs");
    loadAll();
}

// --- Faqat rahbar kira oladi ---
if (!user) {
    goToLogin(t("dash.loginFirst"));
} else if (user.role !== "rahbar") {
    flash(t("dash.onlyLeaders"), "error");
    location.replace("index.html");
} else {
    init();
}
