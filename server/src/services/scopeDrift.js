/**
 * Scope drift compares approved planned file paths with files the author
 * reports as actually changed. Extra files are blocking drift.
 * Missing planned files are warnings only — work may be incomplete, but
 * it is still inside the approved set.
 */
function normalizePath(input) {
  if (typeof input !== "string") return "";
  return input.trim().replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\.\//, "");
}

function uniqueNormalized(paths) {
  const seen = new Set();
  const out = [];
  for (const p of paths) {
    const n = normalizePath(p);
    if (!n) continue;
    const key = n.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(n);
  }
  return out;
}

function computeScopeDrift(plannedFiles = [], actualFiles = []) {
  const planned = uniqueNormalized(plannedFiles.map((f) => (typeof f === "string" ? f : f.path)));
  const actual = uniqueNormalized(actualFiles.map((f) => (typeof f === "string" ? f : f.path)));

  const plannedSet = new Set(planned.map((p) => p.toLowerCase()));
  const actualSet = new Set(actual.map((p) => p.toLowerCase()));

  const extraFiles = actual.filter((p) => !plannedSet.has(p.toLowerCase()));
  const missingFiles = planned.filter((p) => !actualSet.has(p.toLowerCase()));

  let status = "unknown";
  if (actual.length === 0) {
    status = "unknown";
  } else if (extraFiles.length === 0) {
    status = "none";
  } else {
    status = "detected";
  }

  return { status, extraFiles, missingFiles, planned, actual };
}

module.exports = { normalizePath, uniqueNormalized, computeScopeDrift };
