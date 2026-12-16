# Spec Sparring Partner

A gate before you build. AI coding agents have made building software fast and cheap, so the hard
question is no longer *"can we build it?"* but *"should we?"* This app makes you defend your
product spec in the ring before a line of code gets written: five AI reviewer personas challenge
the spec, you answer or defer every challenge, and the spec earns a verdict — **Build** or
**Don't Build**. Killing a bad idea early counts as a win.

## Intended users and use cases

Built for people who have to *decide*, not just build: product managers, founders, and students
who need to know whether a spec is worth engineering time before spending it.

- **Stress-test a PRD before a sprint** — let the personas find the holes in the plan while
  changing the plan is still cheap.
- **Prepare for a stakeholder review** — the objections your exec, engineer, or legal
  counterpart will raise show up here first, with your answers already written.
- **Build or kill a side project** — get an honest verdict on the idea in an evening instead of
  a month of half-built regret.

## Features

- **Write a spec** — title, problem, target user, goals, and a full spec body (min 50 characters).
- **Spar with personas** — pick reviewers (Target User, Skeptical Exec, Engineer, Designer,
  Legal); each generates 2–4 challenges with a severity: Blocker, Major, or Minor.
- **One workspace per spec** — Write → Spar → Decide stepper with a single primary action per
  state; spec details pinned left, persona questions right (stacked on mobile); a "Next blocker"
  button jumps between standing blockers; old round URLs redirect into the workspace.
- **Match lobby** — a spec with no rounds shows "Your opponents": the five fighter cards with a
  Start button beneath; once rounds exist, the sidebar picker takes over for re-sparring.
- **Resolve challenges** — answer inline (threaded), defer with half credit, or reopen a deferred
  question, with toasts for every action. A readiness score updates as you resolve.
- **Decide with a summary** — the Decide step shows readiness, blockers resolved, and any
  deferred questions labeled "Known risks you're accepting" before the verdict buttons.
- **Empty dashboard** — a welcome hero with a one-click "Try a demo spec" seed and a 3-step
  "How it works" strip. With specs present, they're sorted action-first (open blockers on top).
- **Earn a verdict** — Build is locked (HTTP 409) while any Blocker is open *or deferred*, across
  all rounds. Don't Build is always allowed but requires a written reason.
- **Sparring-match styling** — a spec health bar (readiness), a per-persona "Objections left"
  meter in the persona's color that drains as its questions get answered, KO badges when a
  persona has nothing left to challenge, and verdict banners ("KO, ready to build" / "Saved
  yourself a month").

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router) + TypeScript + Tailwind CSS
- API route handlers — the UI reads and writes **only** through these; no direct database access
- [Prisma](https://prisma.io) ORM 6 + PostgreSQL 16
- Docker Compose running the app and the database together, with a named volume so data survives
  restarts
- [Zod](https://zod.dev) for input validation (API inputs *and* AI output)
- [Vitest](https://vitest.dev) for unit tests
- OpenAI Chat Completions for question generation — with a full mock mode when no key is set

## Quick start (fresh clone)

```bash
git clone <repo-url> spec-sparring && cd spec-sparring
cp .env.example .env
docker compose up --build
# open http://localhost:3000
```
The app container applies migrations and seeds the five personas on startup, so the first
`docker compose up` is fully usable. Optional demo data (four specs covering every verdict state,
safe to run twice):

```bash
docker compose exec app npx tsx scripts/seed-demo.ts
# or, with node_modules installed locally:
npm run seed:demo
```

Daily development loop: expose the database to the host with the dev override, then run the
dev server:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db
npm install && npm run dev
```

By default the database is **not** published to the host (the app talks to it over the compose
network); the dev override above is only needed for `npm run dev` and `npm run seed:demo`.

## Reproduce the two workflows

Both workflows run entirely in mock mode — no API key needed.

**Workflow A — take the demo spec to a Build verdict:**

1. Open `http://localhost:3000` (or your `APP_PORT`). Dashboard.
2. Click **Try a demo spec** — four spec cards appear, sorted action-first. (If demo data is
   already seeded you'll get a toast instead; continue.)
3. Click the **AI Meeting Notes for Product Teams** card. The stepper shows *Spar* as current
   and the slim status line reads "2 blockers standing".
4. Click **Next blocker (2)** — the page jumps to a standing blocker and flashes it amber.
5. Type an answer into **Answer the challenge…** and click **Answer**. The status pill flips to
   Answered, the composer collapses behind **Add to thread**, and the persona's Objections bar
   drains.
6. Click **Next blocker (1)** — the legal blocker was *deferred* in the demo data. Click
   **Reopen**, then answer it as above. Deferred Blockers keep Build locked, so this one has to
   be closed.
7. The status line now reads "Ready to decide" and *Decide* is the current step. Click
   **Call Build** in the stepper. Verdict flash, then a green **KO, ready to build** banner with
   the decision summary.

**Workflow B — your own spec to a Don't Build verdict:**

1. Click **New spec** in the header, then **Fill with example**, tweak anything, and click
   **Create spec**.
2. The right column is the match lobby — **Your opponents**. Click a card to drop that persona
   (the button counts along), then click **Start sparring (4 of 5 selected)**.
3. Questions arrive grouped per persona, each with its colored accent and Objections meter.
   Answer one (type + **Answer**) and **Defer** another — deferral earns half credit and shows
   up under "Known risks you're accepting".
4. While a Blocker stands, **Build** is disabled (hover for why; the API would answer 409).
5. Click **Don't Build**, write the reason (required), and submit. Flash, then a blue **Saved
   yourself a month** banner with the reason on record.
6. Click **Edit**, change the problem, **Save changes** — the verdict resets to Pending (the
   banner disappears) and the debate reopens. Starting a new round on a decided spec resets it
   the same way.

## Persistence check

Data lives in the `specsparring-pgdata` named volume, so it survives the containers stopping:

```bash
docker compose down    # stops containers, keeps the volume
docker compose up -d   # back up — same specs, rounds, answers, verdicts
```

Open the dashboard after the restart: everything is still there. Only `docker compose down -v`
deletes data (that's the "start fresh" path — the startup migrations and persona seed rebuild
the database on the next `up`).

## Mock mode vs. a real OpenAI key

Without `OPENAI_API_KEY` the app runs in **mock mode**: each persona returns realistic canned
questions (templated with your spec's title and problem), so everything works end to end with no
API key and no network. With a key set, the server sends the spec plus that persona's own
instructions to OpenAI (`gpt-4o-mini`, JSON mode) and validates the response with Zod (2–4
questions, valid severities). Persona calls run in parallel; a malformed or failed output is
retried once, then the whole round fails with **502 naming the failed persona** — nothing is
saved. Set `AI_MOCK=1` to force mock mode even when a key is present. The key is read
server-side only and is never sent to the browser.

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | — | Postgres connection string. `localhost:5432` for host runs, `db:5432` inside compose (set in `docker-compose.yml`) |
| `OPENAI_API_KEY` | no | unset | When unset, the app uses mock mode |
| `AI_MOCK` | no | unset | `1` forces mock mode even with a key set |
| `APP_PORT` | no | `3000` | Host port the compose app publishes on (`${APP_PORT:-3000}:3000`) |

## API routes

| Method | Route | Purpose | Status codes |
|---|---|---|---|
| GET | `/api/health` | healthcheck for compose | 200 |
| GET | `/api/personas` | persona list for the picker | 200, 500 |
| GET | `/api/specs` | list specs with readiness + blocker counts | 200, 500 |
| POST | `/api/specs` | create spec | 201, 400 (invalid), 500 |
| GET | `/api/specs/:id` | spec detail + rounds + score | 200, 404, 500 |
| PATCH | `/api/specs/:id` | edit spec (resets verdict to Pending) | 200, 400, 404, 500 |
| DELETE | `/api/specs/:id` | delete spec (cascades rounds/questions/answers) | 200, 404, 500 |
| POST | `/api/specs/:id/rounds` | start a review round `{ personaKeys }` | 201, 400 (no/unknown persona), 404, 502 (AI failure), 500 |
| GET | `/api/rounds/:roundId` | round with questions + answers | 200, 404, 500 |
| PATCH | `/api/questions/:id` | defer or reopen `{ status }` | 200, 400, 404, 409 (deferring answered), 500 |
| POST | `/api/questions/:id/answers` | add answer `{ text }`, marks Answered | 201, 400 (empty), 404, 500 |
| POST | `/api/specs/:id/verdict` | decide `{ verdict, reason? }` | 200, 400 (Dont_Build without reason), 404, 409 (Build with unresolved Blockers), 500 |
| POST | `/api/demo` | idempotent demo-spec seed (also `npm run seed:demo`) | 200, 500 |

Validation errors return a single `{"error": "field: message; ..."}` body from Zod.

## Tests and the curl script

```bash
npm test                  # Vitest: scoring, verdict gate, validation, AI-output schemas,
                          # plus an API-flow suite against the running app
scripts/api-errors.sh     # 32-check curl matrix: every 400/404/409 case + happy paths
                          # against a running instance (default http://localhost:3000)
```

Run the curl script with the compose stack up (mock mode) — it creates its own spec and cleans up.

## Scoring and verdict rules

- **Question weights:** Blocker = 3, Major = 2, Minor = 1.
- **Credit:** Answered = full weight, Deferred = half weight, Open = 0.
- **Readiness** = Σcredit ÷ Σweight × 100, spec-wide. No questions yet → no score ("Not reviewed
  yet").
- **Objections left** (per persona) = 100 − that persona's readiness: the meter drains as its
  questions are resolved, half on defer, and hits 0 with a bold KO badge in the persona's
  color. A deferred question keeps the meter just above zero — accepted risk is not zero
  risk.
- **Build verdict:** allowed only when zero Blocker questions are open or deferred —
  *spec-level, across all rounds*. Otherwise the API returns 409.
- **Don't Build verdict:** allowed anytime; requires a non-empty reason (400 without one).
- **Editing a spec** resets the verdict to Pending and clears the reason — the verdict must be
  re-earned against the current text.
- **Deferring an answered question** is a conflict (409). Deferred questions can be reopened.

## Architecture

```mermaid
flowchart LR
    subgraph browser["Browser"]
        UI["React client pages<br/>(dashboard · form · spec · round)"]
    end
    subgraph appc["Next.js container (app)"]
        ROUTES["API route handlers /api/*"]
        SCHEMAS["Zod validation"]
        LOGIC["lib/score · lib/verdict"]
        AI["lib/ai (prompt · parse · client)"]
    end
    subgraph dbc["PostgreSQL container (db)"]
        PG[("Postgres 16<br/>named volume specsparring-pgdata")]
    end
    OPENAI["OpenAI API"]
    MOCK["Mock questions (canned, per persona)"]

    UI -->|"fetch JSON — the only data path"| ROUTES
    ROUTES --> SCHEMAS
    ROUTES --> LOGIC
    ROUTES -->|"Prisma ORM"| PG
    ROUTES --> AI
    AI -->|"OPENAI_API_KEY set"| OPENAI
    AI -->|"no key, or AI_MOCK=1"| MOCK
```

### Data model

```mermaid
erDiagram
    SPEC ||--o{ REVIEW_ROUND : "has"
    REVIEW_ROUND ||--o{ QUESTION : "asks"
    PERSONA ||--o{ QUESTION : "authored by"
    QUESTION ||--o{ ANSWER : "threaded"

    SPEC {
        string id PK
        string title
        string problem
        string targetUser
        string goals
        string body
        enum verdict "PENDING | BUILD | DONT_BUILD"
        string verdictReason "set for DONT_BUILD"
        datetime createdAt
        datetime updatedAt
    }
    REVIEW_ROUND {
        string id PK
        string specId FK "cascade delete"
        datetime createdAt
    }
    PERSONA {
        string id PK
        string key UK "target-user | exec | engineer | designer | legal"
        string name
        string description
        string instructions "persona prompt fragment"
    }
    QUESTION {
        string id PK
        string roundId FK "cascade delete"
        string personaId FK "restrict"
        string text
        enum severity "BLOCKER | MAJOR | MINOR"
        enum status "OPEN | ANSWERED | DEFERRED"
        datetime createdAt
    }
    ANSWER {
        string id PK
        string questionId FK "cascade delete"
        string text
        datetime createdAt
    }
```

Deleting a spec cascades to its rounds, questions, and answers. Personas are seeded (idempotent
upsert on `key`) and are seed-only for now.

### How a request flows

One action traced end to end — answering a challenge:

1. **React page** — `src/components/rounds/QuestionCard.tsx`: the **Answer** button calls
   `apiRequest("/api/questions/:id/answers", "POST", { text })`.
2. **Client helper** — `src/lib/client/api.ts`: `apiRequest` runs the `fetch` with JSON headers,
   unwraps the response envelope, and throws `ApiError` (carrying the server's message) when the
   status is not ok.
3. **API route** — `src/app/api/questions/[questionId]/answers/route.ts`: reads the body via
   `parseJsonBody` (`src/lib/http.ts`), validates it with `answerSchema` (`src/lib/validation.ts`)
   — a bad body short-circuits to 400 with a "field: message" error — and 404s if the question
   doesn't exist.
4. **Prisma** — `src/lib/db.ts` (the shared `PrismaClient`): a `prisma.$transaction` inserts the
   `Answer` row and flips `Question.status` to `ANSWERED`, both or neither.
5. **Postgres** — the `db` service in `docker-compose.yml` (Postgres 16, data on the
   `specsparring-pgdata` named volume). The UI never touches this layer directly.
6. **Back to the UI** — the route returns 201; `QuestionCard` toasts "Answer added" and calls
   `onChanged()`, which refetches the spec through `useApi` (`src/lib/client/api.ts`) so the
   scores, meters, and pills re-render from the server's numbers.

Every route follows the same shape: route handler → Zod → Prisma → JSON envelope.

## Screenshots

Empty dashboard — welcome hero, one-click demo, and how it works:

![Empty dashboard](screenshots/dashboard-hero.png)

Dashboard — sorted action-first, every verdict state at a glance:

![Dashboard](screenshots/dashboard.png)

Workspace, "Spar" step — spec details pinned left, persona questions right, Next-blocker button
in the stepper:

![Workspace mid-spar](screenshots/workspace-spar.png)

Workspace, no rounds yet — the match lobby ("Your opponents") with the Start button:

![Workspace, start sparring](screenshots/workspace-write.png)

KO, ready to build:

![Build verdict](screenshots/workspace-ko.png)

Saved yourself a month:

![Don't Build verdict](screenshots/workspace-saved.png)

Workspace at phone width (columns stack):

![Phone width](screenshots/workspace-phone.png)

New spec form:

![New spec](screenshots/new-spec.png)

## Design decisions

1. **Deferred Blockers still block Build** — deferring is not a way around the gate; only an
   answer closes a Blocker.
2. **Spec-level gate across all rounds** — old rounds keep weighing on the verdict.
3. **Answers are a thread** — many answers per question, oldest first; answering always sets
   status to Answered.
4. **Half credit for deferral** — consistent across readiness, Objections left, and the UI.
5. **Editing resets the verdict** — a verdict attached to a moving target is worthless.
6. **Fail the whole round on AI failure** — parallel persona calls, one retry each, 502 naming
   the failed persona, transactional save so nothing partial ever lands.
7. **Validation at one choke point** — every request body goes through a Zod schema; AI output
   goes through a separate, stricter one.
8. **Mock mode is a first-class path**, not a stub — the same pipeline, parse rules, and
   transaction run in both modes.
9. **problem/targetUser require 10+ characters** — the personas spar better with real substance.

## Built with Viber

This app was built with **Viber**, an AI coding assistant, directed by Srinidhi Jagannathan.
The build went in layers, each verified before the next: database schema + migrations, the API
routes with their Zod schemas, the AI layer with its mock mode, the verdict gate, then a series
of UI passes (a single workspace per spec, a restraint pass on the visual language, and a
gamification pass on top of it). Every pass was gated by the Vitest suite, the curl matrix, and
full-page screenshots at desktop and phone widths.

The bugs caught by the human while directing the assistant:

1. **The missing initial migration** — the first database commit shipped the Prisma schema but
   no init migration, so a fresh clone would have run `migrate deploy`, created zero tables, and
   crashed on the first request. Caught while reviewing the Docker build; fixed by generating
   and committing the migration before anything depended on it.
2. **The uncommitted seed script** — the demo-seed script and its `package.json` wiring were
   written but never staged, so the demo flow only worked on the machine where it was written.
   Surfaced by walking the demo path as if from a clean checkout; fixed by committing the script
   and making the seed idempotent.
3. **The Mermaid label bug** — the architecture and data-model diagrams in this README rendered
   broken on GitHub (edge labels with quotes and special characters didn't survive the
   renderer). Caught on a docs-only read-through and rewritten with safely quoted labels.
4. **The stale verdict after a new round** — editing a spec resets the verdict to Pending, but
   starting a new sparring round on a decided spec didn't, so a spec could sit at "Build" while
   collecting fresh unanswered objections. Fixed with an in-transaction reset when a round
   starts, plus a regression test and curl checks.

## Known limitations

- Single user, no authentication — this is a personal gate, not a multi-tenant product.
- No real-time updates: views refresh on action, not on push.
- Mock questions are templated with title/problem only; the same persona always asks the same
  shape of question in mock mode.
- AI failure granularity is the whole round by design; there is no partial retry UI.
- Later rounds don't supersede earlier ones — every open Blocker ever raised must be answered.
- No pagination; the dashboard assumes human-scale spec counts.
- The persona editor (UI) is a stretch goal; personas are seed-only.

## License

[MIT](LICENSE) — © 2026 Srinidhi Jagannathan
