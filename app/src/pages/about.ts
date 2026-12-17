/** About page: privacy, connector address, review count and versions. */
import { CALCULATORS, DATA_VERSION, DISCLAIMER } from "../../../src/calc.js";
import { APP_NAME, APP_VERSION, type Ctx } from "../dom.js";
import { CONNECTOR_URL } from "../model.js";

export function aboutPage({ h }: Ctx): HTMLElement {
  const reviewed = CALCULATORS.filter((c) => c.review.status === "reviewed").length;
  return h("main", { id: "main" },
    h("h1", {}, `About ${APP_NAME}`),
    h("p", {}, "Free, open clinical calculators and dose tools. Every number comes from a named guideline, drug label or original paper, and every calculator has a public test suite built from those sources."),
    h("h2", {}, "Use it from your AI assistant"),
    h("p", {}, "The same calculators work inside Claude and other assistants that take custom connectors. Add this address as a custom connector; no sign-in is needed:"),
    h("p", {}, h("code", {}, CONNECTOR_URL)),
    h("h2", {}, "Privacy"),
    h("p", {}, "Everything runs on this device. Nothing you type is sent anywhere: there are no accounts, no analytics and no cookies. Favourites, recently opened calculators, bookmarks and study progress are kept on this device only, and patient values are never stored. A share link keeps the inputs after the # sign, which browsers do not send to servers."),
    h("h2", {}, "Clinical review"),
    h("p", {}, `${reviewed} of ${CALCULATORS.length} calculators have been signed off by a clinician. The rest are marked unreviewed on their page.`),
    h("h2", {}, "Versions"),
    h("p", {}, `App ${APP_VERSION} · data ${DATA_VERSION}`),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
