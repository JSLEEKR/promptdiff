#!/usr/bin/env node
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
const commander_1 = require("commander");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const readline = __importStar(require("readline"));
const config_js_1 = require("./config.js");
const versioner_js_1 = require("./core/versioner.js");
const snapshot_js_1 = require("./core/snapshot.js");
const differ_js_1 = require("./core/differ.js");
const tester_js_1 = require("./core/tester.js");
const reporter_js_1 = require("./core/reporter.js");
const VERSION = "1.0.0";
const program = new commander_1.Command();
program
    .name("promptdiff")
    .description("Prompt regression testing — detect drift when your prompts change")
    .version(VERSION);
// ============================================================
// init
// ============================================================
program
    .command("init")
    .description("Initialize promptdiff in the current directory")
    .option("--dir <dir>", "Storage directory", ".promptdiff")
    .action((opts) => {
    const cwd = process.cwd();
    const storageDir = path.resolve(cwd, opts.dir);
    if (fs.existsSync(storageDir)) {
        console.log(`Already initialized: ${storageDir}`);
    }
    else {
        fs.mkdirSync(storageDir, { recursive: true });
        console.log(`Created storage directory: ${storageDir}`);
    }
    const configPath = path.join(cwd, ".promptdiff.yaml");
    if (!fs.existsSync(configPath)) {
        (0, config_js_1.writeDefaultConfig)(cwd);
        console.log(`Created config: ${configPath}`);
    }
    else {
        console.log(`Config already exists: ${configPath}`);
    }
    console.log("\npromptdiff initialized.");
    console.log("Next steps:");
    console.log("  1. Add your prompt: echo 'your prompt' | promptdiff snapshot <name>");
    console.log("  2. Or save from file: promptdiff snapshot <name> --file prompt.txt");
    console.log("  3. Test a new output: echo 'output' | promptdiff test --prompt <name>");
});
// ============================================================
// snapshot
// ============================================================
program
    .command("snapshot <name>")
    .description("Capture a golden snapshot for a prompt")
    .option("--file <file>", "Prompt file to snapshot (reads prompt from file)")
    .option("--output-file <file>", "Golden output file (required unless --stdin-output)")
    .option("--stdin-output", "Read golden output from stdin")
    .option("--model <model>", "Model used to generate output")
    .option("--provider <provider>", "Provider (openai, anthropic, etc.)")
    .option("--prompt-file <file>", "Read prompt content from file")
    .option("--prompt-stdin", "Read prompt content from stdin")
    .option("--tag <tags>", "Comma-separated tags")
    .option("--force", "Overwrite existing snapshot")
    .action(async (name, opts) => {
    try {
        const config = (0, config_js_1.loadConfig)();
        const storageDir = (0, config_js_1.getStorageDir)(config);
        const versioner = new versioner_js_1.Versioner(storageDir);
        const snapshots = new snapshot_js_1.SnapshotManager(storageDir);
        // Detect stdin conflict: cannot read both prompt and output from stdin
        const promptFromStdin = !opts.promptStdin && !opts.promptFile && !opts.file;
        // Covers both: (a) default stdin for prompt + --stdin-output, and
        //              (b) explicit --prompt-stdin + --stdin-output
        if ((promptFromStdin || opts.promptStdin) && opts.stdinOutput) {
            console.error("Error: Cannot read both prompt and output from stdin.\n" +
                "Use --prompt-file <file> to specify the prompt source,\n" +
                "then use --stdin-output to read output from stdin.");
            process.exit(2);
        }
        // Read prompt content
        let promptContent;
        if (opts.promptStdin) {
            promptContent = await readStdin();
        }
        else if (opts.promptFile) {
            promptContent = readFile(opts.promptFile);
        }
        else if (opts.file) {
            // --file reads prompt from file
            promptContent = readFile(opts.file);
        }
        else {
            // Default: prompt content from stdin
            promptContent = await readStdin();
        }
        // Read output content
        let outputContent;
        if (opts.outputFile) {
            outputContent = readFile(opts.outputFile);
        }
        else if (opts.stdinOutput) {
            outputContent = await readStdin();
        }
        else {
            // No output source provided
            console.error("Error: Provide golden output via --output-file <file> or --stdin-output");
            process.exit(2);
            outputContent = ""; // unreachable, satisfies TS
        }
        const tags = opts.tag ? opts.tag.split(",").map((t) => t.trim()) : [];
        // Save prompt version
        const version = versioner.save(name, promptContent, { tags });
        // Save snapshot
        const snapshot = snapshots.save(name, version.hash, outputContent, {
            model: opts.model,
            provider: opts.provider,
            force: opts.force,
        });
        console.log(`Saved snapshot for "${name}"`);
        console.log(`  Prompt hash: ${version.hash.slice(0, 12)}`);
        console.log(`  Snapshot ID: ${snapshot.id}`);
        console.log(`  Captured at: ${snapshot.capturedAt}`);
    }
    catch (err) {
        console.error(`Error: ${String(err)}`);
        process.exit(2);
    }
});
// ============================================================
// diff
// ============================================================
program
    .command("diff <v1> <v2>")
    .description("Show diff between two prompt versions")
    .option("--prompt <name>", "Prompt name (required when using hash prefixes)")
    .option("--context <lines>", "Context lines", "3")
    .option("--json", "Output as JSON")
    .action((v1, v2, opts) => {
    try {
        const config = (0, config_js_1.loadConfig)();
        const storageDir = (0, config_js_1.getStorageDir)(config);
        const versioner = new versioner_js_1.Versioner(storageDir);
        const differ = new differ_js_1.Differ();
        if (!opts.prompt) {
            console.error("Error: --prompt <name> is required");
            process.exit(2);
        }
        const version1 = versioner.getByHash(opts.prompt, v1);
        const version2 = versioner.getByHash(opts.prompt, v2);
        if (!version1) {
            console.error(`Error: prompt version not found: ${v1}`);
            process.exit(2);
        }
        if (!version2) {
            console.error(`Error: prompt version not found: ${v2}`);
            process.exit(2);
        }
        // Validate --context before doing any work
        const contextLines = parseInt(opts.context);
        if (isNaN(contextLines) || contextLines < 0) {
            console.error(`Error: --context must be a non-negative integer`);
            process.exit(2);
        }
        const result = differ.diff(version1, version2);
        if (opts.json) {
            console.log(JSON.stringify(result, null, 2));
        }
        else {
            console.log(`Diff: ${opts.prompt} ${v1.slice(0, 8)} → ${v2.slice(0, 8)}`);
            console.log(`Summary: ${result.summary}`);
            console.log(`Change ratio: ${(result.changeRatio * 100).toFixed(1)}%`);
            console.log("");
            console.log(differ.format(result, contextLines));
        }
    }
    catch (err) {
        console.error(`Error: ${String(err)}`);
        process.exit(2);
    }
});
// ============================================================
// test
// ============================================================
program
    .command("test")
    .description("Run regression test against a snapshot")
    .requiredOption("--prompt <name>", "Prompt name to test")
    .option("--file <file>", "Actual output file to test")
    .option("--stdin", "Read actual output from stdin")
    .option("--snapshot <id>", "Specific snapshot ID (default: latest)")
    .option("--mode <mode>", "Similarity mode: exact|levenshtein|jaccard|cosine|structural", "cosine")
    .option("--threshold <value>", "Similarity threshold (0-1)")
    .option("--schema <file>", "JSON schema file for structural mode")
    .option("--json", "Output result as JSON")
    .option("--quiet", "Only exit code, no output")
    .action(async (opts) => {
    try {
        const config = (0, config_js_1.loadConfig)();
        const storageDir = (0, config_js_1.getStorageDir)(config);
        const snapshots = new snapshot_js_1.SnapshotManager(storageDir);
        const tester = new tester_js_1.Tester(snapshots);
        // Read actual output
        let actualOutput;
        if (opts.file) {
            actualOutput = readFile(opts.file);
        }
        else if (opts.stdin || !process.stdin.isTTY) {
            actualOutput = await readStdin();
        }
        else {
            console.error("Error: Provide actual output via --file <file> or --stdin");
            process.exit(2);
        }
        // Parse mode
        const mode = opts.mode;
        const validModes = ["exact", "levenshtein", "jaccard", "cosine", "structural"];
        if (!validModes.includes(mode)) {
            console.error(`Error: Invalid mode "${mode}". Valid: ${validModes.join(", ")}`);
            process.exit(2);
        }
        // Parse threshold
        const threshold = opts.threshold ? parseFloat(opts.threshold) : undefined;
        if (threshold !== undefined && (isNaN(threshold) || threshold < 0 || threshold > 1)) {
            console.error("Error: threshold must be a number between 0 and 1");
            process.exit(2);
        }
        // Load schema if needed
        let schema = undefined;
        if (mode === "structural" && opts.schema) {
            const schemaContent = readFile(opts.schema);
            schema = JSON.parse(schemaContent);
        }
        const result = tester.test({
            output: actualOutput,
            promptName: opts.prompt,
            snapshotId: opts.snapshot,
            mode,
            threshold,
            schema,
        });
        const report = tester.buildReport([result]);
        if (!opts.quiet) {
            if (opts.json) {
                console.log(JSON.stringify(report, null, 2));
            }
            else {
                (0, reporter_js_1.printTestResult)(result);
            }
        }
        // Per documented exit codes: 0=pass, 1=regression, 2=error (missing snapshot, etc.)
        const exitCode = result.error ? 2 : report.exitCode;
        process.exit(exitCode);
    }
    catch (err) {
        console.error(`Error: ${String(err)}`);
        process.exit(2);
    }
});
// ============================================================
// report
// ============================================================
program
    .command("report")
    .description("Generate a regression report for all prompts")
    .option("--format <fmt>", "Output format: json|text|markdown", "text")
    .option("--output <file>", "Write report to file")
    .option("--suite <name>", "Run a specific test suite from config")
    .option("--mode <mode>", "Similarity mode for all tests", "cosine")
    .option("--threshold <value>", "Override threshold")
    .action(async (opts) => {
    try {
        const config = (0, config_js_1.loadConfig)();
        const storageDir = (0, config_js_1.getStorageDir)(config);
        const snapshots = new snapshot_js_1.SnapshotManager(storageDir);
        const versioner = new versioner_js_1.Versioner(storageDir);
        const tester = new tester_js_1.Tester(snapshots);
        const reporter = new reporter_js_1.Reporter();
        // Filter prompts by suite if config has suites
        let suitePromptNames = null;
        let suiteMode;
        let suiteThreshold;
        if (opts.suite && config.suites) {
            const suite = config.suites.find((s) => s.name === opts.suite);
            if (suite) {
                // Sanitize suite prompt names to match stored directory names
                suitePromptNames = new Set(suite.prompts.map(versioner_js_1.sanitizeName));
                suiteMode = suite.mode;
                suiteThreshold = suite.threshold;
            }
            else {
                console.warn(`Warning: suite "${opts.suite}" not found in config`);
            }
        }
        // CLI flags override suite settings, which override defaults
        const mode = opts.mode ?? suiteMode ?? config.defaultMode;
        const parsedThreshold = opts.threshold ? parseFloat(opts.threshold) : undefined;
        if (parsedThreshold !== undefined && (isNaN(parsedThreshold) || parsedThreshold < 0 || parsedThreshold > 1)) {
            console.error("Error: threshold must be a number between 0 and 1");
            process.exit(2);
        }
        const threshold = parsedThreshold ?? suiteThreshold ?? config.defaultThreshold;
        // List all tracked prompts
        const allPrompts = versioner.listAll((name) => snapshots.countForPrompt(name));
        if (allPrompts.length === 0) {
            console.log("No tracked prompts found. Run 'promptdiff snapshot <name>' first.");
            process.exit(0);
        }
        const results = [];
        for (const prompt of allPrompts) {
            // Filter by suite if specified
            // Compare sanitized names since suitePromptNames contains sanitized values
            // and prompt.name may be the original display name (with spaces/caps)
            if (suitePromptNames && !suitePromptNames.has((0, versioner_js_1.sanitizeName)(prompt.name))) {
                continue;
            }
            // For report, we need actual output — skip if no snapshot
            const snap = snapshots.getLatest(prompt.name);
            if (!snap)
                continue;
            // Self-test: compare latest snapshot against itself as a baseline check
            // In real usage, the user would provide actual output via test command
            // For report, we check if snapshots exist and are accessible
            const result = tester.test({
                output: snap.content,
                promptName: prompt.name,
                mode,
                threshold,
            });
            results.push(result);
        }
        const report = tester.buildReport(results);
        const fmt = opts.format;
        const formatted = reporter.format(report, fmt);
        if (opts.output) {
            fs.writeFileSync(opts.output, formatted, "utf-8");
            console.log(`Report written to: ${opts.output}`);
        }
        else {
            console.log(formatted);
        }
        process.exit(report.exitCode);
    }
    catch (err) {
        console.error(`Error: ${String(err)}`);
        process.exit(2);
    }
});
// ============================================================
// list
// ============================================================
program
    .command("list")
    .description("List all tracked prompts and versions")
    .option("--json", "Output as JSON")
    .option("--prompt <name>", "Show versions for a specific prompt")
    .action((opts) => {
    try {
        const config = (0, config_js_1.loadConfig)();
        const storageDir = (0, config_js_1.getStorageDir)(config);
        const versioner = new versioner_js_1.Versioner(storageDir);
        const snapshots = new snapshot_js_1.SnapshotManager(storageDir);
        if (opts.prompt) {
            // Show versions for a specific prompt
            const versions = versioner.listVersions(opts.prompt);
            if (versions.length === 0) {
                console.log(`No versions found for prompt "${opts.prompt}"`);
                process.exit(0);
            }
            if (opts.json) {
                console.log(JSON.stringify(versions, null, 2));
            }
            else {
                console.log(`Versions for "${opts.prompt}":`);
                for (const v of versions) {
                    console.log(`  ${v.hash.slice(0, 12)}  ${v.createdAt}  [${v.tags.join(", ") || "no tags"}]`);
                }
            }
            return;
        }
        // List all prompts
        const entries = versioner.listAll((name) => snapshots.countForPrompt(name));
        if (entries.length === 0) {
            console.log("No tracked prompts. Run 'promptdiff snapshot <name>' first.");
            process.exit(0);
        }
        if (opts.json) {
            console.log(JSON.stringify(entries, null, 2));
        }
        else {
            console.log(`${"Name".padEnd(24)} ${"Versions".padEnd(10)} ${"Snapshots".padEnd(12)} ${"Latest Hash".padEnd(14)} Last Updated`);
            console.log("-".repeat(80));
            for (const e of entries) {
                console.log(`${e.name.padEnd(24)} ${String(e.versions).padEnd(10)} ${String(e.snapshots).padEnd(12)} ${e.latestHash.padEnd(14)} ${e.latestDate}`);
            }
        }
    }
    catch (err) {
        console.error(`Error: ${String(err)}`);
        process.exit(2);
    }
});
// ============================================================
// Helpers
// ============================================================
async function readStdin() {
    return new Promise((resolve, reject) => {
        const chunks = [];
        const rl = readline.createInterface({ input: process.stdin });
        rl.on("line", (line) => {
            chunks.push(Buffer.from(line + "\n", "utf-8"));
        });
        rl.on("close", () => {
            const content = Buffer.concat(chunks).toString("utf-8").trimEnd();
            resolve(content);
        });
        rl.on("error", reject);
    });
}
function readFile(filePath) {
    const resolved = path.resolve(filePath);
    if (!fs.existsSync(resolved)) {
        throw new Error(`File not found: ${filePath}`);
    }
    return fs.readFileSync(resolved, "utf-8");
}
program.parse(process.argv);
//# sourceMappingURL=cli.js.map