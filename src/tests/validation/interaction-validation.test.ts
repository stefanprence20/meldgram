import { describe, it, expect } from "vitest";
import {
  createCommentSchema,
  createShareSchema,
} from "@/modules/interactions/interaction.types";

describe("createCommentSchema", () => {
  it("should accept valid comment", () => {
    const result = createCommentSchema.safeParse({ content: "Nice post!" });
    expect(result.success).toBe(true);
  });

  it("should accept comment with parentId", () => {
    const result = createCommentSchema.safeParse({
      content: "Reply",
      parentId: "550e8400-e29b-41d4-a716-446655440000",
    });
    expect(result.success).toBe(true);
  });

  it("should reject empty content", () => {
    const result = createCommentSchema.safeParse({ content: "" });
    expect(result.success).toBe(false);
  });

  it("should reject content over 2000 chars", () => {
    const result = createCommentSchema.safeParse({ content: "a".repeat(2001) });
    expect(result.success).toBe(false);
  });

  it("should reject invalid parentId (not UUID)", () => {
    const result = createCommentSchema.safeParse({
      content: "test",
      parentId: "not-a-uuid",
    });
    expect(result.success).toBe(false);
  });

  it("should accept missing parentId", () => {
    const result = createCommentSchema.safeParse({ content: "test" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.parentId).toBeUndefined();
    }
  });
});

describe("createShareSchema", () => {
  it("should accept empty object", () => {
    const result = createShareSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("should accept caption", () => {
    const result = createShareSchema.safeParse({ caption: "Check this out!" });
    expect(result.success).toBe(true);
  });

  it("should reject caption over 500 chars", () => {
    const result = createShareSchema.safeParse({ caption: "a".repeat(501) });
    expect(result.success).toBe(false);
  });
});
