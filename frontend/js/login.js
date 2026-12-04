const form = document.getElementById("loginForm");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const data = {
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Kirilmoqda...";

    try {
        const result = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify(data)
        });

        saveSession(result.token, result.user);
        showToast(`Xush kelibsiz, ${result.user.name}! 👋`);

        const nextPage = result.user.role === "rahbar" ? "dashboard.html" : "index.html";
        setTimeout(() => (window.location.href = nextPage), 1200);
    } catch (error) {
        showToast(error.message, "error");
        submitBtn.disabled = false;
        submitBtn.textContent = "Kirish";
    }
});