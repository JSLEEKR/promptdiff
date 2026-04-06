import { JsonValue } from "./config.js";
/**
 * A tracked prompt with versioning metadata
 */
export interface PromptVersion {
    id: string;
    name: string;
    content: string;
    hash: string;
    createdAt: string;
    tags: string[];
    metadata: Record<string, string>;
}
/**
 * A golden snapshot: expected output for a given prompt version
 */
export interface Snapshot {
    id: string;
    promptName: string;
    promptHash: string;
    content: string;
    model?: string;
    provider?: string;
    capturedAt: string;
    metadata: Record<string, string>;
}
/**
 * Result of diffing two prompt versions
 */
export interface DiffResult {
    v1: PromptVersion;
    v2: PromptVersion;
    added: string[];
    removed: string[];
    unchanged: string[];
    changeRatio: number;
    summary: string;
}
/**
 * A single test case: prompt version + snapshot to test against
 */
export interface TestCase {
    name: string;
    promptName: string;
    promptVersion?: string;
    snapshotId?: string;
    mode: TestMode;
    threshold?: number;
    schema?: JsonValue;
}
export type TestMode = "exact" | "levenshtein" | "jaccard" | "cosine" | "structural";
/**
 * Result of running a single test case
 */
export interface TestResult {
    name: string;
    promptName: string;
    mode: TestMode;
    passed: boolean;
    score: number;
    threshold: number;
    expected: string;
    actual: string;
    diff?: DiffResult;
    error?: string;
    durationMs: number;
}
/**
 * Full test run report
 */
export interface TestReport {
    runId: string;
    timestamp: string;
    totalTests: number;
    passed: number;
    failed: number;
    skipped: number;
    durationMs: number;
    results: TestResult[];
    exitCode: number;
}
/**
 * List entry for prompts
 */
export interface PromptListEntry {
    name: string;
    versions: number;
    latestHash: string;
    latestDate: string;
    snapshots: number;
}
/**
 * Similarity computation result
 */
export interface SimilarityResult {
    score: number;
    algorithm: string;
    details?: Record<string, number | string>;
}
/**
 * Options for snapshot capture
 */
export interface SnapshotOptions {
    model?: string;
    provider?: string;
    metadata?: Record<string, string>;
    force?: boolean;
}
/**
 * Options for regression test
 */
export interface TestOptions {
    output: string;
    promptName: string;
    snapshotId?: string;
    mode: TestMode;
    threshold?: number;
    schema?: JsonValue;
}
//# sourceMappingURL=types.d.ts.map