# WeeX Exchange & Trading Terminal (Full-Feature Next.js)

Complete Next.js (App Router) conversion of `Final_file_weex_low_bandwidth-v3.html` with separated client and admin routes.

## Vercel Environment Variables
- `NEXT_PUBLIC_FIREBASE_DB_URL` = `https://trading-2eb4d-default-rtdb.firebaseio.com/weex`
- `ADMIN_EMAIL` = Your admin email
- `ADMIN_PASSWORD` = Your admin password

## Routes
- `/` — Full Client Trading Terminal (Home, Market, Trade, Plan, Orders, Wallet, Chat, Alerts)
- `/admin` — Server-verified Admin Login & Full Admin Dashboard (Live Orders, Deposits, Merchant Accounts, Withdrawals, Users & User Detail View, Support Chat)
- `/api/admin-login` — Server-side credential verification API
