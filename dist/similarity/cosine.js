"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTFVector = buildTFVector;
exports.cosineSimilarity = cosineSimilarity;
exports.computeCosine = computeCosine;
exports.cosineSimilarityMultiple = cosineSimilarityMultiple;
const jaccard_js_1 = require("./jaccard.js");
/**
 * Cosine similarity using TF (term frequency) vectors.
 *
 * cos(A, B) = (A · B) / (|A| × |B|)
 *
 * Uses token frequency vectors — no ML dependencies needed.
 */
/**
 * Build term frequency vector from text
 */
function buildTFVector(text) {
    const tokens = (0, jaccard_js_1.tokenize)(text);
    const freq = new Map();
    for (const token of tokens) {
        freq.set(token, (freq.get(token) ?? 0) + 1);
    }
    return freq;
}
/**
 * Compute dot product of two sparse vectors
 */
function dotProduct(a, b) {
    let sum = 0;
    for (const [term, freqA] of a) {
        const freqB = b.get(term);
        if (freqB !== undefined) {
            sum += freqA * freqB;
        }
    }
    return sum;
}
/**
 * Compute magnitude of a vector
 */
function magnitude(vec) {
    let sum = 0;
    for (const val of vec.values()) {
        sum += val * val;
    }
    return Math.sqrt(sum);
}
/**
 * Compute cosine similarity between two texts (0-1)
 */
function cosineSimilarity(a, b) {
    if (a === b)
        return 1.0;
    const vecA = buildTFVector(a);
    const vecB = buildTFVector(b);
    const magA = magnitude(vecA);
    const magB = magnitude(vecB);
    if (magA === 0 && magB === 0)
        return 1.0;
    if (magA === 0 || magB === 0)
        return 0.0;
    return dotProduct(vecA, vecB) / (magA * magB);
}
/**
 * Full similarity result with details
 */
function computeCosine(a, b) {
    const vecA = buildTFVector(a);
    const vecB = buildTFVector(b);
    if (a === b) {
        const magA = magnitude(vecA);
        const allTerms = vecA.size;
        const dot = dotProduct(vecA, vecA);
        return {
            score: 1.0,
            algorithm: "cosine",
            details: { dotProduct: dot, magnitudeA: magA, magnitudeB: magA, uniqueTerms: allTerms },
        };
    }
    const magA = magnitude(vecA);
    const magB = magnitude(vecB);
    const dot = dotProduct(vecA, vecB);
    const score = magA === 0 && magB === 0 ? 1.0 : magA === 0 || magB === 0 ? 0.0 : dot / (magA * magB);
    // Clamp to [0, 1] due to floating point
    const clampedScore = Math.max(0, Math.min(1, score));
    const allTerms = new Set([...vecA.keys(), ...vecB.keys()]);
    return {
        score: clampedScore,
        algorithm: "cosine",
        details: {
            dotProduct: dot,
            magnitudeA: magA,
            magnitudeB: magB,
            uniqueTerms: allTerms.size,
        },
    };
}
/**
 * Build TF-IDF-like vectors when a corpus is available
 * (Simplified: uses raw TF without IDF for zero-dependency operation)
 */
function cosineSimilarityMultiple(query, candidates) {
    const qVec = buildTFVector(query);
    const qMag = magnitude(qVec);
    return candidates.map((candidate) => {
        if (candidate === query)
            return 1.0;
        const cVec = buildTFVector(candidate);
        const cMag = magnitude(cVec);
        if (qMag === 0 && cMag === 0)
            return 1.0;
        if (qMag === 0 || cMag === 0)
            return 0.0;
        return dotProduct(qVec, cVec) / (qMag * cMag);
    });
}
//# sourceMappingURL=cosine.js.map