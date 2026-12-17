/** Calculator core: registry, specs, sources and constants. The app loads this on start; guides and the ECG simulator load on demand. */
import type { CalculatorSpec, Result } from "./core/types.js";
import { run } from "./core/validate.js";
import { registerModule, listModules } from "./core/registry.js";
import { clinical } from "./modules/clinical/index.js";

export * from "./core/types.js";
export { run, validateInput, round, normaliseMicro } from "./core/validate.js";
export { registerModule, listModules, moduleOf, checkManifest, constantsOf } from "./core/registry.js";
// The clinical module is the default build; its exports keep their old names.
export { CITATIONS, getCitation } from "./modules/clinical/citations.js";
export { K, DATA_VERSION, allConstants } from "./modules/clinical/constants.js";

registerModule(clinical);
export const MODULES = listModules();

export const CALCULATORS: readonly CalculatorSpec[] = MODULES.flatMap((m) => m.calculators);

export function getCalculator(id: string): CalculatorSpec {
  const c = CALCULATORS.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown calculator: ${id}`);
  return c;
}

export function calculate(id: string, input: unknown): Result {
  return run(getCalculator(id), input);
}
