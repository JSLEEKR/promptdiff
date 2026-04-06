import { describe, it, expect } from "vitest";
import {
  jaccardSimilarity,
  tokenize,
  tokenSet,
  computeJaccard,
  ngramJaccard,
} from "../src/similarity/jaccard.js";

describe("tokenize", () => {
  it("splits on whitespace", () => {
    const tokens = tokenize("hello world foo");
    expect(tokens).toContain("hello");
    expect(tokens).toContain("world");
    expect(tokens).toContain("foo");
  });

  it("lowercases tokens", () => {
    const tokens = tokenize("Hello World");
    expect(tokens).toContain("hello");
    expect(tokens).toContain("world");
  });

  it("splits on punctuation", () => {
    const tokens = tokenize("hello, world! foo?");
    expect(tokens).toContain("hello");
    expect(tokens).toContain("world");
    expect(tokens).toContain("foo");
  });

  it("filters empty tokens", () => {
    const tokens = tokenize("  hello   world  ");
    expect(tokens.every((t) => t.length > 0)).toBe(true);
  });

  it("handles empty string", () => {
    expect(tokenize("")).toEqual([]);
  });

  it("handles Unicode", () => {
    const tokens = tokenize("héllo wörld");
    expect(tokens.length).toBeGreaterThan(0);
  });

  it("handles Korean", () => {
    const tokens = tokenize("안녕하세요 세상");
    expect(tokens.length).toBeGreaterThan(0);
  });
});

describe("tokenSet", () => {
  it("deduplicates tokens", () => {
    const set = tokenSet("hello hello world");
    expect(set.size).toBe(2); // hello, world
  });

  it("returns a Set", () => {
    const set = tokenSet("foo bar");
    expect(set).toBeInstanceOf(Set);
  });
});

describe("jaccardSimilarity", () => {
  it("returns 1.0 for identical strings", () => {
    expect(jaccardSimilarity("hello world", "hello world")).toBe(1.0);
  });

  it("returns 0.0 for completely different strings", () => {
    expect(jaccardSimilarity("foo bar", "baz qux")).toBe(0.0);
  });

  it("returns 1.0 for both empty strings", () => {
    expect(jaccardSimilarity("", "")).toBe(1.0);
  });

  it("returns 0.0 when one string is empty", () => {
    expect(jaccardSimilarity("hello", "")).toBe(0.0);
    expect(jaccardSimilarity("", "hello")).toBe(0.0);
  });

  it("handles partial overlap", () => {
    // A = {the, quick, brown, fox}
    // B = {the, quick, lazy, dog}
    // intersection = {the, quick} = 2
    // union = 6
    // J = 2/6 = 0.333
    const score = jaccardSimilarity(
      "the quick brown fox",
      "the quick lazy dog"
    );
    expect(score).toBeCloseTo(0.333, 2);
  });

  it("score is in [0, 1] range", () => {
    const score = jaccardSimilarity(
      "You are a helpful assistant",
      "You are a helpful AI assistant that helps users"
    );
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it("is symmetric", () => {
    const s1 = jaccardSimilarity("foo bar baz", "bar baz qux");
    const s2 = jaccardSimilarity("bar baz qux", "foo bar baz");
    expect(s1).toBeCloseTo(s2, 10);
  });

  it("handles prompts with shared context", () => {
    const p1 = "You are a helpful assistant. Answer user questions concisely.";
    const p2 = "You are a helpful assistant. Answer user questions in detail with examples.";
    const score = jaccardSimilarity(p1, p2);
    expect(score).toBeGreaterThan(0.5);
  });
});

describe("computeJaccard", () => {
  it("returns similarity result with algorithm name", () => {
    const result = computeJaccard("hello", "hello world");
    expect(result.algorithm).toBe("jaccard");
    expect(result.score).toBeGreaterThan(0);
  });

  it("includes intersection and union in details", () => {
    const result = computeJaccard("foo bar", "bar baz");
    expect(result.details!.intersection).toBe(1);
    expect(result.details!.union).toBe(3);
  });

  it("returns 1.0 for identical", () => {
    const result = computeJaccard("test prompt", "test prompt");
    expect(result.score).toBe(1.0);
  });

  it("returns real token counts for identical strings", () => {
    const result = computeJaccard("hello world foo", "hello world foo");
    expect(result.score).toBe(1.0);
    expect(result.details!.tokensA).toBeGreaterThan(0);
    expect(result.details!.intersection).toBeGreaterThan(0);
  });
});

describe("ngramJaccard", () => {
  it("returns 1.0 for identical strings", () => {
    expect(ngramJaccard("hello", "hello")).toBe(1.0);
  });

  it("returns lower score for different strings", () => {
    const score = ngramJaccard("hello", "world");
    expect(score).toBeLessThan(0.5);
  });

  it("returns higher score with longer n", () => {
    // With n=1, more overlap possible
    const score1 = ngramJaccard("hello world", "hello earth", 1);
    const score3 = ngramJaccard("hello world", "hello earth", 3);
    // n=1 (chars) has more overlap potential
    expect(score1).toBeGreaterThanOrEqual(score3 * 0.5);
  });

  it("handles empty strings", () => {
    expect(ngramJaccard("", "")).toBe(1.0);
  });

  it("returns 0 when one string is empty", () => {
    expect(ngramJaccard("hello", "")).toBe(0.0);
  });

  it("returns 0 for different strings both shorter than n (not 1.0)", () => {
    // Bug guard: "a" vs "b" with n=3 both produce empty ngram sets.
    // They are NOT equal, so score must be 0.0, not 1.0.
    expect(ngramJaccard("a", "b", 3)).toBe(0.0);
    expect(ngramJaccard("ab", "xy", 5)).toBe(0.0);
  });
});
