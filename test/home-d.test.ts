import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { allCss } from "./css-all.js";

function setup(store = new Map<string, string>()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {}, copy: async () => {},
    clock: { now: () => Date.UTC(2026, 11, 17, 6), tzOffsetMin: () => 0 },
  });
  return { doc, app, store };
}

test("ward home: search, the situation rail with six cards, a link to all emergency tools", async () => {
  const { doc, app } = setup(new Map([["ow.mode", "ward"]]));
  await app.render("#/");
  assert.ok(doc.getElementById("search"));
  assert.equal(doc.querySelectorAll("#ward-rail a.sit").length, 6);
  assert.equal(doc.getElementById("em-all")!.getAttribute("href"), "#/emergency");
  assert.equal(doc.getElementById("em-all")!.textContent!.replace("\u203a", ""), "All emergency tools");
});

test("study home: first visit explains itself in one line", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  assert.match(doc.getElementById("today-line")!.textContent!, /Nothing answered yet/);
});

test("emergency: Last used lists the last three tools, newest first; empty state explains", async () => {
  const empty = setup();
  await empty.app.render("#/emergency");
  assert.match(empty.doc.querySelector("#em-last .em-empty")!.textContent!, /appear here/);
  const store = new Map([["cc.recent", JSON.stringify(["gcs", "nihss", "news2", "qsofa"])]]);
  const { doc, app } = setup(store);
  await app.render("#/emergency");
  const hrefs = [...doc.querySelectorAll("#em-last a.em-tile")].map((a) => a.getAttribute("href"));
  assert.deepEqual(hrefs, ["#/c/gcs", "#/c/nihss", "#/c/news2"]);
  const box = doc.getElementById("em-search") as HTMLInputElement;
  box.value = "gcs"; box.dispatchEvent(new doc.defaultView!.Event("input", { bubbles: true }));
  assert.equal((doc.getElementById("em-last") as HTMLElement).hidden, true);
});

test("CSS: ward page leaves room above the tab bar; switch segments are 56 px", () => {
  const css = allCss();
  assert.match(css, /main\.emergency \{[^}]*padding-bottom: calc\(var\(--tabs-h\) \+ 6rem/);
  assert.match(css, /\.mode-btn \{[^}]*min-height: 56px/);
  assert.doesNotMatch(css, /animation: sweep/);
});
