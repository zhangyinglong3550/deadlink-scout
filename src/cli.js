#!/usr/bin/env node
import { checkLinks } from "./check.js";
import { extractLinksFromFile } from "./extract.js";
import { collectFiles } from "./files.js";
import { formatTextReport } from "./report.js";

async function main(argv) {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return 0;
  }

  const paths = args.paths.length ? args.paths : ["."];
  const files = await collectFiles(paths, {
    extensions: args.extensions,
    ignores: args.ignore,
  });
  const documents = await Promise.all(files.map((file) => extractLinksFromFile(file)));
  const result = await checkLinks(documents, {
    noRemote: args.noRemote,
    timeoutMs: args.timeout,
  });

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatTextReport(result));
  }

  return result.passed ? 0 : 2;
}

function parseArgs(argv) {
  const args = {
    paths: [],
    ignore: [],
    extensions: undefined,
    timeout: 8000,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];

    if (item === "--help" || item === "-h") args.help = true;
    else if (item === "--json") args.json = true;
    else if (item === "--no-remote") args.noRemote = true;
    else if (item === "--timeout") args.timeout = Number(argv[++index]);
    else if (item === "--ignore") args.ignore.push(...splitList(argv[++index]));
    else if (item === "--ext") args.extensions = new Set(splitList(argv[++index]).map((ext) => (ext.startsWith(".") ? ext : `.${ext}`)));
    else args.paths.push(item);
  }

  return args;
}

function splitList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function printHelp() {
  console.log(`deadlink-scout

Scan Markdown and HTML files for broken links, missing local files, and invalid anchors.

Usage:
  deadlink-scout docs README.md
  deadlink-scout . --no-remote
  deadlink-scout docs --json

Options:
  --json              Print JSON instead of a text report
  --no-remote         Skip HTTP/HTTPS checks
  --timeout <ms>      Remote request timeout, default 8000
  --ignore <names>    Comma-separated directory names to ignore
  --ext <exts>        Comma-separated extensions, default md,markdown,mdx,html,htm
  -h, --help          Show help
`);
}

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
