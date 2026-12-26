const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { readReleaseNotice } = require("./release-notice.cjs");
const { version } = require("../package.json");

test("the current version has an in-app update notice", () => {
  const notice = readReleaseNotice(version);
  assert.ok(notice.summary);
  assert.ok(notice.changes.length > 0);
});

test("a missing or invalid notice is rejected", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shelf-release-notice-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (notice) => fs.writeFileSync(path.join(dir, "v1.0.0.json"), JSON.stringify(notice));

  assert.throws(() => readReleaseNotice("1.0.0", dir), /Missing in-app update notice/);
  write({ summary: " ", changes: ["One"] });
  assert.throws(() => readReleaseNotice("1.0.0", dir), /summary must be/);
  for (const changes of [undefined, [], [""], Array(6).fill("One")]) {
    write({ summary: "Summary", changes });
    assert.throws(() => readReleaseNotice("1.0.0", dir), /changes must be/);
  }
  write({ summary: "Summary", changes: ["One"] });
  assert.deepEqual(readReleaseNotice("1.0.0", dir), { summary: "Summary", changes: ["One"] });
});
