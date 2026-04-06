"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.levenshteinSimilarity = exports.levenshteinDistance = exports.validateAgainstSchema = exports.computeStructural = exports.cosineSimilarityMultiple = exports.buildTFVector = exports.cosineSimilarity = exports.computeCosine = exports.ngramJaccard = exports.tokenize = exports.jaccardSimilarity = exports.computeJaccard = exports.computeLevenshtein = void 0;
exports.computeSimilarity = computeSimilarity;
const levenshtein_js_1 = require("./levenshtein.js");
const jaccard_js_1 = require("./jaccard.js");
const cosine_js_1 = require("./cosine.js");
const structural_js_1 = require("./structural.js");
var levenshtein_js_2 = require("./levenshtein.js");
Object.defineProperty(exports, "computeLevenshtein", { enumerable: true, get: function () { return levenshtein_js_2.computeLevenshtein; } });
var jaccard_js_2 = require("./jaccard.js");
Object.defineProperty(exports, "computeJaccard", { enumerable: true, get: function () { return jaccard_js_2.computeJaccard; } });
Object.defineProperty(exports, "jaccardSimilarity", { enumerable: true, get: function () { return jaccard_js_2.jaccardSimilarity; } });
Object.defineProperty(exports, "tokenize", { enumerable: true, get: function () { return jaccard_js_2.tokenize; } });
Object.defineProperty(exports, "ngramJaccard", { enumerable: true, get: function () { return jaccard_js_2.ngramJaccard; } });
var cosine_js_2 = require("./cosine.js");
Object.defineProperty(exports, "computeCosine", { enumerable: true, get: function () { return cosine_js_2.computeCosine; } });
Object.defineProperty(exports, "cosineSimilarity", { enumerable: true, get: function () { return cosine_js_2.cosineSimilarity; } });
Object.defineProperty(exports, "buildTFVector", { enumerable: true, get: function () { return cosine_js_2.buildTFVector; } });
Object.defineProperty(exports, "cosineSimilarityMultiple", { enumerable: true, get: function () { return cosine_js_2.cosineSimilarityMultiple; } });
var structural_js_2 = require("./structural.js");
Object.defineProperty(exports, "computeStructural", { enumerable: true, get: function () { return structural_js_2.computeStructural; } });
Object.defineProperty(exports, "validateAgainstSchema", { enumerable: true, get: function () { return structural_js_2.validateAgainstSchema; } });
var levenshtein_js_3 = require("./levenshtein.js");
Object.defineProperty(exports, "levenshteinDistance", { enumerable: true, get: function () { return levenshtein_js_3.levenshteinDistance; } });
Object.defineProperty(exports, "levenshteinSimilarity", { enumerable: true, get: function () { return levenshtein_js_3.levenshteinSimilarity; } });
/**
 * Compute similarity using the specified mode
 */
function computeSimilarity(expected, actual, mode, schema) {
    switch (mode) {
        case "exact":
            return {
                score: expected === actual ? 1.0 : 0.0,
                algorithm: "exact",
                details: {
                    match: expected === actual ? "true" : "false",
                    expectedLength: expected.length,
                    actualLength: actual.length,
                },
            };
        case "levenshtein":
            return (0, levenshtein_js_1.computeLevenshtein)(expected, actual);
        case "jaccard":
            return (0, jaccard_js_1.computeJaccard)(expected, actual);
        case "cosine":
            return (0, cosine_js_1.computeCosine)(expected, actual);
        case "structural":
            if (!schema) {
                return {
                    score: 0.0,
                    algorithm: "structural",
                    details: { error: "No schema provided for structural mode" },
                };
            }
            return (0, structural_js_1.computeStructural)(actual, schema);
        default: {
            const _exhaustive = mode;
            throw new Error(`Unknown similarity mode: ${String(_exhaustive)}`);
        }
    }
}
//# sourceMappingURL=index.js.map