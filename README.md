# Boi Vandar (বই ভাণ্ডার)

An online bookstore / marketplace platform built with the **PERN stack**
(PostgreSQL + Express.js + React + Node.js), plain **JavaScript** (no
TypeScript), per the project's Master Prompt spec.

> **Deployment note**: this is a true server-based PERN app (Express +
> PostgreSQL + Prisma), which is **not compatible with this sandbox's
> Cloudflare Pages/Workers deployment tooling** (no persistent Postgres
> server, no long-running Node process on Workers). Per an explicit
> project decision, the app is built and fully tested here in the
> sandbox, and is intended to be deployed **externally** to a
> Node-friendly host — e.g. **Railway, Render, Fly.io, or a VPS** — with
> the frontend optionally served from the same host or from a static
> host (Vercel/Netlify) pointed at the deployed API's URL. See
> [Deployment](#deployment) below.

## Project Overview

- **Name**: Boi Vandar (বই ভাণ্ডার — "Book Repository")
- **Goal**: A full-featured online bookstore where sellers list books
  (with optional serialized chapters), buyers browse/search/purchase,
  and an AI assistant helps with book discovery (chat) and seller
  pricing suggestions. Includes a token-based "early access" chapter
  unlock system (a lightweight monetization mechanic) and a full admin
  back office.
- **Stack**: React 18 (Vite) + Tailwind CSS + Zustand + React Router v6
  on the frontend; Express.js + Prisma ORM + PostgreSQL + JWT + bcrypt
  + multer on the backend; Google Gemini (`@google/generative-ai`) for
  AI chat/pricing, with a graceful demo-mode fallback when no API key
  is configured.

## Features Completed

**Step 1 — Project setup**: PERN monorepo (`client/` + `server/`),
Vite + Tailwind + ESLint for the frontend, Express + Prisma for the
backend, git-initialized with a comprehensive `.gitignore`.

**Step 2 — Database**: Full Prisma schema (`server/prisma/schema.prisma`)
covering Users, Categories, Books, Chapters, Reviews, Cart/CartItems,
Wishlist, Orders/OrderItems, TokenTransactions, UnlockedChapters,
DiscountCodes, FridaySale events, and AdminLogs. Migrations + a seed
script populate 8 categories, 3 demo users (one per role), 12 books
with chapters (some early-access/token-gated), reviews, a discount
code, and an active Friday sale.

**Step 3 — Auth**: JWT-based auth (7-day expiry) with bcrypt password
hashing, `register` / `login` / `me` endpoints, `authMiddleware`
(Bearer-token verification → `req.user`) and `requireRole(...)` RBAC
middleware. Frontend: Login/Register pages, `authStore` (Zustand),
`ProtectedRoute` / `AdminRoute` guards.

**Step 4 — Core marketplace backend**: Books (CRUD + search/filter +
top-sellers + reviews), Cart, Wishlist, Orders/checkout (with discount
code + Friday sale support), Categories — all following the standard
`{ success, data }` / `{ success, error }` response envelope.

**Step 5 — Core marketplace frontend**: Home, Catalog (search/filter/
sort), BookDetail (cover, description, chapters list, reviews +
submission form, seller-only AI pricing suggestion card), Cart
(quantity controls, discount code, checkout), Wishlist, Dashboard
(profile, token balance/purchase, order history, seller "list a new
book" form with cover upload, unlocked-chapters list) — all wired
through `App.jsx`'s full route table.

**Step 6 — AI integration**: Gemini-backed chat assistant
(`POST /api/ai/chat`, public) with conversation history and a graceful
"demo mode" fallback when `GEMINI_API_KEY` is unset; seller-only AI
book-pricing suggestions (`GET /api/ai/pricing/suggest/:bookId`, with a
heuristic fallback). Frontend: a full chat UI (`pages/Chat.jsx`) with
suggested prompts, typing indicator, and fallback surfacing.

**Step 7 — Monetization, admin & testing**:
- Token economy: balance lookup, mock purchase, and chapter access
  resolution (`PUBLIC` / `SELLER` / `UNLOCKED` / `TIME_ELAPSED` /
  `LOCKED`) with a pay-to-unlock flow that deducts tokens and logs a
  `TokenTransaction`.
- Reader page (`pages/Reader.jsx`): distraction-free reading view with
  font family/size and light/sepia/dark theme controls, an unlock
  dialog for locked chapters, and prev/next chapter navigation.
- Admin panel (`pages/Admin.jsx`): platform stats, user role
  management, discount code + Friday sale creation, and an admin
  action log — backed by admin-only API routes gated by
  `requireRole('ADMIN')`.
- **Automated tests** (Jest + Supertest, `server/src/__tests__/`):
  - `auth.test.js` — bcrypt hash/compare, JWT sign/verify, Bearer-token
    extraction (12 tests).
  - `api.test.js` — response envelope shape, auth middleware (missing/
    malformed/invalid/foreign-signed/stale-user tokens), role-based
    access control, the global 404 handler, Prisma/known-error mapping,
    and a full register→login→me flow (20 tests).
  - `token.test.js` — token balance/purchase, chapter access
    resolution for all four reasons, the full unlock flow (insufficient
    balance / success / already-unlocked), and the unlocked-chapters
    list (17 tests).
  - **49/49 tests passing.** All test suites use isolated,
    uniquely-named fixture data created in `beforeAll` and deleted in
    `afterAll` — they never touch or pollute the seeded demo data.

## API Endpoint Summary

All endpoints are mounted under `/api` and return either
`{ "success": true, "data": ... }` or `{ "success": false, "error": "..." }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | — | Health check |
| POST | `/api/auth/register` | — | `{ name, email, password, role? }` → `{ token, user }` |
| POST | `/api/auth/login` | — | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | user | Current user's profile |
| GET | `/api/categories` | — | List categories with book counts |
| POST | `/api/categories` | ADMIN | Create a category |
| GET | `/api/books` | — | `?search=&category=&minPrice=&maxPrice=&sortBy=&page=&limit=` |
| GET | `/api/books/top` | — | `?limit=` top-selling books |
| GET | `/api/books/top/:category` | — | Top-selling books in a category |
| GET | `/api/books/:id` | — | Full book detail (category, seller, chapters, reviews) |
| POST | `/api/books` | SELLER/ADMIN | Create a book (multipart, optional `cover` file) |
| PUT | `/api/books/:id` | user (owner) | Update a book (multipart, optional `cover` file) |
| DELETE | `/api/books/:id` | ADMIN | Delete a book |
| GET | `/api/books/:id/reviews` | — | List reviews for a book |
| POST | `/api/books/:id/reviews` | user | `{ rating, comment }` |
| GET | `/api/cart` | user | `{ items, total }` |
| POST | `/api/cart/add/:bookId` | user | `{ quantity }` |
| PUT | `/api/cart/item/:itemId` | user | `{ quantity }` |
| DELETE | `/api/cart/item/:itemId` | user | Remove a cart item |
| POST | `/api/cart/checkout` | user | `{ shippingAddress, discountCode? }` → creates an Order |
| GET | `/api/wishlist` | user | List wishlist items (with nested book) |
| POST | `/api/wishlist/add/:bookId` | user | Add a book to wishlist |
| DELETE | `/api/wishlist/remove/:bookId` | user | Remove from wishlist |
| GET | `/api/orders` | user | List the current user's orders |
| GET | `/api/orders/:id` | user | Order detail |
| PUT | `/api/orders/:id/status` | ADMIN | `{ status }` |
| POST | `/api/ai/chat` | — | `{ message, history? }` (Gemini, demo-mode fallback) |
| GET | `/api/ai/pricing/suggest/:bookId` | SELLER/ADMIN (owner) | AI/heuristic price suggestion |
| GET | `/api/tokens/balance` | user | `{ tokenBalance }` |
| POST | `/api/tokens/purchase` | user | `{ amount }` — mock purchase, credits tokens |
| GET | `/api/tokens/unlocked` | user | List the user's unlocked early-access chapters |
| GET | `/api/chapters/:chapterId` | user | Full chapter (content only if access granted) |
| GET | `/api/chapters/:chapterId/access` | user | `{ hasAccess, reason, tokenCost }` |
| POST | `/api/chapters/:chapterId/unlock` | user | Spend tokens to unlock a chapter |
| GET | `/api/admin/sales/friday/active` | — | Current active Friday sale (public) |
| GET | `/api/admin/stats` | ADMIN | `{ userCount, bookCount, orderCount, totalRevenue }` |
| POST/GET | `/api/admin/discounts` | ADMIN | Create/list discount codes |
| POST/GET | `/api/admin/sales/friday` | ADMIN | Create/list Friday sale events |
| GET | `/api/admin/users` | ADMIN | List users |
| PUT | `/api/admin/users/:id/role` | ADMIN | `{ role }` |
| GET | `/api/admin/logs` | ADMIN | List admin action logs |

**Frontend routes**: `/home`, `/catalog`, `/books/:id`, `/chat`,
`/login`, `/register`, `/cart` (protected), `/wishlist` (protected),
`/dashboard` (protected), `/read/:bookId/:chapterId` (protected),
`/admin` (admin-only).

## Data Architecture

- **Data models** (`server/prisma/schema.prisma`): `User`, `Category`,
  `Book`, `Chapter`, `Review`, `Cart`/`CartItem`, `WishlistItem`,
  `Order`/`OrderItem`, `TokenTransaction`, `UnlockedChapter`,
  `DiscountCode`, `FridaySale`, `AdminLog`.
- **Storage**: PostgreSQL via Prisma ORM. Uploaded book cover images
  are stored on local disk under `server/uploads/` and served
  statically at `/uploads/*` (would need to move to object storage
  such as S3/R2 for a production deploy on an ephemeral-filesystem
  host).
- **State management (frontend)**: Zustand (`authStore`, `cartStore`,
  `searchStore`). ⚠️ **Zustand v5 gotcha**: selectors must return a
  single primitive per call (`useXStore((s) => s.field)`) — a selector
  returning a new object literal on every call
  (`useXStore((s) => ({...}))`) breaks Zustand v5's
  `useSyncExternalStore`-based subscription and causes an infinite
  render loop. All store usages in this codebase use the single-
  primitive pattern.
- **Data flow**: React (Axios, with a request interceptor attaching
  the JWT and a response interceptor handling 401/toast errors) →
  Express API routes → controllers → Prisma → PostgreSQL.

## User Guide

**Seed test accounts** (see `server/prisma/seed.js`):
| Role | Email | Password |
|---|---|---|
| Admin | `admin@boivandar.com` | `Admin@123` |
| Seller | `seller@boivandar.com` | `Seller@123` |
| User | `user@boivandar.com` | `User@123` |

1. Browse books on `/catalog` (search/filter by category/price, sort).
2. Open a book's detail page to read its description, chapter list,
   and reviews; add it to your cart or wishlist.
3. Log in, add items to cart, apply a discount code (`WELCOME10`), and
   check out from `/cart`.
4. Buy tokens from `/dashboard` and spend them to unlock early-access
   chapters from a book's detail page or the `/read/:bookId/:chapterId`
   reader (which also offers font/size/theme reading settings).
5. Ask the AI assistant book questions at `/chat`.
6. As a **seller**, list new books (with a cover image) from the
   "Selling" tab on `/dashboard`, and view an AI pricing suggestion on
   your own book's detail page.
7. As an **admin**, manage users' roles, create discount codes and
   Friday sale events, and review the action log at `/admin`.

## Running Locally / In This Sandbox

```bash
# 1. PostgreSQL must be running with a database matching DATABASE_URL
#    (server/.env). In this sandbox: `sudo service postgresql start`.

# 2. Install dependencies
cd server && npm install
cd ../client && npm install

# 3. Configure environment (copy + edit .env.example -> server/.env, client/.env)

# 4. Apply migrations and seed demo data
cd server
npx prisma migrate deploy
node prisma/seed.js

# 5. Build the client and start both services via PM2
cd ../client && npm run build
cd .. && pm2 start ecosystem.config.cjs

# 6. Run the automated test suite
cd server && npm test -- --coverage
```

- Client dev server: `http://localhost:3000` (proxies `/api` and
  `/uploads` to the Express server on port 5000).
- API server: `http://localhost:5000`.

## Testing

```bash
cd server
npm test                    # jest --runInBand
npm test -- --coverage      # with coverage report
```

**Current status: 3 suites / 49 tests, all passing.**
- `auth.test.js` (12 tests) — password hashing, JWT, Bearer extraction.
- `api.test.js` (20 tests) — response envelope, auth/role middleware,
  404 handling, error mapping, full register→login→me flow.
- `token.test.js` (17 tests) — token balance/purchase, chapter access
  resolution (all 4 reasons), the unlock flow, unlocked-chapters list.

## Features Not Yet Implemented

- Real payment gateway integration for token purchases (currently a
  mock "instant credit" purchase — no Stripe/PayPal wired up).
  Order checkout is similarly a mock flow (creates a `PENDING` order,
  no real payment capture).
- Object storage (S3/R2) for book cover uploads — currently local disk,
  which will **not** persist across deploys/restarts on most external
  hosts (Railway/Render/Fly.io use ephemeral filesystems unless a
  persistent volume is explicitly attached).
- Email notifications (order confirmation, password reset).
- Pagination cursors / infinite scroll on the Catalog page (currently
  simple page-number pagination).
- Rate limiting on public endpoints (`/api/ai/chat`, `/api/auth/*`).
- Refresh tokens (current JWT is a single 7-day token with no refresh
  flow — users must re-login after expiry).
- Frontend test coverage (Vitest/RTL) — only the backend has automated
  tests today.

## Recommended Next Steps

1. Wire a real payment provider (Stripe) for both token purchases and
   order checkout.
2. Move book cover uploads to Cloudflare R2 or S3-compatible storage
   before deploying to a host with an ephemeral filesystem.
3. Add a persistent Postgres addon (Railway Postgres, Render Postgres,
   Neon, or Supabase) for the production database.
4. Add refresh-token rotation and rate limiting.
5. Add frontend component/integration tests.
6. Set up CI (GitHub Actions) to run `npm test` on every push.

## Deployment

This app is **not deployed to Cloudflare Pages** — it needs a
persistent Node.js process and a real PostgreSQL server, neither of
which Cloudflare Workers/Pages support. Recommended external targets:

- **Railway** or **Render**: one service for the Express API + a
  managed Postgres addon; a second static/Node service for the Vite
  build (or serve the built `client/dist` from the same Express app).
- **Fly.io**: a Fly app for the API + a Fly Postgres cluster.
- **Any VPS**: `pm2 start ecosystem.config.cjs` in production mode
  behind Nginx, with a real Postgres instance and a `.env` populated
  with production secrets (`JWT_SECRET`, `DATABASE_URL`,
  `GEMINI_API_KEY`).

Before deploying: run `npx prisma migrate deploy` against the
production database, set a strong `JWT_SECRET`, set `GEMINI_API_KEY`
(optional — the app falls back to a demo mode without it), and point
`VITE_API_BASE_URL` at the deployed API's URL if the frontend is hosted
separately from the backend.

- **Platform**: External (Railway/Render/Fly.io/VPS) — not Cloudflare.
- **Status**: ✅ Built, tested, and verified in the sandbox. Not yet
  deployed externally.
- **Tech Stack**: React 18 + Vite + Tailwind CSS + Zustand + React
  Router v6 (frontend); Express.js + Prisma + PostgreSQL + JWT + bcrypt
  + multer + Jest/Supertest (backend); Google Gemini for AI features.
- **Last Updated**: 2026-08-05.
