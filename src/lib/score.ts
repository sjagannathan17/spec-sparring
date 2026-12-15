import type { QuestionStatus, Severity } from "@prisma/client";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  BLOCKER: 3,
  MAJOR: 2,
  MINOR: 1
};

export type ScoredQuestion = {
  severity: Severity;
  status: QuestionStatus;
};

export function severityWeight(severity: Severity): number {
  return SEVERITY_WEIGHT[severity];
}

export function unresolvedBlockerCount(questions: ScoredQuestion[]): number {
  return questions.filter(
    (question) => question.severity === "BLOCKER" && question.status !== "ANSWERED"
  ).length;
}

export function readinessScore(questions: ScoredQuestion[]): number | null {
  if (questions.length === 0) {
    return null;
  }
  const totalWeight = questions.reduce(
    (sum, question) => sum + SEVERITY_WEIGHT[question.severity],
    0
  );
  const credit = questions.reduce((sum, question) => {
    const weight = SEVERITY_WEIGHT[question.severity];
    if (question.status === "ANSWERED") {
      return sum + weight;
    }
    if (question.status === "DEFERRED") {
      return sum + weight / 2;
    }
    return sum;
  }, 0);
  return Math.round((credit / totalWeight) * 100);
}

export function convictionLevel(questions: ScoredQuestion[]): number | null {
  const score = readinessScore(questions);
  if (score === null) {
    return null;
  }
  return 100 - score;
}
