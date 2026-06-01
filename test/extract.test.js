import test from "node:test";
import assert from "node:assert/strict";
import { extractAnchors, extractHtmlLinks, extractMarkdownLinks, slugifyHeading } from "../src/extract.js";

test("extracts markdown links and anchors", () => {
  const content = `
# Getting Started

See [guide](./guide.md#install) and <https://example.com>.
![image](./asset.png)
`;

  const links = extractMarkdownLinks(content, "README.md");
  assert.deepEqual(links.map((link) => link.href), ["./guide.md#install", "https://example.com", "./asset.png"]);
  assert.equal(extractAnchors(content).has("getting-started"), true);
});

test("extracts html href and src links", () => {
  const content = `<h2 id="intro">Intro</h2><a href="./page.html#intro">page</a><img src="./hero.png">`;
  const links = extractHtmlLinks(content, "index.html");
  assert.deepEqual(links.map((link) => link.href), ["./page.html#intro", "./hero.png"]);
  assert.equal(extractAnchors(content, "html").has("intro"), true);
});

test("slugifies headings predictably", () => {
  assert.equal(slugifyHeading("Hello, API World!"), "hello-api-world");
});
