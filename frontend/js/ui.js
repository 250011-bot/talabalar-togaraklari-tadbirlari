// ===== Umumiy UI qismlar: kartochkalar, holatlar, oyna (dialog) =====
// Foydalanuvchi kiritgan barcha matnlar esc() orqali qo'yiladi — kod ishga tushmaydi.

// --- Yuklanish, bo'sh va xato holatlari ---
function skeletonCards(count, cls = "") {
    return `<div class="card skeleton ${cls}" aria-hidden="true"></div>`.repeat(count);
}

function emptyState(text, icon = "📭") {
    return `<div class="state"><div class="state-icon" aria-hidden="true">${icon}</div><p>${esc(text)}</p></div>`;
}

function errorState(message) {
    return `
        <div class="state state-error" role="alert">
            <div class="state-icon" aria-hidden="true">⚠️</div>
            <p>${esc(message)}</p>
            <button class="btn btn-outline btn-sm" data-action="retry">${t("common.retry")}</button>
        </div>`;
}

// Kartochkalar ketma-ket paydo bo'lishi uchun kechikish
const delay = (index) => `style="--i:${Math.min(index, 12)}"`;

// --- To'garak kartochkasi ---
function clubCard(club, index = 0) {
    const cat = categoryOf(club.category);
    const id = esc(club._id);

    let action;
    if (club.isLeader) {
        action = `<a class="btn btn-sm btn-soft" href="dashboard.html">${t("club.manage")}</a>`;
    } else if (club.isMember) {
        action = `<span class="pill pill-success">${t("club.member")}</span>
                  <button class="btn btn-sm btn-ghost" data-action="leave" data-id="${id}">${t("club.leave")}</button>`;
    } else {
        action = `<button class="btn btn-sm" data-action="join" data-id="${id}">${t("club.join")}</button>`;
    }

    return `
        <article class="card club-card cat-${cat.cls} fade-up" ${delay(index)}>
            <div class="card-top">
                <div class="card-icon" aria-hidden="true">${cat.icon}</div>
                <span class="tag">${esc(categoryLabel(club.category))}</span>
            </div>
            <h3><button class="link-btn" data-action="details" data-id="${id}">${esc(club.name)}</button></h3>
            <p class="clamp">${esc(club.description || t("club.noDescription"))}</p>
            <div class="card-meta">
                <span>${t("club.members", { n: club.membersCount || 0 })}</span>
                ${club.leader ? `<span>👤 ${esc(club.leader.name)}</span>` : ""}
            </div>
            <div class="card-actions">${action}</div>
        </article>`;
}

// --- Tadbir kartochkasi ---
function eventCard(event, index = 0) {
    const date = new Date(event.date);
    const past = date < new Date();
    const cat = categoryOf(event.club && event.club.category);
    const id = esc(event._id);
    const full = Boolean(event.capacity) && event.spotsLeft === 0;

    let action;
    if (past) {
        action = `<span class="pill">${t("event.past")}</span>`;
    } else if (event.isRegistered) {
        action = `<span class="pill pill-success">${t("event.registered")}</span>
                  <button class="btn btn-sm btn-ghost" data-action="unregister" data-id="${id}">${t("event.cancel")}</button>`;
    } else if (full) {
        action = `<button class="btn btn-sm" disabled>${t("event.full")}</button>`;
    } else {
        action = `<button class="btn btn-sm" data-action="register" data-id="${id}">${t("event.register")}</button>`;
    }

    const count = event.participantsCount || 0;
    const seats = event.capacity
        ? `<div class="capacity">
               <div class="capacity-bar" aria-hidden="true"><span style="width:${Math.min(100, Math.round((count / event.capacity) * 100))}%"></span></div>
               <small>👥 ${count} / ${event.capacity} · ${event.spotsLeft ? t("event.spotsLeft", { n: event.spotsLeft }) : t("event.noSpots")}</small>
           </div>`
        : `<small class="muted">${t("event.unlimited", { n: count })}</small>`;

    return `
        <article class="card event-card cat-${cat.cls} fade-up ${past ? "is-past" : ""}" ${delay(index)}>
            <div class="date-badge" aria-hidden="true">
                <strong>${date.getDate()}</strong>
                <span>${DATE.short[date.getMonth()]}</span>
            </div>
            <div class="event-body">
                <span class="tag">${cat.icon} ${esc((event.club && event.club.name) || t("event.clubFallback"))}</span>
                <h3>${esc(event.title)}</h3>
                ${event.description ? `<p class="clamp">${esc(event.description)}</p>` : ""}
                <div class="event-meta">
                    <span>🗓️ ${formatDate(date)}</span>
                    <span>📍 ${esc(event.location || "—")}</span>
                </div>
                ${seats}
                <div class="card-actions">${action}</div>
            </div>
        </article>`;
}

// --- E'lon kartochkasi ---
function announcementCard(item, index = 0) {
    const cat = categoryOf(item.club && item.club.category);
    return `
        <article class="announcement cat-${cat.cls} fade-up ${item.important ? "important" : ""}" ${delay(index)}>
            <div class="announcement-head">
                <span class="tag">${item.club ? `${cat.icon} ${esc(item.club.name)}` : t("announcement.general")}</span>
                ${item.important ? `<span class="pill pill-danger">${t("announcement.important")}</span>` : ""}
            </div>
            <h3>${esc(item.title)}</h3>
            <p class="pre-line">${esc(item.text)}</p>
            <div class="announcement-foot">
                ${item.author ? `<span>✍️ ${esc(item.author.name)}</span>` : ""}
                <time datetime="${esc(item.createdAt)}" title="${esc(formatDate(item.createdAt))}">🕒 ${timeAgo(item.createdAt)}</time>
            </div>
        </article>`;
}

// --- A'zo bo'lish / tadbirga yozilish tugmalari (barcha sahifalar uchun bitta) ---
// handlers: onClub(club), onEvent(event), onDetails(id), onRetry(), onStale()
const CARD_ACTIONS = {
    join: { path: (id) => `/clubs/${id}/join`, method: "POST", login: "login.toJoin" },
    leave: { path: (id) => `/clubs/${id}/join`, method: "DELETE", confirm: "confirm.leave" },
    register: { path: (id) => `/events/${id}/register`, method: "POST", login: "login.toRegister" },
    unregister: { path: (id) => `/events/${id}/register`, method: "DELETE", confirm: "confirm.unregister" },
};

async function handleCardAction(event, handlers = {}) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;

    if (action === "retry") return handlers.onRetry && handlers.onRetry();
    if (action === "details") return handlers.onDetails && handlers.onDetails(id);

    const config = CARD_ACTIONS[action];
    if (!config) return;
    if (!getUser()) return goToLogin(t(config.login));
    if (config.confirm && !confirm(t(config.confirm))) return;

    button.disabled = true;
    try {
        const result = await apiRequest(config.path(id), { method: config.method });
        showToast(result.message);
        if (result.club && handlers.onClub) handlers.onClub(result.club);
        if (result.event && handlers.onEvent) handlers.onEvent(result.event);
    } catch (error) {
        showToast(error.message, "error");
        button.disabled = false;
        // Ma'lumot eskirgan (joy tugagan, o'chirilgan) — ro'yxatni yangilaymiz
        if ([404, 409].includes(error.status) && handlers.onStale) handlers.onStale();
    }
}

// Ro'yxatdagi bitta elementni yangisi bilan almashtiradi
function replaceById(list, item) {
    const index = list.findIndex((x) => x._id === item._id);
    if (index !== -1) list[index] = item;
}

// --- Oyna (dialog) ---
function openDialog(title, html) {
    let dialog = document.getElementById("appDialog");
    if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.id = "appDialog";
        dialog.className = "dialog";
        dialog.setAttribute("aria-labelledby", "appDialogTitle");
        dialog.innerHTML = `
            <div class="dialog-inner">
                <div class="dialog-head">
                    <h2 id="appDialogTitle"></h2>
                    <button class="icon-btn" data-close aria-label="${t("common.close")}">✕</button>
                </div>
                <div class="dialog-body"></div>
            </div>`;
        document.body.appendChild(dialog);
        dialog.addEventListener("click", (e) => {
            // Fon yoki ✕ bosilsa yopiladi
            if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
        });
    }
    dialog.querySelector("h2").textContent = title;
    dialog.querySelector(".dialog-body").innerHTML = html;
    if (!dialog.open) dialog.showModal();
    return dialog.querySelector(".dialog-body");
}

function loadingSpinner() {
    return `<div class="spinner" role="status" aria-label="${t("common.loading")}"></div>`;
}

// Ism-email ro'yxati (a'zolar, ishtirokchilar)
function peopleList(people, emptyText) {
    if (!people.length) return emptyState(emptyText, "👥");
    return `
        <p class="muted">${t("common.total", { n: people.length })}</p>
        <ul class="people">
            ${people.map((p) => `
                <li>
                    <span class="avatar" aria-hidden="true">${esc((p.name || "?")[0].toUpperCase())}</span>
                    <div><strong>${esc(p.name)}</strong><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>
                </li>`).join("")}
        </ul>
        <button class="btn btn-outline btn-sm" data-copy="${esc(people.map((p) => p.email).join(", "))}">${t("common.copyEmails")}</button>`;
}

// data-copy tugmasi bosilsa matn nusxalanadi
document.addEventListener("click", async (e) => {
    const button = e.target.closest("[data-copy]");
    if (!button) return;
    try {
        await navigator.clipboard.writeText(button.dataset.copy);
        showToast(t("common.copied"));
    } catch {
        showToast(t("common.copyFailed"), "error");
    }
});
