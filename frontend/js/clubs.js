// Sinov ma'lumotlari (keyin backenddan keladi)
const clubs = [
    { name: "Dasturlash to'garagi", description: "Web va mobil dasturlash" },
    { name: "Shaxmat to'garagi", description: "Har payshanba soat 15:00 da" },
    { name: "Ingliz tili klubi", description: "Speaking va debatlar" }
];
// Ro'yxat chiqadigan qutini topamiz
const clubList = document.getElementById("clubList");

// Har bir to'garak uchun kartochka yasaymiz
clubs.forEach(function (club) {
    clubList.innerHTML += `
        <div class="card">
            <h3>${club.name}</h3>
            <p>${club.description}</p>
        </div>
    `;
});