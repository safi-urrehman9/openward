# Adding a calculator

1. Add the source to `src/core/citations.ts`.
2. Add every number to `src/core/constants.ts` under a new key, each with citation and locator.
3. Write `src/calculators/<name>.ts` exporting a `CalculatorSpec`. Read numbers only from `K`. Use `num()` for outputs and attach citations. Set `capped` and a warning when a maximum applies. Leave `review.status` as "unreviewed".
4. Register it in `CALCULATORS` in `src/index.ts`. The MCP tool appears automatically.
5. Add at least 3 vectors to `test/vectors.ts`: a worked example from the source, each boundary, and each cap. Add a property test for any dose cap.
6. `npm test`.
