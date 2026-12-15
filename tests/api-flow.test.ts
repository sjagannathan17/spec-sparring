import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const LONG_BODY = "This spec body is long enough to satisfy the fifty character minimum.";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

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

function list(value: Json, key: string): Json[] {
  const inner = field(value, key);
  return Array.isArray(inner) ? inner : [];
}

let serverUp = false;
const createdSpecIds: string[] = [];

async function createSpec(): Promise<Json> {
  const created = await api("POST", "/api/specs", {
    title: "API flow test spec",
    problem: "Verdict gating and round persistence under test",
    targetUser: "QA engineers running the API suite",
    body: LONG_BODY
  });
  expect(created.status).toBe(201);
  const spec = field(created.json, "spec");
  createdSpecIds.push(String(field(spec, "id")));
  return spec;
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
  for (const specId of createdSpecIds) {
    await api("DELETE", `/api/specs/${specId}`);
  }
});

describe("running app: new round on decided spec", () => {
  it("resets the verdict to PENDING like editing does", async (ctx) => {
    if (!serverUp) return ctx.skip();

    const spec = await createSpec();
    const specId = String(field(spec, "id"));

    const round = await api("POST", `/api/specs/${specId}/rounds`, {
      personaKeys: ["exec", "legal"]
    });
    expect(round.status).toBe(201);
    const questions = list(field(round.json, "round"), "questions");
    expect(questions.length).toBeGreaterThan(0);

    for (const question of questions) {
      const answered = await api("POST", `/api/questions/${String(field(question, "id"))}/answers`, {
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

describe("running app: input validation and verdict gate", () => {
  it("rejects invalid spec input with 400 and a field-level message", async (ctx) => {
    if (!serverUp) return ctx.skip();

    const missing = await api("POST", "/api/specs", {});
    expect(missing.status).toBe(400);
    expect(typeof field(missing.json, "error")).toBe("string");

    const short = await api("POST", "/api/specs", {
      title: "X",
      problem: "Too short",
      targetUser: "PMs",
      body: "Too short."
    });
    expect(short.status).toBe(400);

    const badRound = await api("POST", "/api/specs/does-not-exist/rounds", {
      personaKeys: "not-an-array"
    });
    expect(badRound.status).toBe(400);
  });

  it("returns 409 when calling Build with open Blockers, 200 once resolved", async (ctx) => {
    if (!serverUp) return ctx.skip();

    const spec = await createSpec();
    const specId = String(field(spec, "id"));

    const round = await api("POST", `/api/specs/${specId}/rounds`, {
      personaKeys: ["exec"]
    });
    expect(round.status).toBe(201);
    const questions = list(field(round.json, "round"), "questions");
    expect(questions.length).toBe(3);

    const blocked = await api("POST", `/api/specs/${specId}/verdict`, { verdict: "Build" });
    expect(blocked.status).toBe(409);

    for (const question of questions) {
      const answered = await api("POST", `/api/questions/${String(field(question, "id"))}/answers`, {
        text: "Answered under cross-examination."
      });
      expect(answered.status).toBe(201);
    }

    const allowed = await api("POST", `/api/specs/${specId}/verdict`, { verdict: "Build" });
    expect(allowed.status).toBe(200);
    expect(String(field(field(allowed.json, "spec"), "verdict"))).toBe("BUILD");
  });

  it("saves a round atomically: no partial writes on failure, all questions on success", async (ctx) => {
    if (!serverUp) return ctx.skip();

    const spec = await createSpec();
    const specId = String(field(spec, "id"));

    const empty = await api("POST", `/api/specs/${specId}/rounds`, { personaKeys: [] });
    expect(empty.status).toBe(400);
    const unknown = await api("POST", `/api/specs/${specId}/rounds`, {
      personaKeys: ["exec", "wizard"]
    });
    expect(unknown.status).toBe(400);

    const afterFailures = await api("GET", `/api/specs/${specId}`);
    expect(list(field(afterFailures.json, "spec"), "rounds")).toHaveLength(0);

    const round = await api("POST", `/api/specs/${specId}/rounds`, {
      personaKeys: ["exec", "engineer", "legal"]
    });
    expect(round.status).toBe(201);

    const detail = await api("GET", `/api/specs/${specId}`);
    const rounds = list(field(detail.json, "spec"), "rounds");
    expect(rounds).toHaveLength(1);
    const saved = list(rounds[0], "questions");
    expect(saved).toHaveLength(9);
    const personas = new Set(saved.map((q) => String(field(field(q, "persona"), "key"))));
    expect(personas).toEqual(new Set(["exec", "engineer", "legal"]));
    const severities = saved.map((q) => String(field(q, "severity"))).sort();
    expect(severities).toEqual([
      "BLOCKER",
      "BLOCKER",
      "BLOCKER",
      "MAJOR",
      "MAJOR",
      "MAJOR",
      "MINOR",
      "MINOR",
      "MINOR"
    ]);
  });
});
