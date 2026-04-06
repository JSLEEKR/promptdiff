import { SimilarityResult } from "../types.js";
/**
 * Cosine similarity using TF (term frequency) vectors.
 *
 * cos(A, B) = (A · B) / (|A| × |B|)
 *
 * Uses token frequency vectors — no ML dependencies needed.
 */
/**
 * Build term frequency vector from text
 */
export declare function buildTFVector(text: string): Map<string, number>;
/**
 * Compute cosine similarity between two texts (0-1)
 */
export declare function cosineSimilarity(a: string, b: string): number;
/**
 * Full similarity result with details
 */
export declare function computeCosine(a: string, b: string): SimilarityResult;
/**
 * Build TF-IDF-like vectors when a corpus is available
 * (Simplified: uses raw TF without IDF for zero-dependency operation)
 */
export declare function cosineSimilarityMultiple(query: string, candidates: string[]): number[];
//# sourceMappingURL=cosine.d.ts.map