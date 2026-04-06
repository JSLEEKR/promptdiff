import { Snapshot, SnapshotOptions } from "../types.js";
/**
 * Manages golden output snapshots tied to prompt versions.
 * Stored in <storageDir>/snapshots/<promptName>/<id>.json
 */
export declare class SnapshotManager {
    private snapshotsDir;
    constructor(storageDir: string);
    /**
     * Save a new snapshot (golden output) for a prompt version
     */
    save(promptName: string, promptHash: string, content: string, options?: SnapshotOptions): Snapshot;
    /**
     * Get the latest snapshot for a prompt
     */
    getLatest(promptName: string): Snapshot | null;
    /**
     * Get snapshot by ID
     */
    getById(promptName: string, id: string): Snapshot | null;
    /**
     * Get all snapshots for a prompt linked to a specific prompt hash
     */
    getByPromptHash(promptName: string, promptHash: string): Snapshot[];
    /**
     * List all snapshots for a prompt (newest first)
     */
    listForPrompt(promptName: string): Snapshot[];
    /**
     * Count snapshots for a prompt (for listing)
     */
    countForPrompt(promptName: string): number;
    /**
     * Delete a snapshot by ID
     */
    delete(promptName: string, id: string): boolean;
    private promptSnapshotsDir;
}
//# sourceMappingURL=snapshot.d.ts.map