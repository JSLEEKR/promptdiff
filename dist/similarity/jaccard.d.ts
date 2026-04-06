import { SimilarityResult } from "../types.js";
/**
 * Jaccard similarity for text.
 *
 * Computes token-level Jaccard index:
 * J(A, B) = |A ∩ B| / |A ∪ B|
 *
 * Tokens are split on whitespace + punctuation.
 */
/**
 * Tokenize text into a set of normalized tokens
 */
export declare function tokenize(text: string): string[];
/**
 * Tokenize into a set (deduplicated)
 */
export declare function tokenSet(text: string): Set<string>;
/**
 * Compute Jaccard similarity between two texts (0-1)
 */
export declare function jaccardSimilarity(a: string, b: string): number;
/**
 * Full similarity result with details
 */
export declare function computeJaccard(a: string, b: string): SimilarityResult;
/**
 * N-gram based Jaccard similarity
 * Better for detecting small local changes
 */
export declare function ngramJaccard(a: string, b: string, n?: number): number;
//# sourceMappingURL=jaccard.d.ts.map