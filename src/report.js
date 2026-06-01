import { displayPath } from "./files.js";

export function formatTextReport(result, options = {}) {
  const cwd = options.cwd || process.cwd();
  const lines = [
    "deadlink-scout report",
    "",
    `Files checked: ${result.checkedFiles}`,
    `Links checked: ${result.checkedLinks}`,
    `Status: ${result.passed ? "PASS" : "FAIL"}`,
  ];

  if (result.issues.length) {
    lines.push("", "Issues");
    for (const issue of result.issues) {
      lines.push(`  - ${displayPath(issue.source, cwd)}:${issue.line} ${issue.type} ${issue.href}`);
      lines.push(`    ${issue.message}`);
    }
  }

  return `${lines.join("\n")}\n`;
}
