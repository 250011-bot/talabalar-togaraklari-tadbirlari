// ===== Sahifa chizilishidan OLDIN ishlaydi (<head> ichida) =====
// Qorong'u mavzu tanlangan bo'lsa, sahifa oq bo'lib "chaqnamasligi" uchun mavzu darhol qo'yiladi.
// Rus/ingliz tili tanlangan bo'lsa, o'zbekcha matn bir lahza ko'rinib qolmasligi uchun sahifa tarjimagacha yashiriladi.
(function () {
    var root = document.documentElement;
    var theme = localStorage.getItem("theme") || "auto";
    var dark = theme === "dark" || (theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.setAttribute("data-theme", dark ? "dark" : "light");

    var lang = localStorage.getItem("lang");
    if (lang === "ru" || lang === "en") {
        root.lang = lang;
        root.classList.add("i18n-pending");
        // Xavfsizlik uchun: skript ishlamay qolsa ham sahifa ko'rinadi
        setTimeout(function () { root.classList.remove("i18n-pending"); }, 2000);
    }
})();
