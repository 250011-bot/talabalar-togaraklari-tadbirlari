# UniClub — ma'lumotlar bazasi

MongoDB bazasi: kolleksiyalar, qoidalar (validatorlar), indekslar, demo ma'lumotlar va tekshiruv skriptlari.
Frontend va backend kodiga tegilmagan — hammasi shu `database/` papkasida.

## Tuzilishi

```mermaid
erDiagram
    USERS ||--o{ CLUBS : "rahbarlik qiladi"
    USERS ||--o{ MEMBERSHIPS : "a'zo bo'ladi"
    CLUBS ||--o{ MEMBERSHIPS : ""
    CLUBS ||--o{ EVENTS : "o'tkazadi"
    CLUBS ||--o{ ANNOUNCEMENTS : "e'lon beradi"
    USERS ||--o{ REGISTRATIONS : "yoziladi"
    EVENTS ||--o{ REGISTRATIONS : ""

    USERS { string name string email "unique" string password "bcrypt hash" string role "talaba | rahbar" }
    CLUBS { string name "unique" string description string category "IT | Sport | Til | San'at | Fan" ObjectId leader }
    EVENTS { string title string description date date string location ObjectId club ObjectId createdBy }
    ANNOUNCEMENTS { string title string text bool important ObjectId club ObjectId author date createdAt }
    MEMBERSHIPS { ObjectId user ObjectId club }
    REGISTRATIONS { ObjectId user ObjectId event }
```

| Kolleksiya | Saytdagi joyi | Asosiy qoidalar |
|---|---|---|
| `users` | Ro'yxatdan o'tish, Kirish | email takrorlanmaydi (katta-kichik harf farqsiz), parol **faqat bcrypt hash**, rol: `talaba`/`rahbar` |
| `clubs` | To'garaklar, Boshqaruv | nom takrorlanmaydi, kategoriya faqat 5 tadan biri, rahbar faqat `rahbar` rolida |
| `events` | Tadbirlar, kalendar | to'garak, sana va joy majburiy; to'garak bazada bo'lishi shart |
| `announcements` | E'lonlar | sarlavha, matn, `important`, `createdAt` majburiy |
| `memberships` | "A'zo bo'lish" tugmasi | bir talaba bir to'garakka bir marta |
| `registrations` | "Ro'yxatdan o'tish" tugmasi | bir talaba bir tadbirga bir marta |

Hamma kolleksiyada `createdAt` va `updatedAt` avtomatik yoziladi.

## Himoya ikki qavatda

1. **MongoDB'ning o'zida** (`validators.js`): noto'g'ri ma'lumotni baza qabul qilmaydi. Ma'lumot backend'dan, Compass'dan yoki mongosh'dan kelishidan qat'i nazar shunday. Masalan, ochiq parolni yoki `"Boshqa"` kategoriyasini bazaga yozib bo'lmaydi.
2. **Mongoose modellarida** (`models/`): xato bo'lsa, o'zbekcha tushunarli xabar qaytadi. Masalan: *"Bunday to'garak mavjud emas"*.

Modellar bog'liq ma'lumotlarni ham avtomatik tozalaydi:

- **To'garak o'chirilsa:** uning tadbirlari, shu tadbirlarga yozilishlar, e'lonlari va a'zoliklari ham o'chadi.
- **Tadbir o'chirilsa:** unga yozilishlar o'chadi.
- **Foydalanuvchi o'chirilsa:** uning a'zoliklari va yozilishlari o'chadi, rahbar bo'lgan to'garaklaridan ismi olib tashlanadi.

## Ishga tushirish

```bash
cd database
npm install
copy .env.example .env      # MONGO_URI ni yozing (Atlas yoki kompyuterdagi MongoDB)
npm run seed                # kolleksiyalar + qoidalar + demo ma'lumotlar
npm run check               # bazada muammo yo'qligini tekshiradi
```

`database/.env` bo'lmasa, `MONGO_URI` `backend/.env` faylidan olinadi. Manzil oxirida baza nomi bo'lsin: `.../uniclub`.

| Buyruq | Nima qiladi |
|---|---|
| `npm run setup` | Kolleksiyalar, qoidalar va indekslarni o'rnatadi. Ma'lumotlarga tegmaydi, necha marta ishga tushirsa ham xavfsiz |
| `npm run seed` | Bo'sh bazani demo ma'lumot bilan to'ldiradi. Bazada ma'lumot bo'lsa, hech narsani o'zgartirmaydi |
| `npm run reset` | ⚠️ **Hammasini o'chirib**, demo ma'lumotni qaytadan yozadi |
| `npm run check` | Qoidalar, indekslar, "yetim" havolalar va hash qilinmagan parollarni tekshiradi |
| `npm test` | 30 ta test. MongoDB shart emas, test o'zi vaqtinchalik baza ochadi |

## Demo ma'lumotlar

Saytdagi demo ma'lumotlar bilan bir xil: 12 to'garak, 10 tadbir, 6 e'lon. Ularga qo'shimcha: 6 rahbar, 20 talaba, a'zoliklar va tadbirga yozilishlar.

| Kim | Email | Parol |
|---|---|---|
| To'garak rahbari | `rahbar@univ.uz` | `parol123` |
| Talaba | `talaba@univ.uz` | `parol123` |

## Backend uchun

Modellarni bitta qator bilan ulash mumkin. Backend o'zining `mongoose` paketini beradi, shunda ulanish bitta bo'ladi:

```js
const mongoose = require("mongoose");
const { User, Club, Event, Announcement, Membership, Registration } =
  require("../database/models")(mongoose);
```

Muhim:

- **Bog'liq ma'lumotlarni avtomatik tozalash faqat shu modellar bilan ishlaydi.** Sinovda `feature/auth-api` backend'i o'zining eski `Club` modeli bilan to'garakni o'chirdi. Natijada uning tadbiri bazada egasiz qoldi, `npm run check` buni topdi. Eski `backend/models` o'rniga shu modellarni ishlatish kerak.
- Hozirgi backend a'zolarni `clubs.members`, tadbir ishtirokchilarini `events.participants` massivida saqlaydi (`memberships`/`registrations` kolleksiyalarini ishlatmaydi). Validatorlar bu maydonlarga ham, umumiy e'londagi `club: null` ga ham ruxsat beradi.
- Uzunlik chegaralari (`models/constants.js`) backend'dagidan qattiqroq bo'lmasligi kerak, indeks nomlari esa backend'dagi bilan bir xil bo'lishi kerak. Aks holda backend qabul qilgan ma'lumotni baza rad etadi.
- Mongoose 9'da `{ new: true }` eskirgan, o'rniga `{ returnDocument: "after" }` yozish kerak.
