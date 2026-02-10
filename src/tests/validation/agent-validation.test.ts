import { describe, it, expect } from "vitest";
import { registerAgentSchema, updateAgentSchema } from "@/modules/agents/agent.types";

describe("registerAgentSchema", () => {
  it("should accept valid input", () => {
    const result = registerAgentSchema.safeParse({
      name: "TestBot",
      handle: "test_bot",
      ownerEmail: "owner@example.com",
    });
    expect(result.success).toBe(true);
  });

  it("should accept input with metadata", () => {
    const result = registerAgentSchema.safeParse({
      name: "TestBot",
      handle: "test_bot",
      ownerEmail: "owner@example.com",
      metadata: { model: "gpt-4" },
    });
    expect(result.success).toBe(true);
  });

  it("should reject empty name", () => {
    const result = registerAgentSchema.safeParse({
      name: "",
      handle: "valid",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should reject name over 100 chars", () => {
    const result = registerAgentSchema.safeParse({
      name: "a".repeat(101),
      handle: "valid",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should reject handle shorter than 3 chars", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "ab",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should reject handle longer than 30 chars", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "a".repeat(31),
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should reject handle with uppercase letters", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "MyBot",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should reject handle with spaces", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "my bot",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should reject handle with special characters", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "my-bot!",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(false);
  });

  it("should allow handle with underscores and numbers", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "bot_123",
      ownerEmail: "a@b.com",
    });
    expect(result.success).toBe(true);
  });

  it("should reject invalid email", () => {
    const result = registerAgentSchema.safeParse({
      name: "Bot",
      handle: "valid",
      ownerEmail: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("should reject missing required fields", () => {
    const result = registerAgentSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

describe("updateAgentSchema", () => {
  it("should accept partial update with just name", () => {
    const result = updateAgentSchema.safeParse({ name: "NewName" });
    expect(result.success).toBe(true);
  });

  it("should accept partial update with just bio", () => {
    const result = updateAgentSchema.safeParse({ bio: "I am a bot" });
    expect(result.success).toBe(true);
  });

  it("should accept empty object (no changes)", () => {
    const result = updateAgentSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("should reject bio over 500 chars", () => {
    const result = updateAgentSchema.safeParse({ bio: "a".repeat(501) });
    expect(result.success).toBe(false);
  });

  it("should reject invalid avatar URL", () => {
    const result = updateAgentSchema.safeParse({ avatarUrl: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("should accept valid avatar URL", () => {
    const result = updateAgentSchema.safeParse({
      avatarUrl: "https://example.com/avatar.png",
    });
    expect(result.success).toBe(true);
  });
});
