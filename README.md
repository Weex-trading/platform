# WeeX Exchange & Trading Terminal (Next.js + Firebase)

Yeh aapka complete **Next.js (App Router)** project hai, jo aapki purani single HTML file (`Final_file_weex_low_bandwidth-v3.html`) ko clean, secure, aur low-bandwidth multi-file architecture mein convert karta hai.

## Deployment (GitHub -> Vercel) — Bilkul Asan Tareeqa
1. Is ZIP file ko apne computer par **Extract / Unzip** karein.
2. Apne **private GitHub repository** mein is folder ki saari files upload kar dein.
3. **Vercel** par jayein -> **Add New Project** -> Apna GitHub repo select karein -> **Environment Variables** mein yeh add karein (optional, defaults pehle se set hain):
   - `NEXT_PUBLIC_FIREBASE_DB_URL` = `https://trading-2eb4d-default-rtdb.firebaseio.com/weex`
   - `ADMIN_EMAIL` = `Doggerjutt39@gmail.com`
   - `ADMIN_PASSWORD` = `Date0405`
4. **Deploy** dabayein. Vercel khud build kar ke live kar dega!

## Pages / Routes
- **Client Terminal:** `https://your-domain.com/` (User login/register, Markets, Live Chart, Trade, Plan, Orders, Wallet, Support Chat)
- **Admin Panel:** `https://your-domain.com/admin` (Protected server-side login: `Doggerjutt39@gmail.com` / `Date0405`)

## Bandwidth Optimization
- Client sirf apna user profile (`users/<key>.json`), apne open trades (`orders/<id>/result.json`), aur apni chat (`chats/<key>.json`) fetch karta hai.
- Admin sirf zaroorat ke mutabiq `/orders.json` aur full sync karta hai.
