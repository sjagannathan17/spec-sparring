import { describe, expect, it } from "vitest";
import { createSpecSchema, updateSpecSchema } from "./validation";

const LONG_BODY =
  "This spec body is long enough to satisfy the fifty character minimum without any tricks.";
const VALID_SPEC = {
  title: "AI Meeting Notes",
  problem: "Teams forget decisions made in meetings",
  targetUser: "Product managers and team leads",
  body: LONG_BODY
};

describe("createSpecSchema", () => {
  it("accepts a valid spec and defaults optional fields", () => {
    const result = createSpecSchema.safeParse(VALID_SPEC);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.goals).toBe("");
    }
  });

  it("rejects a missing or whitespace title", () => {
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, title: "" }).success).toBe(false);
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, title: "   " }).success).toBe(false);
    expect(createSpecSchema.safeParse({ body: LONG_BODY }).success).toBe(false);
  });

  it("requires problem with at least 10 characters", () => {
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, problem: undefined }).success).toBe(false);
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, problem: "short" }).success).toBe(false);
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, problem: "0123456789" }).success).toBe(
      true
    );
  });

  it("requires targetUser with at least 10 characters", () => {
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, targetUser: "PMs" }).success).toBe(false);
    expect(
      createSpecSchema.safeParse({ ...VALID_SPEC, targetUser: "Product managers" }).success
    ).toBe(true);
  });

  it("rejects a body under 50 characters", () => {
    const short = createSpecSchema.safeParse({ ...VALID_SPEC, body: "Too short." });
    expect(short.success).toBe(false);
  });

  it("accepts a body of exactly 50 characters", () => {
    const exact = "a".repeat(50);
    expect(createSpecSchema.safeParse({ ...VALID_SPEC, body: exact }).success).toBe(true);
  });

  it("trims fields before validating", () => {
    const result = createSpecSchema.safeParse({
      ...VALID_SPEC,
      title: "  AI Meeting Notes  ",
      body: `  ${LONG_BODY}  `
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("AI Meeting Notes");
    }
  });

  it("rejects non-object input", () => {
    expect(createSpecSchema.safeParse(null).success).toBe(false);
    expect(createSpecSchema.safeParse("nope").success).toBe(false);
  });
});

describe("updateSpecSchema", () => {
  it("allows an empty object at the schema level (route rejects it)", () => {
    expect(updateSpecSchema.safeParse({}).success).toBe(true);
  });

  it("validates provided fields, including the 10-character minimums", () => {
    expect(updateSpecSchema.safeParse({ body: "Too short." }).success).toBe(false);
    expect(updateSpecSchema.safeParse({ title: "" }).success).toBe(false);
    expect(updateSpecSchema.safeParse({ problem: "short" }).success).toBe(false);
    expect(updateSpecSchema.safeParse({ targetUser: "PMs" }).success).toBe(false);
    expect(updateSpecSchema.safeParse({ goals: "Grow activation" }).success).toBe(true);
  });
});
