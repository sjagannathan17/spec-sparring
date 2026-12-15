import type { ScoredQuestion } from "./score";
import { unresolvedBlockerCount } from "./score";

export function canBuild(questions: ScoredQuestion[]): boolean {
  return unresolvedBlockerCount(questions) === 0;
}
