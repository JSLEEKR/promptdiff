"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Differ = void 0;
exports.longestCommonSubsequence = longestCommonSubsequence;
/**
 * Computes a structural text diff between two prompt versions.
 * Uses Myers-style line-based diff (simplified LCS approach).
 */
class Differ {
    /**
     * Diff two prompt versions
     */
    diff(v1, v2) {
        const lines1 = splitLines(v1.content);
        const lines2 = splitLines(v2.content);
        const { added, removed, unchanged } = computeDiff(lines1, lines2);
        const totalLines = Math.max(lines1.length, lines2.length, 1);
        const changedLines = added.length + removed.length;
        const changeRatio = Math.min(changedLines / (totalLines * 2), 1.0);
        let summary;
        if (changeRatio === 0) {
            summary = "No changes";
        }
        else if (changeRatio < 0.1) {
            summary = `Minor changes: +${added.length} lines, -${removed.length} lines`;
        }
        else if (changeRatio < 0.5) {
            summary = `Moderate changes: +${added.length} lines, -${removed.length} lines`;
        }
        else {
            summary = `Major changes: +${added.length} lines, -${removed.length} lines (${Math.round(changeRatio * 100)}% changed)`;
        }
        return {
            v1,
            v2,
            added,
            removed,
            unchanged,
            changeRatio,
            summary,
        };
    }
    /**
     * Format diff as unified diff string
     */
    format(diff, context = 3) {
        const lines1 = splitLines(diff.v1.content);
        const lines2 = splitLines(diff.v2.content);
        return formatUnifiedDiff(lines1, lines2, diff.v1.hash.slice(0, 8), diff.v2.hash.slice(0, 8), context);
    }
}
exports.Differ = Differ;
/**
 * Split text into lines preserving empty lines
 */
function splitLines(text) {
    if (!text)
        return [];
    return text.split("\n");
}
/**
 * Compute line-based diff using LCS (Longest Common Subsequence)
 */
function computeDiff(lines1, lines2) {
    const lcs = longestCommonSubsequence(lines1, lines2);
    const added = [];
    const removed = [];
    const unchanged = [];
    // Track which lines from each array are in the LCS
    const lcsLines1 = findLCSIndices(lines1, lines2, lcs);
    const lcsLines2 = findLCSIndices(lines2, lines1, lcs);
    // Mark unchanged vs removed in lines1
    for (let i = 0; i < lines1.length; i++) {
        if (lcsLines1.has(i)) {
            unchanged.push(lines1[i]);
        }
        else {
            removed.push(lines1[i]);
        }
    }
    // Mark added in lines2 (lines not in LCS)
    for (let i = 0; i < lines2.length; i++) {
        if (!lcsLines2.has(i)) {
            added.push(lines2[i]);
        }
    }
    return { added, removed, unchanged };
}
/**
 * Find indices in arr1 that correspond to LCS entries
 */
function findLCSIndices(arr1, arr2, lcs) {
    const indices = new Set();
    let lcsIdx = 0;
    let arr2Idx = 0;
    for (let i = 0; i < arr1.length && lcsIdx < lcs.length; i++) {
        if (arr1[i] === lcs[lcsIdx]) {
            // Check this line is also reachable in arr2
            while (arr2Idx < arr2.length && arr2[arr2Idx] !== lcs[lcsIdx]) {
                arr2Idx++;
            }
            if (arr2Idx < arr2.length) {
                indices.add(i);
                lcsIdx++;
                arr2Idx++;
            }
        }
    }
    return indices;
}
/**
 * Compute Longest Common Subsequence of two string arrays
 * Uses DP with O(n*m) time/space
 */
function longestCommonSubsequence(a, b) {
    const m = a.length;
    const n = b.length;
    // For large inputs, use a simpler but faster approach
    if (m * n > 100000) {
        return fastLCS(a, b);
    }
    // Build DP table
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            if (a[i - 1] === b[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
            }
            else {
                dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        }
    }
    // Backtrack
    const result = [];
    let i = m;
    let j = n;
    while (i > 0 && j > 0) {
        if (a[i - 1] === b[j - 1]) {
            result.unshift(a[i - 1]);
            i--;
            j--;
        }
        else if (dp[i - 1][j] > dp[i][j - 1]) {
            i--;
        }
        else {
            j--;
        }
    }
    return result;
}
/**
 * Faster LCS for large inputs using hash-based approach
 */
function fastLCS(a, b) {
    const bSet = new Map();
    for (let j = 0; j < b.length; j++) {
        if (!bSet.has(b[j])) {
            bSet.set(b[j], []);
        }
        bSet.get(b[j]).push(j);
    }
    const common = [];
    let lastBIdx = -1;
    for (const line of a) {
        const positions = bSet.get(line);
        if (positions) {
            const pos = positions.find((p) => p > lastBIdx);
            if (pos !== undefined) {
                common.push(line);
                lastBIdx = pos;
            }
        }
    }
    return common;
}
/**
 * Format as unified diff output
 */
function formatUnifiedDiff(lines1, lines2, hash1, hash2, context) {
    const hunks = computeHunks(lines1, lines2);
    const parts = [];
    parts.push(`--- a/${hash1}`);
    parts.push(`+++ b/${hash2}`);
    for (const hunk of hunks) {
        const contextBefore = Math.max(0, hunk.start1 - context);
        const contextAfter = Math.min(lines1.length, hunk.end1 + context);
        const hunkLines = [];
        // Context before
        for (let i = contextBefore; i < hunk.start1; i++) {
            hunkLines.push(` ${lines1[i]}`);
        }
        // Hunk changes
        for (const line of hunk.changes) {
            hunkLines.push(line);
        }
        // Context after
        for (let i = hunk.end1; i < contextAfter; i++) {
            hunkLines.push(` ${lines1[i]}`);
        }
        const l1Count = contextAfter - contextBefore;
        const l2Start = hunk.start2 - (hunk.start1 - contextBefore) + contextBefore;
        const added = hunk.changes.filter((l) => l.startsWith("+")).length;
        const removed = hunk.changes.filter((l) => l.startsWith("-")).length;
        const l2Count = l1Count - removed + added;
        parts.push(`@@ -${contextBefore + 1},${l1Count} +${l2Start + 1},${l2Count} @@`);
        parts.push(...hunkLines);
    }
    return parts.join("\n");
}
/**
 * Compute diff hunks between two line arrays
 */
function computeHunks(lines1, lines2) {
    // Simple two-pointer diff
    const hunks = [];
    let i = 0;
    let j = 0;
    while (i < lines1.length || j < lines2.length) {
        if (i < lines1.length && j < lines2.length && lines1[i] === lines2[j]) {
            i++;
            j++;
            continue;
        }
        // Found a difference — collect a hunk
        const hunkStart1 = i;
        const hunkStart2 = j;
        const changes = [];
        // Advance both until they sync again
        const maxLook = 8;
        let synced = false;
        for (let lookahead = 1; lookahead <= maxLook && !synced; lookahead++) {
            // Check if lines1[i+lookahead] matches lines2[j]
            if (i + lookahead < lines1.length && lines1[i + lookahead] === lines2[j]) {
                for (let k = i; k < i + lookahead; k++) {
                    changes.push(`-${lines1[k]}`);
                }
                i += lookahead;
                synced = true;
            }
            // Check if lines2[j+lookahead] matches lines1[i]
            else if (j + lookahead < lines2.length && lines2[j + lookahead] === lines1[i]) {
                for (let k = j; k < j + lookahead; k++) {
                    changes.push(`+${lines2[k]}`);
                }
                j += lookahead;
                synced = true;
            }
        }
        if (!synced) {
            // No sync found — consume one line from each
            if (i < lines1.length) {
                changes.push(`-${lines1[i]}`);
                i++;
            }
            if (j < lines2.length) {
                changes.push(`+${lines2[j]}`);
                j++;
            }
        }
        if (changes.length > 0) {
            hunks.push({
                start1: hunkStart1,
                end1: i,
                start2: hunkStart2,
                end2: j,
                changes,
            });
        }
    }
    return mergeAdjacentHunks(hunks);
}
/**
 * Merge adjacent hunks that are too close together
 */
function mergeAdjacentHunks(hunks) {
    if (hunks.length <= 1)
        return hunks;
    const merged = [hunks[0]];
    for (let i = 1; i < hunks.length; i++) {
        const last = merged[merged.length - 1];
        const current = hunks[i];
        if (current.start1 - last.end1 <= 3) {
            // Merge
            last.end1 = current.end1;
            last.end2 = current.end2;
            last.changes.push(...current.changes);
        }
        else {
            merged.push(current);
        }
    }
    return merged;
}
//# sourceMappingURL=differ.js.map