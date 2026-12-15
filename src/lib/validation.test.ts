import { describe, expect, it } from "vitest";
import { createSpecSchema, updateSpecSchema } from "./validation";

const LONG_BODY =
  "This spec body is long enough to satisfy the fifty character minimum without any tricks.";

describe("createSpecSchema", () => {
  it("accepts a valid spec and defaults optional fields", () => {
    const result = createSpecSchema.safeParse({ title: "Spec", body: LONG_BODY });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.problem).toBe("");
      expect(result.data.targetUser).toBe("");
      expect(result.data.goals).toBe("");
    }
  });

  it("rejects a missing or whitespace title", () => {
    expect(createSpecSchema.safeParse({ title: "", body: LONG_BODY }).success).toBe(false);
    expect(createSpecSchema.safeParse({ title: "   ", body: LONG_BODY }).success).toBe(false);
    expect(createSpecSchema.safeParse({ body: LONG_BODY }).success).toBe(false);
  });

  it("rejects a body under 50 characters", () => {
    const short = createSpecSchema.safeParse({ title: "Spec", body: "Too short." });
    expect(short.success).toBe(false);
  });

  it("accepts a body of exactly 50 characters", () => {
    const exact = "a".repeat(50);
    expect(createSpecSchema.safeParse({ title: "Spec", body: exact }).success).toBe(true);
  });

  it("trims fields before validating", () => {
    const result = createSpecSchema.safeParse({ title: "  Spec  ", body: `  ${LONG_BODY}  ` });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Spec");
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

  it("validates provided fields", () => {
    expect(updateSpecSchema.safeParse({ body: "Too short." }).success).toBe(false);
    expect(updateSpecSchema.safeParse({ title: "" }).success).toBe(false);
    expect(updateSpecSchema.safeParse({ goals: "Grow activation" }).success).toBe(true);
  });
});
