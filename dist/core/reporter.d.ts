import { TestReport, TestResult } from "../types.js";
/**
 * Report generation in multiple formats: JSON, text, markdown
 */
export declare class Reporter {
    /**
     * Format a report in the specified format
     */
    format(report: TestReport, fmt: "json" | "text" | "markdown"): string;
    private toJSON;
    private toText;
    private toMarkdown;
}
/**
 * Print a single test result to console
 */
export declare function printTestResult(result: TestResult): void;
//# sourceMappingURL=reporter.d.ts.map