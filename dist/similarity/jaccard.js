"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenize = tokenize;
exports.tokenSet = tokenSet;
exports.jaccardSimilarity = jaccardSimilarity;
exports.computeJaccard = computeJaccard;
exports.ngramJaccard = ngramJaccard;
/**
 * Jaccard similarity for text.
 *
 * Computes token-level Jaccard index:
 * J(A, B) = |A ∩ B| / |A ∪ B|
 *
 * Tokens are split on whitespace + punctuation.
 */
/**
 * Tokenize text into a set of normalized tokens
 */
function tokenize(text) {
    // Split on whitespace and common punctuation
    return text
        .toLowerCase()
        .split(/[\s\.,;:!?()\[\]{}"'`\-_]+/)
        .filter((t) => t.length > 0);
}
/**
 * Tokenize into a set (deduplicated)
 */
function tokenSet(text) {
    return new Set(tokenize(text));
}
/**
 * Compute Jaccard similarity between two texts (0-1)
 */
function jaccardSimilarity(a, b) {
    if (a === b)
        return 1.0;
    const setA = tokenSet(a);
    const setB = tokenSet(b);
    if (setA.size === 0 && setB.size === 0)
        return 1.0;
    if (setA.size === 0 || setB.size === 0)
        return 0.0;
    let intersection = 0;
    for (const token of setA) {
        if (setB.has(token)) {
            intersection++;
        }
    }
    const union = setA.size + setB.size - intersection;
    return intersection / union;
}
/**
 * Full similarity result with details
 */
function computeJaccard(a, b) {
    const setA = tokenSet(a);
    const setB = tokenSet(b);
    if (a === b) {
        const size = setA.size;
        return {
            score: 1.0,
            algorithm: "jaccard",
            details: { intersection: size, union: size, tokensA: size, tokensB: size },
        };
    }
    let intersection = 0;
    for (const token of setA) {
        if (setB.has(token)) {
            intersection++;
        }
    }
    const union = setA.size + setB.size - intersection;
    const score = setA.size === 0 && setB.size === 0 ? 1.0 : union === 0 ? 0.0 : intersection / union;
    return {
        score,
        algorithm: "jaccard",
        details: {
            intersection,
            union,
            tokensA: setA.size,
            tokensB: setB.size,
        },
    };
}
/**
 * N-gram based Jaccard similarity
 * Better for detecting small local changes
 */
function ngramJaccard(a, b, n = 3) {
    if (a === b)
        return 1.0;
    const ngramsA = charNgrams(a.toLowerCase(), n);
    const ngramsB = charNgrams(b.toLowerCase(), n);
    // Both strings too short to produce any n-gram: they're only "equal" if the strings are equal
    // (already handled above). Otherwise they're incomparable at this n → return 0.
    if (ngramsA.size === 0 && ngramsB.size === 0)
        return 0.0;
    if (ngramsA.size === 0 || ngramsB.size === 0)
        return 0.0;
    let intersection = 0;
    for (const ng of ngramsA) {
        if (ngramsB.has(ng)) {
            intersection++;
        }
    }
    const union = ngramsA.size + ngramsB.size - intersection;
    return intersection / union;
}
function charNgrams(text, n) {
    const ngrams = new Set();
    for (let i = 0; i <= text.length - n; i++) {
        ngrams.add(text.slice(i, i + n));
    }
    return ngrams;
}
//# sourceMappingURL=jaccard.js.map