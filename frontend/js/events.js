const events = [
    { title: "Hackathon 2026", club: "Dasturlash to'garagi", date: "15-dekabr, 10:00", place: "2-10PC xona" },
    { title: "Shaxmat turniri", club: "Shaxmat to'garagi", date: "18-dekabr, 15:00", place: "Aktlar zali" },
    { title: "Debat kechasi", club: "Ingliz tili klubi", date: "20-dekabr, 16:00", place: "3-05 xona" }
];

const eventList = document.getElementById("eventList");

events.forEach(function (event) {
    eventList.innerHTML += `
        <div class="card">
            <h3>${event.title}</h3>
            <p>🏷️ ${event.club}</p>
            <p>📅 ${event.date}</p>
            <p>📍 ${event.place}</p>
            <button class="btn" onclick="register(this)">Ro'yxatdan o'tish</button>
        </div>
    `;
});

function register(button) {
    button.textContent = "✅ Ro'yxatdan o'tdingiz";
    button.disabled = true;
}