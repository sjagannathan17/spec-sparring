import { PrismaClient } from "@prisma/client";
import { mockQuestionsForPersona } from "../src/lib/ai/mock";

try {
  process.loadEnvFile();
} catch {
  // no .env file — rely on the environment (docker compose sets DATABASE_URL)
}

const prisma = new PrismaClient();

type DemoSpec = {
  title: string;
  problem: string;
  targetUser: string;
  goals: string;
  body: string;
  personas: string[];
  answers?: string[];
  deferIndex?: number;
  verdict?: { verdict: "BUILD" | "DONT_BUILD"; reason?: string };
};

const DEMO_SPECS: DemoSpec[] = [
  {
    title: "AI Meeting Notes for Product Teams",
    problem: "Teams forget decisions made in meetings and relitigate the same debates every week",
    targetUser: "Product managers at fast-moving SaaS companies",
    goals: "Every decision captured with owner and date, searchable forever",
    body: "Scope:\n- Chrome extension + web app that joins Zoom/Meet calls, records audio, produces structured notes\n- Decision log: decision, owner, date, context link\n- Search across past meetings; weekly digest email\nOut of scope: Slack capture, mobile apps.\nEdge cases: multiple speakers, accents, per-call privacy opt-out.",
    personas: ["target-user", "exec", "legal"],
    answers: [
      "We already pay for Otter and nobody reads it - the decision log is the differentiator, capture alone is not.",
      "Switching cost is real but small: it runs alongside the calls I already take, nothing to migrate.",
      "The decision log is what I'd actually go back to - capture without structure dies in a notes folder.",
      "The weekly digest is the retention hook - without it, usage dies after week one.",
      "We lose deals because follow-ups slip. This pays for itself if it saves one churned account a quarter."
    ],
    deferIndex: 8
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
    personas: ["engineer"],
    answers: [
      "Resolved: weekly batch job, not realtime - the warehouse is the source and freshness is good enough.",
      "Resolved: seat utilization comes from the admin API we already pull for billing.",
      "Resolved: sentiment scoring starts as a simple keyword model - no LLM cost in v1.",
      "Resolved: SSO via our identity provider; the CRM export is a CSV in v1, not a native integration."
    ],
    verdict: { verdict: "BUILD" }
  }
];

async function seedDemoSpec(demo: DemoSpec) {
  const existing = await prisma.spec.findFirst({ where: { title: demo.title } });
  if (existing) {
    console.log(`skipped (already exists): ${demo.title}`);
    return;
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
      const personas = await tx.persona.findMany({ where: { key: { in: demo.personas } } });
      const round = await tx.reviewRound.create({ data: { specId: spec.id } });

      const created: { id: string }[] = [];
      for (const persona of personas) {
        for (const question of mockQuestionsForPersona(persona.key, spec)) {
          const row = await tx.question.create({
            data: {
              roundId: round.id,
              personaId: persona.id,
              text: question.text,
              severity: question.severity
            }
          });
          created.push({ id: row.id });
        }
      }

      if (demo.answers) {
        for (let index = 0; index < demo.answers.length; index += 1) {
          const target = created[index];
          if (!target) break;
          await tx.answer.create({
            data: { questionId: target.id, text: demo.answers[index] }
          });
          await tx.question.update({
            where: { id: target.id },
            data: { status: "ANSWERED" }
          });
        }
      }
      if (demo.deferIndex !== undefined && created[demo.deferIndex]) {
        await tx.question.update({
          where: { id: created[demo.deferIndex].id },
          data: { status: "DEFERRED" }
        });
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

    console.log(`created: ${demo.title}`);
  });
}

async function main() {
  for (const demo of DEMO_SPECS) {
    await seedDemoSpec(demo);
  }
  console.log("Demo seed complete. Open http://localhost:3000 to see four specs in every verdict state.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
