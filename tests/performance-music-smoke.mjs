import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const countdown = await readFile(new URL("../new-year-countdown.js", import.meta.url), "utf8");
const markupForStyles = html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");
const stylesheetLinks = [...markupForStyles.matchAll(/<link\b[^>]*>/gi)].map(match => match[0]).filter(link => /\brel=["']stylesheet["']/.test(link));
const blockingStyles = stylesheetLinks.filter(link => !/\bmedia=["']print["']/.test(link));
const deferredStyles = stylesheetLinks.filter(link => /\bmedia=["']print["']/.test(link));

assert.ok(deferredStyles.length >= 60, "expected at least 60 non-render-blocking stylesheets, got " + deferredStyles.length);
assert.ok(blockingStyles.length <= 15, "expected no more than 15 critical stylesheets, got " + blockingStyles.length);
assert.ok((html.match(/<noscript><link rel="stylesheet"/g) || []).length >= 60, "deferred stylesheets must retain no-JS fallbacks");
assert.equal((html.match(/<noscript>/gi) || []).length, html.split("</noscript>").length - 1,
  "all noscript stylesheet fallbacks must be properly closed");
assert.match(countdown, /const frameInterval = 1000 \/ 24/, "fireworks must cap rendering at 24 FPS");
assert.match(countdown, /const count = mobile\.matches \? 14 : 20/, "fireworks must use a reduced particle count");
assert.match(countdown, /const limit = mobile\.matches \? 32 : 48/, "fireworks must cap active particles");
assert.match(countdown, /mobile\.matches \? 6000 : 4800/, "fireworks bursts must be less frequent");
assert.match(countdown, /ctx\.shadowBlur = 0/, "fireworks must avoid expensive per-particle glow filters");

console.log("First-load performance smoke checks passed: " + deferredStyles.length + " deferred styles, " + blockingStyles.length + " critical styles.\n");
