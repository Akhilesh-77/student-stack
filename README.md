# Student Stack — Campus Resource Exchange (Demo Upgrade)

**Tagline:** *Share More. Waste Less.*

Student Stack is a funky, futuristic, installable Progressive Web App (PWA) built for **RVCE students** to buy, sell, rent, borrow, exchange, and donate academic resources under **UN SDG 12: Responsible Consumption and Production**.

---

## Demonstration Accounts (Demo Mode Only)

> **Security Notice:** These credentials are **temporary demonstration credentials** for college project showcasing. Public registration is disabled. Replace with institutional SSO or full user onboarding and rotate `SESSION_SECRET` before any public production deployment.

| Role | Email | Username | Password |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@rvc.edu.in` | `admin` | `Admin@12345` |
| **STUDENT 1** | `student1@rvc.edu.in` | `student1` | `Student@12345` |
| **STUDENT 2** | `student2@rvc.edu.in` | `student2` | `Student@12345` |
| **STUDENT 3** | `student3@rvc.edu.in` | `student3` | `Student@12345` |

- Passwords are stored securely as salted **scrypt** hashes (`crypto.scryptSync` + `crypto.timingSafeEqual`) in SQLite locally or bcrypt/scrypt in Supabase PostgreSQL — **never plaintext**.
- Sessions use HMAC-SHA256 signed HTTP-only cookies (`ss_demo_session`), and user roles (`admin` vs `student`) are resolved strictly from the database `user_roles` table on the server.
- Students are strictly blocked from accessing `/admin` and all admin server actions.

---

## Key Features

- **Funky Futuristic Startup Design**: Electric purple, bright violet, neon lime, cyan blue, coral orange, deep navy, and soft lavender palette with glassmorphism, animated decorative orbs, dark/light modes, and mobile bottom navigation.
- **Six Exchange Workflows**: `BUY`, `SELL`, `RENT`, `BORROW`, `EXCHANGE`, and `DONATE`, with mutual return & completion confirmation, conflict prevention, and post-completion peer reviews.
- **StackMate AI & Smart Features**:
  - Floating **StackMate AI** assistant (`/api/ai/assistant`) querying live database listings for natural-language requests (e.g., *"I need a multimeter for my electronics lab, but I only need it for two weeks"*).
  - **Generate Description with AI** button (`/api/ai/describe`) inside listing creation/editing.
  - **Smart Search** (`/explore`) converting natural-language phrases like *"Calculator under ₹500"* or *"Arduino kit for rent"* into live filters.
  - **Smart Recommendations** on the Student Dashboard grounded in saved items, department, and search history.
  - Optional `GEMINI_API_KEY` support to enhance natural-language phrasing.
- **Admin Command Center (`/admin`)**: KPI overview, marketplace analytics charts, listing moderation, user suspension/reinstatement, report resolution, and category management.
- **Installable PWA**: `manifest.webmanifest`, service worker (`/sw.js`), `/offline` fallback, custom icons, and mobile-first UX.

---

## Running Locally

```bash
npm install
npm run dev
```

Out of the box (without external API keys), Student Stack initializes a persistent SQLite database at `.data/student-stack.db` with the 4 hashed demo accounts, 10 categories, and sample campus listings across all 6 exchange types.

### Optional: Connecting Supabase PostgreSQL

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SESSION_SECRET`.
2. Run the SQL migrations in Supabase SQL Editor in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_storage_and_realtime.sql`
   - `supabase/seed.sql`
   - `supabase/migrations/003_demo_auth_upgrade.sql`

---

## Build & Verify

```bash
npx tsc --noEmit
npm run lint
npm run build
npm start
```
