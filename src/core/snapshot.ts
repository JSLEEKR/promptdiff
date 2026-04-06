import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { Snapshot, SnapshotOptions } from "../types.js";
import { validateName, sanitizeName } from "./versioner.js";

const SNAPSHOTS_DIR = "snapshots";

/**
 * Manages golden output snapshots tied to prompt versions.
 * Stored in <storageDir>/snapshots/<promptName>/<id>.json
 */
export class SnapshotManager {
  private snapshotsDir: string;

  constructor(storageDir: string) {
    this.snapshotsDir = path.join(storageDir, SNAPSHOTS_DIR);
  }

  /**
   * Save a new snapshot (golden output) for a prompt version
   */
  save(
    promptName: string,
    promptHash: string,
    content: string,
    options: SnapshotOptions = {}
  ): Snapshot {
    validateName(promptName);

    if (content === null || content === undefined) {
      throw new Error("Snapshot content cannot be null or undefined");
    }

    const id = generateSnapshotId(promptHash, content);

    // Check existing if not forcing
    if (!options.force) {
      const existing = this.getById(promptName, id);
      if (existing) {
        return existing;
      }
    }

    const snapshot: Snapshot = {
      id,
      promptName,
      promptHash,
      content,
      model: options.model,
      provider: options.provider,
      capturedAt: new Date().toISOString(),
      metadata: options.metadata ?? {},
    };

    const snapDir = this.promptSnapshotsDir(promptName);
    fs.mkdirSync(snapDir, { recursive: true });

    const snapPath = path.join(snapDir, `${id}.json`);
    fs.writeFileSync(snapPath, JSON.stringify(snapshot, null, 2), "utf-8");

    // Update "latest" pointer for this prompt
    const latestPath = path.join(snapDir, "latest");
    fs.writeFileSync(latestPath, id, "utf-8");

    return snapshot;
  }

  /**
   * Get the latest snapshot for a prompt
   */
  getLatest(promptName: string): Snapshot | null {
    validateName(promptName);
    const snapDir = this.promptSnapshotsDir(promptName);
    const latestPath = path.join(snapDir, "latest");
    if (!fs.existsSync(latestPath)) {
      return null;
    }
    const id = fs.readFileSync(latestPath, "utf-8").trim();
    return this.getById(promptName, id);
  }

  /**
   * Get snapshot by ID
   */
  getById(promptName: string, id: string): Snapshot | null {
    validateName(promptName);
    const snapPath = path.join(this.promptSnapshotsDir(promptName), `${id}.json`);
    if (!fs.existsSync(snapPath)) {
      return null;
    }
    return JSON.parse(fs.readFileSync(snapPath, "utf-8")) as Snapshot;
  }

  /**
   * Get all snapshots for a prompt linked to a specific prompt hash
   */
  getByPromptHash(promptName: string, promptHash: string): Snapshot[] {
    validateName(promptName);
    return this.listForPrompt(promptName).filter(
      (s) => s.promptHash === promptHash
    );
  }

  /**
   * List all snapshots for a prompt (newest first)
   */
  listForPrompt(promptName: string): Snapshot[] {
    validateName(promptName);
    const snapDir = this.promptSnapshotsDir(promptName);
    if (!fs.existsSync(snapDir)) {
      return [];
    }
    const files = fs
      .readdirSync(snapDir)
      .filter((f) => f.endsWith(".json") && f !== "latest.json");
    const snapshots = files.map((f) => {
      return JSON.parse(
        fs.readFileSync(path.join(snapDir, f), "utf-8")
      ) as Snapshot;
    });
    snapshots.sort(
      (a, b) =>
        new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
    );
    return snapshots;
  }

  /**
   * Count snapshots for a prompt (for listing)
   */
  countForPrompt(promptName: string): number {
    validateName(promptName);
    const snapDir = this.promptSnapshotsDir(promptName);
    if (!fs.existsSync(snapDir)) {
      return 0;
    }
    return fs
      .readdirSync(snapDir)
      .filter((f) => f.endsWith(".json") && f !== "latest.json").length;
  }

  /**
   * Delete a snapshot by ID
   */
  delete(promptName: string, id: string): boolean {
    validateName(promptName);
    const snapPath = path.join(this.promptSnapshotsDir(promptName), `${id}.json`);
    if (!fs.existsSync(snapPath)) {
      return false;
    }
    fs.unlinkSync(snapPath);
    return true;
  }

  private promptSnapshotsDir(promptName: string): string {
    return path.join(this.snapshotsDir, sanitizeName(promptName));
  }
}

/**
 * Generate deterministic snapshot ID from prompt hash + content
 */
function generateSnapshotId(promptHash: string, content: string): string {
  const combined = `${promptHash}:${content}`;
  return crypto.createHash("sha256").update(combined, "utf-8").digest("hex").slice(0, 16);
}
