import { describe, it, expect } from "vitest";
import {
  levenshteinDistance,
  levenshteinSimilarity,
  computeLevenshtein,
} from "../src/similarity/levenshtein.js";

describe("levenshteinDistance", () => {
  it("returns 0 for identical strings", () => {
    expect(levenshteinDistance("hello", "hello")).toBe(0);
  });

  it("returns length of second string when first is empty", () => {
    expect(levenshteinDistance("", "abc")).toBe(3);
  });

  it("returns length of first string when second is empty", () => {
    expect(levenshteinDistance("abc", "")).toBe(3);
  });

  it("returns 1 for single substitution", () => {
    expect(levenshteinDistance("cat", "bat")).toBe(1);
  });

  it("returns 1 for single insertion", () => {
    expect(levenshteinDistance("cat", "cart")).toBe(1);
  });

  it("returns 1 for single deletion", () => {
    expect(levenshteinDistance("cart", "cat")).toBe(1);
  });

  it("handles complete replacement", () => {
    expect(levenshteinDistance("abc", "xyz")).toBe(3);
  });

  it("handles typical prompt editing scenario", () => {
    const p1 = "You are a helpful assistant";
    const p2 = "You are a helpful AI assistant";
    // insertion of "AI "
    expect(levenshteinDistance(p1, p2)).toBe(3);
  });

  it("handles Unicode text", () => {
    expect(levenshteinDistance("héllo", "hello")).toBe(1);
  });

  it("handles Korean text", () => {
    expect(levenshteinDistance("안녕", "안녕하세요")).toBe(3);
  });

  it("is symmetric", () => {
    const d1 = levenshteinDistance("kitten", "sitting");
    const d2 = levenshteinDistance("sitting", "kitten");
    expect(d1).toBe(d2);
  });

  it("computes kitten->sitting correctly", () => {
    // classic example: 3 operations
    expect(levenshteinDistance("kitten", "sitting")).toBe(3);
  });
});

describe("levenshteinSimilarity", () => {
  it("returns 1.0 for identical strings", () => {
    expect(levenshteinSimilarity("hello", "hello")).toBe(1.0);
  });

  it("returns 1.0 for both empty strings", () => {
    expect(levenshteinSimilarity("", "")).toBe(1.0);
  });

  it("returns 0.0 when one string is completely different", () => {
    expect(levenshteinSimilarity("aaa", "bbb")).toBeLessThan(0.1);
  });

  it("returns high score for near-identical strings", () => {
    const score = levenshteinSimilarity(
      "You are a helpful assistant.",
      "You are a helpful AI assistant."
    );
    expect(score).toBeGreaterThan(0.8);
  });

  it("score is in [0, 1] range", () => {
    const score = levenshteinSimilarity("abc", "xyz");
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });
});

describe("computeLevenshtein", () => {
  it("returns full similarity result", () => {
    const result = computeLevenshtein("hello world", "hello earth");
    expect(result.algorithm).toBe("levenshtein");
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(1);
    expect(result.details).toBeDefined();
  });

  it("includes distance in details", () => {
    const result = computeLevenshtein("abc", "abd");
    expect(result.details!.distance).toBe(1);
  });

  it("returns score 1 for identical", () => {
    const result = computeLevenshtein("test", "test");
    expect(result.score).toBe(1.0);
  });

  it("handles empty strings", () => {
    const result = computeLevenshtein("", "");
    expect(result.score).toBe(1.0);
  });
});
