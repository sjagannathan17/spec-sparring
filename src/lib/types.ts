export type Verdict = "PENDING" | "BUILD" | "DONT_BUILD";
export type Severity = "BLOCKER" | "MAJOR" | "MINOR";
export type QuestionStatus = "OPEN" | "ANSWERED" | "DEFERRED";

export type PersonaSummary = {
  key: string;
  name: string;
  description: string;
};

export type Answer = {
  id: string;
  text: string;
  createdAt: string;
};

export type Question = {
  id: string;
  text: string;
  severity: Severity;
  status: QuestionStatus;
  createdAt: string;
  persona: PersonaSummary;
  answers: Answer[];
};

export type RoundSummary = {
  id: string;
  createdAt: string;
  questions: Question[];
};

export type SpecSummary = {
  id: string;
  title: string;
  verdict: Verdict;
  readiness: number | null;
  unresolvedBlockers: number;
  roundCount: number;
  questionCount: number;
  createdAt: string;
  updatedAt: string;
};

export type SpecDetail = {
  id: string;
  title: string;
  problem: string;
  targetUser: string;
  goals: string;
  body: string;
  verdict: Verdict;
  verdictReason: string | null;
  createdAt: string;
  updatedAt: string;
  rounds: RoundSummary[];
};

export type SpecDetailResponse = {
  spec: SpecDetail;
  readiness: number | null;
  unresolvedBlockers: number;
};

export type RoundDetail = {
  id: string;
  specId: string;
  createdAt: string;
  questions: Question[];
};

export type RoundResponse = { round: RoundDetail };
export type SpecListResponse = { specs: SpecSummary[] };
export type PersonaListResponse = { personas: PersonaSummary[] };
