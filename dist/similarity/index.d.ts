import { SimilarityResult, TestMode } from "../types.js";
import { JsonValue } from "../config.js";
export { computeLevenshtein } from "./levenshtein.js";
export { computeJaccard, jaccardSimilarity, tokenize, ngramJaccard } from "./jaccard.js";
export { computeCosine, cosineSimilarity, buildTFVector, cosineSimilarityMultiple } from "./cosine.js";
export { computeStructural, validateAgainstSchema } from "./structural.js";
export { levenshteinDistance, levenshteinSimilarity } from "./levenshtein.js";
/**
 * Compute similarity using the specified mode
 */
export declare function computeSimilarity(expected: string, actual: string, mode: TestMode, schema?: JsonValue): SimilarityResult;
//# sourceMappingURL=index.d.ts.map