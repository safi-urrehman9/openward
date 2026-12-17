/** The clinical module: medicine scores and doses for Indian students and doctors. */
import type { ModuleManifest } from "../../core/types.js";
import { CITATIONS } from "./citations.js";
import { DATA_VERSION, K } from "./constants.js";
import { curb65 } from "./calculators/curb65.js";
import { alteplaseStroke, tenecteplaseStroke } from "./calculators/thrombolysis.js";
import { cockcroftGault, ckdEpi2021 } from "./calculators/renal.js";
import { qtc } from "./calculators/qtc.js";
import { abg } from "./calculators/abg.js";
import { statusEpilepticus } from "./calculators/statusEpilepticus.js";
import { snakebite } from "./calculators/snakebite.js";
import { NEURO_SCORES } from "./scores/neuro.js";
import { CARDIO_SCORES } from "./scores/cardio.js";
import { LIVER_LAB_CALCS } from "./scores/liverLabs.js";
import { MORE_SCORES } from "./scores/more.js";
import { GBS_SCORES } from "./scores/gbs.js";
import { ivtChecklist } from "./calculators/ivtChecklist.js";
import { icpOsmotherapy } from "./calculators/icpOsmotherapy.js";
import { FLUID_CALCS } from "./calculators/fluids.js";

export const clinical: ModuleManifest = {
  id: "clinical",
  name: "Clinical calculators",
  audience: "MBBS students, teachers, interns, residents and doctors",
  banner: "",
  dataVersion: DATA_VERSION,
  citations: CITATIONS,
  knowledgeBase: K,
  calculators: [curb65, alteplaseStroke, tenecteplaseStroke, cockcroftGault, ckdEpi2021, qtc, abg, statusEpilepticus, snakebite,
    ...NEURO_SCORES, ...CARDIO_SCORES, ...LIVER_LAB_CALCS, ...MORE_SCORES, ...GBS_SCORES, ivtChecklist, icpOsmotherapy, ...FLUID_CALCS],
};
