const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { computeScopeDrift, normalizePath } = require("../src/services/scopeDrift");
const { canTransition } = require("../src/services/workflow");

describe("normalizePath", () => {
  it("unifies slashes and drops leading ./", () => {
    assert.equal(normalizePath(".\\src\\\\middleware\\auth.js"), "src/middleware/auth.js");
  });
});

describe("computeScopeDrift", () => {
  it("is unknown until actual files exist", () => {
    const d = computeScopeDrift(["a.js"], []);
    assert.equal(d.status, "unknown");
    assert.deepEqual(d.extraFiles, []);
  });

  it("is none when actual files are a subset of planned", () => {
    const d = computeScopeDrift(["src/a.js", "src/b.js"], ["src/A.js"]);
    assert.equal(d.status, "none");
    assert.deepEqual(d.extraFiles, []);
    assert.deepEqual(d.missingFiles, ["src/b.js"]);
  });

  it("detects extra files as blocking drift", () => {
    const d = computeScopeDrift(["src/a.js"], ["src/a.js", "src/secret.js"]);
    assert.equal(d.status, "detected");
    assert.deepEqual(d.extraFiles, ["src/secret.js"]);
  });

  it("deduplicates paths", () => {
    const d = computeScopeDrift(["src/a.js", "src/a.js"], ["src/a.js", "./src/a.js"]);
    assert.equal(d.status, "none");
    assert.equal(d.actual.length, 1);
  });
});

describe("workflow", () => {
  it("allows the happy path and blocks skips", () => {
    assert.equal(canTransition("draft", "in_review"), true);
    assert.equal(canTransition("in_review", "approved"), true);
    assert.equal(canTransition("draft", "verified"), false);
    assert.equal(canTransition("verified", "draft"), false);
  });
});
