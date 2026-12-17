# Contributing to OpenWard

Thanks for helping. OpenWard is led by @safi-urrehman9; every change lands through a pull request reviewed by a maintainer, and the verification CI must pass.

## Hard rules

1. **Clean room.** Never copy wording, art, icons, colours, data or clinical content from Bedside Doc or any other commercial app. Work only from drug labels, guidelines and papers, and write in your own words. PRs that copy will be closed.
2. **Every dose needs two independent sources that agree.** Add the evidence under `verification/evidence/doses/`. If sources disagree, or only one exists, the dose is held and shown per source; never pick a value.
3. **Every formula, threshold or constant needs a source, a review date and a test.** Numbers live in `src/core/constants.ts` as a `SourcedConstant` with a citation id and locator. Tests name their source (`worked` from the source, or `hand` computed separately from the published equation).
4. **Everything is unreviewed until a doctor signs it off.** Do not change a review status to reviewed yourself.
5. **No patient data**, no tracking, no secrets in the repo.

## Clinician reviews

Registered doctors can sign off a calculator or drug page: open an issue titled `Review: <id>`, state your name, registration body and number, what you checked against which source, and your verdict. See `docs/review-workflow.md`.

## Workflow

```
npm ci
npm test                                      # build + full test suite
node verification/scripts/formula-sweep.mjs   # independent formula check
node verification/scripts/cross-check-doses.mjs
```

- One topic per PR. Update `CHANGELOG.md`; bump `DATA_VERSION` when any clinical number changes.
- Adding a calculator: `docs/adding-a-calculator.md`. Adding a drug: a file in `content/drugs/` plus its dose evidence.
- By contributing you agree your code is MIT-licensed and your content CC BY-SA 4.0.
