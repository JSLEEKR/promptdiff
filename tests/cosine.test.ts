import { describe, it, expect } from "vitest";
import {
  cosineSimilarity,
  computeCosine,
  buildTFVector,
  cosineSimilarityMultiple,
} from "../src/similarity/cosine.js";

describe("buildTFVector", () => {
  it("builds frequency map from text", () => {
    const vec = buildTFVector("hello world hello");
    expect(vec.get("hello")).toBe(2);
    expect(vec.get("world")).toBe(1);
  });

  it("handles empty string", () => {
    const vec = buildTFVector("");
    expect(vec.size).toBe(0);
  });

  it("lowercases tokens", () => {
    const vec = buildTFVector("Hello HELLO hello");
    expect(vec.get("hello")).toBe(3);
  });
});

describe("cosineSimilarity", () => {
  it("returns 1.0 for identical strings", () => {
    expect(cosineSimilarity("hello world", "hello world")).toBe(1.0);
  });

  it("returns 1.0 for both empty strings", () => {
    expect(cosineSimilarity("", "")).toBe(1.0);
  });

  it("returns 0.0 when one string is empty", () => {
    expect(cosineSimilarity("hello", "")).toBe(0.0);
    expect(cosineSimilarity("", "hello")).toBe(0.0);
  });

  it("returns 0.0 for completely different vocabulary", () => {
    const score = cosineSimilarity("apple banana cherry", "xyz uvw rst");
    expect(score).toBe(0.0);
  });

  it("returns high score for similar prompts", () => {
    const p1 = "You are a helpful assistant that answers user questions.";
    const p2 = "You are a helpful assistant that answers questions from users.";
    const score = cosineSimilarity(p1, p2);
    expect(score).toBeGreaterThan(0.80);
  });

  it("returns lower score for significantly different prompts", () => {
    const p1 = "You are a code review assistant. Review code for bugs.";
    const p2 = "You are a chef. Help users cook delicious meals.";
    const score = cosineSimilarity(p1, p2);
    expect(score).toBeLessThan(0.5);
  });

  it("is symmetric", () => {
    const s1 = cosineSimilarity("foo bar baz", "bar baz qux");
    const s2 = cosineSimilarity("bar baz qux", "foo bar baz");
    expect(s1).toBeCloseTo(s2, 10);
  });

  it("score is in [0, 1] range", () => {
    const score = cosineSimilarity(
      "The quick brown fox",
      "A lazy dog slept"
    );
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it("handles repeated words correctly", () => {
    const s1 = cosineSimilarity("yes yes yes", "yes");
    const s2 = cosineSimilarity("yes", "yes yes yes");
    // Both should be high since they share vocabulary
    expect(s1).toBeGreaterThan(0.5);
    expect(s2).toBeGreaterThan(0.5);
  });

  it("handles Unicode content", () => {
    const score = cosineSimilarity(
      "vous êtes un assistant utile",
      "vous êtes un assistant utile et précis"
    );
    expect(score).toBeGreaterThan(0.8);
  });

  it("handles Korean content", () => {
    const score = cosineSimilarity("안녕하세요 도움이 됩니다", "안녕하세요 도움이 많이 됩니다");
    expect(score).toBeGreaterThan(0.7);
  });
});

describe("computeCosine", () => {
  it("returns full similarity result", () => {
    const result = computeCosine("hello world", "hello earth");
    expect(result.algorithm).toBe("cosine");
    expect(result.score).toBeGreaterThan(0);
    expect(result.details).toBeDefined();
  });

  it("includes dot product and magnitudes", () => {
    const result = computeCosine("foo bar", "foo baz");
    expect(result.details!.dotProduct).toBeGreaterThan(0);
    expect(result.details!.magnitudeA).toBeGreaterThan(0);
    expect(result.details!.magnitudeB).toBeGreaterThan(0);
  });

  it("returns 1.0 for identical strings", () => {
    const result = computeCosine("same text", "same text");
    expect(result.score).toBe(1.0);
  });

  it("returns real vector stats for identical strings", () => {
    const result = computeCosine("hello world foo", "hello world foo");
    expect(result.score).toBe(1.0);
    expect(result.details!.magnitudeA).toBeGreaterThan(0);
    expect(result.details!.dotProduct).toBeGreaterThan(0);
    expect(result.details!.uniqueTerms).toBeGreaterThan(0);
  });
});

describe("cosineSimilarityMultiple", () => {
  it("returns similarity against multiple candidates", () => {
    const scores = cosineSimilarityMultiple(
      "hello world",
      ["hello world", "foo bar", "hello earth"]
    );
    expect(scores).toHaveLength(3);
    expect(scores[0]).toBe(1.0); // identical
    expect(scores[1]).toBeLessThan(scores[0]); // different vocab
    expect(scores[2]).toBeGreaterThan(scores[1]); // shares "hello"
  });

  it("handles empty candidates array", () => {
    const scores = cosineSimilarityMultiple("hello", []);
    expect(scores).toEqual([]);
  });

  it("all scores in [0, 1]", () => {
    const scores = cosineSimilarityMultiple("test prompt", [
      "test",
      "prompt",
      "something else entirely",
      "",
    ]);
    for (const score of scores) {
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    }
  });
});
