# WeeX Exchange & Trading Terminal (Clean v3 — Next.js + Firebase)

## Vercel Environment Variables
- `NEXT_PUBLIC_FIREBASE_DB_URL` = `https://trading-2eb4d-default-rtdb.firebaseio.com/weex`
- `ADMIN_EMAIL` = Your admin email
- `ADMIN_PASSWORD` = Your admin password

## Routes
- `/` — Clean Client Trading Terminal (zero admin code, zero internal fields exposed, low-bandwidth per-user sync)
- `/admin` — Server-verified Admin Login & Full Dashboard (Live Orders, Deposits, Merchant Accounts, Withdrawals, Users Detail View, Notifications with auto-polling, Support Chat)
- `/api/admin-login` — Server-side credential verification API
