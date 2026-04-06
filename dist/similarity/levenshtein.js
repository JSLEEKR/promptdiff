"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.levenshteinDistance = levenshteinDistance;
exports.levenshteinSimilarity = levenshteinSimilarity;
exports.computeLevenshtein = computeLevenshtein;
/**
 * Levenshtein distance and normalized similarity.
 *
 * Normalized similarity = 1 - (distance / maxLen)
 * Returns 1.0 for identical strings, 0.0 for completely different.
 */
/**
 * Compute Levenshtein edit distance between two strings
 */
function levenshteinDistance(a, b) {
    if (a === b)
        return 0;
    if (a.length === 0)
        return b.length;
    if (b.length === 0)
        return a.length;
    const m = a.length;
    const n = b.length;
    // Use two-row DP to reduce memory usage
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) {
        prev[j] = j;
    }
    for (let i = 1; i <= m; i++) {
        curr[0] = i;
        for (let j = 1; j <= n; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            curr[j] = Math.min(curr[j - 1] + 1, // insertion
            prev[j] + 1, // deletion
            prev[j - 1] + cost // substitution
            );
        }
        [prev, curr] = [curr, prev];
    }
    return prev[n];
}
/**
 * Compute normalized Levenshtein similarity (0-1)
 */
function levenshteinSimilarity(a, b) {
    if (a === b)
        return 1.0;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0)
        return 1.0;
    const dist = levenshteinDistance(a, b);
    return 1.0 - dist / maxLen;
}
/**
 * Full similarity result with details
 */
function computeLevenshtein(a, b) {
    const distance = levenshteinDistance(a, b);
    const maxLen = Math.max(a.length, b.length);
    const score = maxLen === 0 ? 1.0 : 1.0 - distance / maxLen;
    return {
        score,
        algorithm: "levenshtein",
        details: {
            distance,
            maxLength: maxLen,
            aLength: a.length,
            bLength: b.length,
        },
    };
}
//# sourceMappingURL=levenshtein.js.map