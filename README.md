# IPHONECHI AKA — Telegram Mini App + Bot

Telefon do'koni uchun Telegram Mini App (Liquid Glass dizayn) va bot.
Onlayn to'lov yo'q: mijoz savatchadan buyurtma beradi, buyurtma admin Telegram chatiga xat bo'lib boradi,
admin tugmalar orqali holatni o'zgartiradi va mijozga avtomatik xabar ketadi.

```
backend/   Node.js: Telegraf bot + Express API + PostgreSQL (Neon)
frontend/  Next.js (App Router) + TypeScript + Tailwind + Zustand + Framer Motion
```

## Ishlash tartibi

1. Mijoz botda **Do'kon** tugmasini bosadi → Mini App ochiladi (birinchi marta 3 ta onboarding slaydi).
2. Katalogdan telefon tanlaydi, savatchaga qo'shadi, ism/telefon/manzilni kiritadi.
3. **Buyurtma berish** (Telegram'ning pastki tugmasi) → backend `initData`ni HMAC bilan tekshiradi,
   narxlarni bazadan qayta hisoblaydi, buyurtmani saqlaydi.
4. Admin chatiga buyurtma xati keladi: ✅ Qabul qilish → 🚚 Yo'lda → ✔️ Yakunlandi (yoki ❌ Bekor).
   Har bir o'zgarish mijozga bot orqali yuboriladi; Mini App'dagi Profilda ham ko'rinadi.

## 1. Backend

```bash
cd backend
npm install
npm start          # yoki ishlab chiqishda: npm run dev
```

`.env` faylida to'ldirilishi kerak bo'lganlar:

| O'zgaruvchi | Nima |
|---|---|
| `ADMIN_CHAT_ID` | Buyurtmalar boradigan chat. Botga `/myid` yuboring (guruh uchun botni guruhga qo'shib, guruhda `/myid`). **To'ldirilmaguncha buyurtma qabul qilinmaydi.** |
| `ADMIN_IDS` | Bot orqali mahsulot qo'shadigan adminlar ID'lari (vergul bilan). `ADMIN_CHAT_ID` shaxsiy ID bo'lsa, u avtomatik admin. |
| `WEBAPP_URL` | Frontend joylangan HTTPS manzil. To'ldirilsa, bot menyusi avtomatik shu Mini App'ga ulanadi. |
| `CORS_ORIGINS` | Qo'shimcha ruxsat etilgan frontend manzillar (lokal sinov uchun `http://localhost:3000`). |
| `CLOUDINARY_URL` | Ixtiyoriy. Bo'sh bo'lsa rasmlar Telegram serverida saqlanadi va backend orqali ko'rsatiladi. |
| `SUPPORT_USERNAME`, `SHOP_PHONE`, `SHOP_ADDRESS`, `WORKING_HOURS` | Do'kon ma'lumotlari (Profil va bosh sahifada ko'rinadi). |
| `GUARANTEE_TEXT`, `DELIVERY_NOTE` | Faqat haqiqatda beriladigan kafolat va yetkazib berish shartlari. Bo'sh bo'lsa ko'rsatilmaydi. |
| `ORDER_BUMP_TITLE`, `ORDER_BUMP_PRICE` | Savatchadagi qo'shimcha taklif (masalan, himoya oynasi). Narx 0 bo'lsa ko'rsatilmaydi. |

Jadvallar birinchi ishga tushishda avtomatik yaratiladi.

### Admin panel (Mini App ichida)

Admin (`ADMIN_IDS` yoki shaxsiy `ADMIN_CHAT_ID`) Mini App'ni ochsa, bosh sahifa sarlavhasida ⚙️ tugma va
Profilda **Admin panel** kartasi paydo bo'ladi. Oddiy mijozlar uni ko'rmaydi; server ham har bir so'rovda
Telegram imzosi va admin ID'ni tekshiradi.

- **Buyurtmalar:** faol / yopilgan / barchasi; mijoz ismi, telefoni (bosib qo'ng'iroq), manzil, mahsulotlar.
  Tugmalar: Qabul qilish → Yo'lga chiqdi (yoki Tayyor) → Yakunlandi, Bekor qilish. Har o'zgarishda mijozga
  xabar ketadi va admin chatidagi xat ham yangilanadi. Ro'yxat har 30 soniyada yangilanadi.
- **Mahsulotlar:** rasm (galereya yoki kamera, avtomatik kichraytiriladi), nom, kategoriya, narx, eski narx,
  xususiyatlar, tavsif, "sotuvda bor" tugmasi, o'chirish.
- **Storislar:** vertikal rasm + sarlavha, o'chirish.

Rasmlar `CLOUDINARY_URL` bo'lsa Cloudinary'ga, bo'lmasa PostgreSQL'dagi `media` jadvaliga saqlanadi.

### Admin buyruqlari (botda, shaxsiy chatda)

| Buyruq | Vazifasi |
|---|---|
| `/add` | Yangi mahsulot: rasm → nom → kategoriya → narx → eski narx → xususiyatlar → tavsif |
| `/products` | Mahsulotlar ro'yxati: narx, eski narx, rasm, mavjud/tugagan, o'chirish |
| `/story` | Bosh sahifaga storis (rasm + sarlavha) |
| `/stories` | Storislarni o'chirish |
| `/orders` | Oxirgi 10 ta buyurtma |
| `/cancel` | Joriy amalni bekor qilish |

Eski narx faqat mahsulot haqiqatan avval shu narxda sotilgan bo'lsa kiritiladi — katalogda ustidan chiziladi.

### Serverga joylash

**Render (tavsiya etiladi):** repo ildizidagi `render.yaml` (Blueprint) backend servisini tasvirlaydi.
Render → *New* → *Blueprint* → shu repo → `BOT_TOKEN`, `DATABASE_URL`, `ADMIN_CHAT_ID` qiymatlarini kiriting → *Apply*.
Render bergan `RENDER_EXTERNAL_URL` orqali bot o'zi webhook'ga ulanadi va menyu tugmasini `WEBAPP_URL` ga sozlaydi.
Har `main` ga push qilinganda Render avtomatik qayta joylaydi.

Boshqa server (VPS va h.k.):

- **Polling** (standart): `npm start` — bot o'zi polling rejimida ishlaydi.
- **Webhook**: `WEBHOOK_DOMAIN=https://api.sizning-domen.uz` qo'ying — bot o'zi webhook o'rnatadi.
- Webhook'ni qo'lda boshqarish: `npm run webhook:set -- https://backend-manzil` / `npm run webhook:delete`.

Bot webhook rejimida ishlayotganda lokal `npm start` polling'ni ishga tushirmaydi (production'ni buzmaslik uchun).

## 2. Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000 (Telegram tashqarisida "Mehmon" rejimi)
npm run build      # production build
```

`.env.local`:

```
NEXT_PUBLIC_API_URL=https://api.sizning-domen.uz
```

**Vercel**'ga joylash (hozirgi sozlama: https://iphonechi-aka.vercel.app): loyiha *Root Directory* = `frontend`,
*Environment Variables*: `NEXT_PUBLIC_API_URL=/` va `API_PROXY_TARGET=<Render backend manzili>` —
Mini App `/api/*` so'rovlarini backendga o'zi uzatadi. Repo ildizidan `npx vercel deploy --prod` (`.vercelignore`
backend va maxfiy fayllarni yuklamaydi). Mini App manzilini backenddagi `WEBAPP_URL` ga yozing — bot menyusi
avtomatik ulanadi.

Qo'lda ulash kerak bo'lsa: @BotFather → `/mybots` → bot → *Bot Settings* → *Menu Button* → URL.

### Bitta server/manzildan ishlatish (proksi)

Backend va frontend bitta kompyuter yoki VPS'da tursa, backendni alohida ochish shart emas:
frontend `/api/*` so'rovlarini backendga o'zi uzatadi.

```powershell
cd frontend
$env:NEXT_PUBLIC_API_URL = '/'; $env:API_PROXY_TARGET = 'http://localhost:4000'; npx next build
$env:API_PROXY_TARGET = 'http://localhost:4000'; npx next start -p 3000
```

Tezkor vaqtinchalik ochiq manzil (akkauntsiz, Cloudflare):

```powershell
cloudflared tunnel --no-autoupdate --url http://localhost:3000
```

Chiqqan `https://….trycloudflare.com` manzilni `backend/.env` dagi `WEBAPP_URL` ga yozib, backendni qayta
ishga tushiring. Eslatma: bu manzil har ishga tushirishda o'zgaradi va kompyuter o'chsa do'kon ham yopiladi —
doimiy ish uchun hosting (Vercel + server yoki VPS) kerak.

## Mijoz to'ldirishi kerak bo'lgan joylar

- `frontend/src/lib/content.ts` → `customersCount`: haqiqiy mijozlar soni (onboarding 3-slaydi).
  Hozir `[Mijozlar soni]` joy-to'ldirgichi turibdi.
- Mahsulotlar va storislar — bot orqali (`/add`, `/story`).
- `backend/.env` dagi do'kon ma'lumotlari (yuqoridagi jadval).

## Ko'rib chiqish uchun namuna ma'lumotlar

```bash
cd backend
npm run seed        # 7 ta NAMUNA mahsulot va 2 ta storis (narxlar haqiqiy emas)
npm run seed:clear  # ularni o'chirish
```

## Xavfsizlik

- Mini App'dan kelgan har bir himoyalangan so'rov Telegram `initData` bilan HMAC-SHA256 orqali tekshiriladi.
- Narx va jami summa serverda mahsulot ID'lari bo'yicha qayta hisoblanadi.
- Maxfiy kalitlar faqat `backend/.env` da; u `.gitignore` da, repozitoriyaga yuklamang.
