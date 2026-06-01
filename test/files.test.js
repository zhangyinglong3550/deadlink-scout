import test from "node:test";
import assert from "node:assert/strict";
import { collectFiles } from "../src/files.js";

const fixtureDir = new URL("./fixtures/docs/", import.meta.url).pathname;

test("collects markdown and html files", async () => {
  const files = await collectFiles([fixtureDir]);
  assert.equal(files.some((file) => file.endsWith("README.md")), true);
  assert.equal(files.some((file) => file.endsWith("guide.md")), true);
  assert.equal(files.some((file) => file.endsWith("index.html")), true);
});
