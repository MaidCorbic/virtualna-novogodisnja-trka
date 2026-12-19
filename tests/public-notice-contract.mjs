import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const home = read("index.html");
const publicJs = read("public-notice.js");
const publicCss = read("public-notice.css");
const adminHtml = read("admin.html");
const adminJs = read("admin.js");
const adminCss = read("admin.css");

assert.match(home, /id="public-event-notice"/, "The homepage must contain the public organizer notice region.");
assert.match(home, /public-notice\.js\?v=20261219-04/, "The homepage must load the current multi-notice client.");
assert.match(publicJs, /\.order\("created_at",\s*\{\s*ascending:\s*true\s*\}\)/, "Public notices must retain chronological order.");
assert.match(publicJs, /\.limit\(8\)/, "The homepage can show a small stack of current notices.");
assert.match(publicJs, /replaceChildren\(\.\.\.notices\.map\(noticeCard\)\)/, "Each active public notice must render as its own card.");
assert.match(publicCss, /\.public-event-notice-list/, "The public notice stack must have a dedicated responsive layout.");
for (const id of ["public-notice-template","public-notice-preview","public-notice-cancel-edit","public-notices-search","public-notices-filter"]) {
  assert.ok(adminHtml.includes('id="' + id + '"'), "Organizer notice control is missing: " + id);
}
assert.match(adminJs, /const title=\$\("#public-notice-title"\)\.value\.trim\(\),message=\$\("#public-notice-message"\)\.value\.trim\(\)/, "The composer must read the message from its textarea.");
assert.match(adminJs, /public_notice_updated/, "Editing a notice must be audited.");
assert.match(adminJs, /Dupliciraj/, "Organizers must be able to duplicate a notice as a draft.");
assert.match(adminJs, /publicNoticeTemplates/, "The composer must include reusable announcement templates.");
assert.doesNotMatch(adminJs.slice(adminJs.indexOf("function renderPublicNoticeRows"), adminJs.indexOf("async function loadPublicNoticeCenter")), /p\.public_name_consent/, "Notice rendering must not reference an unrelated participant record.");
assert.match(adminCss, /\.public-notice-live-preview/, "The organizer composer must include a styled live preview.");

console.log("Organizer notice contract checks passed.");
