import { describe, it, expect } from "vitest";
import {
  validateAgainstSchema,
  computeStructural,
} from "../src/similarity/structural.js";

describe("validateAgainstSchema", () => {
  it("validates valid JSON string type", () => {
    const result = validateAgainstSchema('"hello"', { type: "string" });
    expect(result.valid).toBe(true);
    expect(result.score).toBe(1.0);
  });

  it("validates valid JSON number type", () => {
    const result = validateAgainstSchema("42", { type: "number" });
    expect(result.valid).toBe(true);
  });

  it("validates valid JSON boolean", () => {
    const result = validateAgainstSchema("true", { type: "boolean" });
    expect(result.valid).toBe(true);
  });

  it("fails when type mismatches", () => {
    const result = validateAgainstSchema("42", { type: "string" });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("fails for non-JSON content", () => {
    const result = validateAgainstSchema("not json {", { type: "object" });
    expect(result.valid).toBe(false);
    expect(result.score).toBe(0.0);
    expect(result.errors[0]).toContain("not valid JSON");
  });

  it("validates required properties", () => {
    const schema = {
      type: "object",
      required: ["name", "age"],
      properties: {
        name: { type: "string" },
        age: { type: "number" },
      },
    };

    const valid = validateAgainstSchema(
      JSON.stringify({ name: "Alice", age: 30 }),
      schema
    );
    expect(valid.valid).toBe(true);

    const missing = validateAgainstSchema(JSON.stringify({ name: "Alice" }), schema);
    expect(missing.valid).toBe(false);
    expect(missing.errors.some((e) => e.includes("age"))).toBe(true);
  });

  it("validates enum", () => {
    const schema = { enum: ["a", "b", "c"] };

    const valid = validateAgainstSchema('"a"', schema);
    expect(valid.valid).toBe(true);

    const invalid = validateAgainstSchema('"d"', schema);
    expect(invalid.valid).toBe(false);
  });

  it("validates const", () => {
    const schema = { const: "expected-value" };
    const valid = validateAgainstSchema('"expected-value"', schema);
    expect(valid.valid).toBe(true);

    const invalid = validateAgainstSchema('"other"', schema);
    expect(invalid.valid).toBe(false);
  });

  it("validates string minLength and maxLength", () => {
    const schema = { type: "string", minLength: 3, maxLength: 10 };

    expect(validateAgainstSchema('"ab"', schema).valid).toBe(false);
    expect(validateAgainstSchema('"abc"', schema).valid).toBe(true);
    expect(validateAgainstSchema('"hello"', schema).valid).toBe(true);
    expect(validateAgainstSchema('"this is too long string"', schema).valid).toBe(false);
  });

  it("validates number minimum and maximum", () => {
    const schema = { type: "number", minimum: 0, maximum: 100 };

    expect(validateAgainstSchema("-1", schema).valid).toBe(false);
    expect(validateAgainstSchema("0", schema).valid).toBe(true);
    expect(validateAgainstSchema("50", schema).valid).toBe(true);
    expect(validateAgainstSchema("100", schema).valid).toBe(true);
    expect(validateAgainstSchema("101", schema).valid).toBe(false);
  });

  it("validates array type", () => {
    const schema = { type: "array" };
    expect(validateAgainstSchema("[]", schema).valid).toBe(true);
    expect(validateAgainstSchema("[1, 2, 3]", schema).valid).toBe(true);
    expect(validateAgainstSchema("{}", schema).valid).toBe(false);
  });

  it("validates array items", () => {
    const schema = {
      type: "array",
      items: { type: "string" },
    };
    expect(validateAgainstSchema('["a", "b"]', schema).valid).toBe(true);
    expect(validateAgainstSchema('[1, 2]', schema).valid).toBe(false);
  });

  it("validates array minItems and maxItems", () => {
    const schema = { type: "array", minItems: 2, maxItems: 4 };
    expect(validateAgainstSchema("[1]", schema).valid).toBe(false);
    expect(validateAgainstSchema("[1, 2]", schema).valid).toBe(true);
    expect(validateAgainstSchema("[1, 2, 3, 4]", schema).valid).toBe(true);
    expect(validateAgainstSchema("[1, 2, 3, 4, 5]", schema).valid).toBe(false);
  });

  it("validates string pattern", () => {
    const schema = { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
    expect(validateAgainstSchema('"2024-01-15"', schema).valid).toBe(true);
    expect(validateAgainstSchema('"not-a-date"', schema).valid).toBe(false);
  });

  it("rejects catastrophic ReDoS patterns quickly", () => {
    // (a+)+b is a classic catastrophic backtracking pattern
    const schema = { type: "string", pattern: "(a+)+b" };
    const start = Date.now();
    const result = validateAgainstSchema('"' + "a".repeat(30) + '"', schema);
    const elapsed = Date.now() - start;
    // Must complete in under 100ms (not hang for seconds)
    expect(elapsed).toBeLessThan(100);
    // Must report an error (pattern was rejected)
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("ReDoS");
  });

  it("rejects nested quantifier patterns (a*)*", () => {
    const schema = { type: "string", pattern: "(a*)* " };
    const result = validateAgainstSchema('"aaaa"', schema);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("ReDoS");
  });

  it("validates nested objects", () => {
    const schema = {
      type: "object",
      properties: {
        user: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "number" },
            name: { type: "string" },
          },
        },
      },
    };

    const valid = validateAgainstSchema(
      JSON.stringify({ user: { id: 1, name: "Alice" } }),
      schema
    );
    expect(valid.valid).toBe(true);

    const invalid = validateAgainstSchema(
      JSON.stringify({ user: { name: "Alice" } }),
      schema
    );
    expect(invalid.valid).toBe(false);
  });

  it("validates anyOf", () => {
    const schema = {
      anyOf: [{ type: "string" }, { type: "number" }],
    };
    expect(validateAgainstSchema('"hello"', schema).valid).toBe(true);
    expect(validateAgainstSchema("42", schema).valid).toBe(true);
    expect(validateAgainstSchema("true", schema).valid).toBe(false);
  });

  it("validates integer type", () => {
    const schema = { type: "integer" };
    expect(validateAgainstSchema("42", schema).valid).toBe(true);
    expect(validateAgainstSchema("3.14", schema).valid).toBe(false);
  });

  it("validates null type", () => {
    const schema = { type: "null" };
    expect(validateAgainstSchema("null", schema).valid).toBe(true);
    expect(validateAgainstSchema("0", schema).valid).toBe(false);
  });

  it("validates additionalProperties: false", () => {
    const schema = {
      type: "object",
      properties: { name: { type: "string" } },
      additionalProperties: false,
    };
    expect(
      validateAgainstSchema(JSON.stringify({ name: "Alice" }), schema).valid
    ).toBe(true);
    expect(
      validateAgainstSchema(JSON.stringify({ name: "Alice", extra: 1 }), schema).valid
    ).toBe(false);
  });

  it("handles deeply nested validation errors", () => {
    const schema = {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: { type: "string" },
        },
      },
    };

    const result = validateAgainstSchema(
      JSON.stringify({ items: [1, 2, 3] }),
      schema
    );
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("computeStructural", () => {
  it("returns score 1.0 for valid content", () => {
    const result = computeStructural('"hello"', { type: "string" });
    expect(result.score).toBe(1.0);
    expect(result.algorithm).toBe("structural");
  });

  it("returns score 0.0 for non-JSON content", () => {
    const result = computeStructural("not json", { type: "object" });
    expect(result.score).toBe(0.0);
  });

  it("returns partial score for partial match", () => {
    const schema = {
      type: "object",
      required: ["a", "b", "c", "d"],
    };
    // Missing 3 of 4 required fields
    const result = computeStructural(JSON.stringify({ a: 1 }), schema);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThan(1.0);
  });

  it("includes error count in details", () => {
    const result = computeStructural("42", { type: "string" });
    expect(result.details!.errorCount).toBeGreaterThan(0);
  });
});
