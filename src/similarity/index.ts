import { SimilarityResult, TestMode } from "../types.js";
import { JsonValue } from "../config.js";
import { computeLevenshtein } from "./levenshtein.js";
import { computeJaccard } from "./jaccard.js";
import { computeCosine } from "./cosine.js";
import { computeStructural } from "./structural.js";

export { computeLevenshtein } from "./levenshtein.js";
export { computeJaccard, jaccardSimilarity, tokenize, ngramJaccard } from "./jaccard.js";
export { computeCosine, cosineSimilarity, buildTFVector, cosineSimilarityMultiple } from "./cosine.js";
export { computeStructural, validateAgainstSchema } from "./structural.js";
export { levenshteinDistance, levenshteinSimilarity } from "./levenshtein.js";

/**
 * Compute similarity using the specified mode
 */
export function computeSimilarity(
  expected: string,
  actual: string,
  mode: TestMode,
  schema?: JsonValue
): SimilarityResult {
  switch (mode) {
    case "exact":
      return {
        score: expected === actual ? 1.0 : 0.0,
        algorithm: "exact",
        details: {
          match: expected === actual ? "true" : "false",
          expectedLength: expected.length,
          actualLength: actual.length,
        },
      };

    case "levenshtein":
      return computeLevenshtein(expected, actual);

    case "jaccard":
      return computeJaccard(expected, actual);

    case "cosine":
      return computeCosine(expected, actual);

    case "structural":
      if (!schema) {
        return {
          score: 0.0,
          algorithm: "structural",
          details: { error: "No schema provided for structural mode" },
        };
      }
      return computeStructural(actual, schema);

    default: {
      const _exhaustive: never = mode;
      throw new Error(`Unknown similarity mode: ${String(_exhaustive)}`);
    }
  }
}
