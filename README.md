# Spec Sparring Partner

A gate before you build. AI coding agents have made building software fast and cheap, so the hard
question is no longer *"can we build it?"* but *"should we?"* This app makes you defend your
product spec in the ring before a line of code gets written: five AI reviewer personas challenge
the spec, you answer or defer every challenge, and the spec earns a verdict — **Build** or
**Don't Build**. Killing a bad idea early counts as a win.

## Features

- **Write a spec** — title, problem, target user, goals, and a full spec body (min 50 characters).
- **Spar with personas** — pick reviewers (Target User, Skeptical Exec, Engineer, Designer,
  Legal); each generates 2–4 challenges with a severity: Blocker, Major, or Minor.
- **One workspace per spec** — Write → Spar → Decide stepper with a single primary action per
  state; spec details pinned left, persona questions right (stacked on mobile); a "Next blocker"
  button jumps between standing blockers; old round URLs redirect into the workspace.
- **Resolve challenges** — answer inline (threaded), defer with half credit, or reopen a deferred
  question, with toasts for every action. A readiness score updates as you resolve.
- **Decide with a summary** — the Decide step shows readiness, blockers resolved, and any
  deferred questions labeled "Known risks you're accepting" before the verdict buttons.
- **Empty dashboard** — a welcome hero with a one-click "Try a demo spec" seed and a 3-step
  "How it works" strip. With specs present, they're sorted action-first (open blockers on top).
- **Earn a verdict** — Build is locked (HTTP 409) while any Blocker is open *or deferred*, across
  all rounds. Don't Build is always allowed but requires a written reason.
- **Sparring-match styling** — a spec health bar (readiness), a per-persona conviction meter that
  drains as its questions get answered, and verdict banners ("KO, ready to build" / "Saved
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
npm test                  # Vitest: scoring, verdict gate, validation + AI-output schemas
scripts/api-errors.sh     # 29-check curl matrix: every 400/404/409 case + happy paths
                          # against a running instance (default http://localhost:3000)
```

Run the curl script with the compose stack up (mock mode) — it creates its own spec and cleans up.

## Scoring and verdict rules

- **Question weights:** Blocker = 3, Major = 2, Minor = 1.
- **Credit:** Answered = full weight, Deferred = half weight, Open = 0.
- **Readiness** = Σcredit ÷ Σweight × 100, spec-wide. No questions yet → no score ("Not reviewed
  yet").
- **Objections left** (per persona) = 100 − that persona's readiness: the meter drains as its
  questions are resolved, half on defer, and hits 0 with a KO stamp on the fighter card.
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

## Screenshots

Empty dashboard — welcome hero, one-click demo, and how it works:

![Empty dashboard](screenshots/dashboard-hero.png)

Dashboard — sorted action-first, every verdict state at a glance:

![Dashboard](screenshots/dashboard.png)

Workspace, "Spar" step — spec details pinned left, persona questions right, Next-blocker button
in the stepper:

![Workspace mid-spar](screenshots/workspace-spar.png)

Workspace, no rounds yet — the stepper points at "Start sparring", not the verdict:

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
4. **Half credit for deferral** — consistent across readiness, conviction, and the UI.
5. **Editing resets the verdict** — a verdict attached to a moving target is worthless.
6. **Fail the whole round on AI failure** — parallel persona calls, one retry each, 502 naming
   the failed persona, transactional save so nothing partial ever lands.
7. **Validation at one choke point** — every request body goes through a Zod schema; AI output
   goes through a separate, stricter one.
8. **Mock mode is a first-class path**, not a stub — the same pipeline, parse rules, and
   transaction run in both modes.
9. **problem/targetUser require 10+ characters** — the personas spar better with real substance.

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
