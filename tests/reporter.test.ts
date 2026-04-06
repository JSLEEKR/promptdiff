import { describe, it, expect } from "vitest";
import { Reporter } from "../src/core/reporter.js";
import { TestReport, TestResult } from "../src/types.js";

function makeResult(overrides: Partial<TestResult> = {}): TestResult {
  return {
    name: "test-prompt [cosine]",
    promptName: "test-prompt",
    mode: "cosine",
    passed: true,
    score: 0.95,
    threshold: 0.85,
    expected: "expected output",
    actual: "actual output",
    durationMs: 12,
    ...overrides,
  };
}

function makeReport(overrides: Partial<TestReport> = {}): TestReport {
  const results = [
    makeResult({ passed: true }),
    makeResult({ passed: false, score: 0.5, name: "other-prompt [cosine]" }),
  ];
  return {
    runId: "abc123",
    timestamp: "2024-01-15T00:00:00.000Z",
    totalTests: 2,
    passed: 1,
    failed: 1,
    skipped: 0,
    durationMs: 25,
    results,
    exitCode: 1,
    ...overrides,
  };
}

describe("Reporter.format — text", () => {
  const reporter = new Reporter();

  it("returns a non-empty string", () => {
    const text = reporter.format(makeReport(), "text");
    expect(text.length).toBeGreaterThan(0);
  });

  it("contains run ID", () => {
    const text = reporter.format(makeReport(), "text");
    expect(text).toContain("abc123");
  });

  it("contains test counts", () => {
    const text = reporter.format(makeReport(), "text");
    expect(text).toContain("2");
    expect(text).toContain("1");
  });

  it("contains PASS for all passing report", () => {
    const report = makeReport({
      passed: 1,
      failed: 0,
      exitCode: 0,
      results: [makeResult({ passed: true })],
      totalTests: 1,
    });
    const text = reporter.format(report, "text");
    expect(text).toContain("PASS");
  });

  it("contains FAIL for failing report", () => {
    const text = reporter.format(makeReport(), "text");
    expect(text).toContain("FAIL");
  });

  it("shows test names", () => {
    const text = reporter.format(makeReport(), "text");
    expect(text).toContain("test-prompt");
  });

  it("shows scores", () => {
    const text = reporter.format(makeReport(), "text");
    expect(text).toContain("0.95");
  });

  it("shows error when present", () => {
    const report = makeReport({
      results: [makeResult({ passed: false, error: "snapshot not found" })],
    });
    const text = reporter.format(report, "text");
    expect(text).toContain("snapshot not found");
  });

  it("handles empty results", () => {
    const report = makeReport({ results: [], totalTests: 0, passed: 0, failed: 0 });
    const text = reporter.format(report, "text");
    expect(text.length).toBeGreaterThan(0);
  });

  it("does not duplicate mode in output line", () => {
    // result.name already contains [cosine], reporter must NOT append [cosine] again
    const result = makeResult({ name: "my-prompt [cosine]", mode: "cosine" });
    const report = makeReport({ results: [result], totalTests: 1, passed: 1, failed: 0, exitCode: 0 });
    const text = reporter.format(report, "text");
    // Should contain exactly one "[cosine]" per result line
    const resultLines = text.split("\n").filter((l) => l.includes("my-prompt"));
    for (const line of resultLines) {
      const count = (line.match(/\[cosine\]/g) || []).length;
      expect(count).toBe(1);
    }
  });
});

describe("Reporter.format — json", () => {
  const reporter = new Reporter();

  it("returns valid JSON", () => {
    const text = reporter.format(makeReport(), "json");
    expect(() => JSON.parse(text)).not.toThrow();
  });

  it("JSON contains runId", () => {
    const text = reporter.format(makeReport(), "json");
    const parsed = JSON.parse(text) as TestReport;
    expect(parsed.runId).toBe("abc123");
  });

  it("JSON contains results array", () => {
    const text = reporter.format(makeReport(), "json");
    const parsed = JSON.parse(text) as TestReport;
    expect(Array.isArray(parsed.results)).toBe(true);
  });

  it("JSON contains all report fields", () => {
    const text = reporter.format(makeReport(), "json");
    const parsed = JSON.parse(text) as TestReport;
    expect(parsed.totalTests).toBe(2);
    expect(parsed.passed).toBe(1);
    expect(parsed.failed).toBe(1);
    expect(parsed.exitCode).toBe(1);
  });
});

describe("Reporter.format — markdown", () => {
  const reporter = new Reporter();

  it("starts with # heading", () => {
    const md = reporter.format(makeReport(), "markdown");
    expect(md.startsWith("# promptdiff")).toBe(true);
  });

  it("contains table with results", () => {
    const md = reporter.format(makeReport(), "markdown");
    expect(md).toContain("|");
    expect(md).toContain("Test");
  });

  it("contains pass/fail emoji", () => {
    const md = reporter.format(makeReport(), "markdown");
    expect(md).toContain("❌");
    expect(md).toContain("✅");
  });

  it("contains summary section", () => {
    const md = reporter.format(makeReport(), "markdown");
    expect(md).toContain("Summary");
  });

  it("contains failures section for failing tests", () => {
    const md = reporter.format(makeReport(), "markdown");
    expect(md).toContain("Failures");
  });

  it("does NOT contain failures section when all pass", () => {
    const report = makeReport({
      results: [makeResult({ passed: true })],
      totalTests: 1,
      passed: 1,
      failed: 0,
      exitCode: 0,
    });
    const md = reporter.format(report, "markdown");
    expect(md).not.toContain("## Failures");
  });

  it("contains run ID", () => {
    const md = reporter.format(makeReport(), "markdown");
    expect(md).toContain("abc123");
  });
});

describe("Reporter format validation", () => {
  const reporter = new Reporter();

  it("throws for unknown format", () => {
    expect(() =>
      reporter.format(makeReport(), "csv" as "json")
    ).toThrow();
  });
});
