import { TestResult, TestReport, TestOptions } from "../types.js";
import { SnapshotManager } from "./snapshot.js";
/**
 * Regression test runner.
 * Compares actual output against stored snapshots.
 */
export declare class Tester {
    private snapshots;
    constructor(snapshots: SnapshotManager);
    /**
     * Run a single regression test
     */
    test(options: TestOptions): TestResult;
    /**
     * Build a TestReport from multiple results
     */
    buildReport(results: TestResult[]): TestReport;
}
//# sourceMappingURL=tester.d.ts.map