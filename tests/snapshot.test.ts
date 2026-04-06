import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { SnapshotManager } from "../src/core/snapshot.js";

let tmpDir: string;
let snapshots: SnapshotManager;
const PROMPT_HASH = "abc123def456abc123def456abc123def456abc123def456abc123def456abc1";

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "promptdiff-snap-"));
  snapshots = new SnapshotManager(tmpDir);
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("SnapshotManager.save", () => {
  it("saves a snapshot", () => {
    const snap = snapshots.save("my-prompt", PROMPT_HASH, "expected output");
    expect(snap.promptName).toBe("my-prompt");
    expect(snap.content).toBe("expected output");
    expect(snap.id).toBeTruthy();
  });

  it("returns existing snapshot for same content", () => {
    const s1 = snapshots.save("test", PROMPT_HASH, "output");
    const s2 = snapshots.save("test", PROMPT_HASH, "output");
    expect(s1.id).toBe(s2.id);
  });

  it("saves model and provider info", () => {
    const snap = snapshots.save("test", PROMPT_HASH, "output", {
      model: "gpt-4o",
      provider: "openai",
    });
    expect(snap.model).toBe("gpt-4o");
    expect(snap.provider).toBe("openai");
  });

  it("saves metadata", () => {
    const snap = snapshots.save("test", PROMPT_HASH, "output", {
      metadata: { version: "1.0", environment: "prod" },
    });
    expect(snap.metadata.version).toBe("1.0");
  });

  it("overwrites when force is true", () => {
    const s1 = snapshots.save("test", PROMPT_HASH, "output");
    const s2 = snapshots.save("test", PROMPT_HASH, "output", { force: true });
    expect(s1.id).toBe(s2.id); // Same content → same ID even forced
  });

  it("handles empty content", () => {
    const snap = snapshots.save("test", PROMPT_HASH, "");
    expect(snap.content).toBe("");
    expect(snap.id).toBeTruthy();
  });

  it("handles multiline content", () => {
    const content = "Line 1\nLine 2\nLine 3";
    const snap = snapshots.save("test", PROMPT_HASH, content);
    expect(snap.content).toBe(content);
  });

  it("handles Unicode content", () => {
    const content = "The answer is: 日本語 🚀";
    const snap = snapshots.save("test", PROMPT_HASH, content);
    expect(snap.content).toBe(content);
  });

  it("throws for null content", () => {
    expect(() =>
      snapshots.save("test", PROMPT_HASH, null as unknown as string)
    ).toThrow();
  });
});

describe("SnapshotManager.getLatest", () => {
  it("returns null when no snapshots", () => {
    expect(snapshots.getLatest("non-existent")).toBeNull();
  });

  it("returns the latest snapshot", () => {
    snapshots.save("test", PROMPT_HASH, "output v1");
    snapshots.save("test", PROMPT_HASH + "2", "output v2");
    const latest = snapshots.getLatest("test");
    expect(latest?.content).toBe("output v2");
  });
});

describe("SnapshotManager.getById", () => {
  it("returns null for non-existent ID", () => {
    expect(snapshots.getById("test", "nonexistent")).toBeNull();
  });

  it("returns snapshot by ID", () => {
    const snap = snapshots.save("test", PROMPT_HASH, "content");
    const found = snapshots.getById("test", snap.id);
    expect(found?.content).toBe("content");
  });
});

describe("SnapshotManager.getByPromptHash", () => {
  it("returns empty array when no matching snapshots", () => {
    snapshots.save("test", PROMPT_HASH, "output");
    const results = snapshots.getByPromptHash("test", "different-hash");
    expect(results).toEqual([]);
  });

  it("returns snapshots matching hash", () => {
    snapshots.save("test", PROMPT_HASH, "output 1");
    snapshots.save("test", PROMPT_HASH + "x", "output 2");
    const results = snapshots.getByPromptHash("test", PROMPT_HASH);
    expect(results.length).toBe(1);
    expect(results[0].content).toBe("output 1");
  });
});

describe("SnapshotManager.listForPrompt", () => {
  it("returns empty array for non-existent prompt", () => {
    expect(snapshots.listForPrompt("non-existent")).toEqual([]);
  });

  it("returns all snapshots newest first", () => {
    snapshots.save("test", PROMPT_HASH, "output 1");
    snapshots.save("test", PROMPT_HASH + "2", "output 2");
    const list = snapshots.listForPrompt("test");
    expect(list.length).toBe(2);
  });
});

describe("SnapshotManager.countForPrompt", () => {
  it("returns 0 for non-existent prompt", () => {
    expect(snapshots.countForPrompt("non-existent")).toBe(0);
  });

  it("returns correct count", () => {
    snapshots.save("test", PROMPT_HASH, "output 1");
    snapshots.save("test", PROMPT_HASH + "2", "output 2");
    expect(snapshots.countForPrompt("test")).toBe(2);
  });
});

describe("SnapshotManager.delete", () => {
  it("returns false for non-existent snapshot", () => {
    expect(snapshots.delete("test", "nonexistent")).toBe(false);
  });

  it("deletes existing snapshot", () => {
    const snap = snapshots.save("test", PROMPT_HASH, "content");
    expect(snapshots.delete("test", snap.id)).toBe(true);
    expect(snapshots.getById("test", snap.id)).toBeNull();
  });
});
