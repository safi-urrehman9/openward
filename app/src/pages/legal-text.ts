/**
 * The three legal pages as plain data, so the in-app screens (#/privacy, #/terms, #/disclaimer) and the
 * static pages the build writes (/privacy/, /terms/, /disclaimer/) can never drift apart.
 *
 * DRAFT: written by the project, not by a lawyer. It is not legal advice. docs/legal-review.md lists what
 * a lawyer should settle before a store listing. If the code's behaviour changes (what is stored, what the
 * connector logs, where it is hosted), change this text in the same commit; test/legal.test.ts guards the
 * storage keys and the hosting facts.
 */

export const LEGAL_VERSION = "1.0";
export const LEGAL_UPDATED = "17 December 2026";
export const CONTACT_URL = "https://github.com/safi-urrehman9/openward/issues";
export const REPO_URL = "https://github.com/safi-urrehman9/openward";

export type LegalSlug = "privacy" | "terms" | "disclaimer";
/** A block is a paragraph (string) or a bullet list (array of strings). */
export type Block = string | string[];
export interface LegalSection { h: string; body: Block[] }
export interface LegalDoc { slug: LegalSlug; title: string; lede: string; sections: LegalSection[] }

export const LEGAL_SLUGS: readonly LegalSlug[] = ["privacy", "terms", "disclaimer"];
export const LEGAL_TITLES: Record<LegalSlug, string> = { privacy: "Privacy policy", terms: "Terms of use", disclaimer: "Medical disclaimer" };

export const PRIVACY: LegalDoc = {
  slug: "privacy",
  title: LEGAL_TITLES.privacy,
  lede: "OpenWard has no accounts, no analytics and no cookies. What you type into a calculator stays on your device.",
  sections: [
    { h: "In short", body: [
      "The web app runs in your browser. Calculations happen on your device, and nothing you enter is sent to us.",
      "We do not ask for your name, email, phone number or location, and we have no way to identify you.",
      "The one exception is the AI connector, described below. If you use it, your AI app sends clinical values to the connector so it can do the arithmetic.",
    ] },
    { h: "What the web app keeps on your device", body: [
      "The app uses your browser's local storage for a few settings and for study progress. This data never leaves your device.",
      ["Your favourite calculators and the ones you opened recently.", "Study progress: which cases, ECG strips and drug questions you have answered, when each is due again, bookmarks, and the days you studied (for the streak).", "Your screen choice (Day, Night or Auto), whether you picked On the ward or Study on Home, and your 3D tour motion choice.", "The last page you opened (its path only, never anything typed into a calculator), shown as a Continue card on Home.", "Whether you have finished the first-visit tour, and how many times you have visited and whether you dismissed the install prompt (used to decide when to offer Add to Home Screen)."],
      "The app also saves its own files in your browser's cache so it works offline. These are the app's code and content, not anything about you.",
      "Values you type into a calculator, and the weight and age you enter in the patient strip, are not saved to local storage. They are held in memory while the page is open and are gone when you reload.",
    ] },
    { h: "The address bar keeps your inputs", body: [
      "After a calculator gives a result, the app writes the inputs into the part of the page address after the # sign, so you can copy a link that reopens the same calculation. Browsers do not send that part of an address to any server.",
      "It does stay in your browser while you use it. It can appear in the open tab, in session restore, and in a bookmark or link you save or share. Do not put anything that identifies a patient into a calculator, and be careful where you paste a share link.",
    ] },
    { h: "What our hosting sees", body: [
      "The website and the connector run on Cloudflare Workers. Like any host, Cloudflare handles the technical details of each request, such as your IP address, browser type and the page requested, in order to deliver the site and protect it from abuse. Cloudflare's own privacy policy covers that processing.",
      "We have turned off request logging and tracing on both Workers. We run no analytics, advertising or tracking tools, and we do not see or keep individual visits. Because of the offline cache, most visits after the first need no connection to the site at all.",
    ] },
    { h: "The AI connector", body: [
      "OpenWard also runs as a connector (an MCP server) that AI apps such as Claude can call. When your AI app uses it, the app sends the clinical values it needs, such as an age, a weight or a lab result, to the connector, and the connector sends back the numbers, warnings and sources.",
      "The connector is stateless. It has no accounts, stores nothing and does not log what it receives. It needs no names or identifiers, so do not send any.",
      "Your conversation with the AI app is handled by that app's provider under its own terms and privacy policy, not ours. What you tell the assistant, and what it sends on your behalf, is between you and that provider.",
    ] },
    { h: "Copy and share buttons", body: [
      "The copy buttons put text on your clipboard. Where it goes after that, a chat, a note or a message, is your choice. Check the text before you paste it. The \"Ask your AI\" text contains the clinical values you entered and the result.",
    ] },
    { h: "Links to other sites", body: [
      "Source citations link to guidelines, drug labels and papers on other websites, and the connector address and code link to GitHub. When you open one, that site's own policy applies. The app does not load anything from other sites while you use it.",
    ] },
    { h: "Patient information", body: [
      "OpenWard does not need and should not receive information that identifies a patient. If you use it at work, your hospital's rules on patient data apply to what you enter, including what you send to an AI app.",
    ] },
    { h: "Children", body: [
      "OpenWard is written for medical students, teachers and doctors. It does not knowingly collect information from anyone, including children.",
    ] },
    { h: "Your choices", body: [
      "Because we hold no personal data about you, there is nothing for us to export, correct or delete. To remove what is kept on your device, clear this site's data in your browser settings. That also removes your study progress.",
    ] },
    { h: "Changes", body: [
      `If the app starts to store or send something new, this page changes first and the date below changes with it. Earlier versions are in the project history at ${REPO_URL}.`,
    ] },
    { h: "Contact", body: [`Questions or concerns: open an issue at ${CONTACT_URL}. Do not include personal or patient information in an issue, because it is public.`] },
  ],
};

export const TERMS: LegalDoc = {
  slug: "terms",
  title: LEGAL_TITLES.terms,
  lede: "OpenWard is a free, open learning and reference tool. These terms say what you can expect from it and what we ask of you.",
  sections: [
    { h: "Using OpenWard", body: [
      "By using the OpenWard website, app or connector you agree to these terms and to the medical disclaimer, which is part of them. If you do not agree, please do not use it.",
      "OpenWard is a project run by its maintainers and contributors. It is free and has no paid tier.",
    ] },
    { h: "What it is for", body: [
      "OpenWard is for education and reference. It helps students, teachers and doctors learn, practise and look up published scores, doses and drug information, with the source shown next to each number.",
      "It is not a medical device, it does not diagnose or treat, and it does not replace a clinician, a local protocol or a product label. Content is unreviewed until a named clinician signs it off. Read the medical disclaimer before relying on any number.",
    ] },
    { h: "What we ask of you", body: [
      ["Check every number against the current local protocol and the product label before it informs care.", "Do not enter names, record numbers, dates of birth or other information that identifies a patient.", "Do not use OpenWard in an emergency in place of established procedures or senior help.", "Do not overload, probe or abuse the website or the connector, or use them to break the law.", "Do not present OpenWard content as medically reviewed or approved unless the page says a named clinician has signed it off."],
    ] },
    { h: "Licences", body: [
      `The source code is released under the MIT licence. The original content written for OpenWard, such as drug pages, evidence notes and documentation, is released under CC BY-SA 4.0. Both are in the repository at ${REPO_URL}, and those licences set out what you may copy and change.`,
      "Drug names, guideline names, scoring-system names and quoted source details belong to their owners. OpenWard cites them to point you to the source, and it is not endorsed by or connected with any publisher, regulator or drug maker named.",
    ] },
    { h: "No warranty", body: [
      "OpenWard is provided as is and as available, without warranties of any kind, express or implied, including accuracy, completeness, fitness for a particular purpose and availability. Calculators are tested against published examples, but published sources can contain errors, change over time or differ between countries, and our transcription can contain mistakes too.",
    ] },
    { h: "Limit of liability", body: [
      "To the fullest extent the law allows, the maintainers and contributors are not liable for any loss or harm arising from your use of, or inability to use, OpenWard, including harm to a patient, loss of data or loss of income. Nothing in these terms limits any liability that cannot be limited by law.",
      "You are responsible for your own clinical decisions.",
    ] },
    { h: "The connector", body: [
      "The connector is offered on a best-effort basis. It may be slowed, limited or switched off at any time, for example to stop abuse or when the free hosting limits are reached. Numbers returned through an AI app are computed by OpenWard's code. The words the AI app wraps around them are the AI's and may be wrong.",
    ] },
    { h: "Changes and ending", body: [
      "We may change the app, the connector or these terms. When the terms change, the date below changes. Using OpenWard after that means you accept the new terms. You can stop at any time. We may stop or restrict access to anyone who abuses the service.",
    ] },
    { h: "Contact", body: [`Questions about these terms: open an issue at ${CONTACT_URL}.`] },
  ],
};

export const DISCLAIMER_DOC: LegalDoc = {
  slug: "disclaimer",
  title: LEGAL_TITLES.disclaimer,
  lede: "OpenWard is educational reference material. It is not a medical device and it is not a substitute for a clinician, a protocol or a product label.",
  sections: [
    { h: "Educational use only", body: [
      ["It is for learning and reference, not for diagnosing, treating or monitoring anyone.", "It is not a medical device and has not been assessed or approved by any regulator.", "It gives no medical advice, and using it does not create a doctor and patient relationship.", "The person using it is responsible for every decision they make."],
    ] },
    { h: "Review status", body: [
      "Everything in OpenWard is unreviewed until a named doctor has signed it off. Each calculator and drug page shows its review status. A page marked unreviewed has not been checked by a clinician, however carefully it was built.",
      "We build from published sources: guidelines, drug labels and original papers. Each formula and dose names its source and the date we read it. Doses are checked against a second source where one can be found.",
    ] },
    { h: "When sources disagree", body: [
      "Where two sources give different doses, OpenWard shows the disagreement and does not pick a winner. A dose marked held, single-source or partly matched needs extra care and a check against your local protocol.",
    ] },
    { h: "Checks before use", body: [
      ["Compare every dose and cut-off with the current local protocol and the product label.", "Scores and doses may not suit your patient: age, pregnancy, kidney or liver disease, interacting drugs, allergies and local resistance patterns all change the right answer.", "Guidelines and labels change. The date we read each source is shown, and it may be out of date by the time you read it.", "Brands, strengths and availability differ between countries."],
    ] },
    { h: "Emergencies", body: [
      "In an emergency, follow your emergency protocol, get senior help and call your local emergency number. Do not wait for, or rely on, this app.",
    ] },
    { h: "AI assistants", body: [
      "If you reach OpenWard through an AI assistant, the numbers come from OpenWard's code, but the explanation around them is written by the assistant and can be wrong or leave things out. Read the cited source for anything that matters.",
    ] },
    { h: "Patients and members of the public", body: [
      "If you are not a medical student or a clinician, please do not use OpenWard to decide on your own care or someone else's. Talk to a doctor or pharmacist.",
    ] },
    { h: "Found a mistake?", body: [`Please tell us: ${CONTACT_URL}. Include the page and the number, and the source if you have one. Do not include patient information.`] },
  ],
};

export const LEGAL_DOCS: Record<LegalSlug, LegalDoc> = { privacy: PRIVACY, terms: TERMS, disclaimer: DISCLAIMER_DOC };
export const isLegalSlug = (s: string): s is LegalSlug => (LEGAL_SLUGS as readonly string[]).includes(s);
