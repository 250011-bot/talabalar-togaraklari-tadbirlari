// ===== Profil sahifasi =====
const user = getUser();
const $ = (id) => document.getElementById(id);

function renderCard() {
    $("profileAvatar").textContent = user.name[0].toUpperCase();
    $("profileName").textContent = user.name;
    $("profileEmail").textContent = user.email;
    $("profileRole").textContent = t(`roleName.${user.role}`);
    $("dashboardLink").classList.toggle("hidden", user.role !== "rahbar");
    $("newName").value = user.name;
}

// Ma'lumot yangilanganda: saqlash, kartochka va header ni qayta chizish
function updateUser(fresh) {
    Object.assign(user, fresh);
    saveSession(null, user);
    renderCard();
    renderHeader();
}

async function loadMyClubs() {
    const box = $("myClubs");
    box.innerHTML = loadingSpinner();
    try {
        const clubs = toArray(await apiRequest("/clubs?mine=true"));
        box.innerHTML = clubs.length
            ? `<ul class="mini-list">${clubs.map((c) => {
                  const cat = categoryOf(c.category);
                  return `<li class="mini-item cat-${cat.cls}">
                      <span class="mini-icon" aria-hidden="true">${cat.icon}</span>
                      <div><strong>${esc(c.name)}</strong><span>${esc(categoryLabel(c.category))} · ${t("club.members", { n: c.membersCount || 0 })}</span></div>
                      <span class="pill ${c.isLeader ? "pill-primary" : "pill-success"}">${t(c.isLeader ? "profile.roleLeader" : "profile.roleMember")}</span>
                  </li>`;
              }).join("")}</ul>`
            : `${emptyState(t("profile.noClubs"), "🏛️")}<a href="clubs.html" class="link-arrow center">${t("profile.findClubs")}</a>`;
    } catch (error) {
        box.innerHTML = errorState(error.message);
        box.querySelector("[data-action='retry']").addEventListener("click", loadMyClubs);
    }
}

async function loadMyEvents() {
    const box = $("myEvents");
    box.innerHTML = loadingSpinner();
    try {
        const events = toArray(await apiRequest("/events?upcoming=true")).filter((e) => e.isRegistered);
        box.innerHTML = events.length
            ? `<ul class="mini-list">${events.map((e) => {
                  const date = new Date(e.date);
                  return `<li class="mini-item">
                      <span class="mini-date" aria-hidden="true"><b>${date.getDate()}</b>${DATE.short[date.getMonth()]}</span>
                      <div><strong>${esc(e.title)}</strong><span>🕒 ${formatTime(date)} · 📍 ${esc(e.location)} · ${esc(e.club ? e.club.name : "")}</span></div>
                  </li>`;
              }).join("")}</ul>`
            : `${emptyState(t("profile.noEvents"), "🎟️")}<a href="events.html" class="link-arrow center">${t("profile.findEvents")}</a>`;
    } catch (error) {
        box.innerHTML = errorState(error.message);
        box.querySelector("[data-action='retry']").addEventListener("click", loadMyEvents);
    }
}

function setupForms() {
    const nameForm = $("nameForm");
    nameForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!validateForm(nameForm)) return;
        try {
            await withBusy(nameForm.querySelector("[type='submit']"), t("common.saving"), async () => {
                const result = await apiRequest("/auth/me", { method: "PATCH", body: { name: $("newName").value.trim() } });
                updateUser(result.user);
            });
            showToast(t("profile.nameSaved"));
        } catch (error) {
            showToast(error.message, "error");
        }
    });

    const passwordForm = $("passwordForm");
    passwordForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!validateForm(passwordForm)) return;
        if ($("newPassword").value !== $("confirmPassword").value) {
            setFieldError($("confirmPassword"), t("form.mismatch"));
            $("confirmPassword").focus();
            return;
        }
        try {
            const result = await withBusy(passwordForm.querySelector("[type='submit']"), t("common.saving"), () =>
                apiRequest("/auth/password", {
                    method: "PATCH",
                    body: { currentPassword: $("currentPassword").value, newPassword: $("newPassword").value },
                    keepSession: true, // "joriy parol noto'g'ri" bo'lsa tizimdan chiqarib yubormaslik uchun
                })
            );
            saveSession(result.token, user); // parol o'zgargach yangi token beriladi
            passwordForm.reset();
            showToast(result.message || t("profile.passwordSaved"));
        } catch (error) {
            showToast(error.message, "error");
        }
    });
}

async function init() {
    renderCard();
    setupForms();
    loadMyClubs();
    loadMyEvents();
    // Ism yoki rol boshqa qurilmada o'zgargan bo'lishi mumkin — bazadagi ma'lumotni olamiz
    try {
        const result = await apiRequest("/auth/me");
        updateUser(result.user);
    } catch { /* tarmoq xatosi — saqlangan ma'lumot bilan davom etamiz */ }
}

if (!user) goToLogin(t("profile.loginFirst"));
else init();
