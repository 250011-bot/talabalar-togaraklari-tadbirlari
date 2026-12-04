# UniClub — Talabalar to'garaklari va tadbirlari

Universitetdagi barcha to'garaklar, tadbirlar kalendari va e'lonlarni bitta platformada jamlovchi veb-ilova.
"Web texnologiyalar" fanining jamoaviy loyihasi, **8-mavzu**.

**Imkoniyatlar:**
- Talabalar to'garaklarni ko'radi, qidiradi, kategoriya bo'yicha saralaydi va a'zo bo'ladi.
- Tadbirlarni ro'yxat yoki kalendar ko'rinishida ko'radi va ularga yoziladi (joylar soni cheklanishi mumkin).
- To'garak rahbarlari boshqaruv panelida to'garak, tadbir va e'lon qo'shadi.
- Ro'yxatdan o'tish va kirish JWT token orqali, ikki rol: **talaba** va **rahbar**.

## Texnologiyalar

| Qism | Texnologiya |
|---|---|
| Frontend | HTML, CSS, JavaScript (framework'siz), Live Server |
| Backend | Node.js, Express 5 |
| Ma'lumotlar bazasi | MongoDB Atlas, Mongoose |
| Autentifikatsiya | JWT (`jsonwebtoken`), parol xeshlash (`bcryptjs`) |
| Xavfsizlik | `helmet` (HTTP sarlavhalar), `express-rate-limit` (urinishlar sonini cheklash), `cors` |
| Testlar | Node.js'ning o'z test runneri (`node:test`), `supertest`, `mongodb-memory-server-core` |

Nega har bir kutubxona kerak:
- **helmet** — bitta qator bilan xavfsizlik sarlavhalarini qo'yadi (masalan, `X-Content-Type-Options`, `X-Powered-By` ni yashirish).
- **express-rate-limit** — parolni taxmin qilib ko'rish (brute force) hujumidan himoya: kirishga 15 daqiqada 20 ta muvaffaqiyatsiz urinish.
- **supertest** — testlarda serverni portga ulamasdan API'ga so'rov yuborish.
- **mongodb-memory-server-core** — testlar uchun xotirada vaqtinchalik MongoDB. Testlar Atlas'dagi haqiqiy ma'lumotlarga tegmaydi.

## Loyiha tuzilmasi

```
├── frontend/                 # sayt ko'rinishi (HTML/CSS/JS)
│   └── js/api.js             # backendga so'rov yuborish (API_URL shu yerda)
└── backend/
    ├── server.js             # ishga tushirish: .env, bazaga ulanish, port
    ├── app.js                # Express ilova: middleware va route'lar
    ├── config/               # sozlamalar (.env) va MongoDB ulanishi
    ├── models/               # User, Club, Event, Announcement sxemalari
    ├── controllers/          # har bir bo'lim mantig'i
    ├── routes/               # URL manzillar
    ├── middleware/           # auth (JWT, rollar), xatolarni ushlash, rate limit
    ├── utils/                # yordamchi funksiyalar, sahifalash
    ├── seed/                 # demo ma'lumotlar skripti
    ├── tests/                # avtomatik testlar
    └── test.http             # VS Code REST Client uchun qo'lda tekshirish
```

## Ishga tushirish

Kerak: Node.js 20 yoki undan yangi, MongoDB Atlas hisobi.

```bash
# 1. Paketlarni o'rnatish
cd backend
npm install

# 2. Sozlamalar: .env.example dan nusxa olib, qiymatlarni to'ldiring
cp .env.example .env
#    MONGO_URI   — Atlas ulanish manzili (oxirida /talabalar)
#    JWT_SECRET  — uzun tasodifiy qator:
#                  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
#    RAHBAR_CODE — rahbarlar ro'yxatdan o'tishi uchun maxfiy kod

# 3. Demo ma'lumotlarni yozish (hech narsani o'chirmaydi)
npm run seed

# 4. Serverni ishga tushirish (http://localhost:5000)
npm start            # yoki: npm run dev  (o'zgarishda avtomatik qayta yuklanadi)
```

5. Frontend: `frontend/index.html` ni VS Code'da **Live Server** bilan oching (`http://127.0.0.1:5500`).

Testlar: `npm test` (birinchi marta testlar uchun MongoDB yuklab olinadi, bunga bir necha daqiqa ketadi).

### Seed skripti

| Buyruq | Nima qiladi |
|---|---|
| `npm run seed` | Demo ma'lumotlarni yaratadi yoki yangilaydi. Faqat o'z demo ma'lumotlariga tegadi, hech narsani o'chirmaydi |
| `npm run seed -- --reset` | **Bazani to'liq tozalaydi**, keyin demo yozadi. Avval nima o'chishini ko'rsatadi va `ha` deb tasdiqlashni so'raydi |

Demo ma'lumotlar: 12 ta to'garak (IT, Sport, Til, San'at, Fan), 10 ta tadbir (2026-yil dekabr – 2027-yil yanvar), 6 ta e'lon (3 tasi muhim), 3 ta foydalanuvchi.

### Demo akkauntlar

| Rol | Email | Parol |
|---|---|---|
| Rahbar | `demo.rahbar@univ.uz` | `Rahbar123` |
| Talaba | `demo.talaba1@univ.uz` | `Talaba123` |
| Talaba | `demo.talaba2@univ.uz` | `Talaba123` |

Demo rahbar barcha 12 ta demo to'garakning rahbari. Talabalar bir nechta to'garakka a'zo va tadbirlarga yozilgan.

## API

Asosiy manzil: `http://localhost:5000/api`

- Token `Authorization: Bearer <token>` sarlavhasida yuboriladi.
- Xatolar doim bir xil shaklda qaytadi: `{ "message": "..." }`. Validatsiya xatosida qo'shimcha `errors: { maydon: xabar }` ham bo'ladi.
- **Kim:** *hamma* — tokensiz; *token* — tizimga kirgan har kim; *rahbar* — rahbar roli; *egasi* — o'sha yozuvni yaratgan rahbar.

### Autentifikatsiya — `/api/auth`

| Metod | Yo'l | Kim | Tavsif |
|---|---|---|---|
| POST | `/auth/register` | hamma | Ro'yxatdan o'tish: `{name, email, password, role?, rahbarCode?}` → `{token, user}`. `role: "rahbar"` uchun to'g'ri `rahbarCode` shart |
| POST | `/auth/login` | hamma | Kirish: `{email, password}` → `{token, user: {id, name, email, role}}` |
| GET | `/auth/me` | token | Joriy foydalanuvchi |
| PATCH | `/auth/me` | token | Ismni o'zgartirish: `{name}` |
| PATCH | `/auth/password` | token | Parolni o'zgartirish: `{currentPassword, newPassword}` |

### To'garaklar — `/api/clubs`

| Metod | Yo'l | Kim | Tavsif |
|---|---|---|---|
| GET | `/clubs` | hamma | Ro'yxat. Filtrlar: `?category=IT&search=dastur&mine=true` |
| GET | `/clubs/:id` | hamma | Bitta to'garak |
| POST | `/clubs` | rahbar | Yangi to'garak: `{name, category, description?}` |
| PUT / PATCH | `/clubs/:id` | egasi | Tahrirlash |
| DELETE | `/clubs/:id` | egasi | O'chirish (tadbirlari va e'lonlari ham o'chadi) |
| POST | `/clubs/:id/join` | token | A'zo bo'lish |
| DELETE | `/clubs/:id/join` | token | A'zolikdan chiqish |
| GET | `/clubs/:id/members` | egasi | A'zolar ro'yxati |

Kategoriyalar: `IT`, `Sport`, `Til`, `San'at`, `Fan`. Javobda `membersCount` va `leader.name` bor. Token bilan so'ralsa `isMember` va `isLeader` ham qaytadi.

### Tadbirlar — `/api/events`

| Metod | Yo'l | Kim | Tavsif |
|---|---|---|---|
| GET | `/events` | hamma | Sana bo'yicha tartiblangan. Filtrlar: `?club=<id>&upcoming=true&from=2026-12-01&to=2026-12-31` |
| GET | `/events/:id` | hamma | Bitta tadbir |
| POST | `/events` | rahbar (to'garak egasi) | Yangi tadbir: `{title, club, date, location, description?, capacity?}` |
| PUT / PATCH | `/events/:id` | egasi | Tahrirlash |
| DELETE | `/events/:id` | egasi | O'chirish |
| POST | `/events/:id/register` | token | Tadbirga yozilish (joy cheklovi tekshiriladi) |
| DELETE | `/events/:id/register` | token | Yozilishni bekor qilish |
| GET | `/events/:id/participants` | egasi | Ishtirokchilar ro'yxati |

Javobda `club.name`, `participantsCount` va `spotsLeft` bor. Token bilan so'ralsa `isRegistered` ham qaytadi.

### E'lonlar — `/api/announcements`

| Metod | Yo'l | Kim | Tavsif |
|---|---|---|---|
| GET | `/announcements` | hamma | Yangilari birinchi. Filtrlar: `?important=true&club=<id>` |
| GET | `/announcements/:id` | hamma | Bitta e'lon |
| POST | `/announcements` | rahbar | Yangi e'lon: `{title, text, important?, club?}` |
| PUT / PATCH | `/announcements/:id` | muallif | Tahrirlash |
| DELETE | `/announcements/:id` | muallif | O'chirish |

### Boshqa

| Metod | Yo'l | Kim | Tavsif |
|---|---|---|---|
| GET | `/health` | hamma | Server va baza holati |
| GET | `/stats` | hamma | `{clubs, events, upcomingWeek, pastEvents, announcements, students}` |

### Sahifalash (pagination)

`/clubs`, `/events` va `/announcements` ro'yxatlarida ishlaydi:

- `?page=2&limit=5` → `{ data: [...], page: 2, limit: 5, total: 12, totalPages: 3 }`
- `page` berilmasa → avvalgidek oddiy massiv `[...]` (frontend o'zgarishsiz ishlaydi)
- faqat `?limit=5` → massiv, eng ko'pi 5 ta element
- `limit` 1 dan 100 gacha, standart qiymati 10

## Ma'lumotlar bazasi sxemasi

Bazada 4 ta kolleksiya bor: `users`, `clubs`, `events`, `announcements`.

```mermaid
erDiagram
    USER ||--o{ CLUB : "rahbar (leader)"
    CLUB ||--o{ EVENT : "tadbirlari (club)"
    CLUB |o--o{ ANNOUNCEMENT : "e'lonlari (club, ixtiyoriy)"
    USER ||--o{ ANNOUNCEMENT : "muallif (author)"
    USER ||--o{ EVENT : "yaratgan (createdBy)"
    USER }o--o{ CLUB : "a'zolar (members)"
    USER }o--o{ EVENT : "ishtirokchilar (participants)"
```

| Kolleksiya | Maydonlar |
|---|---|
| **users** | `name`, `email` (unique), `password` (bcrypt xesh, javobda qaytmaydi), `role` (`talaba` / `rahbar`), `createdAt`, `updatedAt` |
| **clubs** | `name` (unique, katta-kichik harf farqsiz), `description`, `category`, `leader` → User, `members` → [User] |
| **events** | `title`, `description`, `date`, `location`, `capacity` (bo'sh = cheklanmagan), `club` → Club, `createdBy` → User, `participants` → [User] |
| **announcements** | `title`, `text`, `important`, `club` → Club (ixtiyoriy), `author` → User, `createdAt` |

**Bog'lanishlar:**
- **One-to-many (bittaga ko'p):**
  - Rahbar → to'garaklar (`Club.leader`)
  - To'garak → tadbirlar (`Event.club`)
  - To'garak → e'lonlar (`Announcement.club`)
  - Foydalanuvchi → o'zi yozgan e'lonlar (`Announcement.author`)
  - Foydalanuvchi → o'zi yaratgan tadbirlar (`Event.createdBy`)
- **Many-to-many (ko'pga ko'p):**
  - Talabalar ↔ to'garaklar (`Club.members` massivi)
  - Talabalar ↔ tadbirlar (`Event.participants` massivi)
- **Cascade delete:** to'garak o'chirilganda uning tadbirlari va e'lonlari ham o'chiriladi.

## Xavfsizlik

- Parollar bcrypt bilan xeshlanadi va hech qachon javobda qaytmaydi.
- JWT 7 kun amal qiladi. Foydalanuvchi roli har so'rovda tokendan emas, bazadan tekshiriladi.
- Rahbar bo'lib ro'yxatdan o'tish uchun maxfiy `RAHBAR_CODE` kerak.
- Har kim faqat o'z to'garagi, tadbiri va e'lonini o'zgartira oladi.
- Kirish va ro'yxatdan o'tish: 15 daqiqada 20 ta muvaffaqiyatsiz urinish (muvaffaqiyatli kirishlar hisoblanmaydi). Umumiy API: 15 daqiqada 1000 ta so'rov.
- CORS faqat frontend manzillariga ruxsat beradi (`127.0.0.1:5500`, `localhost:5500` va `CLIENT_URL`).
- So'rovdan faqat ruxsat berilgan maydonlar olinadi, shuning uchun `leader`, `members` kabi maydonlarni yuborib bo'lmaydi.
- NoSQL injection (`{"$ne": null}` kabi) va regex hujumlaridan himoya bor.
- Server xatolarining ichki tafsilotlari foydalanuvchiga ko'rsatilmaydi.

## Deploy (Render + MongoDB Atlas)

### 1. MongoDB Atlas
1. **Database Access** bo'limida baza foydalanuvchisi yarating (login va parol).
2. **Network Access** bo'limida `0.0.0.0/0` qo'shing (Allow access from anywhere). Render'ning IP manzili o'zgarib turadi.
3. **Connect → Drivers** bo'limidan ulanish manzilini oling va oxiriga baza nomini qo'shing:
   `mongodb+srv://<user>:<parol>@<cluster>.mongodb.net/talabalar?retryWrites=true&w=majority`
   Parolda `@`, `:`, `/` kabi belgilar bo'lsa, ularni URL-encode qiling (masalan, `@` → `%40`).

### 2. Render (backend)
1. **New → Web Service** ni bosing va GitHub repo'ni ulang.
2. Sozlamalar:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci --omit=dev`
   - **Start Command:** `npm start`
3. **Environment Variables** bo'limiga quyidagilarni kiriting:

   | Nomi | Qiymati |
   |---|---|
   | `MONGO_URI` | Atlas ulanish manzili |
   | `JWT_SECRET` | kamida 32 belgili tasodifiy qator |
   | `RAHBAR_CODE` | rahbarlar uchun maxfiy kod |
   | `CLIENT_URL` | frontend manzili, masalan `https://uniclub.netlify.app` |
   | `NODE_ENV` | `production` |
   | `TRUST_PROXY` | `1` |

   `PORT` ni yozmang, Render uni o'zi beradi.
4. Deploy tugagach, `https://<nom>.onrender.com/api/health` manzili `{"status":"ok"}` qaytarishi kerak.
5. Frontenddagi `frontend/js/api.js` faylida `API_URL` ni `https://<nom>.onrender.com/api` ga almashtirish kerak (buni frontendchi qiladi).

Eslatma: Render'ning bepul tarifida server 15 daqiqa ishlatilmasa "uxlab qoladi". Shundan keyingi birinchi so'rov 30–60 soniya kechikishi mumkin.

## Jamoa a'zolari va rollari

| Ism | Rol |
|---|---|
| _to'ldiriladi_ | Backend |
| _to'ldiriladi_ | Frontend |
