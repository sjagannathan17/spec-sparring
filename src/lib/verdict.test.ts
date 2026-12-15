import type { QuestionStatus, Severity } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { canBuild } from "./verdict";

function q(severity: Severity, status: QuestionStatus) {
  return { severity, status };
}

describe("canBuild", () => {
  it("allows Build when there are no questions at all", () => {
    expect(canBuild([])).toBe(true);
  });

  it("blocks Build on an open blocker", () => {
    expect(canBuild([q("BLOCKER", "OPEN")])).toBe(false);
  });

  it("blocks Build on a deferred blocker (decision 1)", () => {
    expect(canBuild([q("BLOCKER", "DEFERRED")])).toBe(false);
  });

  it("allows Build once every blocker is answered", () => {
    expect(canBuild([q("BLOCKER", "ANSWERED")])).toBe(true);
  });

  it("ignores open majors and minors", () => {
    const questions = [q("MAJOR", "OPEN"), q("MINOR", "DEFERRED")];
    expect(canBuild(questions)).toBe(true);
  });

  it("checks blockers across all rounds (caller flattens spec-level)", () => {
    const roundOne = [q("BLOCKER", "ANSWERED")];
    const roundTwo = [q("MAJOR", "ANSWERED"), q("BLOCKER", "DEFERRED")];
    expect(canBuild([...roundOne, ...roundTwo])).toBe(false);
  });
});
