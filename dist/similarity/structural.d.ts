import { SimilarityResult } from "../types.js";
import { JsonValue } from "../config.js";
/**
 * Structural match mode: validates output against a JSON schema.
 *
 * Supports a subset of JSON Schema (draft-07 style) without external deps:
 * - type, required, properties, items, enum, minimum, maximum, minLength, maxLength
 * - additionalProperties, pattern, const
 *
 * Returns score = 1.0 if all required properties match, 0.0 if parse fails,
 * or a partial score based on matched vs total required properties.
 */
export interface SchemaValidationResult {
    valid: boolean;
    score: number;
    errors: string[];
}
/**
 * Validate a JSON string against a JSON Schema
 */
export declare function validateAgainstSchema(content: string, schema: JsonValue): SchemaValidationResult;
/**
 * Compute structural similarity result
 */
export declare function computeStructural(content: string, schema: JsonValue): SimilarityResult;
//# sourceMappingURL=structural.d.ts.map