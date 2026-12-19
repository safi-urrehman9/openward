/**
 * AI app links for "Ask your AI" (kept tiny: the calculator page is in the start-up bundle).
 * "Ask your AI": the app works out the answer on the device, then copies it with its sources as a prompt
 * for any AI chat app. Works on free plans and offline (until the paste), because the AI only explains
 * numbers it is given; it never needs a connector or has to open a link. Nothing is sent anywhere by
 * the app: the text goes to the clipboard and the user chooses where to paste it.
 */
import type { H } from "./dom.js";

/** Plain home pages only: no prompt in the address, so no clinical values reach a third party unless the user pastes them. */
export const AI_APPS: ReadonlyArray<readonly [string, string]> = [
  ["ChatGPT", "https://chatgpt.com/"],
  ["Gemini", "https://gemini.google.com/app"],
  ["Claude", "https://claude.ai/new"],
  ["Grok", "https://grok.com/"],
];

/** "Paste it into ChatGPT, Gemini, Claude or Grok", each name a link that opens in a new tab. */
export function aiAppLinks(h: H): HTMLElement {
  const kids: Array<Node | string> = ["Paste it into "];
  AI_APPS.forEach(([name, url], i) => {
    if (i) kids.push(i === AI_APPS.length - 1 ? " or " : ", ");
    kids.push(h("a", { href: url, target: "_blank", rel: "noopener noreferrer", "data-ai-app": name }, name));
  });
  kids.push(", or any AI app.");
  return h("span", { class: "ai-apps" }, ...kids);
}

