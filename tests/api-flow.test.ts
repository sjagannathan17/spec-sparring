import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const LONG_BODY = "This spec body is long enough to satisfy the fifty character minimum.";

let serverUp = false;
let specId = "";
let questionIds: string[] = [];

type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };

async function api(
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; json: Json }> {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const json = (await response.json().catch(() => ({}))) as Json;
  return { status: response.status, json };
}

function field(value: Json, key: string): Json {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value[key] ?? null)
    : null;
}

beforeAll(async () => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const response = await fetch(`${BASE}/api/personas`, { signal: controller.signal });
    clearTimeout(timer);
    serverUp = response.ok;
  } catch {
    serverUp = false;
  }
});

afterAll(async () => {
  if (specId) {
    await api("DELETE", `/api/specs/${specId}`);
  }
});

describe("running app: new round on decided spec", () => {
  it("resets the verdict to PENDING like editing does", async (ctx) => {
    if (!serverUp) return ctx.skip();
    const created = await api("POST", "/api/specs", {
      title: "Verdict reset regression",
      problem: "Decided specs reopen the debate when re-sparring",
      targetUser: "Product managers re-running sparring",
      body: LONG_BODY
    });
    expect(created.status).toBe(201);
    specId = String(field(field(created.json, "spec"), "id"));

    const round = await api("POST", `/api/specs/${specId}/rounds`, {
      personaKeys: ["exec", "legal"]
    });
    expect(round.status).toBe(201);
    const questions = field(field(round.json, "round"), "questions");
    questionIds = Array.isArray(questions)
      ? questions.map((q) => String(field(q as Json, "id")))
      : [];
    expect(questionIds.length).toBeGreaterThan(0);

    for (const questionId of questionIds) {
      const answered = await api("POST", `/api/questions/${questionId}/answers`, {
        text: "Resolved with evidence."
      });
      expect(answered.status).toBe(201);
    }

    const decided = await api("POST", `/api/specs/${specId}/verdict`, {
      verdict: "Dont_Build",
      reason: "No evidence of willingness to pay."
    });
    expect(decided.status).toBe(200);
    expect(String(field(field(decided.json, "spec"), "verdict"))).toBe("DONT_BUILD");

    const rerun = await api("POST", `/api/specs/${specId}/rounds`, { personaKeys: ["exec"] });
    expect(rerun.status).toBe(201);

    const after = await api("GET", `/api/specs/${specId}`);
    expect(String(field(field(after.json, "spec"), "verdict"))).toBe("PENDING");
    expect(field(field(after.json, "spec"), "verdictReason")).toBeNull();
  });
});
