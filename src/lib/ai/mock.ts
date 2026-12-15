import type { Severity } from "@prisma/client";

export type MockQuestion = { text: string; severity: Severity };

type MockSpec = { title: string; problem: string; targetUser?: string; goals?: string };

type Template = (spec: { title: string; problem: string; targetUser: string; goals: string }) => string;

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

function pickDistinct(pool: Template[], seed: number, count: number): Template[] {
  const offset = 1 + (seed % Math.max(1, pool.length - 1));
  const start = seed % pool.length;
  const picked: Template[] = [];
  const used = new Set<number>();
  for (let index = 0; index < pool.length && picked.length < count; index += 1) {
    const cursor = (start + index * offset) % pool.length;
    if (!used.has(cursor)) {
      used.add(cursor);
      picked.push(pool[cursor]);
    }
  }
  return picked;
}

const TARGET_USER_BLOCKERS: Template[] = [
  ({ problem }) => `Be honest with me: when "${problem}" happens, do I even notice it in the moment — or is this solving an annoyance I've already learned to live around?`,
  ({ targetUser }) => `You describe me as "${targetUser}". I don't wake up wanting another tool — what pain would make me actively go looking for one this month?`,
  ({ problem }) => `My workaround for "${problem}" costs me maybe a few minutes a day. Where exactly does your spec make that pain disappear, and where does it just move it?`,
  ({ title }) => `What has to be catastrophically broken about how I work today before "${title}" is worth the disruption of adopting it?`
];

const TARGET_USER_OTHERS: Template[] = [
  ({ title, problem }) => `First week with "${title}": what's the one moment where I go "oh, THAT'S the point" — and does it fix "${problem}" or just document it?`,
  ({ targetUser }) => `As "${targetUser}", I already have habits that keep me afloat. Which of my existing habits does this replace, and which does it force me to change?`,
  ({ goals }) => `The spec promises "${goals}". How quickly do I see that promise land — first session, or after I've done setup work I don't care about?`,
  ({ title }) => `If I stop using "${title}" for two weeks, does anything break for me? If not, why would I come back?`,
  ({ problem }) => `Walk me through the exact moment "${problem}" happens again — what do I do differently in that moment with your product in hand?`,
  ({ targetUser }) => `Is "${targetUser}" how I'd describe myself, or how a vendor describes me? Would I use those words in a conversation with a coworker?`
];

const EXEC_BLOCKERS: Template[] = [
  ({ title, problem }) => `Assume we ship "${title}" and it works exactly as written. Show me the line from "${problem}" solved to revenue kept or gained — where does the money actually move?`,
  ({ problem }) => `What happens if we build nothing? Concretely: what does "${problem}" cost us over the next four quarters if we all just agree to live with it?`,
  ({ targetUser }) => `Who exactly is "${targetUser}" paying us today, and what evidence do we have that this problem makes them want to pay us more — not just sympathize?`,
  ({ title }) => `If a competitor ships "${title}" before us, what do we actually lose — deals, pricing power, or just a slide in a deck?`
];

const EXEC_OTHERS: Template[] = [
  ({ goals }) => `The stated goal is "${goals}". What number tells us we hit it, who owns that number, and when do we first check it?`,
  ({ title }) => `What is the smallest version of "${title}" that would teach us whether the big version is worth anything?`,
  ({ problem }) => `Why is "${problem}" our problem to solve in software, rather than a process fix, a hire, or a policy change that costs a tenth of this?`,
  ({ goals }) => `If "${goals}" quietly failed six months after launch, would anyone inside the building notice without being told?`,
  ({ targetUser }) => `How many of "${targetUser}" did we talk to in the last thirty days, and did any of them describe this problem unprompted?`,
  ({ title }) => `Every quarter of engineering is a quarter not spent elsewhere. What specifically do we cut to make room for "${title}"?`
];

const ENGINEER_BLOCKERS: Template[] = [
  ({ title }) => `Reading "${title}", the scope words do a lot of quiet heavy lifting — which requirement, if I built it literally, would take three times what everyone is imagining?`,
  ({ problem }) => `The spec assumes "${problem}" is a single problem. Where does it actually fork into different problems with different solutions, and which fork are we building?`,
  ({ title }) => `What is the one scenario "${title}" must handle on day one that the spec doesn't describe — the one where being vague turns into weeks of guesswork mid-sprint?`,
  ({ problem }) => `What data would we need on hand, in what shape, to even detect "${problem}" — and does that source exist today or is it a project of its own?`
];

const ENGINEER_OTHERS: Template[] = [
  ({ goals }) => `"${goals}" implies a measurement pipeline. Where does that data come from, and what does it cost to keep fresh?`,
  ({ title }) => `What third-party services does "${title}" quietly depend on, and what is our fallback when one of them changes pricing or terms?`,
  ({ problem }) => `How do we tell "the product fixed ${problem}" apart from "the quarter was just good" — what do we instrument?`,
  ({ title }) => `What does the operations story for "${title}" look like at 2am — who gets paged, for what, and how often?`,
  ({ title }) => `Which part of "${title}" is genuinely hard engineering, and which part only looks hard to non-engineers?`
];

const DESIGNER_BLOCKERS: Template[] = [
  ({ targetUser, problem }) => `Take me through "${targetUser}"'s day step by step around the moment "${problem}" bites. Where exactly in that flow does this insert itself — and what happens to the flow while it does?`,
  ({ title }) => `What does the very first screen of "${title}" look like when the user has zero data, zero history, and thirty seconds of patience?`,
  ({ problem }) => `Is "${problem}" actually experienced as a problem by the user in the moment — or only in retrospect? How does the interface survive that difference?`,
  ({ title }) => `Where does "${title}" live in the existing product — what does the user have to abandon mid-task to reach it?`
];

const DESIGNER_OTHERS: Template[] = [
  ({ goals }) => `The spec's success looks like "${goals}". What does the user see that tells them they've achieved it — or is the achievement invisible to them?`,
  ({ title }) => `What is the error state users will hit most in "${title}", and what does the screen look like when it happens?`,
  ({ targetUser }) => `When "${targetUser}" gets interrupted halfway through this flow — and they will be — what happens to their work?`,
  ({ problem }) => `Does the spec ever confuse the solution with the need? Restate "${problem}" as a user need in one sentence and check the features against it.`,
  ({ title }) => `What accessibility requirements apply to "${title}" — and which ones does this design survive without?`
];

const LEGAL_BLOCKERS: Template[] = [
  ({ problem, title }) => `If a regulator read "${title}" and asked how "${problem}" justifies the data it collects, what is our answer — and is it written down anywhere?`,
  ({ targetUser }) => `What personal data about "${targetUser}" moves through this feature, on what lawful basis, and who can delete it?`,
  ({ title }) => `What is the first question a journalist would ask about "${title}" that the spec cannot currently answer?`,
  ({ problem }) => `Does detecting or surfacing "${problem}" create a record — e.g. about individuals or third parties — that we're then obligated to maintain, disclose, or defend?`
];

const LEGAL_OTHERS: Template[] = [
  ({ title }) => `Which privacy regimes plausibly apply to "${title}" (GDPR, CCPA, COPPA, others), and does the spec name a owner for each obligation?`,
  ({ targetUser }) => `Consent flows: what exactly does "${targetUser}" agree to, in what words, and can they withdraw without losing the rest of the product?`,
  ({ title }) => `What data leaves our systems through third parties in "${title}", and what do those DPAs actually cover?`,
  ({ problem }) => `Could surfacing "${problem}" to managers or customers create fairness or discrimination exposure we haven't reviewed?`,
  ({ title }) => `Who owns the content users put into "${title}" — and what do our terms say versus what users will assume?`
];

const BANKS: Record<string, { blockers: Template[]; others: Template[] }> = {
  "target-user": { blockers: TARGET_USER_BLOCKERS, others: TARGET_USER_OTHERS },
  exec: { blockers: EXEC_BLOCKERS, others: EXEC_OTHERS },
  engineer: { blockers: ENGINEER_BLOCKERS, others: ENGINEER_OTHERS },
  designer: { blockers: DESIGNER_BLOCKERS, others: DESIGNER_OTHERS },
  legal: { blockers: LEGAL_BLOCKERS, others: LEGAL_OTHERS }
};

const GENERIC_BLOCKERS: Template[] = [
  ({ title }) => `What is the single riskiest assumption in "${title}" that the spec never states out loud?`,
  ({ problem }) => `If "${problem}" disappeared tomorrow, who would notice first — and how?`
];

const GENERIC_OTHERS: Template[] = [
  ({ title }) => `What would have to be true for "${title}" to be unnecessary?`,
  ({ targetUser }) => `How does "${targetUser}" cope with this today, and what does that coping already cost them?`
];

export function mockQuestionsForPersona(personaKey: string, spec: MockSpec): MockQuestion[] {
  const bank = BANKS[personaKey] ?? { blockers: GENERIC_BLOCKERS, others: GENERIC_OTHERS };
  const context = {
    ...spec,
    targetUser: spec.targetUser || "the target user",
    goals: spec.goals || "the stated goals"
  };
  const seed = hashString(`${personaKey}:${spec.title}:${spec.problem}:${spec.targetUser ?? ""}`);
  const [blocker, ...others] = pickDistinct(bank.blockers, seed, 1)
    .concat(pickDistinct(bank.others, seed + 11, 2));
  const questions: MockQuestion[] = [
    { text: blocker(context), severity: "BLOCKER" },
    { text: others[0](context), severity: "MAJOR" },
    { text: others[1](context), severity: "MINOR" }
  ];
  return questions;
}
