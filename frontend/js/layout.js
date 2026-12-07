// ===== Barcha sahifalar uchun umumiy: header, footer, til va mavzu =====

const NAV_LINKS = [
    ["index.html", "nav.home"],
    ["clubs.html", "nav.clubs"],
    ["events.html", "nav.events"],
    ["announcements.html", "nav.announcements"],
];

// --- Mavzu: yorug' / qorong'u / avtomatik (tizim sozlamasiga qarab) ---
const THEMES = { light: "☀️", dark: "🌙", auto: "🌓" };
const darkQuery = matchMedia("(prefers-color-scheme: dark)");

function themePreference() {
    const saved = localStorage.getItem("theme");
    return THEMES[saved] ? saved : "auto";
}

function applyTheme() {
    const pref = themePreference();
    const dark = pref === "dark" || (pref === "auto" && darkQuery.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0b1020" : "#4f46e5";
}

function setTheme(pref) {
    localStorage.setItem("theme", pref);
    applyTheme();
    renderHeader();
}

// Avtomatik rejimda tizim mavzusi o'zgarsa sayt ham darhol o'zgaradi
darkQuery.addEventListener("change", () => {
    if (themePreference() === "auto") applyTheme();
});

// --- Header ---
function dropdown(id, buttonHtml, label, items) {
    return `
        <div class="dropdown">
            <button class="tool-btn" data-dropdown="${id}" aria-haspopup="menu" aria-expanded="false"
                    aria-label="${esc(label)}" title="${esc(label)}">${buttonHtml}</button>
            <ul class="dropdown-menu" id="${id}" role="menu">${items}</ul>
        </div>`;
}

function renderHeader() {
    const user = getUser();
    const page = currentPage();
    const links = user && user.role === "rahbar" ? [...NAV_LINKS, ["dashboard.html", "nav.dashboard"]] : NAV_LINKS;

    const linksHtml = links
        .map(([href, key]) => `<a href="${href}" ${page === href ? 'class="active" aria-current="page"' : ""}>${t(key)}</a>`)
        .join("");

    const authHtml = user
        ? `<a href="profile.html" class="user-chip ${page === "profile.html" ? "active" : ""}" title="${esc(user.name)}">
               <span class="avatar" aria-hidden="true">${esc(user.name[0].toUpperCase())}</span>
               <span class="user-name">${esc(user.name)}</span>
           </a>
           <button class="btn btn-outline btn-sm" id="logoutBtn">${t("nav.logout")}</button>`
        : `<a href="login.html" class="btn btn-outline btn-sm">${t("nav.login")}</a>
           <a href="register.html" class="btn btn-sm">${t("nav.register")}</a>`;

    const langItems = Object.entries(LANGS).map(([code, info]) => `
        <li role="none">
            <button role="menuitemradio" aria-checked="${code === LANG}" data-lang="${code}" lang="${code}">
                <span class="flag flag-${code}" aria-hidden="true"></span>${info.name}
            </button>
        </li>`).join("");

    const pref = themePreference();
    const themeItems = Object.entries(THEMES).map(([code, icon]) => `
        <li role="none">
            <button role="menuitemradio" aria-checked="${code === pref}" data-theme-choice="${code}">
                <span aria-hidden="true">${icon}</span>${t(`theme.${code}`)}
            </button>
        </li>`).join("");

    const tools = `
        <div class="nav-tools">
            ${dropdown("langMenu",
                `<span class="flag flag-${LANG}" aria-hidden="true"></span><span class="tool-text">${LANGS[LANG].short}</span>`,
                `${t("lang.label")}: ${LANGS[LANG].name}`, langItems)}
            ${dropdown("themeMenu", `<span aria-hidden="true">${THEMES[pref]}</span>`,
                `${t("theme.label")}: ${t(`theme.${pref}`)}`, themeItems)}
        </div>`;

    document.getElementById("app-header").innerHTML = `
        <a class="skip-link" href="#main">${t("nav.skip")}</a>
        <header class="navbar">
            <div class="container nav-inner">
                <a href="index.html" class="logo">🎓 UniClub</a>
                <div class="nav-menu" id="navMenu">
                    <nav class="nav-links" aria-label="${t("nav.mainMenu")}">${linksHtml}</nav>
                    <div class="nav-auth">${authHtml}</div>
                </div>
                ${tools}
                <button class="menu-toggle" id="menuToggle" aria-label="${t("nav.menuOpen")}" aria-expanded="false" aria-controls="navMenu">
                    <span></span><span></span><span></span>
                </button>
            </div>
        </header>`;

    document.getElementById("menuToggle").addEventListener("click", () => {
        closeDropdowns();
        setMenuOpen(!document.getElementById("navMenu").classList.contains("open"));
    });

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", logout);
}

// Telefon menyusi: ochish/yopish
function setMenuOpen(open) {
    const toggle = document.getElementById("menuToggle");
    const menu = document.getElementById("navMenu");
    if (!toggle || !menu) return;
    menu.classList.toggle("open", open);
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", t(open ? "nav.menuClose" : "nav.menuOpen"));
}

function closeDropdowns(except) {
    document.querySelectorAll("[data-dropdown]").forEach((button) => {
        if (button === except) return;
        button.setAttribute("aria-expanded", "false");
        document.getElementById(button.dataset.dropdown).classList.remove("open");
    });
}

// Til va mavzu menyulari, tashqariga bosilsa yopilishi
document.addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-dropdown]");
    if (toggle) {
        const menu = document.getElementById(toggle.dataset.dropdown);
        const open = !menu.classList.contains("open");
        closeDropdowns(toggle);
        setMenuOpen(false);
        menu.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", open);
        if (open) menu.querySelector("button").focus();
        return;
    }

    const langButton = e.target.closest("[data-lang]");
    if (langButton) return setLang(langButton.dataset.lang);

    const themeButton = e.target.closest("[data-theme-choice]");
    if (themeButton) return setTheme(themeButton.dataset.themeChoice);

    closeDropdowns();
    if (!e.target.closest(".navbar")) setMenuOpen(false);
});

document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openMenu = document.querySelector(".dropdown-menu.open");
    closeDropdowns();
    setMenuOpen(false);
    if (openMenu) document.querySelector(`[data-dropdown="${openMenu.id}"]`).focus();
});

// --- Footer ---
function renderFooter() {
    document.getElementById("app-footer").innerHTML = `
        <footer class="footer">
            <div class="container footer-inner">
                <div>
                    <a href="index.html" class="logo">🎓 UniClub</a>
                    <p>${t("footer.about")}</p>
                </div>
                <nav class="footer-links" aria-label="${t("nav.footerMenu")}">
                    ${NAV_LINKS.map(([href, key]) => `<a href="${href}">${t(key)}</a>`).join("")}
                </nav>
            </div>
            <div class="container footer-bottom">© ${new Date().getFullYear()} UniClub — ${t("footer.copy")}</div>
        </footer>`;
}

// --- Aylantirganda paydo bo'lish (scroll reveal) ---
function observeReveal(root = document) {
    const items = root.querySelectorAll(".reveal:not(.visible)");
    if (!("IntersectionObserver" in window)) {
        items.forEach((el) => el.classList.add("visible"));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });
    items.forEach((el) => observer.observe(el));
}

applyTheme();
applyTranslations();
renderHeader();
renderFooter();
document.documentElement.classList.remove("i18n-pending");
showFlash();
observeReveal();
