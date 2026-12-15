import type { QuestionStatus, Severity } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { readinessScore, convictionLevel, severityWeight, unresolvedBlockerCount } from "./score";

function q(severity: Severity, status: QuestionStatus) {
  return { severity, status };
}

describe("readinessScore", () => {
  it("returns null when there are no questions", () => {
    expect(readinessScore([])).toBeNull();
  });

  it("returns 0 when every question is open", () => {
    const questions = [q("BLOCKER", "OPEN"), q("MAJOR", "OPEN"), q("MINOR", "OPEN")];
    expect(readinessScore(questions)).toBe(0);
  });

  it("returns 100 when every question is answered", () => {
    const questions = [q("BLOCKER", "ANSWERED"), q("MAJOR", "ANSWERED"), q("MINOR", "ANSWERED")];
    expect(readinessScore(questions)).toBe(100);
  });

  it("gives deferred questions half credit", () => {
    expect(readinessScore([q("BLOCKER", "DEFERRED")])).toBe(50);
    expect(readinessScore([q("MINOR", "DEFERRED")])).toBe(50);
  });

  it("weights severities 3/2/1", () => {
    expect(severityWeight("BLOCKER")).toBe(3);
    expect(severityWeight("MAJOR")).toBe(2);
    expect(severityWeight("MINOR")).toBe(1);
  });

  it("computes mixed states by weight", () => {
    const questions = [q("BLOCKER", "ANSWERED"), q("MAJOR", "OPEN"), q("MINOR", "DEFERRED")];
    expect(readinessScore(questions)).toBe(58);
  });

  it("rounds to the nearest integer", () => {
    const questions = [q("BLOCKER", "ANSWERED"), q("BLOCKER", "OPEN")];
    expect(readinessScore(questions)).toBe(50);
  });
});

describe("unresolvedBlockerCount", () => {
  it("counts open and deferred blockers, but not answered ones", () => {
    const questions = [
      q("BLOCKER", "OPEN"),
      q("BLOCKER", "DEFERRED"),
      q("BLOCKER", "ANSWERED"),
      q("MAJOR", "OPEN"),
      q("MINOR", "OPEN")
    ];
    expect(unresolvedBlockerCount(questions)).toBe(2);
  });

  it("returns 0 for an empty list", () => {
    expect(unresolvedBlockerCount([])).toBe(0);
  });
});

describe("convictionLevel", () => {
  it("is null when there are no questions", () => {
    expect(convictionLevel([])).toBeNull();
  });

  it("is fully drained (0) when everything is answered", () => {
    expect(convictionLevel([q("MAJOR", "ANSWERED"), q("MINOR", "ANSWERED")])).toBe(0);
  });

  it("is full (100) when everything is open", () => {
    expect(convictionLevel([q("MAJOR", "OPEN"), q("MINOR", "OPEN")])).toBe(100);
  });

  it("drains halfway on deferred questions, mirroring readiness credit", () => {
    expect(convictionLevel([q("BLOCKER", "DEFERRED")])).toBe(50);
  });
});
