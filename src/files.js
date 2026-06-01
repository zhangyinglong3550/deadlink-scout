import { readdir, stat } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const DEFAULT_EXTENSIONS = new Set([".md", ".markdown", ".mdx", ".html", ".htm"]);
const DEFAULT_IGNORES = new Set([".git", "node_modules", "dist", "build", "coverage", ".next", ".nuxt"]);

export async function collectFiles(paths, options = {}) {
  const extensions = new Set(options.extensions || DEFAULT_EXTENSIONS);
  const ignores = new Set([...(options.ignores || []), ...DEFAULT_IGNORES]);
  const results = [];

  for (const path of paths) {
    await walk(path, { extensions, ignores, root: path }, results);
  }

  return [...new Set(results)].sort();
}

async function walk(path, context, results) {
  const info = await stat(path);

  if (info.isFile()) {
    if (context.extensions.has(extname(path).toLowerCase())) {
      results.push(path);
    }
    return;
  }

  if (!info.isDirectory()) return;

  const entries = await readdir(path, { withFileTypes: true });
  for (const entry of entries) {
    if (context.ignores.has(entry.name)) continue;
    await walk(join(path, entry.name), context, results);
  }
}

export function displayPath(path, cwd = process.cwd()) {
  const value = relative(cwd, path);
  return value || ".";
}
