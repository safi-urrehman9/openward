/** About page: privacy, connector address, review count and versions. */
import { CALCULATORS, DATA_VERSION, DISCLAIMER } from "../../../src/calc.js";
import { APP_NAME, APP_VERSION, type Ctx } from "../dom.js";
import { CONNECTOR_URL } from "../model.js";
import { copyWithFeel } from "../feel.js";

export function aboutPage({ h, env, look, install }: Ctx): HTMLElement {
  const copyNote = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  const copyBtn = h("button", { type: "button", id: "connector-copy" }, "Copy address");
  copyBtn.addEventListener("click", () => { void copyWithFeel(copyBtn, env.copy, CONNECTOR_URL, () => { copyNote.textContent = "Address copied"; }, () => { copyNote.textContent = "Could not copy. Select the address and copy it."; }); });
  const reviewed = CALCULATORS.filter((c) => c.review.status === "reviewed").length;
  const sec = (id: string, title: string, ...kids: Array<HTMLElement | null>) => h("section", { class: "about-sec", "aria-labelledby": `${id}-h` }, h("h2", { id: `${id}-h` }, title), ...kids);
  return h("main", { id: "main", class: "about" },
    h("h1", {}, `About ${APP_NAME}`),
    h("p", { class: "lede" }, "Clinical scores, dose tools, drug pages, ECG strips and practice cases for the ward, the emergency department and study. Every number comes from a named guideline, drug label or paper. It works offline."),
    sec("settings", "Settings",
      look ? look() : null,
      install ? install() : null,
      h("a", { href: "#/study", class: "row-b" }, h("span", {}, h("b", {}, "Study and review")), h("span", { "aria-hidden": "true" }, "\u203a")),
      h("a", { href: "#/world", class: "row-b" }, h("span", {}, h("b", {}, "Take the tour")), h("span", { "aria-hidden": "true" }, "\u203a"))),
    sec("privacy", "Privacy",
      h("ul", { class: "plain-list" },
        h("li", {}, "No accounts, no analytics, no cookies."),
        h("li", {}, "Nothing you type leaves this device. Patient values are never stored."),
        h("li", {}, "Favourites, bookmarks and study progress stay in this browser only."))),
    sec("review", "Clinical review",
      h("p", {}, h("strong", { id: "review-count" }, `${reviewed} of ${CALCULATORS.length}`), " calculators have been signed off by a clinician."),
      h("p", {}, "The rest say unreviewed on their page. Check every value against your local protocol and the product label.")),
    h("section", { class: "connector about-sec", id: "ai", "aria-labelledby": "ai-h" },
      h("h2", { id: "ai-h" }, "Use with your AI assistant"),
      h("p", {}, "This app works on its own and offline. The connector is a separate, optional service. It lets an AI assistant run the same calculators instead of doing the arithmetic itself."),
      h("p", { class: "meta" }, "Connector address (no sign-in needed):"),
      h("div", { class: "connector-url" }, h("code", { id: "connector-url" }, CONNECTOR_URL), copyBtn),
      copyNote,
      h("ol", { class: "connector-steps" },
        h("li", {}, "In Claude, open Settings, then Connectors, then Add custom connector."),
        h("li", {}, "Paste the address above and save. Other assistants that accept custom connectors use the same address."),
        h("li", {}, "Ask for a score or a dose in plain words. The assistant calls the connector and shows the sources it returns.")),
      h("p", { class: "meta" }, "The connector is not this app. Your assistant sends it the values you give; this app never does. Leave out names and other identifiers.")),
    sec("versions", "Versions", h("p", {}, `App ${APP_VERSION} · data ${DATA_VERSION}`)),
    h("p", { class: "disclaimer" }, DISCLAIMER),
    h("nav", { class: "about-links", "aria-label": "Legal pages" },
      h("a", { href: "./privacy/" }, "Privacy"), h("a", { href: "./terms/" }, "Terms"), h("a", { href: "./disclaimer/" }, "Medical disclaimer")));
}
