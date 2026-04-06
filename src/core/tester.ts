import * as crypto from "crypto";
import { TestResult, TestReport, TestOptions, TestMode } from "../types.js";
import { SnapshotManager } from "./snapshot.js";
import { computeSimilarity } from "../similarity/index.js";

const DEFAULT_THRESHOLDS: Record<TestMode, number> = {
  exact: 1.0,
  levenshtein: 0.85,
  jaccard: 0.70,
  cosine: 0.85,
  structural: 1.0,
};

/**
 * Regression test runner.
 * Compares actual output against stored snapshots.
 */
export class Tester {
  constructor(private snapshots: SnapshotManager) {}

  /**
   * Run a single regression test
   */
  test(options: TestOptions): TestResult {
    const startTime = Date.now();
    const name = `${options.promptName} [${options.mode}]`;

    try {
      // Get the snapshot to test against
      const snapshot = options.snapshotId
        ? this.snapshots.getById(options.promptName, options.snapshotId)
        : this.snapshots.getLatest(options.promptName);

      if (!snapshot) {
        return {
          name,
          promptName: options.promptName,
          mode: options.mode,
          passed: false,
          score: 0,
          threshold: options.threshold ?? DEFAULT_THRESHOLDS[options.mode],
          expected: "",
          actual: options.output,
          error: `No snapshot found for prompt "${options.promptName}"`,
          durationMs: Date.now() - startTime,
        };
      }

      const threshold = options.threshold ?? DEFAULT_THRESHOLDS[options.mode];

      // Compute similarity
      const similarity = computeSimilarity(
        snapshot.content,
        options.output,
        options.mode,
        options.schema
      );

      const passed =
        options.mode === "exact"
          ? similarity.score === 1.0
          : similarity.score >= threshold;

      return {
        name,
        promptName: options.promptName,
        mode: options.mode,
        passed,
        score: similarity.score,
        threshold,
        expected: snapshot.content,
        actual: options.output,
        durationMs: Date.now() - startTime,
      };
    } catch (err) {
      return {
        name,
        promptName: options.promptName,
        mode: options.mode,
        passed: false,
        score: 0,
        threshold: options.threshold ?? DEFAULT_THRESHOLDS[options.mode],
        expected: "",
        actual: options.output,
        error: String(err),
        durationMs: Date.now() - startTime,
      };
    }
  }

  /**
   * Build a TestReport from multiple results
   */
  buildReport(results: TestResult[]): TestReport {
    const passed = results.filter((r) => r.passed).length;
    const errored = results.filter((r) => r.error !== undefined).length;
    const failed = results.filter((r) => !r.passed && !r.error).length;
    const totalDuration = results.reduce((sum, r) => sum + r.durationMs, 0);

    return {
      runId: crypto.randomBytes(8).toString("hex"),
      timestamp: new Date().toISOString(),
      totalTests: results.length,
      passed,
      failed,
      skipped: errored, // Errors (missing snapshots, etc.) reported as skipped
      durationMs: totalDuration,
      results,
      exitCode: passed === results.length ? 0 : 1,
    };
  }
}
