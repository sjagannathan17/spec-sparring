import { describe, expect, it } from "vitest";
import { AiOutputError, parseAiJson, parseAiQuestions } from "./parse";

describe("parseAiQuestions", () => {
  it("accepts a valid output of 2-4 questions", () => {
    const raw = {
      questions: [
        { text: "Why now?", severity: "Blocker" },
        { text: "What if we do nothing?", severity: "major" }
      ]
    };
    const result = parseAiQuestions(raw);
    expect(result).toHaveLength(2);
    expect(result[0].severity).toBe("BLOCKER");
    expect(result[1].severity).toBe("MAJOR");
  });

  it("accepts a bare array instead of an envelope object", () => {
    const raw = [
      { text: "Why now?", severity: "MINOR" },
      { text: "Why us?", severity: "MINOR" }
    ];
    expect(parseAiQuestions(raw)).toHaveLength(2);
  });

  it("ignores unknown extra fields", () => {
    const raw = {
      questions: [
        { text: "Why now?", severity: "Blocker", rationale: "extra field is fine" },
        { text: "Why us?", severity: "Minor", confidence: 0.9 }
      ]
    };
    expect(parseAiQuestions(raw)).toHaveLength(2);
  });

  it("rejects fewer than 2 questions", () => {
    const raw = { questions: [{ text: "Only one", severity: "Blocker" }] };
    expect(() => parseAiQuestions(raw)).toThrow(AiOutputError);
  });

  it("rejects more than 4 questions", () => {
    const raw = {
      questions: [1, 2, 3, 4, 5].map((n) => ({ text: `Question ${n}`, severity: "Minor" }))
    };
    expect(() => parseAiQuestions(raw)).toThrow(/at most 4/);
  });

  it("rejects empty question text", () => {
    const raw = {
      questions: [
        { text: "   ", severity: "Blocker" },
        { text: "Why us?", severity: "Minor" }
      ]
    };
    expect(() => parseAiQuestions(raw)).toThrow(/must not be empty/);
  });

  it("rejects an unknown severity even with casing quirks", () => {
    const raw = {
      questions: [
        { text: "Why now?", severity: "CRITICAL" },
        { text: "Why us?", severity: "Minor" }
      ]
    };
    expect(() => parseAiQuestions(raw)).toThrow(AiOutputError);
  });
});

describe("parseAiJson", () => {
  it("parses a valid JSON string", () => {
    const content = JSON.stringify({
      questions: [
        { text: "Why now?", severity: "Blocker" },
        { text: "Why us?", severity: "Minor" }
      ]
    });
    expect(parseAiJson(content)).toHaveLength(2);
  });

  it("throws AiOutputError when the content is not valid JSON", () => {
    expect(() => parseAiJson("I think this is a great spec!")).toThrow(AiOutputError);
  });

  it("throws AiOutputError when the JSON is the wrong shape", () => {
    expect(() => parseAiJson(JSON.stringify({ foo: "bar" }))).toThrow(AiOutputError);
  });
});
