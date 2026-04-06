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
exports.SnapshotManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
const versioner_js_1 = require("./versioner.js");
const SNAPSHOTS_DIR = "snapshots";
/**
 * Manages golden output snapshots tied to prompt versions.
 * Stored in <storageDir>/snapshots/<promptName>/<id>.json
 */
class SnapshotManager {
    constructor(storageDir) {
        this.snapshotsDir = path.join(storageDir, SNAPSHOTS_DIR);
    }
    /**
     * Save a new snapshot (golden output) for a prompt version
     */
    save(promptName, promptHash, content, options = {}) {
        (0, versioner_js_1.validateName)(promptName);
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
        const snapshot = {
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
    getLatest(promptName) {
        (0, versioner_js_1.validateName)(promptName);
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
    getById(promptName, id) {
        (0, versioner_js_1.validateName)(promptName);
        const snapPath = path.join(this.promptSnapshotsDir(promptName), `${id}.json`);
        if (!fs.existsSync(snapPath)) {
            return null;
        }
        return JSON.parse(fs.readFileSync(snapPath, "utf-8"));
    }
    /**
     * Get all snapshots for a prompt linked to a specific prompt hash
     */
    getByPromptHash(promptName, promptHash) {
        (0, versioner_js_1.validateName)(promptName);
        return this.listForPrompt(promptName).filter((s) => s.promptHash === promptHash);
    }
    /**
     * List all snapshots for a prompt (newest first)
     */
    listForPrompt(promptName) {
        (0, versioner_js_1.validateName)(promptName);
        const snapDir = this.promptSnapshotsDir(promptName);
        if (!fs.existsSync(snapDir)) {
            return [];
        }
        const files = fs
            .readdirSync(snapDir)
            .filter((f) => f.endsWith(".json") && f !== "latest.json");
        const snapshots = files.map((f) => {
            return JSON.parse(fs.readFileSync(path.join(snapDir, f), "utf-8"));
        });
        snapshots.sort((a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime());
        return snapshots;
    }
    /**
     * Count snapshots for a prompt (for listing)
     */
    countForPrompt(promptName) {
        (0, versioner_js_1.validateName)(promptName);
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
    delete(promptName, id) {
        (0, versioner_js_1.validateName)(promptName);
        const snapPath = path.join(this.promptSnapshotsDir(promptName), `${id}.json`);
        if (!fs.existsSync(snapPath)) {
            return false;
        }
        fs.unlinkSync(snapPath);
        return true;
    }
    promptSnapshotsDir(promptName) {
        return path.join(this.snapshotsDir, (0, versioner_js_1.sanitizeName)(promptName));
    }
}
exports.SnapshotManager = SnapshotManager;
/**
 * Generate deterministic snapshot ID from prompt hash + content
 */
function generateSnapshotId(promptHash, content) {
    const combined = `${promptHash}:${content}`;
    return crypto.createHash("sha256").update(combined, "utf-8").digest("hex").slice(0, 16);
}
//# sourceMappingURL=snapshot.js.map