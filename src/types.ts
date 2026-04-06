import { JsonValue } from "./config.js";

/**
 * A tracked prompt with versioning metadata
 */
export interface PromptVersion {
  id: string;           // Unique version ID (hash-based)
  name: string;         // Human-readable name
  content: string;      // Prompt text content
  hash: string;         // SHA-256 of content
  createdAt: string;    // ISO 8601 timestamp
  tags: string[];       // User-defined tags
  metadata: Record<string, string>; // Arbitrary metadata
}

/**
 * A golden snapshot: expected output for a given prompt version
 */
export interface Snapshot {
  id: string;                  // Unique snapshot ID
  promptName: string;          // Associated prompt name
  promptHash: string;          // Hash of prompt version this was taken against
  content: string;             // The expected output content
  model?: string;              // Model used to generate (if known)
  provider?: string;           // Provider (openai, anthropic, etc.)
  capturedAt: string;          // ISO 8601
  metadata: Record<string, string>;
}

/**
 * Result of diffing two prompt versions
 */
export interface DiffResult {
  v1: PromptVersion;
  v2: PromptVersion;
  added: string[];      // Lines added
  removed: string[];    // Lines removed
  unchanged: string[];  // Unchanged lines
  changeRatio: number;  // 0-1, how much changed
  summary: string;
}

/**
 * A single test case: prompt version + snapshot to test against
 */
export interface TestCase {
  name: string;
  promptName: string;
  promptVersion?: string;      // specific version hash, or latest
  snapshotId?: string;         // specific snapshot, or latest
  mode: TestMode;
  threshold?: number;          // For similarity modes (0-1)
  schema?: JsonValue;          // For structural mode (JSON schema)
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
  score: number;           // 0-1 similarity score (1 = identical)
  threshold: number;       // What threshold was used
  expected: string;        // Snapshot content
  actual: string;          // Provided output to test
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
  score: number;      // 0-1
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
  force?: boolean;  // Overwrite existing snapshot
}

/**
 * Options for regression test
 */
export interface TestOptions {
  output: string;          // Actual output to test
  promptName: string;
  snapshotId?: string;
  mode: TestMode;
  threshold?: number;
  schema?: JsonValue;
}
