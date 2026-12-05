#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const errors = [];

function fail(file, line, message) {
  const loc = line ? `${file}:${line}` : file;
  errors.push(`[HYGIENE] ${loc} - ${message}`);
}

const licensePath = path.join(ROOT, "LICENSE");
if (!fs.existsSync(licensePath)) {
  fail("LICENSE", 0, "Missing root MIT LICENSE file");
} else {
  const licenseText = fs.readFileSync(licensePath, "utf8");
  if (!licenseText.includes("MIT License")) {
    fail("LICENSE", 1, "Root LICENSE does not contain MIT License header");
  }
}

const pkgPath = path.join(ROOT, "package.json");
if (fs.existsSync(pkgPath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  for (const dep of ["@bloxchain/contracts", "@bloxchain/sdk"]) {
    const ver = pkg.dependencies?.[dep];
    if (!ver) {
      fail("package.json", 0, `Missing required dependency ${dep}`);
    } else if (/^[\^~]/.test(ver)) {
      fail(
        "package.json",
        0,
        `${dep} must be an exact version pin (found "${ver}")`,
      );
    }
  }
}

const scratchPaths = ["public/assets/aistudio"];
for (const rel of scratchPaths) {
  if (fs.existsSync(path.join(ROOT, rel))) {
    fail(
      rel,
      0,
      "Internal scratch directory must not be shipped in the repository",
    );
  }
}

const docFiles = [
  "README.md",
  "FEEDBACK.md",
  "SECURITY.md",
  "AI_USAGE.md",
  "PARKING_LOT.md",
  "docs/ARCHITECTURE.md",
  "docs/DEMO_SCRIPT.md",
  "docs/EVIDENCE.md",
  "docs/RESULTS.md",
  "docs/THREAT_MODEL.md",
];

const PLACEHOLDER_RE = /\b(TODO|TBD|FIXME)\b|<user>|<repo>|@handle/i;
const AGENT_CONFIG_RE = /\bAGENTS\.md\b|\.aistudio\b/;
const OVERCLAIM_RE =
  /\b(100%\s*secure|unhackable|guaranteed\s+safe|zero\s+risk|bulletproof)\b/i;
const SECRET_RE =
  /(PRIVATE_KEY\s*=\s*["']?0x[a-fA-F0-9]{64}|ghp_[a-zA-Z0-9]{20,}|sk-[a-zA-Z0-9]{20,})/;
const LINK_RE = /\[[^\]]+\]\(([^)]+)\)/g;

for (const rel of docFiles) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    fail(rel, 0, "Expected judge-facing documentation file is missing");
    continue;
  }

  const content = fs.readFileSync(abs, "utf8");
  const lines = content.split(/\r?\n/);

  lines.forEach((lineText, idx) => {
    const lineNo = idx + 1;

    if (lineText.includes("\u2014")) {
      fail(
        rel,
        lineNo,
        "Forbidden em dash (U+2014) found; use plain punctuation instead",
      );
    }
    if (PLACEHOLDER_RE.test(lineText)) {
      fail(
        rel,
        lineNo,
        `Unresolved placeholder detected: "${lineText.trim().slice(0, 80)}"`,
      );
    }
    if (AGENT_CONFIG_RE.test(lineText)) {
      fail(
        rel,
        lineNo,
        "Internal agent config reference found in public documentation",
      );
    }
    if (OVERCLAIM_RE.test(lineText)) {
      fail(rel, lineNo, "Unhedged security overclaim detected");
    }
    if (SECRET_RE.test(lineText)) {
      fail(rel, lineNo, "Potential secret or private key material detected");
    }

    let match;
    LINK_RE.lastIndex = 0;
    while ((match = LINK_RE.exec(lineText)) !== null) {
      const target = match[1].trim().replace(/^</, "").replace(/>$/, "");
      if (
        !target ||
        target.startsWith("http://") ||
        target.startsWith("https://") ||
        target.startsWith("mailto:") ||
        target.startsWith("#")
      ) {
        continue;
      }
      const cleanTarget = target.split("#")[0].split("?")[0];
      if (!cleanTarget) continue;
      const resolved = path.resolve(path.dirname(abs), cleanTarget);
      if (!fs.existsSync(resolved)) {
        fail(rel, lineNo, `Broken local Markdown link target: "${target}"`);
      }
    }
  });
}

function scanSourceForSecrets(dirRel) {
  const dirAbs = path.join(ROOT, dirRel);
  if (!fs.existsSync(dirAbs)) return;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const childRel = path.join(dirRel, entry.name);
    const childAbs = path.join(ROOT, childRel);
    if (entry.isDirectory()) {
      scanSourceForSecrets(childRel);
    } else if (/\.(ts|tsx|js|mjs|json)$/.test(entry.name)) {
      const text = fs.readFileSync(childAbs, "utf8");
      const lines = text.split(/\r?\n/);
      lines.forEach((lineText, idx) => {
        if (SECRET_RE.test(lineText)) {
          fail(
            childRel,
            idx + 1,
            "Hardcoded private key or secret token detected in source file",
          );
        }
      });
    }
  }
}

for (const dir of [
  "app",
  "components",
  "lib",
  "stores",
  "types",
  "scripts",
  "harness",
]) {
  scanSourceForSecrets(dir);
}

if (errors.length > 0) {
  console.error(`Hygiene check failed with ${errors.length} issue(s):\n`);
  for (const err of errors) {
    console.error(`  ${err}`);
  }
  process.exit(1);
}

console.log(
  `Hygiene check passed: MIT LICENSE verified, ${docFiles.length} docs clean (zero TODOs, zero em dashes, zero broken links, zero secrets).`,
);
