import { readFileSync, readdirSync } from "node:fs";

/** styles.css (tokens, base, themes) followed by every css/*.css area file, in the order index.html links them. */
export function allCss(): string {
  const dir = new URL("../../app/static/", import.meta.url);
  const areas = readdirSync(new URL("css/", dir)).filter((f) => f.endsWith(".css")).sort();
  return [readFileSync(new URL("styles.css", dir), "utf8"), ...areas.map((f) => readFileSync(new URL(`css/${f}`, dir), "utf8"))].join("\n");
}

/** The stylesheet links in index.html, in order. */
export function linkedCss(): string[] {
  const html = readFileSync(new URL("../../app/static/index.html", import.meta.url), "utf8");
  return [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
}
