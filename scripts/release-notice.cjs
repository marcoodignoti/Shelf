const fs = require("node:fs");
const path = require("node:path");

// The app shows at most this many changes (MAX_CHANGE_ITEMS in src/lib/betaUpdates.ts).
const MAX_CHANGES = 5;
const notesDir = path.resolve(__dirname, "..", "docs", "release", "notes");

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/** Reads the text of the in-app update notice for a version. */
function readReleaseNotice(version, dir = notesDir) {
  const filePath = path.join(dir, `v${version}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing in-app update notice for ${version}: ${filePath}`);
  }
  const { summary, changes } = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!isText(summary)) throw new Error(`${filePath}: summary must be a non-empty string`);
  if (!Array.isArray(changes) || changes.length < 1 || changes.length > MAX_CHANGES || !changes.every(isText)) {
    throw new Error(`${filePath}: changes must be a list of 1 to ${MAX_CHANGES} non-empty strings`);
  }
  return { summary, changes };
}

module.exports = { readReleaseNotice };
