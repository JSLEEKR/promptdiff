import { describe, it, expect } from "vitest";
import { Differ, longestCommonSubsequence } from "../src/core/differ.js";
import { PromptVersion } from "../src/types.js";

function makeVersion(content: string, hash = "abc123"): PromptVersion {
  return {
    id: hash.slice(0, 12),
    name: "test",
    content,
    hash: hash.padEnd(64, "0"),
    createdAt: new Date().toISOString(),
    tags: [],
    metadata: {},
  };
}

describe("Differ.diff", () => {
  const differ = new Differ();

  it("detects no changes for identical content", () => {
    const v1 = makeVersion("Hello world\nLine 2", "aaa");
    const v2 = makeVersion("Hello world\nLine 2", "aaa");
    const result = differ.diff(v1, v2);
    expect(result.changeRatio).toBe(0);
    expect(result.added.length).toBe(0);
    expect(result.removed.length).toBe(0);
  });

  it("detects added lines", () => {
    const v1 = makeVersion("Line 1", "aaa");
    const v2 = makeVersion("Line 1\nLine 2", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.added.length).toBeGreaterThan(0);
  });

  it("detects removed lines", () => {
    const v1 = makeVersion("Line 1\nLine 2", "aaa");
    const v2 = makeVersion("Line 1", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.removed.length).toBeGreaterThan(0);
  });

  it("sets changeRatio to 0 for identical", () => {
    const v = makeVersion("same content", "aaa");
    const result = differ.diff(v, makeVersion("same content", "aaa"));
    expect(result.changeRatio).toBe(0);
  });

  it("sets changeRatio to > 0 for different content", () => {
    const v1 = makeVersion("old content", "aaa");
    const v2 = makeVersion("new completely different content", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.changeRatio).toBeGreaterThan(0);
  });

  it("provides summary string", () => {
    const v1 = makeVersion("old", "aaa");
    const v2 = makeVersion("new", "bbb");
    const result = differ.diff(v1, v2);
    expect(typeof result.summary).toBe("string");
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it("handles empty prompts", () => {
    const v1 = makeVersion("", "aaa");
    const v2 = makeVersion("", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.changeRatio).toBe(0);
  });

  it("handles first version being empty", () => {
    const v1 = makeVersion("", "aaa");
    const v2 = makeVersion("new content", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.added.length).toBeGreaterThan(0);
  });

  it("handles second version being empty", () => {
    const v1 = makeVersion("old content", "aaa");
    const v2 = makeVersion("", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.removed.length).toBeGreaterThan(0);
  });

  it("handles Unicode content", () => {
    const v1 = makeVersion("你好世界\n第二行", "aaa");
    const v2 = makeVersion("你好世界\n第三行", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.changeRatio).toBeGreaterThan(0);
  });

  it("labels major changes correctly", () => {
    const v1 = makeVersion(
      "You are a helpful assistant\nAnswer questions briefly\nBe concise",
      "aaa"
    );
    const v2 = makeVersion(
      "You are a chef\nHelp with cooking\nProvide recipes\nBe creative",
      "bbb"
    );
    const result = differ.diff(v1, v2);
    expect(result.summary).toMatch(/major|moderate|changes/i);
  });

  it("returns v1 and v2 references", () => {
    const v1 = makeVersion("content 1", "aaa");
    const v2 = makeVersion("content 2", "bbb");
    const result = differ.diff(v1, v2);
    expect(result.v1).toBe(v1);
    expect(result.v2).toBe(v2);
  });
});

describe("Differ.format", () => {
  const differ = new Differ();

  it("returns a string", () => {
    const v1 = makeVersion("old", "aaa");
    const v2 = makeVersion("new", "bbb");
    const result = differ.diff(v1, v2);
    const formatted = differ.format(result);
    expect(typeof formatted).toBe("string");
  });

  it("includes --- and +++ headers", () => {
    const v1 = makeVersion("old content", "aaa");
    const v2 = makeVersion("new content", "bbb");
    const result = differ.diff(v1, v2);
    const formatted = differ.format(result);
    expect(formatted).toContain("---");
    expect(formatted).toContain("+++");
  });

  it("handles empty diff gracefully", () => {
    const v1 = makeVersion("same", "aaa");
    const v2 = makeVersion("same", "bbb");
    const result = differ.diff(v1, v2);
    const formatted = differ.format(result);
    expect(typeof formatted).toBe("string");
  });
});

describe("longestCommonSubsequence", () => {
  it("returns empty for empty inputs", () => {
    expect(longestCommonSubsequence([], [])).toEqual([]);
  });

  it("returns empty when no common elements", () => {
    expect(longestCommonSubsequence(["a", "b"], ["c", "d"])).toEqual([]);
  });

  it("returns full array when identical", () => {
    const arr = ["a", "b", "c"];
    expect(longestCommonSubsequence(arr, arr)).toEqual(arr);
  });

  it("finds LCS of simple sequences", () => {
    const lcs = longestCommonSubsequence(
      ["a", "b", "c", "d"],
      ["b", "c", "e"]
    );
    expect(lcs).toContain("b");
    expect(lcs).toContain("c");
    expect(lcs.length).toBe(2);
  });

  it("handles one empty array", () => {
    expect(longestCommonSubsequence(["a", "b"], [])).toEqual([]);
    expect(longestCommonSubsequence([], ["a", "b"])).toEqual([]);
  });

  it("handles large inputs without memory error", () => {
    // Create large arrays that would exceed DP threshold
    const a = Array.from({ length: 400 }, (_, i) => `line${i}`);
    const b = Array.from({ length: 400 }, (_, i) => `line${i * 2}`);
    const lcs = longestCommonSubsequence(a, b);
    expect(Array.isArray(lcs)).toBe(true);
  });
});
