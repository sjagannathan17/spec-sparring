import { prisma } from "./db";
import { mockQuestionsForPersona } from "./ai/mock";

type DemoAnswer = { matches: string; text: string };

export type DemoSpecDef = {
  title: string;
  problem: string;
  targetUser: string;
  goals: string;
  body: string;
  personas: string[];
  answers?: DemoAnswer[];
  defer?: { personaKey: string; index: number };
  verdict?: { verdict: "BUILD" | "DONT_BUILD"; reason?: string };
};

const MEETING_ANSWERS: DemoAnswer[] = [
  {
    matches: "do I even notice it in the moment",
    text: "You're right that it's ambient. The wedge is the Monday digest: last week's decisions land in your inbox at 9am, value without changing how you run the call."
  },
  {
    matches: "wake up wanting",
    text: "The trigger is the Monday standup where last week's decisions get relitigated. That's the moment you go looking — and the digest is already sitting there."
  },
  {
    matches: "My workaround for",
    text: "The workaround — someone's half-remembered notes — fails exactly when stakes are highest: multi-team calls. We remove the remembering, not the meeting."
  },
  {
    matches: "worth the disruption",
    text: "Zero setup: it joins calls you already have. If week one doesn't surface a decision you'd forgotten, delete it — no workflow change to undo."
  },
  {
    matches: "what's the one moment",
    text: "The moment: you search 'pricing decision' and find the exact answer, with owner and date. That search moment is the product."
  },
  {
    matches: "existing habits",
    text: "It replaces two habits: the 'someone scroll back through the recording' hunt and the note-taker rotation. Nothing else about the meeting changes."
  },
  {
    matches: "How quickly do I see that promise",
    text: "First session — your first decision entry is in that day's digest. No setup ceremony before value."
  },
  {
    matches: "does anything break for me",
    text: "Nothing breaks. But the Monday digest stops, and the habit loop is the digest — the capture was never the point."
  },
  {
    matches: "what do I do differently in that moment",
    text: "Nothing in the moment. The difference shows up after: the decision and its owner are on record before you're back at your desk."
  },
  {
    matches: "how a vendor describes me",
    text: "Fair — those are our words. The real description: you run four to six meetings a day and make promises in them you'd better remember."
  },
  {
    matches: "where does the money actually move",
    text: "Net revenue retention. Champions churn and accounts wobble; teams that keep decisions visible renew. We'll instrument NRR on using vs non-using teams."
  },
  {
    matches: "cost us over the next four quarters",
    text: "Two churned mid-market accounts last year cited 'scroll-back chaos' in exit interviews. That's roughly $180K ARR walking out the door."
  },
  {
    matches: "paying us more",
    text: "Evidence: fourteen of twenty interviewed PMs described decision amnesia unprompted, and two design partners asked for pricing mid-call."
  },
  {
    matches: "what do we actually lose",
    text: "The logbooks of record end up in someone else's cloud. This is a wedge product — losing it means losing the workspace of record."
  },
  {
    matches: "What number tells us",
    text: "The number: 40% weekly active usage among seats by day 60. The PM owns it and reviews it monthly."
  },
  {
    matches: "smallest version",
    text: "The Chrome extension plus decision log only. Two weeks, no integrations, ten design-partner teams. Kill criteria: digest open rate under 50%."
  },
  {
    matches: "process fix",
    text: "Tried it — the 'decision scribe' rotation died in three weeks. This is a memory problem, not a discipline problem."
  },
  {
    matches: "would anyone inside the building notice",
    text: "Yes. Support tickets spike when decisions get lost — CS already flags it in QBRs unprompted."
  },
  {
    matches: "talked to in the last thirty days",
    text: "Twenty PM interviews in the last fortnight. Thirteen described the problem unprompted; we have the clips."
  },
  {
    matches: "What specifically do we cut",
    text: "The Q3 mobile refresh moves to Q4. That's the trade, made explicitly here."
  },
  {
    matches: "justifies the data",
    text: "Written down: recording consent at join, access limited to participants, purpose limitation documented in the DPIA draft."
  },
  {
    matches: "lawful basis",
    text: "Participant-only access, consent-based processing, deletion honored within 72 hours from workspace settings."
  },
  {
    matches: "journalist",
    text: "'Where do the recordings live and for how long?' Encrypted at rest, 30-day default retention, customer-controlled retention overrides."
  },
  {
    matches: "create a record",
    text: "Yes — which is why access is participant-scoped and the decision log is customer-owned, portable data."
  },
  {
    matches: "privacy regimes",
    text: "GDPR and CCPA named, COPPA N/A for B2B. Legal reviews the subprocessor DPA before the pilot."
  },
  {
    matches: "Consent flows",
    text: "Join-time banner with recording disclosure, per-call opt-out, and withdrawal without losing the rest of the product."
  },
  {
    matches: "leaves our systems",
    text: "Transcription via subprocessor under DPA; audio never retained beyond the processing window."
  },
  {
    matches: "fairness or discrimination",
    text: "The log records decisions, not people — no scoring of individuals. Counsel has reviewed the design."
  },
  {
    matches: "Who owns the content",
    text: "The customer owns it. The terms say so in plain language, and export ships in v1."
  }
];

const CHURN_ANSWERS: DemoAnswer[] = [
  {
    matches: "quiet heavy lifting",
    text: "Scope call: 'usage data' means weekly aggregates from the warehouse, not event streams. Batch job, Mondays 6am."
  },
  {
    matches: "actually fork",
    text: "Agreed — the fork is churn-prediction vs churn-visibility. v1 is visibility only: a ranked queue with reasons, no model."
  },
  {
    matches: "one scenario",
    text: "Named: accounts with merged IDs after acquisitions. Identity resolution ships in v1, or those rows are excluded loudly, not silently."
  },
  {
    matches: "data would we need",
    text: "The warehouse already has logins, seats, tickets, and invoices. The new part is the freshness SLA: 24 hours."
  },
  {
    matches: "measurement pipeline",
    text: "Metrics come from the same warehouse views the BI tool uses — a materialized view refreshed nightly, no new pipeline."
  },
  {
    matches: "third-party services",
    text: "No new third parties: warehouse, existing identity provider, existing email. Fallback is the CSV export."
  },
  {
    matches: "what do we instrument",
    text: "Adoption, not accuracy: weekly CSM logins. Accuracy gets audited quarterly against actual renewals."
  },
  {
    matches: "operations story",
    text: "Batch failure pages the on-call data engineer; the dashboard degrades to yesterday's data with a visible staleness badge."
  },
  {
    matches: "genuinely hard",
    text: "Identity resolution across account mergers is the hard part; the rest is SQL and a UI. The former is time-boxed."
  },
  {
    matches: "cost us over the next four quarters",
    text: "Three renewals lapsed last year that we never saw coming — roughly $240K ARR. A two-week heads-up turns surprise churn into a save play."
  },
  {
    matches: "did we talk to in the last thirty days",
    text: "Twelve QBR notes and eight CSM call summaries from the last month all flag renewal surprises. CSMs raise the problem unprompted — that's the pull."
  },
  {
    matches: "process fix",
    text: "A process fix exists — quarterly health reviews — and it still burned us. The data is there weekly; only software puts it in front of a CSM in time."
  },
  {
    matches: "lawful basis",
    text: "Usage metadata only, processed under legitimate interest with a documented assessment. Account admins can purge exports; nothing but aggregates reaches the dashboard."
  },
  {
    matches: "fairness or discrimination",
    text: "The queue ranks accounts, never individuals, and every score ships with its 'why'. Counsel reviewed the design and raised no flags."
  },
  {
    matches: "who owns the content",
    text: "Customers own their exports, terms say so in plain language, and the risk scores are included in the export."
  }
];

export const DEMO_SPECS: DemoSpecDef[] = [
  {
    title: "AI Meeting Notes for Product Teams",
    problem: "Teams forget decisions made in meetings and relitigate the same debates every week",
    targetUser: "Product managers at fast-moving SaaS companies",
    goals: "Every decision captured with owner and date, searchable forever",
    body: "Scope:\n- Chrome extension + web app that joins Zoom/Meet calls, records audio, produces structured notes\n- Decision log: decision, owner, date, context link\n- Search across past meetings; weekly digest email\nOut of scope: Slack capture, mobile apps.\nEdge cases: multiple speakers, accents, per-call privacy opt-out.",
    personas: ["target-user", "exec", "legal"],
    answers: MEETING_ANSWERS,
    defer: { personaKey: "legal", index: 0 }
  },
  {
    title: "Internal Slack Replacement",
    problem: "Our current chat tool costs money and nobody loves it",
    targetUser: "Internal engineering and go-to-market teams",
    goals: "Own our communication stack end to end",
    body: "Build a full-featured chat product with channels, DMs, threads, and file sharing, then migrate the whole company off Slack over one quarter. Includes custom emoji, integrations framework, and a mobile client.",
    personas: ["exec", "engineer"],
    verdict: {
      verdict: "DONT_BUILD",
      reason: "Skeptical Exec: Slack costs less per year than one quarter of this build, and nobody asked for it."
    }
  },
  {
    title: "Voice Memo Task Capture",
    problem: "Ideas die in the shower because capturing them on the go takes nine taps",
    targetUser: "Busy operators who live in their calendar",
    goals: "Idea to actionable task in under five seconds",
    body: "A lock-screen widget that records a voice memo, transcribes it on-device, extracts tasks and due dates, and files them into the user's existing task manager with a review step each morning.",
    personas: []
  },
  {
    title: "Churn Early-Warning Dashboard",
    problem: "Customer success finds out about churn risk from the renewal call instead of the usage data",
    targetUser: "Customer success managers handling 30+ enterprise accounts",
    goals: "Flag at-risk accounts two weeks before renewal with a reason",
    body: "A dashboard that scores accounts weekly on login frequency, seat utilization, support ticket sentiment, and invoice delays. CSMs get a ranked queue with suggested interventions and an export to their CRM.",
    personas: ["exec", "engineer", "legal"],
    answers: CHURN_ANSWERS,
    defer: { personaKey: "legal", index: 2 },
    verdict: { verdict: "BUILD" }
  }
];

export async function seedDemoSpecs(): Promise<{ created: string[]; skipped: string[] }> {
  const created: string[] = [];
  const skipped: string[] = [];

  for (const demo of DEMO_SPECS) {
    const existing = await prisma.spec.findFirst({ where: { title: demo.title } });
    if (existing) {
      skipped.push(demo.title);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const spec = await tx.spec.create({
        data: {
          title: demo.title,
          problem: demo.problem,
          targetUser: demo.targetUser,
          goals: demo.goals,
          body: demo.body
        }
      });

      if (demo.personas.length > 0) {
        const personas = await tx.persona.findMany({
          where: { key: { in: demo.personas } }
        });
        const round = await tx.reviewRound.create({ data: { specId: spec.id } });

        const byPersona = new Map<string, { id: string; text: string }[]>();
        for (const persona of personas) {
          const rows: { id: string; text: string }[] = [];
          for (const question of mockQuestionsForPersona(persona.key, spec)) {
            const row = await tx.question.create({
              data: {
                roundId: round.id,
                personaId: persona.id,
                text: question.text,
                severity: question.severity
              }
            });
            rows.push({ id: row.id, text: question.text });
          }
          byPersona.set(persona.key, rows);
        }

        let deferredId: string | null = null;
        if (demo.defer) {
          const target = byPersona.get(demo.defer.personaKey)?.[demo.defer.index];
          if (target) {
            deferredId = target.id;
            await tx.question.update({
              where: { id: target.id },
              data: { status: "DEFERRED" }
            });
          }
        }

        if (demo.answers) {
          for (const rows of byPersona.values()) {
            for (const row of rows) {
              if (row.id === deferredId) continue;
              const match = demo.answers.find((answer) =>
                row.text.toLowerCase().includes(answer.matches.toLowerCase())
              );
              if (match) {
                await tx.answer.create({
                  data: { questionId: row.id, text: match.text }
                });
                await tx.question.update({
                  where: { id: row.id },
                  data: { status: "ANSWERED" }
                });
              }
            }
          }
        }
      }

      if (demo.verdict) {
        await tx.spec.update({
          where: { id: spec.id },
          data: {
            verdict: demo.verdict.verdict,
            verdictReason: demo.verdict.reason ?? null
          }
        });
      }
    });
    created.push(demo.title);
  }

  return { created, skipped };
}
