import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { PromptVersion, PromptListEntry } from "../types.js";

const PROMPTS_DIR = "prompts";

/**
 * Manages prompt versioning with content hashing.
 * Stores versions in <storageDir>/prompts/<name>/versions/
 */
export class Versioner {
  private promptsDir: string;

  constructor(storageDir: string) {
    this.promptsDir = path.join(storageDir, PROMPTS_DIR);
  }

  /**
   * Save a prompt version. If content unchanged, returns existing version.
   */
  save(
    name: string,
    content: string,
    options: { tags?: string[]; metadata?: Record<string, string> } = {}
  ): PromptVersion {
    validateName(name);
    const hash = hashContent(content);

    // Check if this exact version already exists
    const existing = this.findByHash(name, hash);
    if (existing) {
      return existing;
    }

    const version: PromptVersion = {
      id: hash.slice(0, 12),
      name,
      content,
      hash,
      createdAt: new Date().toISOString(),
      tags: options.tags ?? [],
      metadata: options.metadata ?? {},
    };

    const versionPath = this.versionPath(name, hash);
    fs.mkdirSync(path.dirname(versionPath), { recursive: true });
    fs.writeFileSync(versionPath, JSON.stringify(version, null, 2), "utf-8");

    // Update "latest" pointer
    const latestPath = this.latestPath(name);
    fs.writeFileSync(latestPath, hash, "utf-8");

    return version;
  }

  /**
   * Load the latest version of a prompt
   */
  getLatest(name: string): PromptVersion | null {
    validateName(name);
    const latestPath = this.latestPath(name);
    if (!fs.existsSync(latestPath)) {
      return null;
    }
    const hash = fs.readFileSync(latestPath, "utf-8").trim();
    return this.getByHash(name, hash);
  }

  /**
   * Load a specific version by hash (or hash prefix)
   */
  getByHash(name: string, hash: string): PromptVersion | null {
    validateName(name);
    // Try exact match first
    const exactPath = this.versionPath(name, hash);
    if (fs.existsSync(exactPath)) {
      return JSON.parse(fs.readFileSync(exactPath, "utf-8")) as PromptVersion;
    }

    // Try prefix match
    const versionsDir = path.join(this.promptsDir, sanitizeName(name), "versions");
    if (!fs.existsSync(versionsDir)) {
      return null;
    }
    const files = fs.readdirSync(versionsDir);
    const match = files.find((f) => f.startsWith(hash) && f.endsWith(".json"));
    if (!match) {
      return null;
    }
    const fullPath = path.join(versionsDir, match);
    return JSON.parse(fs.readFileSync(fullPath, "utf-8")) as PromptVersion;
  }

  /**
   * List all versions of a prompt (newest first)
   */
  listVersions(name: string): PromptVersion[] {
    validateName(name);
    const versionsDir = path.join(this.promptsDir, sanitizeName(name), "versions");
    if (!fs.existsSync(versionsDir)) {
      return [];
    }
    const files = fs.readdirSync(versionsDir).filter((f) => f.endsWith(".json"));
    const versions = files.map((f) => {
      const data = fs.readFileSync(path.join(versionsDir, f), "utf-8");
      return JSON.parse(data) as PromptVersion;
    });
    // Sort newest first
    versions.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return versions;
  }

  /**
   * List all tracked prompts
   */
  listAll(snapshotCount: (name: string) => number): PromptListEntry[] {
    if (!fs.existsSync(this.promptsDir)) {
      return [];
    }
    const entries: PromptListEntry[] = [];
    const dirs = fs
      .readdirSync(this.promptsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    for (const dir of dirs) {
      const latestPath = path.join(this.promptsDir, dir, "latest");
      if (!fs.existsSync(latestPath)) {
        continue;
      }
      const latestHash = fs.readFileSync(latestPath, "utf-8").trim();
      const versionsDir = path.join(this.promptsDir, dir, "versions");
      const versionCount = fs.existsSync(versionsDir)
        ? fs.readdirSync(versionsDir).filter((f) => f.endsWith(".json")).length
        : 0;

      // Get the latest version to extract createdAt and original name
      const latestVersionPath = path.join(versionsDir, `${latestHash}.json`);
      let latestDate = "";
      let displayName = dir; // fallback to sanitized dir name
      if (fs.existsSync(latestVersionPath)) {
        const v = JSON.parse(
          fs.readFileSync(latestVersionPath, "utf-8")
        ) as PromptVersion;
        latestDate = v.createdAt;
        // Use the original name from the stored version (preserves original casing/spaces)
        if (v.name) {
          displayName = v.name;
        }
      }

      entries.push({
        name: displayName,
        versions: versionCount,
        latestHash: latestHash.slice(0, 12),
        latestDate,
        snapshots: snapshotCount(dir),
      });
    }

    return entries;
  }

  /**
   * Check if a prompt exists
   */
  exists(name: string): boolean {
    validateName(name);
    const latestPath = this.latestPath(name);
    return fs.existsSync(latestPath);
  }

  private findByHash(name: string, hash: string): PromptVersion | null {
    return this.getByHash(name, hash);
  }

  private versionPath(name: string, hash: string): string {
    return path.join(
      this.promptsDir,
      sanitizeName(name),
      "versions",
      `${hash}.json`
    );
  }

  private latestPath(name: string): string {
    return path.join(this.promptsDir, sanitizeName(name), "latest");
  }
}

/**
 * Compute SHA-256 hash of content
 */
export function hashContent(content: string): string {
  return crypto.createHash("sha256").update(content, "utf-8").digest("hex");
}

/**
 * Validate prompt name (prevent path traversal)
 */
export function validateName(name: string): void {
  if (!name || name.trim().length === 0) {
    throw new Error("Prompt name cannot be empty");
  }
  if (name.length > 128) {
    throw new Error("Prompt name too long (max 128 chars)");
  }
  if (/[/\\<>:"|?*\x00-\x1f]/.test(name)) {
    throw new Error(
      `Prompt name contains invalid characters: ${JSON.stringify(name)}`
    );
  }
  if (name.startsWith(".") || name.startsWith("-")) {
    throw new Error(`Prompt name cannot start with '.' or '-': ${JSON.stringify(name)}`);
  }
  // Prevent path traversal
  const sanitized = sanitizeName(name);
  if (sanitized.includes("..")) {
    throw new Error(`Prompt name cannot contain '..': ${JSON.stringify(name)}`);
  }
}

/**
 * Sanitize name for use as directory name
 */
export function sanitizeName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}
