// ===== Kirish va ro'yxatdan o'tish =====
const next = safeNext(new URLSearchParams(location.search).get("next"));

// Allaqachon kirgan bo'lsa — bu sahifa kerak emas
const loggedIn = getUser();
if (loggedIn) location.replace(next || homeFor(loggedIn));

// Kirish ↔ ro'yxatdan o'tish orasida o'tganda ham qaytish manzili saqlanadi
if (next) document.getElementById("switchLink").href += `?next=${encodeURIComponent(next)}`;

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const submitBtn = document.getElementById("submitBtn");
const value = (id) => document.getElementById(id).value;

// Forma yuborilganda: tekshirish → so'rov → sessiyani saqlash → kerakli sahifaga o'tish
function handleSubmit(form, busyKey, path, getBody) {
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!validateForm(form)) return;
        try {
            await withBusy(submitBtn, t(busyKey), async () => {
                const result = await apiRequest(path, { method: "POST", body: getBody() });
                saveSession(result.token, result.user);
                flash(t("auth.welcome", { name: result.user.name }));
                location.href = next || homeFor(result.user);
            });
        } catch (error) {
            showToast(error.message, "error");
        }
    });
}

if (loginForm) {
    handleSubmit(loginForm, "login.busy", "/auth/login", () => ({
        email: value("email").trim(),
        password: value("password"),
    }));
}

if (registerForm) {
    const codeField = document.getElementById("rahbarCodeField");
    const codeInput = document.getElementById("rahbarCode");
    const selectedRole = () => registerForm.querySelector("input[name='role']:checked").value;

    // Rahbar tanlansa — maxfiy kod maydoni chiqadi
    registerForm.querySelectorAll("input[name='role']").forEach((radio) =>
        radio.addEventListener("change", () => {
            const isLeader = selectedRole() === "rahbar";
            codeField.classList.toggle("hidden", !isLeader);
            codeInput.required = isLeader;
            if (isLeader) codeInput.focus();
        })
    );

    handleSubmit(registerForm, "register.busy", "/auth/register", () => {
        const body = {
            name: value("name").trim(),
            email: value("email").trim(),
            password: value("password"),
            role: selectedRole(),
        };
        if (body.role === "rahbar") body.rahbarCode = codeInput.value.trim();
        return body;
    });
}
