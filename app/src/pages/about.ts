/** About page: privacy, connector address, review count and versions. */
import { CALCULATORS, DATA_VERSION, DISCLAIMER } from "../../../src/calc.js";
import { APP_NAME, APP_VERSION, type Ctx } from "../dom.js";
import { CONNECTOR_URL } from "../model.js";

export function aboutPage({ h, env }: Ctx): HTMLElement {
  const copyNote = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  const copyBtn = h("button", { type: "button", id: "connector-copy" }, "Copy address");
  copyBtn.addEventListener("click", () => { env.copy(CONNECTOR_URL).then(() => { copyNote.textContent = "Address copied"; copyBtn.textContent = "Copied"; }, () => { copyNote.textContent = "Could not copy. Select the address and copy it."; }); });
  const reviewed = CALCULATORS.filter((c) => c.review.status === "reviewed").length;
  return h("main", { id: "main" },
    h("h1", {}, `About ${APP_NAME}`),
    h("p", {}, "Free, open clinical calculators and dose tools. Every number comes from a named guideline, drug label or original paper, and every calculator has a public test suite built from those sources."),
    h("section", { class: "connector", id: "ai", "aria-labelledby": "ai-h" },
      h("h2", { id: "ai-h" }, "Use with your AI assistant"),
      h("p", {}, "This app works on its own and offline. The connector is a separate, optional service: it lets an AI assistant run the same calculators instead of doing the arithmetic itself."),
      h("p", { class: "meta" }, "Connector address (no sign-in needed):"),
      h("div", { class: "connector-url" }, h("code", { id: "connector-url" }, CONNECTOR_URL), copyBtn),
      copyNote,
      h("ol", { class: "connector-steps" },
        h("li", {}, "In Claude, open Settings, then Connectors, then Add custom connector."),
        h("li", {}, "Paste the address above and save. Other assistants that accept custom connectors use the same address."),
        h("li", {}, "Ask for a score or a dose in plain words. The assistant calls the connector and shows the sources it returns.")),
      h("p", { class: "meta" }, "The connector is not this app: your assistant sends it the values you give, and the app on this device never does. Leave out names and other identifiers.")),
    h("h2", {}, "Privacy"),
    h("p", {}, "Everything runs on this device. Nothing you type is sent anywhere: there are no accounts, no analytics and no cookies. Favourites, recently opened calculators, bookmarks and study progress are kept on this device only, and patient values are never stored. A share link keeps the inputs after the # sign, which browsers do not send to servers."),
    h("h2", {}, "Clinical review"),
    h("p", {}, `${reviewed} of ${CALCULATORS.length} calculators have been signed off by a clinician. The rest are marked unreviewed on their page.`),
    h("h2", {}, "Versions"),
    h("p", {}, `App ${APP_VERSION} · data ${DATA_VERSION}`),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
