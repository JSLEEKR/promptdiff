"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
exports.writeDefaultConfig = writeDefaultConfig;
exports.getStorageDir = getStorageDir;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const yaml = __importStar(require("js-yaml"));
const DEFAULT_CONFIG = {
    storageDir: ".promptdiff",
    defaultMode: "cosine",
    defaultThreshold: 0.85,
    reportFormat: "text",
};
/**
 * Load config from .promptdiff.yaml in current directory or any parent
 */
function loadConfig(startDir) {
    const dir = startDir ?? process.cwd();
    const configPath = findConfigFile(dir);
    if (!configPath) {
        return { ...DEFAULT_CONFIG };
    }
    try {
        const raw = fs.readFileSync(configPath, "utf-8");
        const parsed = yaml.load(raw);
        return {
            ...DEFAULT_CONFIG,
            ...parsed,
        };
    }
    catch (err) {
        throw new Error(`Failed to parse config at ${configPath}: ${String(err)}`);
    }
}
/**
 * Find .promptdiff.yaml by walking up from startDir
 */
function findConfigFile(startDir) {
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
function writeDefaultConfig(dir) {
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
function getStorageDir(config, baseDir) {
    const base = baseDir ?? process.cwd();
    if (path.isAbsolute(config.storageDir)) {
        return config.storageDir;
    }
    return path.resolve(base, config.storageDir);
}
//# sourceMappingURL=config.js.map