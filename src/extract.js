import { readFile } from "node:fs/promises";
import { extname } from "node:path";

export async function extractLinksFromFile(path) {
  const content = await readFile(path, "utf8");
  const type = [".html", ".htm"].includes(extname(path).toLowerCase()) ? "html" : "markdown";
  return {
    path,
    content,
    anchors: extractAnchors(content, type),
    links: type === "html" ? extractHtmlLinks(content, path) : extractMarkdownLinks(content, path),
  };
}

export function extractMarkdownLinks(content, source) {
  const matches = [];
  const patterns = [
    /!?\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,
    /<((?:https?:\/\/|\.{0,2}\/|#)[^>\s]+)>/g,
  ];

  for (const pattern of patterns) {
    for (const match of content.matchAll(pattern)) {
      matches.push({
        index: match.index,
        link: createLink(match[1], source, lineOf(content, match.index)),
      });
    }
  }

  return matches
    .sort((left, right) => left.index - right.index)
    .map((match) => match.link)
    .filter((link) => shouldCheck(link.href));
}

export function extractHtmlLinks(content, source) {
  const links = [];
  const pattern = /\b(?:href|src)=["']([^"']+)["']/gi;

  for (const match of content.matchAll(pattern)) {
    links.push(createLink(match[1], source, lineOf(content, match.index)));
  }

  return links.filter((link) => shouldCheck(link.href));
}

export function extractAnchors(content, type = "markdown") {
  const anchors = new Set();
  const htmlIdPattern = /\bid=["']([^"']+)["']/gi;
  for (const match of content.matchAll(htmlIdPattern)) {
    anchors.add(normalizeAnchor(match[1]));
  }

  if (type === "markdown") {
    const headingPattern = /^(#{1,6})\s+(.+)$/gm;
    for (const match of content.matchAll(headingPattern)) {
      anchors.add(slugifyHeading(match[2]));
    }
  }

  return anchors;
}

export function slugifyHeading(heading) {
  return heading
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

export function normalizeAnchor(anchor) {
  return decodeURIComponent(String(anchor).replace(/^#/, "")).toLowerCase();
}

function createLink(rawHref, source, line) {
  const [hrefWithoutFragment, fragment] = rawHref.split("#");
  return {
    href: rawHref,
    target: hrefWithoutFragment,
    fragment: fragment ? normalizeAnchor(fragment) : "",
    source,
    line,
  };
}

function shouldCheck(href) {
  return Boolean(href) && !/^(mailto:|tel:|javascript:|data:)/i.test(href);
}

function lineOf(content, index = 0) {
  return content.slice(0, index).split(/\r?\n/).length;
}
