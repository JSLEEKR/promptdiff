import { TestMode } from "./types.js";
export type JsonValue = string | number | boolean | null | JsonValue[] | {
    [key: string]: JsonValue;
};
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
/**
 * Load config from .promptdiff.yaml in current directory or any parent
 */
export declare function loadConfig(startDir?: string): PromptDiffConfig;
/**
 * Write default config file to given directory
 */
export declare function writeDefaultConfig(dir: string): void;
/**
 * Get storage directory (resolved to absolute path)
 */
export declare function getStorageDir(config: PromptDiffConfig, baseDir?: string): string;
//# sourceMappingURL=config.d.ts.map