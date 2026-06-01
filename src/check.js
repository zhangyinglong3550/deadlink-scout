import { access, readFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { extractAnchors } from "./extract.js";

export async function checkLinks(documents, options = {}) {
  const checker = new LinkChecker(documents, options);
  return checker.run();
}

class LinkChecker {
  constructor(documents, options) {
    this.documents = documents;
    this.options = options;
    this.cache = new Map();
  }

  async run() {
    const issues = [];

    for (const document of this.documents) {
      for (const link of document.links) {
        const issue = await this.checkLink(link, document);
        if (issue) issues.push(issue);
      }
    }

    return {
      passed: issues.length === 0,
      checkedFiles: this.documents.length,
      checkedLinks: this.documents.reduce((sum, document) => sum + document.links.length, 0),
      issues,
    };
  }

  async checkLink(link, document) {
    if (/^https?:\/\//i.test(link.href)) {
      return this.checkRemote(link);
    }

    return this.checkLocal(link, document);
  }

  async checkRemote(link) {
    if (this.options.noRemote) return null;

    const cacheKey = `remote:${link.href}`;
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.options.timeoutMs || 8000);

    try {
      const response = await fetch(link.href, {
        method: "HEAD",
        redirect: "follow",
        signal: controller.signal,
        headers: { "User-Agent": "deadlink-scout" },
      });
      clearTimeout(timeout);

      const issue = response.ok ? null : makeIssue("remote-status", link, `HTTP ${response.status}`);
      this.cache.set(cacheKey, issue);
      return issue;
    } catch (headError) {
      try {
        const response = await fetch(link.href, {
          method: "GET",
          redirect: "follow",
          signal: controller.signal,
          headers: { "User-Agent": "deadlink-scout" },
        });
        clearTimeout(timeout);

        const issue = response.ok ? null : makeIssue("remote-status", link, `HTTP ${response.status}`);
        this.cache.set(cacheKey, issue);
        return issue;
      } catch (getError) {
        clearTimeout(timeout);
        const issue = makeIssue("remote-error", link, getError.name === "AbortError" ? "Request timed out" : getError.message);
        this.cache.set(cacheKey, issue);
        return issue;
      }
    }
  }

  async checkLocal(link, document) {
    const targetPath = link.target
      ? resolve(dirname(document.path), decodeURIComponent(link.target))
      : document.path;
    const normalizedPath = normalize(targetPath);

    try {
      await access(normalizedPath);
    } catch {
      return makeIssue("missing-file", link, `Missing file: ${normalizedPath}`);
    }

    if (!link.fragment) return null;

    const anchors = await this.getAnchors(normalizedPath);
    if (!anchors.has(link.fragment)) {
      return makeIssue("missing-anchor", link, `Missing anchor: #${link.fragment}`);
    }

    return null;
  }

  async getAnchors(path) {
    const cacheKey = `anchors:${path}`;
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

    const content = await readFile(path, "utf8");
    const type = [".html", ".htm"].includes(extname(path).toLowerCase()) ? "html" : "markdown";
    const anchors = extractAnchors(content, type);
    this.cache.set(cacheKey, anchors);
    return anchors;
  }
}

function makeIssue(type, link, message) {
  return {
    type,
    source: link.source,
    line: link.line,
    href: link.href,
    message,
  };
}
