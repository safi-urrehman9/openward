# Legal pages: what a lawyer should settle

The privacy policy, terms and medical disclaimer (`app/src/pages/legal-text.ts`, shown at `#/privacy`, `#/terms`, `#/disclaimer` and as plain pages at `/privacy/`, `/terms/`, `/disclaimer/`) were written by the project from what the code does. They are a draft, not legal advice. Before an App Store or Play listing, have a lawyer in the operator's country read them and settle:

1. **Who the operator is.** The text says "the maintainers". A listing needs a named legal person (an individual developer or a company) and a contact address. Only a GitHub issues link is given now.
2. **Governing law and disputes.** The terms have none. Pick the country and courts.
3. **Liability and warranty wording.** The "as is" and limit-of-liability clauses are standard drafting, not checked against local consumer law. Some countries do not allow some limits.
4. **Medical-device status.** The disclaimer says OpenWard is not a medical device. Whether software that computes doses and scores falls under a device regime (for example India's Medical Devices Rules, EU MDR, US FDA clinical decision support guidance) depends on its intended use and claims. Get an opinion before listing in a medical category, and check each store's current rules for medical and health apps.
5. **Privacy law.** The app collects no personal data, but Cloudflare processes IP addresses to serve it, and the connector receives clinical values. Confirm whether notices under India's DPDP Act, GDPR or other laws are needed, and whether a data-processing note for Cloudflare is wise.
6. **Store forms.** Apple's privacy "nutrition labels" and Google Play's Data safety and health-app declarations are filled in separately from these pages and must agree with them.
7. **Content licences.** MIT for code and CC BY-SA 4.0 for original content are as stated in the repo. Confirm that third-party source details quoted in drug pages are used within their publishers' terms.
8. **Children and age rating.** The pages say the app is for students, teachers and doctors. Confirm the age rating a store will assign.

If the code starts to store or send anything new, change `legal-text.ts` in the same commit. `test/legal.test.ts` fails when a new storage key or network call appears.
