/** The privacy policy, terms of use and medical disclaimer inside the app. Text lives in legal-text.ts. */
import type { Ctx } from "../dom.js";
import { LEGAL_DOCS, LEGAL_SLUGS, LEGAL_TITLES, LEGAL_UPDATED, LEGAL_VERSION, type LegalSlug } from "./legal-text.js";

export function legalPage({ h }: Ctx, slug: LegalSlug): HTMLElement {
  const d = LEGAL_DOCS[slug];
  return h("main", { id: "main", class: "legal" },
    h("h1", {}, d.title),
    h("p", { class: "lede" }, d.lede),
    h("p", { class: "legal-meta" }, `Version ${LEGAL_VERSION} · updated ${LEGAL_UPDATED} · draft, not legal advice`),
    ...d.sections.flatMap((s) => [
      h("h2", {}, s.h),
      ...s.body.map((b) => (typeof b === "string" ? h("p", {}, b) : h("ul", {}, ...b.map((li) => h("li", {}, li))))),
    ]),
    h("nav", { class: "legal-links", "aria-label": "Legal pages" },
      ...LEGAL_SLUGS.filter((x) => x !== slug).flatMap((x, i) => [i ? " · " : "", h("a", { href: `#/${x}` }, LEGAL_TITLES[x])])),
  );
}
