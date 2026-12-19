# ArbScope Pro — Vercel edition

Mobile-first scanner-only spot arbitrage dashboard for Binance, MEXC and Bitget.

## Important architecture
Vercel runs request-driven Functions, not a permanent polling process. The dashboard calls `/api/status` every 15 seconds; each request performs a fresh market scan and order-book verification. This is not a persistent WebSocket feed. Do not expect a scan to run when nobody opens the dashboard.

## Features
- Public spot market data via CCXT; no exchange API keys.
- Common USDT pairs, ticker spread screening, order-book VWAP verification.
- Configurable quote budget, minimum net spread and estimated taker fee per side.
- Telegram alerts; optional Upstash Redis cooldown prevents repeated alerts across serverless instances.
- CSV export is available from the current displayed scan only.

## Deploy on Vercel
1. Create a GitHub repository and upload the project files, preserving `api/` and `public/` folders.
2. Sign in at https://vercel.com and choose Add New → Project.
3. Import the GitHub repository.
4. Framework preset: Other. Root directory: `./`.
5. Deploy. Vercel serves `public/index.html` and deploys files in `api/` as Functions.
6. Open the deployed URL on Android.

## Environment variables
Set in Vercel → Project → Settings → Environment Variables, then redeploy:
- `MAX_SYMBOLS=80`
- `ORDERBOOK_CANDIDATES=15`
- `QUOTE_BUDGET=100`
- `MIN_SPREAD_BPS=100`
- `TAKER_FEE_PCT=0.10`
- `TELEGRAM_BOT_TOKEN` (secret)
- `TELEGRAM_CHAT_ID`
- `UPSTASH_REDIS_REST_URL` (recommended)
- `UPSTASH_REDIS_REST_TOKEN` (secret)

Telegram:
1. Create bot with Telegram @BotFather.
2. Open the bot chat and send `/start`.
3. Obtain the chat ID securely.
4. Add token and chat ID to Vercel environment variables.
5. Redeploy and use Test alert in dashboard.

For reliable cooldown across Vercel function instances, create a Redis database at Upstash and add its REST URL/token. Without Redis, cooldown is best-effort only and duplicate alerts may occur.

## Configure scanner
All numeric settings are server environment variables. `MIN_SPREAD_BPS=100` means the minimum **net estimated** spread is 1%. `TAKER_FEE_PCT=0.10` means 0.10% per side.

## Limitations / risk
- Scanner only. No order placement, account access, or withdrawals.
- Uses public exchange market data. Exchange access and rate limits vary.
- A result is an estimate, not guaranteed executable profit.
- Includes configured trading fees on both sides; excludes withdrawal/network fees, transfer time, deposit/withdrawal status, account fee tiers, and exchange minimum order checks. Assumes funds are already on both venues.
- Market data can change between scan and manual execution.
- A request-triggered scan runs only when the dashboard/API is requested. For always-on background monitoring, use a separate worker/host or a supported durable background-work service.
