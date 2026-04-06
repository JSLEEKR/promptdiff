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
export function validateAgainstSchema(
  content: string,
  schema: JsonValue
): SchemaValidationResult {
  // Parse the content as JSON
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(content) as JsonValue;
  } catch {
    return {
      valid: false,
      score: 0.0,
      errors: [`Content is not valid JSON: ${content.slice(0, 100)}`],
    };
  }

  const errors: string[] = [];
  validateValue(parsed, schema as SchemaObject, "", errors);

  const score = errors.length === 0 ? 1.0 : Math.max(0, 1.0 - errors.length * 0.25);

  return {
    valid: errors.length === 0,
    score: Math.max(0, Math.min(1, score)),
    errors,
  };
}

type SchemaObject = {
  type?: string | string[];
  required?: string[];
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  enum?: JsonValue[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  additionalProperties?: boolean | SchemaObject;
  pattern?: string;
  const?: JsonValue;
  anyOf?: SchemaObject[];
  // Note: oneOf, allOf, not are not yet implemented
};

function validateValue(
  value: JsonValue,
  schema: SchemaObject,
  path: string,
  errors: string[]
): void {
  // const check
  if (schema.const !== undefined) {
    if (JSON.stringify(value) !== JSON.stringify(schema.const)) {
      errors.push(`${path || "root"}: expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
    }
    return;
  }

  // enum check
  if (schema.enum !== undefined) {
    const found = schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value));
    if (!found) {
      errors.push(`${path || "root"}: value not in enum ${JSON.stringify(schema.enum)}`);
    }
    return;
  }

  // type check
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => checkType(value, t))) {
      errors.push(`${path || "root"}: expected type ${types.join(" | ")}, got ${getType(value)}`);
      return; // Can't validate further if type mismatch
    }
  }

  // anyOf
  if (schema.anyOf) {
    const anyPassed = schema.anyOf.some((s) => {
      const subErrors: string[] = [];
      validateValue(value, s, path, subErrors);
      return subErrors.length === 0;
    });
    if (!anyPassed) {
      errors.push(`${path || "root"}: does not match any of the anyOf schemas`);
    }
    return;
  }

  // String validations
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(`${path || "root"}: string length ${value.length} < minLength ${schema.minLength}`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push(`${path || "root"}: string length ${value.length} > maxLength ${schema.maxLength}`);
    }
    if (schema.pattern !== undefined) {
      try {
        // Guard against ReDoS: reject patterns with known catastrophic-backtracking constructs
        // such as nested quantifiers (a+)+, (a*)*. This is a conservative heuristic.
        if (isCatastrophicPattern(schema.pattern)) {
          errors.push(`${path || "root"}: pattern /${schema.pattern}/ rejected (potential ReDoS)`);
        } else {
          const re = new RegExp(schema.pattern);
          if (!re.test(value)) {
            errors.push(`${path || "root"}: string does not match pattern /${schema.pattern}/`);
          }
        }
      } catch {
        errors.push(`${path || "root"}: invalid pattern /${schema.pattern}/`);
      }
    }
  }

  // Number validations
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(`${path || "root"}: ${value} < minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(`${path || "root"}: ${value} > maximum ${schema.maximum}`);
    }
  }

  // Object validations
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, JsonValue>;

    // required
    if (schema.required) {
      for (const req of schema.required) {
        if (!(req in obj)) {
          errors.push(`${path || "root"}: missing required property "${req}"`);
        }
      }
    }

    // properties
    if (schema.properties) {
      for (const [key, subSchema] of Object.entries(schema.properties)) {
        if (key in obj) {
          validateValue(obj[key], subSchema, `${path}.${key}`, errors);
        }
      }
    }

    // additionalProperties
    if (schema.additionalProperties === false && schema.properties) {
      const allowed = new Set(Object.keys(schema.properties));
      for (const key of Object.keys(obj)) {
        if (!allowed.has(key)) {
          errors.push(`${path || "root"}: additional property "${key}" not allowed`);
        }
      }
    }
  }

  // Array validations
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(`${path || "root"}: array length ${value.length} < minItems ${schema.minItems}`);
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push(`${path || "root"}: array length ${value.length} > maxItems ${schema.maxItems}`);
    }
    if (schema.items !== undefined) {
      value.forEach((item, idx) => {
        validateValue(item as JsonValue, schema.items!, `${path}[${idx}]`, errors);
      });
    }
  }
}

/**
 * Heuristic check for patterns that may cause catastrophic backtracking (ReDoS).
 * Rejects patterns with nested quantifiers like (a+)+, (a*)*, (a+)*, etc.
 * This is conservative: some safe patterns may be rejected, but DoS is prevented.
 */
function isCatastrophicPattern(pattern: string): boolean {
  // Detect nested quantifiers: any group followed by a quantifier that contains a quantifier
  // e.g. (a+)+, (a*)*, (.+)+, ([a-z]+)+
  return /\([^)]*[+*][^)]*\)[+*?{]/.test(pattern) ||
         /\([^)]*\)[+*]\+/.test(pattern);
}

function checkType(value: JsonValue, type: string): boolean {
  switch (type) {
    case "string": return typeof value === "string";
    case "number": return typeof value === "number";
    case "integer": return typeof value === "number" && Number.isInteger(value);
    case "boolean": return typeof value === "boolean";
    case "null": return value === null;
    case "array": return Array.isArray(value);
    case "object": return typeof value === "object" && value !== null && !Array.isArray(value);
    default: return false;
  }
}

function getType(value: JsonValue): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

/**
 * Compute structural similarity result
 */
export function computeStructural(content: string, schema: JsonValue): SimilarityResult {
  const result = validateAgainstSchema(content, schema);

  return {
    score: result.score,
    algorithm: "structural",
    details: {
      valid: result.valid ? "true" : "false",
      errorCount: result.errors.length,
      errors: result.errors.slice(0, 3).join("; "),
    },
  };
}
