const form = document.getElementById("registerForm");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const data = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
        role: document.getElementById("role").value
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Yuborilmoqda...";

    try {
        const result = await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify(data)
        });

        saveSession(result.token, result.user);
        showToast(`Xush kelibsiz, ${result.user.name}! 🎉`);
        setTimeout(() => (window.location.href = "index.html"), 1200);
    } catch (error) {
        showToast(error.message, "error");
        submitBtn.disabled = false;
        submitBtn.textContent = "Ro'yxatdan o'tish";
    }
});