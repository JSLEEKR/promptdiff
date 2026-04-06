import { DiffResult, PromptVersion } from "../types.js";
/**
 * Computes a structural text diff between two prompt versions.
 * Uses Myers-style line-based diff (simplified LCS approach).
 */
export declare class Differ {
    /**
     * Diff two prompt versions
     */
    diff(v1: PromptVersion, v2: PromptVersion): DiffResult;
    /**
     * Format diff as unified diff string
     */
    format(diff: DiffResult, context?: number): string;
}
/**
 * Compute Longest Common Subsequence of two string arrays
 * Uses DP with O(n*m) time/space
 */
export declare function longestCommonSubsequence(a: string[], b: string[]): string[];
//# sourceMappingURL=differ.d.ts.map