import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { checkLinks } from "../src/check.js";
import { extractLinksFromFile } from "../src/extract.js";

const fixtureDir = new URL("./fixtures/docs/", import.meta.url).pathname;

test("checks local files and anchors", async () => {
  const document = await extractLinksFromFile(join(fixtureDir, "README.md"));
  const result = await checkLinks([document], { noRemote: true });

  assert.equal(result.passed, false);
  assert.deepEqual(result.issues.map((issue) => issue.type), ["missing-anchor", "missing-file"]);
});
