"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tester = void 0;
const crypto = __importStar(require("crypto"));
const index_js_1 = require("../similarity/index.js");
const DEFAULT_THRESHOLDS = {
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
class Tester {
    constructor(snapshots) {
        this.snapshots = snapshots;
    }
    /**
     * Run a single regression test
     */
    test(options) {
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
            const similarity = (0, index_js_1.computeSimilarity)(snapshot.content, options.output, options.mode, options.schema);
            const passed = options.mode === "exact"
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
        }
        catch (err) {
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
    buildReport(results) {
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
exports.Tester = Tester;
//# sourceMappingURL=tester.js.map