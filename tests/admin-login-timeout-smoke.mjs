import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../admin.js", import.meta.url), "utf8");
const loginHandler = source.slice(source.indexOf('loginForm.addEventListener("submit"'), source.indexOf('$("#logout-button").addEventListener'));

assert.match(loginHandler, /new AbortController\(\)/, "Admin login must be cancellable");
assert.match(loginHandler, /setTimeout\(\(\) => authController\.abort\(\), 15000\)/, "Auth request must have a 15-second timeout");
assert.match(loginHandler, /signal: authController\.signal/, "Auth fetch must use the abort signal");
assert.match(loginHandler, /Supabase prijava ne odgovara/, "A stalled Auth request must show a clear recovery message");
assert.match(loginHandler, /finally\s*\{\s*button\.disabled = false;/, "Login button must be re-enabled after every outcome");

console.log("Admin login timeout checks passed.");
