#!/usr/bin/env node
/**
 * Static-site performance and asset inventory.
 * Reports a baseline without rewriting or deleting project files.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = process.cwd();
const ignoredDirs = new Set([".git", ".vercel", "node_modules"]);
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) walk(path.join(dir, entry.name));
    } else if (entry.isFile()) {
      files.push(path.relative(root, path.join(dir, entry.name)).split(path.sep).join("/"));
    }
  }
}
walk(root);

const byExt = (ext) => files.filter((file) => path.posix.extname(file).toLowerCase() === ext);
const htmlFiles = byExt(".html");
const cssFiles = byExt(".css");
const jsFiles = byExt(".js");
const assetFiles = files.filter((file) => file.startsWith("assets/"));
const sizeOf = (file) => fs.statSync(path.join(root, file)).size;
const totalBytes = (list) => list.reduce((sum, file) => sum + sizeOf(file), 0);

const missing = [];
function resolveLocal(raw, fromFile, kind) {
  const value = raw.trim().replace(/^['"]|['"]$/g, "");
  if (!value || /^(?:[a-z]+:|\/\/|#|data:|blob:|javascript:|mailto:|tel:)/i.test(value)) return;
  if (/\$\{|^var\(/i.test(value)) return;
  const clean = decodeURIComponent(value.split(/[?#]/, 1)[0]);
  if (!clean) return;
  const target = clean.startsWith("/")
    ? path.posix.normalize(clean.slice(1))
    : path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), clean));
  if (target === "." || target === "") return;
  const absolute = path.join(root, target);
  if (!fs.existsSync(absolute)) missing.push({ from: fromFile, reference: value, kind, target });
}
for (const file of htmlFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  for (const match of source.matchAll(/\b(?:src|href|poster|data-src)\s*=\s*["']([^"']+)["']/gi)) {
    resolveLocal(match[1], file, "html");
  }
}
for (const file of cssFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  for (const match of source.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)) {
    resolveLocal(match[2], file, "css-url");
  }
  for (const match of source.matchAll(/@import\s+(?:url\()?\s*["']([^"']+)["']/gi)) {
    resolveLocal(match[1], file, "css-import");
  }
}

const hashes = new Map();
for (const file of assetFiles) {
  const digest = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex");
  if (!hashes.has(digest)) hashes.set(digest, []);
  hashes.get(digest).push(file);
}
const duplicateAssets = [...hashes.values()].filter((group) => group.length > 1);
const largestAssets = assetFiles.map((file) => ({ path: file, bytes: sizeOf(file) }))
  .sort((a, b) => b.bytes - a.bytes).slice(0, 15);
const sourceText = [...htmlFiles, ...cssFiles, ...jsFiles]
  .map((file) => fs.readFileSync(path.join(root, file), "utf8"))
  .join("\\n");
const unreferencedAssetCandidates = assetFiles.filter((file) => {
  const basename = path.posix.basename(file);
  return !sourceText.includes(file) && !sourceText.includes(basename);
});
// CSS candidates are report-only: dynamic loading and runtime-generated paths
// can make a stylesheet appear unused even when the site still needs it.
const unreferencedCssCandidates = cssFiles.filter((file) => {
  const basename = path.posix.basename(file);
  return !sourceText.includes(file) && !sourceText.includes(basename);
});
const oversizedAssets = assetFiles.map((file) => ({ path: file, bytes: sizeOf(file) }))
  .filter((item) => item.bytes >= 500 * 1024).sort((a, b) => b.bytes - a.bytes);
// Missing intrinsic dimensions are reported, not auto-fixed: remote and
// responsive images need verified dimensions before changing layout behavior.
const imagesMissingDimensions = [];
for (const file of htmlFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  for (const match of source.matchAll(/<img\b([^>]*)>/gi)) {
    const attrs = Object.fromEntries(
      [...match[1].matchAll(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
        .map((attr) => [attr[1].toLowerCase(), attr[2] ?? attr[3] ?? attr[4] ?? ""])
    );
    if (attrs.width && attrs.height) continue;
    imagesMissingDimensions.push({
      file,
      source: attrs.src ?? attrs["data-src"] ?? attrs["data-lazy-src"] ?? null,
      width: attrs.width ?? null,
      height: attrs.height ?? null,
      loading: attrs.loading ?? null,
      fetchpriority: attrs.fetchpriority ?? null
    });
  }
}

const result = {
  generatedAt: new Date().toISOString(),
  inventory: {
    files: files.length,
    html: htmlFiles.length,
    css: cssFiles.length,
    javascript: jsFiles.length,
    assets: assetFiles.length,
    htmlBytes: totalBytes(htmlFiles),
    cssBytes: totalBytes(cssFiles),
    javascriptBytes: totalBytes(jsFiles),
    assetBytes: totalBytes(assetFiles)
  },
  localReferenceAudit: { missingCount: missing.length, missing: missing.slice(0, 200) },
  duplicateAssets,
  unreferencedAssetCandidates,
  unreferencedCssCandidates,
  oversizedAssets,
  imagesMissingDimensions,
  largestAssets
};
const outputArg = process.argv.find((arg) => arg.startsWith("--output="));
if (outputArg) fs.writeFileSync(outputArg.slice("--output=".length), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
if (missing.length) {
  console.error("\nStatic asset audit failed: unresolved local references were found.");
  process.exitCode = 1;
}
if (unreferencedAssetCandidates.length) {
  console.warn("\nPotentially unreferenced assets are report-only; verify dynamic usage before removing anything.");
}
