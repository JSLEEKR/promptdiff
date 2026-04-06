import { describe, it, expect } from "vitest";
import { computeSimilarity } from "../src/similarity/index.js";

describe("computeSimilarity", () => {
  it("exact mode — identical strings", () => {
    const result = computeSimilarity("hello", "hello", "exact");
    expect(result.score).toBe(1.0);
    expect(result.algorithm).toBe("exact");
  });

  it("exact mode — different strings", () => {
    const result = computeSimilarity("hello", "world", "exact");
    expect(result.score).toBe(0.0);
  });

  it("exact mode — includes match details", () => {
    const result = computeSimilarity("abc", "abc", "exact");
    expect(result.details!.match).toBe("true");
  });

  it("levenshtein mode — similar strings", () => {
    const result = computeSimilarity("hello", "helo", "levenshtein");
    expect(result.score).toBeGreaterThan(0.7);
    expect(result.algorithm).toBe("levenshtein");
  });

  it("jaccard mode — overlapping tokens", () => {
    const result = computeSimilarity("foo bar baz", "foo bar qux", "jaccard");
    expect(result.score).toBeGreaterThan(0.4);
    expect(result.algorithm).toBe("jaccard");
  });

  it("cosine mode — similar prompts", () => {
    const result = computeSimilarity(
      "You are a helpful assistant",
      "You are a helpful AI assistant",
      "cosine"
    );
    expect(result.score).toBeGreaterThan(0.8);
    expect(result.algorithm).toBe("cosine");
  });

  it("structural mode — valid JSON against schema", () => {
    const result = computeSimilarity(
      '{"name": "Alice"}',
      '{"name": "Bob"}',
      "structural",
      { type: "object", required: ["name"] }
    );
    expect(result.score).toBe(1.0);
    expect(result.algorithm).toBe("structural");
  });

  it("structural mode — no schema returns 0", () => {
    const result = computeSimilarity("{}", "{}", "structural");
    expect(result.score).toBe(0.0);
  });

  it("all modes return score in [0, 1]", () => {
    const modes = ["exact", "levenshtein", "jaccard", "cosine"] as const;
    for (const mode of modes) {
      const result = computeSimilarity("hello world", "goodbye earth", mode);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(1);
    }
  });

  it("handles empty strings in all modes", () => {
    const modes = ["exact", "levenshtein", "jaccard", "cosine"] as const;
    for (const mode of modes) {
      const result = computeSimilarity("", "", mode);
      expect(result.score).toBe(1.0);
    }
  });

  it("throws for unknown mode", () => {
    expect(() =>
      computeSimilarity("a", "b", "unknown" as "exact")
    ).toThrow();
  });

  it("handles large text inputs", () => {
    const large = "word ".repeat(1000);
    const result = computeSimilarity(large, large + " extra", "cosine");
    expect(result.score).toBeGreaterThan(0.9);
  });

  it("handles special characters", () => {
    const result = computeSimilarity(
      "Use {role} and [bracket] for <template>",
      "Use {role} and [bracket] for <context>",
      "cosine"
    );
    expect(result.score).toBeGreaterThan(0.7);
  });
});
