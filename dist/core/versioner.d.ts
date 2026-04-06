import { PromptVersion, PromptListEntry } from "../types.js";
/**
 * Manages prompt versioning with content hashing.
 * Stores versions in <storageDir>/prompts/<name>/versions/
 */
export declare class Versioner {
    private promptsDir;
    constructor(storageDir: string);
    /**
     * Save a prompt version. If content unchanged, returns existing version.
     */
    save(name: string, content: string, options?: {
        tags?: string[];
        metadata?: Record<string, string>;
    }): PromptVersion;
    /**
     * Load the latest version of a prompt
     */
    getLatest(name: string): PromptVersion | null;
    /**
     * Load a specific version by hash (or hash prefix)
     */
    getByHash(name: string, hash: string): PromptVersion | null;
    /**
     * List all versions of a prompt (newest first)
     */
    listVersions(name: string): PromptVersion[];
    /**
     * List all tracked prompts
     */
    listAll(snapshotCount: (name: string) => number): PromptListEntry[];
    /**
     * Check if a prompt exists
     */
    exists(name: string): boolean;
    private findByHash;
    private versionPath;
    private latestPath;
}
/**
 * Compute SHA-256 hash of content
 */
export declare function hashContent(content: string): string;
/**
 * Validate prompt name (prevent path traversal)
 */
export declare function validateName(name: string): void;
/**
 * Sanitize name for use as directory name
 */
export declare function sanitizeName(name: string): string;
//# sourceMappingURL=versioner.d.ts.map