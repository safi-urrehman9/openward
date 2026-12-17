# Data model and governance

## Objects
- **Citation**: `{id, kind, title, publisher, edition, url, accessed, doi?, pmid?}`. Kinds: guideline, drug-label, original-paper, review, formulary, institutional-protocol, reference-calculator. One record per source edition; a new edition gets a new id, the old one stays for audit.
- **SourcedConstant**: `{value, unit, citation, locator, note?}`. `locator` quotes or points to the exact line/table in the source.
- **CalculatorSpec**: `{id, version, name, category, summary, inputs[], citations[], limitations[], review, compute}`. `inputs` drive validation, the MCP JSON schema and (later) the web form, so there is one source of truth.
- **Result**: `{calculator, calculatorVersion, dataVersion, outputs, interpretation[], warnings[], citations[], disclaimer}`. Every output lists the citations it depends on.

## Versioning
- `DATA_VERSION` (date + counter) changes when any constant, threshold or citation changes.
- Calculator `version` (semver): patch for wording, minor for new outputs, major when a number a clinician would act on can change.

## Audits enforced by CI (test/safety.test.ts)
- every constant cites a registered source and has a locator;
- every citation has title, publisher, https URL, access date, and is used somewhere;
- every calculator has citations, limitations, a review block, bounded numeric inputs and at least 3 cited vectors;
- every output in every vector result carries a citation;
- dose caps hold at every weight (property tests), eGFR is monotonic in creatinine.

## Planned data layer for the full catalogue
Calculators stay in code (pure, typed, testable). Reference content (drug monographs, antibiotic guide, fluid tables, case studies) goes in versioned JSON/Markdown under `content/`, each record with citations and review fields, validated by a JSON schema in CI and bundled into the PWA at build time. No database is needed for v1.
