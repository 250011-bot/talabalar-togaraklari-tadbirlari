// ===== Barcha sahifalar uchun umumiy header va footer =====

function renderHeader() {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const user = getUser();

    const links = [
        ["index.html", "Bosh sahifa"],
        ["clubs.html", "To'garaklar"],
        ["events.html", "Tadbirlar"],
        ["announcements.html", "E'lonlar"]
    ];

    if (user && user.role === "rahbar") {
        links.push(["dashboard.html", "Boshqaruv"]);
    }

    const linksHtml = links
        .map(([href, text]) => `<a href="${href}" class="${currentPage === href ? "active" : ""}">${text}</a>`)
        .join("");

    const authHtml = user
        ? `<span class="user-name">👤 ${user.name}</span>
           <button class="btn btn-outline btn-sm" id="logoutBtn">Chiqish</button>`
        : `<a href="login.html" class="btn btn-outline btn-sm">Kirish</a>
           <a href="register.html" class="btn btn-sm">Ro'yxatdan o'tish</a>`;

    document.getElementById("app-header").innerHTML = `
        <header class="navbar">
            <div class="container nav-inner">
                <a href="index.html" class="logo">🎓 UniClub</a>
                <button class="menu-toggle" id="menuToggle" aria-label="Menyu">☰</button>
                <div class="nav-menu" id="navMenu">
                    <nav class="nav-links">${linksHtml}</nav>
                    <div class="nav-auth">${authHtml}</div>
                </div>
            </div>
        </header>
    `;

    document.getElementById("menuToggle").addEventListener("click", () => {
        document.getElementById("navMenu").classList.toggle("open");
    });

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
    }
}

function renderFooter() {
    document.getElementById("app-footer").innerHTML = `
        <footer class="footer">
            <div class="container">
                <p>© 2026 UniClub — Web texnologiyalar jamoaviy loyihasi</p>
            </div>
        </footer>
    `;
}

renderHeader();
renderFooter();

// ===== Aylantirganda paydo bo'lish (scroll reveal) =====
const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });

document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));