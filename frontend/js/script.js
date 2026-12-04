// ===== Statistika raqamlarini 0 dan sanab chiqarish =====
document.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const step = Math.ceil(target / 40);
    let current = 0;

    const timer = setInterval(() => {
        current += step;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        el.textContent = current + "+";
    }, 30);
});