# Borrowing Power Calculator

A web app that shows how much a property investor can borrow from three lenders, each with its own rules, plus an AI assistant that answers questions about the result in plain English.

- **Live app:** https://borrowing-power-seven.vercel.app
- **API:** https://borrowing-power.onrender.com (try `/lenders`)
- **Demo video:** https://drive.google.com/file/d/1hF94iTLWcP_ruNdPYEx1Ls_osUiUbEkZ/view?usp=sharing

> The API runs on Render's free tier, which sleeps when idle. The first request after a while can take 30–60 seconds; the app shows a "waking up the server" message while it waits.

## What it does

- Client details form with validation on both the frontend and the backend
- Side-by-side comparison of all lenders: maximum borrowing, monthly repayment and which limit applied (servicing or DTI), with the best lender highlighted (ties highlight all of them)
- A breakdown on each lender card (living expenses used, monthly surplus, both limits) so a broker can see why the numbers differ
- Saved scenarios in PostgreSQL: save, list, reopen, edit and recalculate
- "Ask about this scenario" chat that answers by calling the calculator through tool calling
- Lender rules are stored in the database, not in code, so a new lender is a new row

## Tech stack

| Layer | What I used |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Backend | NestJS 12 (ESM), REST API |
| Database | PostgreSQL (Neon) with Prisma 6, migrations in `backend/prisma/migrations` |
| AI | Anthropic Claude with tool calling (`@anthropic-ai/sdk`) |
| Tests | Vitest |
| Deployment | Docker image on Render (backend), Vercel (frontend), GitHub Actions for CI/CD |

## Running locally

You need Node 22 and Docker.

```bash
# 1. Start Postgres (port 5433)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env        # fill in DATABASE_URL and ANTHROPIC_API_KEY
npm install
npx prisma migrate dev
npm run db:seed
npm run start:dev           # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local
npm install
npm run dev                 # http://localhost:3000
```

For local Postgres, use `DATABASE_URL=postgresql://postgres:postgres@localhost:5433/borrowing?schema=public`.

Run the tests with `cd backend && npm test`.

## API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/lenders` | Active lenders and their rules |
| `POST` | `/calculate` | Run the calculator for every lender |
| `GET/POST` | `/scenarios` | List or save scenarios |
| `GET/PATCH/DELETE` | `/scenarios/:id` | Open, edit (recalculates) or delete a scenario |
| `POST` | `/chat` | Ask the AI assistant about a scenario |

## Design decisions and trade-offs

**The calculator is a pure function.** `backend/src/calculator/calculator.ts` has no NestJS or database code in it. It takes inputs and lender rules and returns results. That makes it easy to test, and it means the REST endpoint, saved scenarios and the AI tool all run exactly the same code, so their numbers can't drift apart.

**The AI never does the maths.** The chat uses two tools: `calculate_borrowing_power` (takes only the inputs that change) and `get_lender_rules`. The backend merges the changes with the client's current inputs, validates them with the same DTO the REST API uses, and runs the real calculator. Invalid tool input is sent back to the model as an error instead of being calculated.

**The numbers under each answer come from the tool output, not the model's text.** The chat response includes the raw tool results, and the frontend shows them as small cards ("Lender C: $935,000 (DTI)"). So even if the model misquoted a number, the broker can see the real calculator output right below it.

**AI failures don't break the app.** 30-second timeout, one retry, and a clear 503 message if the API is slow, down or not configured. The calculator and scenarios keep working. The API key only exists in the backend's environment. Every AI call is logged with prompt version, model, tools called, response time and token counts, but never message content or the key.

**Staying in scope** is handled in the system prompt: the assistant only answers about this scenario, the lender rules and how the calculation works, and politely declines financial advice or unrelated questions.

**Results are always calculated on the server.** When saving a scenario the client only sends the name and inputs. Reopening a scenario recalculates with the current lender rules; the stored `results` is a snapshot of what was quoted at save time.

**Scenario inputs and results are stored as JSONB.** They're always read and written as a whole and never filtered by a single field, so separate columns would add nothing. The trade-off is that Postgres doesn't check the shape, so the DTOs do that job.

**Rates are stored as `DECIMAL` and as percent values** (80 means 80%). `DECIMAL` stores values like 3.8 exactly; they're converted to numbers once, when read from the database.

**Floating point.** The final amount is rounded down to the nearest $1,000 with a tiny tolerance, so float noise like 578,999.9999999 doesn't lose a whole $1,000.

**Deployment.** GitHub Actions runs the build, the tests and a Docker build check on every push to `main`. Only if they pass does it trigger the Render deploy hook, so a failing test blocks the deploy. Migrations run with `prisma migrate deploy` when the container starts.

## Testing

47 unit tests, including:
- All 9 reference cases from the brief (maximum borrowing, limit applied and monthly repayment)
- Edge cases: surplus exactly zero, negative surplus, existing balances bigger than the DTI limit, all-zero inputs, a 0% interest rate (avoids dividing by zero), shorter loan terms, rounding never going up, ties for best lender
- Validation: negative numbers, fractional dependants, numbers sent as strings, missing fields, loan term limits, nested validation of saved scenarios
- Scenarios service with a mocked database (server-side recalculation, 404s)
- Chat service with a mocked Claude client: tool calls use base inputs plus changes, invalid tool input goes back to the model, timeouts and outages return a clear 503, the tool loop stops after 6 rounds

## Assumptions

- **Ties.** If the servicing and DTI limits are exactly equal, the result says "Servicing". If two lenders tie for the highest amount, both are highlighted.
- **Negative DTI limit.** If existing balances are larger than income × DTI, the DTI limit is $0 rather than negative.
- **Input limits.** No negative numbers, dependants 0–20, loan term 1–40 years, at most 2 decimal places, and a $100,000,000 upper bound to catch typos.
- **Numbers must be sent as numbers.** The API rejects `"160000"` as a string instead of converting it, so `"abc"` can't silently become `NaN`.
- **"Paid off the car loan"** means removing both the loan's monthly repayment and its balance. This is written into the AI's system prompt.
- **Net vs gross income.** Net monthly income × 12 can't be more than gross annual income, since after-tax income can't exceed pre-tax income. Both the API and the form reject this.

## How I used AI tools

I used Claude (in chat) as a pair programmer throughout. It drafted first drafts of the frontend files and tests, I reviewed the changes, and committed one feature at a time together with its tests.

**What I changed or fixed along the way:**
- Versions had moved on: NestJS 12 is now ESM with Vitest by default, and Prisma 7+ changed how the database URL is configured. I pinned Prisma 6 to keep the setup simple.
- Removed the `@nestjs/observe` telemetry module and the agent-skills files that the NestJS CLI added.
- Fixed a broken `docker-compose.yml` (mixed list and map syntax in `environment`).
- Moved the GitHub Actions workflow after it ended up in the wrong folder.
- Fixed a CORS error in production caused by a trailing slash in `FRONTEND_URL`.
- Fixed React lint errors about calling `setState` inside effects, and some mobile layout issues.

## Known gaps and next steps

- **AI evaluation set** Next I'd write 10 questions with expected tool calls and answers, and a script that scores them.
- **Admin screen for lender rules** and **PDF export**. Lenders can be added in the database but not from the UI.
- **Chat history isn't saved** with a scenario; it lives in the browser until you clear it.
- **Pagination** on saved scenarios (the list returns the latest 100).
- **Authentication**, so anyone with the link can see and edit saved scenarios.
- **Token cost** isn't calculated in the logs yet, only token counts.
- **Frontend tests** or end-to-end tests against a real database. Backend tests mock the database.
- **Cold starts** on Render's free tier. A paid instance would remove them.