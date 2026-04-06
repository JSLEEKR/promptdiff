import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  loadConfig,
  writeDefaultConfig,
  getStorageDir,
} from "../src/config.js";

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "promptdiff-config-"));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("loadConfig", () => {
  it("returns default config when no config file exists", () => {
    const config = loadConfig(tmpDir);
    expect(config.storageDir).toBe(".promptdiff");
    expect(config.defaultMode).toBe("cosine");
    expect(config.defaultThreshold).toBe(0.85);
    expect(config.reportFormat).toBe("text");
  });

  it("loads config from .promptdiff.yaml", () => {
    const configContent = `
storageDir: .my-prompts
defaultMode: levenshtein
defaultThreshold: 0.9
reportFormat: json
`;
    fs.writeFileSync(path.join(tmpDir, ".promptdiff.yaml"), configContent, "utf-8");
    const config = loadConfig(tmpDir);
    expect(config.storageDir).toBe(".my-prompts");
    expect(config.defaultMode).toBe("levenshtein");
    expect(config.defaultThreshold).toBe(0.9);
    expect(config.reportFormat).toBe("json");
  });

  it("merges partial config with defaults", () => {
    const configContent = `
defaultMode: jaccard
`;
    fs.writeFileSync(path.join(tmpDir, ".promptdiff.yaml"), configContent, "utf-8");
    const config = loadConfig(tmpDir);
    expect(config.defaultMode).toBe("jaccard");
    expect(config.defaultThreshold).toBe(0.85); // default
    expect(config.storageDir).toBe(".promptdiff"); // default
  });

  it("throws for invalid YAML", () => {
    fs.writeFileSync(
      path.join(tmpDir, ".promptdiff.yaml"),
      "this: is: invalid: yaml: [unclosed",
      "utf-8"
    );
    expect(() => loadConfig(tmpDir)).toThrow(/Failed to parse/);
  });

  it("walks up directories to find config", () => {
    // Put config in parent, look from child
    const configContent = `defaultMode: jaccard\n`;
    fs.writeFileSync(path.join(tmpDir, ".promptdiff.yaml"), configContent, "utf-8");
    const subDir = path.join(tmpDir, "subdir");
    fs.mkdirSync(subDir, { recursive: true });

    const config = loadConfig(subDir);
    expect(config.defaultMode).toBe("jaccard");
  });
});

describe("writeDefaultConfig", () => {
  it("creates .promptdiff.yaml with valid content", () => {
    writeDefaultConfig(tmpDir);
    const configPath = path.join(tmpDir, ".promptdiff.yaml");
    expect(fs.existsSync(configPath)).toBe(true);

    const content = fs.readFileSync(configPath, "utf-8");
    expect(content).toContain("storageDir");
    expect(content).toContain("defaultMode");
    expect(content).toContain("defaultThreshold");
  });

  it("created config is loadable", () => {
    writeDefaultConfig(tmpDir);
    const config = loadConfig(tmpDir);
    expect(config.storageDir).toBe(".promptdiff");
    expect(config.defaultMode).toBe("cosine");
  });
});

describe("getStorageDir", () => {
  it("resolves relative storageDir against baseDir", () => {
    const config = loadConfig(tmpDir);
    const storageDir = getStorageDir(config, tmpDir);
    expect(path.isAbsolute(storageDir)).toBe(true);
    expect(storageDir).toBe(path.resolve(tmpDir, ".promptdiff"));
  });

  it("returns absolute path as-is", () => {
    const absPath = path.join(tmpDir, "custom-storage");
    const config = { ...loadConfig(tmpDir), storageDir: absPath };
    const result = getStorageDir(config, tmpDir);
    expect(result).toBe(absPath);
  });
});
