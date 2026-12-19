/**
 * The demo-look exception (docs/DESIGN.md, 1.4): Wardo keeps the working demo's italic second line in the two big
 * headings and its small capital labels, against Hallmark gates 38i and 67. These tests hold the conditions the
 * exception was granted on: capitals come from CSS, never typed, so screen readers read a normal word; the split
 * headings keep a space between their two parts, so the heading's accessible name is two words, not one run-on word.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync("app/src/pages/home-page.ts", "utf8");
const ward = readFileSync("app/src/pages/ward.ts", "utf8");
const look = readFileSync("app/static/css/look.css", "utf8");

test("demo look: capital labels are typed in normal case and set uppercase in CSS", () => {
  for (const src of [home, ward]) assert.doesNotMatch(src, /\{ class: "cap" \}, "[A-Z]{2,}[A-Z ]*"/, "a cap label is typed in capitals");
  for (const src of [home, ward]) assert.doesNotMatch(src, /tile\("[A-Z]{2,}"/, "a tile label is typed in capitals");
  assert.match(look, /\.home-hero \.cap, \.duo-tile \.cap \{[^}]*text-transform: uppercase;/);
});

test("demo look: tracked labels stay short and at most 0.04em", () => {
  for (const m of look.matchAll(/letter-spacing: \.(\d+)em/g)) assert.ok(Number("0." + m[1]) <= 0.04, `letter-spacing .${m[1]}em`);
  for (const m of home.matchAll(/\{ class: "cap" \}, "([^"]+)"/g)) assert.ok(m[1].length <= 14, m[1]);
});

test("demo look: split headings keep a space before the italic line", () => {
  assert.ok(home.includes('h("span", {}, "Learn one ")'));
  assert.ok(ward.includes('h("span", {}, "What is ")'));
});
