import type { Severity } from "@prisma/client";

export type MockQuestion = { text: string; severity: Severity };

type MockSpec = { title: string; problem: string };

export function mockQuestionsForPersona(personaKey: string, spec: MockSpec): MockQuestion[] {
  const title = spec.title;
  const problem = spec.problem || "the problem in this spec";

  switch (personaKey) {
    case "target-user":
      return [
        {
          text: `You say the problem is "${problem}". Walk me through what I do about that today without your product — why exactly is my current workaround not good enough?`,
          severity: "BLOCKER"
        },
        {
          text: `What would I have to give up or change in my routine to switch to "${title}", and what makes that worth it in week one rather than month six?`,
          severity: "MAJOR"
        },
        {
          text: `How often would I realistically use "${title}" — daily, weekly, or only when I happen to remember it exists?`,
          severity: "MAJOR"
        },
        {
          text: `Does "${title}" fit the way I already work, or am I expected to change how I work to fit it?`,
          severity: "MINOR"
        }
      ];
    case "exec":
      return [
        {
          text: `What happens if we build nothing? Quantify the cost of inaction for "${title}".`,
          severity: "BLOCKER"
        },
        {
          text: "What evidence do we have that this problem is painful enough that customers would pay for a solution — not just tell us they would?",
          severity: "BLOCKER"
        },
        {
          text: `Why now? What changed in the market, the technology, or our business that makes this the right quarter for "${title}"?`,
          severity: "MAJOR"
        },
        {
          text: "What is the smallest experiment that would invalidate this idea for one tenth of the full build cost?",
          severity: "MAJOR"
        }
      ];
    case "engineer":
      return [
        {
          text: "Key parts of this spec are vague enough that building it turns into weeks of guesswork — which behaviors are actually decided versus still open?",
          severity: "BLOCKER"
        },
        {
          text: "What data model, integrations, and third-party services does this imply, and which of them hide real cost?",
          severity: "MAJOR"
        },
        {
          text: "What are the performance, security, and maintenance assumptions here, and what breaks at 10x the expected load?",
          severity: "MAJOR"
        },
        {
          text: "What does this spec assume already exists (auth, billing, analytics) that is not actually built yet?",
          severity: "MINOR"
        }
      ];
    case "designer":
      return [
        {
          text: `Describe the user's current workflow step by step — where exactly does "${title}" insert itself without breaking it?`,
          severity: "BLOCKER"
        },
        {
          text: "What are the empty, first-run, and error states, and who will this feature confuse most?",
          severity: "MAJOR"
        },
        {
          text: "Is this spec describing a user need or prescribing a solution? Which one is it?",
          severity: "MAJOR"
        },
        {
          text: "What accessibility requirements apply here, and does the spec account for them?",
          severity: "MINOR"
        }
      ];
    case "legal":
      return [
        {
          text: "What personal or sensitive data does this collect, and what is the lawful basis for processing it?",
          severity: "MAJOR"
        },
        {
          text: "Which privacy regimes apply here (GDPR, CCPA, or others), and does the spec handle consent and deletion rights?",
          severity: "MAJOR"
        },
        {
          text: `If a regulator or journalist looked at "${title}" tomorrow, what is the first question they would ask that we cannot answer yet?`,
          severity: "BLOCKER"
        },
        {
          text: "What data leaves our systems through third parties, and what do those agreements actually cover?",
          severity: "MINOR"
        }
      ];
    default:
      return [
        {
          text: `What is the single riskiest assumption in "${title}" that the spec does not address?`,
          severity: "MAJOR"
        },
        {
          text: `What would need to be true for "${problem}" to already be solved without this product?`,
          severity: "MINOR"
        }
      ];
  }
}
