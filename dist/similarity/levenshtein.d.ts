import { SimilarityResult } from "../types.js";
/**
 * Levenshtein distance and normalized similarity.
 *
 * Normalized similarity = 1 - (distance / maxLen)
 * Returns 1.0 for identical strings, 0.0 for completely different.
 */
/**
 * Compute Levenshtein edit distance between two strings
 */
export declare function levenshteinDistance(a: string, b: string): number;
/**
 * Compute normalized Levenshtein similarity (0-1)
 */
export declare function levenshteinSimilarity(a: string, b: string): number;
/**
 * Full similarity result with details
 */
export declare function computeLevenshtein(a: string, b: string): SimilarityResult;
//# sourceMappingURL=levenshtein.d.ts.map