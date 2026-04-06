import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Tester } from "../src/core/tester.js";
import { SnapshotManager } from "../src/core/snapshot.js";

let tmpDir: string;
let snapshots: SnapshotManager;
let tester: Tester;

const PROMPT_HASH = "abc123def456abc123def456abc123def456abc123def456abc123def456abc1";

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "promptdiff-tester-"));
  snapshots = new SnapshotManager(tmpDir);
  tester = new Tester(snapshots);
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Tester.test — exact mode", () => {
  it("passes for identical output", () => {
    snapshots.save("test", PROMPT_HASH, "exact output");
    const result = tester.test({
      output: "exact output",
      promptName: "test",
      mode: "exact",
    });
    expect(result.passed).toBe(true);
    expect(result.score).toBe(1.0);
  });

  it("fails for different output in exact mode", () => {
    snapshots.save("test", PROMPT_HASH, "expected output");
    const result = tester.test({
      output: "different output",
      promptName: "test",
      mode: "exact",
    });
    expect(result.passed).toBe(false);
    expect(result.score).toBe(0.0);
  });

  it("reports error when no snapshot found", () => {
    const result = tester.test({
      output: "something",
      promptName: "non-existent",
      mode: "exact",
    });
    expect(result.passed).toBe(false);
    expect(result.error).toBeTruthy();
  });
});

describe("Tester.test — cosine mode", () => {
  it("passes for similar output above threshold", () => {
    const expectedOutput = "You are a helpful assistant that answers questions.";
    snapshots.save("test", PROMPT_HASH, expectedOutput);

    const result = tester.test({
      output: "You are a helpful assistant that answers user questions concisely.",
      promptName: "test",
      mode: "cosine",
      threshold: 0.7,
    });
    expect(result.passed).toBe(true);
  });

  it("fails for dissimilar output", () => {
    snapshots.save("test", PROMPT_HASH, "You are a chef");
    const result = tester.test({
      output: "The weather forecast shows rain",
      promptName: "test",
      mode: "cosine",
      threshold: 0.8,
    });
    expect(result.passed).toBe(false);
  });

  it("uses default threshold when not specified", () => {
    snapshots.save("test", PROMPT_HASH, "hello world");
    const result = tester.test({
      output: "hello world",
      promptName: "test",
      mode: "cosine",
    });
    expect(result.threshold).toBeGreaterThan(0);
  });
});

describe("Tester.test — levenshtein mode", () => {
  it("passes for similar strings", () => {
    snapshots.save("test", PROMPT_HASH, "Hello, World!");
    const result = tester.test({
      output: "Hello, World!",
      promptName: "test",
      mode: "levenshtein",
      threshold: 0.9,
    });
    expect(result.passed).toBe(true);
    expect(result.score).toBe(1.0);
  });

  it("fails for very different strings", () => {
    snapshots.save("test", PROMPT_HASH, "aaaaaaaaa");
    const result = tester.test({
      output: "zzzzzzzzz",
      promptName: "test",
      mode: "levenshtein",
      threshold: 0.9,
    });
    expect(result.passed).toBe(false);
  });
});

describe("Tester.test — jaccard mode", () => {
  it("passes for outputs with high token overlap", () => {
    snapshots.save("test", PROMPT_HASH, "the quick brown fox");
    const result = tester.test({
      output: "the quick brown fox",
      promptName: "test",
      mode: "jaccard",
      threshold: 0.9,
    });
    expect(result.passed).toBe(true);
  });
});

describe("Tester.test — structural mode", () => {
  it("passes for valid JSON matching schema", () => {
    snapshots.save("test", PROMPT_HASH, JSON.stringify({ name: "Alice", age: 30 }));
    const result = tester.test({
      output: JSON.stringify({ name: "Bob", age: 25 }),
      promptName: "test",
      mode: "structural",
      schema: {
        type: "object",
        required: ["name", "age"],
        properties: {
          name: { type: "string" },
          age: { type: "number" },
        },
      },
    });
    expect(result.passed).toBe(true);
    expect(result.score).toBe(1.0);
  });

  it("fails for invalid JSON", () => {
    snapshots.save("test", PROMPT_HASH, "{}");
    const result = tester.test({
      output: "not json",
      promptName: "test",
      mode: "structural",
      schema: { type: "object" },
    });
    expect(result.passed).toBe(false);
  });

  it("returns score 0 when no schema provided", () => {
    snapshots.save("test", PROMPT_HASH, "{}");
    const result = tester.test({
      output: "{}",
      promptName: "test",
      mode: "structural",
    });
    expect(result.score).toBe(0.0);
  });
});

describe("Tester.test — snapshot selection", () => {
  it("uses latest snapshot by default", () => {
    snapshots.save("test", PROMPT_HASH, "first output");
    snapshots.save("test", PROMPT_HASH + "2", "second output");

    const result = tester.test({
      output: "second output",
      promptName: "test",
      mode: "exact",
    });
    expect(result.passed).toBe(true);
  });

  it("uses specific snapshot when ID provided", () => {
    const s1 = snapshots.save("test", PROMPT_HASH, "first output");
    snapshots.save("test", PROMPT_HASH + "2", "second output");

    const result = tester.test({
      output: "first output",
      promptName: "test",
      snapshotId: s1.id,
      mode: "exact",
    });
    expect(result.passed).toBe(true);
  });
});

describe("Tester.test — timing", () => {
  it("records duration", () => {
    snapshots.save("test", PROMPT_HASH, "output");
    const result = tester.test({
      output: "output",
      promptName: "test",
      mode: "exact",
    });
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });
});

describe("Tester.buildReport", () => {
  it("builds correct report structure", () => {
    snapshots.save("p1", PROMPT_HASH, "output");
    snapshots.save("p2", PROMPT_HASH, "output");

    const r1 = tester.test({ output: "output", promptName: "p1", mode: "exact" });
    const r2 = tester.test({ output: "DIFFERENT", promptName: "p2", mode: "exact" });

    const report = tester.buildReport([r1, r2]);

    expect(report.totalTests).toBe(2);
    expect(report.passed).toBe(1);
    expect(report.failed).toBe(1);
    expect(report.runId).toBeTruthy();
    expect(report.timestamp).toBeTruthy();
    expect(report.exitCode).toBe(1); // Has failures
  });

  it("returns exit code 0 when all pass", () => {
    snapshots.save("test", PROMPT_HASH, "exact output");
    const r = tester.test({ output: "exact output", promptName: "test", mode: "exact" });
    const report = tester.buildReport([r]);
    expect(report.exitCode).toBe(0);
  });

  it("handles empty results", () => {
    const report = tester.buildReport([]);
    expect(report.totalTests).toBe(0);
    expect(report.passed).toBe(0);
    expect(report.exitCode).toBe(0);
  });

  it("counts errored tests as skipped, not failed", () => {
    snapshots.save("p1", PROMPT_HASH, "output");
    const r1 = tester.test({ output: "output", promptName: "p1", mode: "exact" }); // pass
    const r2 = tester.test({ output: "wrong", promptName: "p1", mode: "exact" }); // fail
    const r3 = tester.test({ output: "x", promptName: "no-such-prompt", mode: "exact" }); // error

    const report = tester.buildReport([r1, r2, r3]);
    expect(report.passed).toBe(1);
    expect(report.failed).toBe(1);   // actual regression, not error
    expect(report.skipped).toBe(1);  // error (no snapshot found)
    expect(report.exitCode).toBe(1); // overall failure
  });

  it("errored result has error field set", () => {
    const r = tester.test({ output: "x", promptName: "no-such-prompt", mode: "exact" });
    expect(r.error).toBeTruthy();
    expect(r.passed).toBe(false);
  });

  it("failed result has no error field", () => {
    snapshots.save("p1", PROMPT_HASH, "expected output");
    const r = tester.test({ output: "different output", promptName: "p1", mode: "exact" });
    expect(r.error).toBeUndefined();
    expect(r.passed).toBe(false);
  });
});
