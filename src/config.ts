import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import { TestMode } from "./types.js";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface PromptDiffConfig {
  /** Directory to store promptdiff data (default: .promptdiff) */
  storageDir: string;

  /** Default similarity mode for regression tests */
  defaultMode: TestMode;

  /** Default similarity threshold (0-1) */
  defaultThreshold: number;

  /** Provider configuration */
  provider?: {
    name: string;
    model?: string;
  };

  /** Test suites */
  suites?: TestSuiteConfig[];

  /** Report format */
  reportFormat: "json" | "text" | "markdown";
}

export interface TestSuiteConfig {
  name: string;
  prompts: string[];
  mode?: TestMode;
  threshold?: number;
}

const DEFAULT_CONFIG: PromptDiffConfig = {
  storageDir: ".promptdiff",
  defaultMode: "cosine",
  defaultThreshold: 0.85,
  reportFormat: "text",
};

/**
 * Load config from .promptdiff.yaml in current directory or any parent
 */
export function loadConfig(startDir?: string): PromptDiffConfig {
  const dir = startDir ?? process.cwd();
  const configPath = findConfigFile(dir);

  if (!configPath) {
    return { ...DEFAULT_CONFIG };
  }

  try {
    const raw = fs.readFileSync(configPath, "utf-8");
    const parsed = yaml.load(raw) as Partial<PromptDiffConfig>;

    return {
      ...DEFAULT_CONFIG,
      ...parsed,
    };
  } catch (err) {
    throw new Error(
      `Failed to parse config at ${configPath}: ${String(err)}`
    );
  }
}

/**
 * Find .promptdiff.yaml by walking up from startDir
 */
function findConfigFile(startDir: string): string | null {
  let current = path.resolve(startDir);
  const root = path.parse(current).root;

  while (true) {
    const candidate = path.join(current, ".promptdiff.yaml");
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    if (current === root) {
      break;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return null;
}

/**
 * Write default config file to given directory
 */
export function writeDefaultConfig(dir: string): void {
  const configPath = path.join(dir, ".promptdiff.yaml");
  const content = `# promptdiff configuration
# https://github.com/JSLEEKR/promptdiff

# Directory to store promptdiff data
storageDir: .promptdiff

# Default similarity mode: exact | levenshtein | jaccard | cosine | structural
defaultMode: cosine

# Default similarity threshold (0-1), used when mode != exact
defaultThreshold: 0.85

# Report format: json | text | markdown
reportFormat: text

# Provider information (optional, stored in snapshots for reference)
# provider:
#   name: openai
#   model: gpt-4o

# Test suites (optional)
# suites:
#   - name: core-prompts
#     prompts:
#       - my-system-prompt
#       - user-greeting
#     mode: cosine
#     threshold: 0.90
`;
  fs.writeFileSync(configPath, content, "utf-8");
}

/**
 * Get storage directory (resolved to absolute path)
 */
export function getStorageDir(config: PromptDiffConfig, baseDir?: string): string {
  const base = baseDir ?? process.cwd();
  if (path.isAbsolute(config.storageDir)) {
    return config.storageDir;
  }
  return path.resolve(base, config.storageDir);
}
