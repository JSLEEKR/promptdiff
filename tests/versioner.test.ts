import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Versioner, validateName, hashContent, sanitizeName } from "../src/core/versioner.js";

let tmpDir: string;
let versioner: Versioner;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "promptdiff-test-"));
  versioner = new Versioner(tmpDir);
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Versioner.save", () => {
  it("saves a new prompt version", () => {
    const v = versioner.save("my-prompt", "Hello, world!");
    expect(v.name).toBe("my-prompt");
    expect(v.content).toBe("Hello, world!");
    expect(v.hash).toBeTruthy();
    expect(v.createdAt).toBeTruthy();
  });

  it("returns same version if content unchanged", () => {
    const v1 = versioner.save("test", "same content");
    const v2 = versioner.save("test", "same content");
    expect(v1.hash).toBe(v2.hash);
  });

  it("creates new version if content changed", () => {
    const v1 = versioner.save("test", "content v1");
    const v2 = versioner.save("test", "content v2");
    expect(v1.hash).not.toBe(v2.hash);
  });

  it("saves tags with version", () => {
    const v = versioner.save("test", "content", { tags: ["production", "v2"] });
    expect(v.tags).toContain("production");
    expect(v.tags).toContain("v2");
  });

  it("saves metadata with version", () => {
    const v = versioner.save("test", "content", {
      metadata: { author: "alice", project: "chatbot" },
    });
    expect(v.metadata.author).toBe("alice");
  });

  it("handles Unicode content", () => {
    const content = "你好，世界！This is a 混合 prompt with émojis 🎉";
    const v = versioner.save("unicode-prompt", content);
    expect(v.content).toBe(content);
  });

  it("handles empty content", () => {
    const v = versioner.save("empty-prompt", "");
    expect(v.content).toBe("");
    expect(v.hash).toBeTruthy();
  });

  it("handles multiline prompts", () => {
    const content = "Line 1\nLine 2\nLine 3\n";
    const v = versioner.save("multiline", content);
    expect(v.content).toBe(content);
  });
});

describe("Versioner.getLatest", () => {
  it("returns null for non-existent prompt", () => {
    expect(versioner.getLatest("non-existent")).toBeNull();
  });

  it("returns the latest version", () => {
    versioner.save("test", "v1");
    versioner.save("test", "v2");
    const latest = versioner.getLatest("test");
    expect(latest?.content).toBe("v2");
  });

  it("updates latest pointer on each save", () => {
    versioner.save("test", "v1");
    const v2 = versioner.save("test", "v2");
    const latest = versioner.getLatest("test");
    expect(latest?.hash).toBe(v2.hash);
  });
});

describe("Versioner.getByHash", () => {
  it("finds version by full hash", () => {
    const v = versioner.save("test", "content");
    const found = versioner.getByHash("test", v.hash);
    expect(found).not.toBeNull();
    expect(found?.content).toBe("content");
  });

  it("finds version by hash prefix", () => {
    const v = versioner.save("test", "content");
    const found = versioner.getByHash("test", v.hash.slice(0, 12));
    expect(found).not.toBeNull();
  });

  it("returns null for non-existent hash", () => {
    versioner.save("test", "content");
    expect(versioner.getByHash("test", "deadbeef")).toBeNull();
  });
});

describe("Versioner.listVersions", () => {
  it("returns empty array for non-existent prompt", () => {
    expect(versioner.listVersions("non-existent")).toEqual([]);
  });

  it("returns all versions sorted newest first", () => {
    versioner.save("test", "v1");
    versioner.save("test", "v2");
    versioner.save("test", "v3");
    const versions = versioner.listVersions("test");
    expect(versions.length).toBe(3);
    // Newest first
    expect(versions[0].content).toBe("v3");
  });
});

describe("Versioner.listAll", () => {
  it("returns empty array when no prompts", () => {
    const entries = versioner.listAll(() => 0);
    expect(entries).toEqual([]);
  });

  it("lists all tracked prompts", () => {
    versioner.save("prompt-a", "content a");
    versioner.save("prompt-b", "content b");
    const entries = versioner.listAll(() => 0);
    expect(entries.length).toBe(2);
    const names = entries.map((e) => e.name);
    expect(names).toContain("prompt-a");
    expect(names).toContain("prompt-b");
  });

  it("calls snapshotCount for each prompt", () => {
    versioner.save("prompt-a", "content a");
    const entries = versioner.listAll(() => 5);
    expect(entries[0].snapshots).toBe(5);
  });

  it("preserves original name casing and spaces in list entries", () => {
    // Bug guard: listAll() must return the original prompt name (e.g. 'My System Prompt'),
    // not the sanitized directory name ('my-system-prompt').
    versioner.save("My System Prompt", "content");
    const entries = versioner.listAll(() => 0);
    expect(entries.length).toBe(1);
    expect(entries[0].name).toBe("My System Prompt");
  });
});

describe("Versioner.exists", () => {
  it("returns false for non-existent prompt", () => {
    expect(versioner.exists("non-existent")).toBe(false);
  });

  it("returns true after saving", () => {
    versioner.save("exists-test", "content");
    expect(versioner.exists("exists-test")).toBe(true);
  });

  it("works correctly with prompt names containing spaces", () => {
    versioner.save("My Prompt Name", "content");
    // exists() must not double-sanitize (would produce wrong path)
    expect(versioner.exists("My Prompt Name")).toBe(true);
    expect(versioner.exists("my-prompt-name")).toBe(true);
  });
});

describe("hashContent", () => {
  it("returns consistent hash for same content", () => {
    expect(hashContent("hello")).toBe(hashContent("hello"));
  });

  it("returns different hashes for different content", () => {
    expect(hashContent("hello")).not.toBe(hashContent("world"));
  });

  it("returns 64-character hex string (SHA-256)", () => {
    const hash = hashContent("test");
    expect(hash).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(hash)).toBe(true);
  });

  it("handles empty string", () => {
    const hash = hashContent("");
    expect(hash).toHaveLength(64);
  });

  it("handles Unicode content", () => {
    const hash = hashContent("안녕하세요 🎉");
    expect(hash).toHaveLength(64);
  });
});

describe("validateName", () => {
  it("accepts valid names", () => {
    expect(() => validateName("my-prompt")).not.toThrow();
    expect(() => validateName("prompt_v2")).not.toThrow();
    expect(() => validateName("System Prompt")).not.toThrow();
    expect(() => validateName("a")).not.toThrow();
  });

  it("rejects empty names", () => {
    expect(() => validateName("")).toThrow(/empty/i);
    expect(() => validateName("   ")).toThrow(/empty/i);
  });

  it("rejects names that are too long", () => {
    expect(() => validateName("a".repeat(129))).toThrow(/too long/i);
  });

  it("rejects names with path separators", () => {
    expect(() => validateName("path/traversal")).toThrow(/invalid/i);
    expect(() => validateName("path\\traversal")).toThrow(/invalid/i);
  });

  it("rejects names starting with .", () => {
    expect(() => validateName(".hidden")).toThrow(/cannot start/i);
  });

  it("rejects names starting with -", () => {
    expect(() => validateName("-bad")).toThrow(/cannot start/i);
  });

  it("rejects names with null bytes", () => {
    expect(() => validateName("bad\x00name")).toThrow(/invalid/i);
  });
});

describe("sanitizeName", () => {
  it("lowercases names", () => {
    expect(sanitizeName("MyPrompt")).toBe("myprompt");
  });

  it("replaces spaces with hyphens", () => {
    expect(sanitizeName("my prompt name")).toBe("my-prompt-name");
  });

  it("handles multiple spaces", () => {
    // Multiple spaces collapse to a single hyphen per run
    const result = sanitizeName("a  b  c");
    expect(result).toContain("a");
    expect(result).toContain("b");
    expect(result).toContain("c");
    expect(result).not.toContain(" ");
  });
});
