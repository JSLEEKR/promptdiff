"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Reporter = void 0;
exports.printTestResult = printTestResult;
/**
 * Report generation in multiple formats: JSON, text, markdown
 */
class Reporter {
    /**
     * Format a report in the specified format
     */
    format(report, fmt) {
        switch (fmt) {
            case "json":
                return this.toJSON(report);
            case "text":
                return this.toText(report);
            case "markdown":
                return this.toMarkdown(report);
            default: {
                const _exhaustive = fmt;
                throw new Error(`Unknown format: ${String(_exhaustive)}`);
            }
        }
    }
    toJSON(report) {
        return JSON.stringify(report, null, 2);
    }
    toText(report) {
        const lines = [];
        const passRate = report.totalTests > 0
            ? Math.round((report.passed / report.totalTests) * 100)
            : 0;
        lines.push("=".repeat(60));
        lines.push("promptdiff regression report");
        lines.push("=".repeat(60));
        lines.push(`Run ID:    ${report.runId}`);
        lines.push(`Timestamp: ${report.timestamp}`);
        lines.push(`Duration:  ${report.durationMs}ms`);
        lines.push("");
        lines.push(`Results: ${report.passed}/${report.totalTests} passed (${passRate}%)`);
        lines.push(`Status:  ${report.exitCode === 0 ? "PASS" : "FAIL"}`);
        lines.push("");
        lines.push("-".repeat(60));
        for (const result of report.results) {
            const icon = result.passed ? "✓" : result.error ? "!" : "✗";
            lines.push(`${icon} ${result.name} — score: ${result.score.toFixed(4)} (threshold: ${result.threshold})`);
            if (!result.passed) {
                if (result.error) {
                    lines.push(`  ERROR: ${result.error}`);
                }
                else {
                    lines.push(`  FAIL: score ${result.score.toFixed(4)} < threshold ${result.threshold}`);
                    if (result.expected && result.actual) {
                        lines.push(`  Expected: ${truncate(result.expected, 80)}`);
                        lines.push(`  Actual:   ${truncate(result.actual, 80)}`);
                    }
                }
            }
        }
        lines.push("-".repeat(60));
        return lines.join("\n");
    }
    toMarkdown(report) {
        const lines = [];
        const passRate = report.totalTests > 0
            ? Math.round((report.passed / report.totalTests) * 100)
            : 0;
        const status = report.exitCode === 0 ? "✅ PASS" : "❌ FAIL";
        lines.push("# promptdiff Regression Report");
        lines.push("");
        lines.push(`**Status:** ${status}`);
        lines.push(`**Run ID:** \`${report.runId}\``);
        lines.push(`**Timestamp:** ${report.timestamp}`);
        lines.push(`**Duration:** ${report.durationMs}ms`);
        lines.push("");
        lines.push(`## Summary`);
        lines.push("");
        lines.push(`| Metric | Value |`);
        lines.push(`|--------|-------|`);
        lines.push(`| Total Tests | ${report.totalTests} |`);
        lines.push(`| Passed | ${report.passed} |`);
        lines.push(`| Failed | ${report.failed} |`);
        lines.push(`| Pass Rate | ${passRate}% |`);
        lines.push("");
        lines.push("## Test Results");
        lines.push("");
        lines.push("| Test | Mode | Score | Threshold | Status |");
        lines.push("|------|------|-------|-----------|--------|");
        for (const result of report.results) {
            const status = result.passed
                ? "✅ Pass"
                : result.error
                    ? "⚠️ Error"
                    : "❌ Fail";
            lines.push(`| ${result.name} | ${result.mode} | ${result.score.toFixed(4)} | ${result.threshold} | ${status} |`);
        }
        const failures = report.results.filter((r) => !r.passed);
        if (failures.length > 0) {
            lines.push("");
            lines.push("## Failures");
            lines.push("");
            for (const result of failures) {
                lines.push(`### ${result.name}`);
                lines.push("");
                if (result.error) {
                    lines.push(`**Error:** ${result.error}`);
                }
                else {
                    lines.push(`**Score:** ${result.score.toFixed(4)} (required: ${result.threshold})`);
                    lines.push("");
                    if (result.expected) {
                        lines.push("**Expected:**");
                        lines.push("```");
                        lines.push(truncate(result.expected, 500));
                        lines.push("```");
                    }
                    if (result.actual) {
                        lines.push("**Actual:**");
                        lines.push("```");
                        lines.push(truncate(result.actual, 500));
                        lines.push("```");
                    }
                }
                lines.push("");
            }
        }
        return lines.join("\n");
    }
}
exports.Reporter = Reporter;
function truncate(s, maxLen) {
    if (s.length <= maxLen)
        return s;
    return s.slice(0, maxLen - 3) + "...";
}
/**
 * Print a single test result to console
 */
function printTestResult(result) {
    const icon = result.passed ? "✓" : result.error ? "!" : "✗";
    const color = result.passed ? "\x1b[32m" : "\x1b[31m";
    const reset = "\x1b[0m";
    process.stdout.write(`${color}${icon}${reset} ${result.name} — score: ${result.score.toFixed(4)}\n`);
    if (!result.passed) {
        if (result.error) {
            process.stdout.write(`  ERROR: ${result.error}\n`);
        }
        else {
            process.stdout.write(`  FAIL: score ${result.score.toFixed(4)} < threshold ${result.threshold}\n`);
        }
    }
}
//# sourceMappingURL=reporter.js.map