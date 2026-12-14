# Spec Sparring Partner — Build Plan

A gate before you build. A PM writes a spec, AI reviewer personas challenge whether it's worth
building and how it would work, and the PM resolves those challenges until the spec earns a
verdict: **Build** or **Don't Build**. Killing a bad idea early counts as a win.

**User:** a PM or product student preparing a spec before committing engineering time.

**Stack:** Next.js (App Router) + TypeScript, API route handlers, Prisma ORM, PostgreSQL,
Docker Compose (app + db, named volume). The UI accesses data **only** through API routes.

**Out of scope:** authentication, multiple users, real-time collaboration, deployment.

---

## Decisions (locked)

1. **Deferred Blockers still block Build.** The Build gate is spec-level across *all* rounds:
   a Build verdict requires every Blocker question (in any round) to be `Answered`.
2. **Personas are seed-only** for now. A UI editor for persona instructions is a stretch goal.
   Re-seeding overwrites manual persona edits (seed is the source of truth until the editor lands).
3. **Answers are a thread** (many per question, shown oldest-first). A `Deferred` question can be
   reopened (set back to `Open`) and later answered or deferred again.
4. **Readiness score:** weight Blocker = 3, Major = 2, Minor = 1. Credit: `Answered` = full
   weight, `Deferred` = half weight, `Open` = 0. Score = Σcredit ÷ Σweight × 100.
   With zero questions there is no score (UI shows "Not reviewed yet").
5. **Editing a spec resets its verdict to Pending** (and clears the verdict reason). The verdict
   must be re-earned against the current spec text.
6. **AI:** run selected persona calls **in parallel**; on any malformed/failed persona output,
   retry that persona **once**, then fail the whole round with **502 naming the failed persona** —
   nothing is saved (one transaction). Provider: **OpenAI** by default (isolated in
   `lib/ai/client.ts`; swapping to Anthropic is a one-file change). **Mock mode is the default
   when no API key is set**, with realistic canned questions per persona.
7. **Dev loop:** daily work = `docker compose up -d db` + `npm run dev` locally; graders run the
   full `docker compose up --build`.

## Process

- App lives at the **repo root** (this folder), not a subfolder.
- The app container runs `prisma migrate deploy` + the idempotent seed on startup, so a fresh
  `docker compose up` is fully usable.
- Commit after each step's gate passes (Sri commits).
- Testing: **Vitest** unit tests for `lib/score.ts`, the verdict-gate rule, and the Zod schemas;
  a **curl script** (`scripts/api-errors.sh`) covering the error cases (400/404/409).
- Final docs step: README (setup, env vars, migrations/seed, URLs, workflow steps) + Mermaid
  architecture and ER diagrams matching the real code.

---

## 1. Architecture

### Folder structure

```
/                          # repo root = app root
├── docker-compose.yml     # db (postgres:16-alpine) + app, named volume pgdata
├── Dockerfile             # build → migrate deploy + seed on startup → next start
├── PLAN.md, README.md
├── .env.example           # DATABASE_URL (host + container variants), OPENAI_API_KEY, AI_MOCK
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts            # 5 personas, upsert on `key` (idempotent)
├── scripts/
│   └── api-errors.sh      # curl matrix for error cases
└── src/
    ├── app/
    │   ├── page.tsx                            # dashboard: spec list
    │   ├── specs/new/page.tsx                  # create spec
    │   ├── specs/[id]/page.tsx                 # overview + verdict panel + round history
    │   ├── specs/[id]/rounds/[roundId]/page.tsx # sparring view
    │   └── api/
    │       ├── health/route.ts
    │       ├── specs/route.ts
    │       ├── specs/[id]/route.ts
    │       ├── specs/[id]/rounds/route.ts
    │       ├── specs/[id]/verdict/route.ts
    │       ├── rounds/[roundId]/route.ts
    │       ├── questions/[questionId]/route.ts
    │       ├── questions/[questionId]/answers/route.ts
    │       └── personas/route.ts               # GET (PATCH = stretch goal)
    ├── components/
    │   ├── specs/    SpecForm, SpecCard, VerdictPanel, PersonaPicker, ConfirmDelete
    │   ├── rounds/   PersonaGroup, QuestionCard, AnswerThread, AnswerForm,
    │   │             SeverityBadge, StatusPill, ReadinessBar
    │   └── ui/       Button, Input, Textarea (char counter), Modal, Spinner, ErrorBanner, EmptyState
    └── lib/
        ├── db.ts            # Prisma client singleton
        ├── validation.ts    # all Zod schemas (API inputs)
        ├── http.ts          # error wrapper → consistent { error } JSON + status codes
        ├── score.ts         # readiness score (Answered=1, Deferred=0.5 credit)
        ├── verdict.ts       # pure Build-gate rule (unit-tested)
        └── ai/
            ├── client.ts    # dispatch: OpenAI if key set, else mock; parallel calls; 1 retry
            ├── prompt.ts    # spec fields + persona instructions → messages
            ├── mock.ts      # canned questions per persona key
            └── parse.ts     # Zod-validate LLM JSON: 2–4 questions, severity enum, non-empty text
```

**Data-fetching pattern:** all reads are client-side `fetch` against the API routes (plain fetch +
`router.refresh()`); no server components hitting our own API.

### API routes

| Method | Route | Purpose | Success / Errors |
|---|---|---|---|
| GET | `/api/health` | compose healthcheck | 200 |
| GET | `/api/specs` | list specs + verdict + counts | 200 |
| POST | `/api/specs` | create spec | 201; 400 (title empty, body < 50) |
| GET | `/api/specs/:id` | detail: spec + rounds + readiness + blocker status | 200; 404 |
| PATCH | `/api/specs/:id` | edit fields → verdict resets to Pending | 200; 400, 404 |
| DELETE | `/api/specs/:id` | delete (cascades rounds/questions/answers) | 200; 404 |
| POST | `/api/specs/:id/rounds` | `{ personaIds: string[] }` → AI round | 201; 400 (<1 persona), 404, 502 (AI failed; names persona) |
| GET | `/api/rounds/:roundId` | questions grouped by persona | 200; 404 |
| POST | `/api/questions/:id/answers` | `{ text }` → status ANSWERED | 201; 400 (empty), 404 |
| PATCH | `/api/questions/:id` | `{ status: "Deferred" \| "Open" }` | 200; 400, 404 |
| POST | `/api/specs/:id/verdict` | `{ verdict, reason? }` | 200; 400 (Dont_Build w/o reason), 404, 409 (Build w/ unresolved Blockers) |
| GET | `/api/personas` | persona list for picker | 200 |

**Round creation (the transaction):** inside `prisma.$transaction`, create the ReviewRound + all
Questions from every selected persona. Persona calls run in parallel; any persona failing after
one retry → throw → nothing saved → 502 naming the persona. `parse.ts` validates each output:
array of 2–4 `{ text, severity }`, severity in enum, non-empty text.

**Build gate (`lib/verdict.ts`, pure + unit-tested):** `canBuild` is false iff any Question with
severity `BLOCKER` has status `Open` or `Deferred`, across all rounds of the spec. `Dont_Build`
is allowed anytime but requires a non-empty reason.

### Pages & components

- **`/`** — dashboard: SpecCards (title, verdict badge, readiness mini-bar, unresolved-blocker count), New Spec button.
- **`/specs/new`** — SpecForm: title, problem, target user, goals, body with live char counter (≥50).
- **`/specs/[id]`** — spec content, VerdictPanel (readiness, unresolved-blocker count, Build button disabled-with-explanation when blocked, Don't Build requires reason textarea), round history, StartRoundPanel with PersonaPicker (multi-select, ≥1) and loading state.
- **`/specs/[id]/rounds/[roundId]`** — sparring view: PersonaGroup per persona → QuestionCard (severity badge, status pill, question text, AnswerThread, AnswerForm with empty-answer blocking, Defer / Reopen button).

**Later (no schema changes needed):** sparring-match UI (persona conviction meters, spec health
bar, badges) derives from Question + Answer rows via `lib/score.ts`. Keep all scoring logic there.

---

## 2. Prisma schema

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Verdict         { PENDING BUILD DONT_BUILD }
enum Severity        { BLOCKER MAJOR MINOR }
enum QuestionStatus  { OPEN ANSWERED DEFERRED }

model Spec {
  id            String   @id @default(cuid())
  title         String
  problem       String
  targetUser    String
  goals         String
  body          String
  verdict       Verdict  @default(PENDING)
  verdictReason String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  rounds        ReviewRound[]
}

model ReviewRound {
  id        String   @id @default(cuid())
  specId    String
  spec      Spec     @relation(fields: [specId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  questions Question[]
}

model Persona {
  id           String @id @default(cuid())
  key          String @unique   // "target-user" | "exec" | "engineer" | "designer" | "legal" — mock mode keys off this
  name         String
  description  String
  instructions String          // per-persona LLM prompt fragment
  questions    Question[]
}

model Question {
  id        String         @id @default(cuid())
  roundId   String
  round     ReviewRound    @relation(fields: [roundId], references: [id], onDelete: Cascade)
  personaId String
  persona   Persona        @relation(fields: [personaId], references: [id]) // no cascade: seeded personas are never deleted
  text      String
  severity  Severity
  status    QuestionStatus @default(OPEN)
  createdAt DateTime       @default(now())
  answers   Answer[]
}

model Answer {
  id         String   @id @default(cuid())
  questionId String
  question   Question @relation(fields: [questionId], references: [id], onDelete: Cascade)
  text       String
  createdAt  DateTime @default(now())
}
```

Cascade chain Spec → Round → Question → Answer gives the required delete behavior in one
`DELETE /api/specs/:id`. Persona relation uses default `Restrict` intentionally.

---

## 3. Build order (each step has a gate; commit after the gate passes)

1. **Scaffold + infra.** Next.js TS app at repo root; Dockerfile; Compose (db healthcheck + app
   healthcheck, named volume); Prisma schema + init migration + idempotent seed; `/api/health`;
   startup = `migrate deploy` + seed + `next start`.
   *Gate: fresh `docker compose up` → app on :3000 with personas seeded; `down && up` → data persists.*
2. **Specs API.** `lib/db`, `lib/http`, Zod schemas, spec CRUD (PATCH resets verdict).
   Vitest for the Zod schemas.
   *Gate: curl matrix (201 / 400 short body / 404 / PATCH reset) + `npm test` green.*
3. **Spec UI.** Dashboard, create form, detail page, delete-with-confirm, all via fetch.
   *Gate: create a spec in UI, restart containers, still there.*
4. **Round generation (mock).** POST rounds endpoint using `mock.ts` inside the transaction;
   PersonaPicker + read-only sparring view.
   *Gate: round with 2 personas → grouped questions; simulated malformed output → 502, zero rows.*
5. **Resolve flow.** Answer-thread + defer/reopen endpoints and UI; readiness score
   (Answered = full, Deferred = half). Vitest for `lib/score.ts`.
   *Gate: answering/deferring updates status + score; empty answer → 400; reopen works.*
6. **Verdict flow.** Verdict endpoint + VerdictPanel; spec-level Build gate (Deferred Blockers
   block). Vitest for `lib/verdict.ts`; finalize `scripts/api-errors.sh`.
   *Gate: Build with unresolved Blocker → 409 + UI message; Don't Build without reason → 400.*
7. **Real AI.** OpenAI call per persona (parallel, 1 retry, strict Zod parse, timeout), 502 naming
   the failed persona; whole-round rollback. Mock stays default without a key.
   *Gate: with key → persona-flavored questions; forced malformed → 502, nothing saved.*
8. **Polish + docs.** Loading/error/empty states, demo seed, README (setup, env vars,
   migrations/seed, URLs, workflow), Mermaid architecture + ER diagrams matching the real code.
   *Gate: fresh clone → running demo in under 5 minutes.*
