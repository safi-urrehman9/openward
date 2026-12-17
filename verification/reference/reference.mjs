// Independent reference implementations, written from the original papers.
// Purpose: a third leg for formula tests. OpenWard's own code is leg 1, the
// Clinicalcalc oracle vectors are leg 2, these are leg 3. If any two disagree
// beyond tolerance, the formula fails the gate.
// Each function cites the primary source it was written from.

const CREAT_UMOL_PER_MGDL = 88.4;        // creatinine 113.12 g/mol
const GLUCOSE_MGDL_PER_MMOL = 18.016;     // glucose 180.16 g/mol
const BUN_MGDL_TO_MMOL = 0.357;           // urea nitrogen 28.01 g/mol x2

const toMgdl = (scr, unit) => (unit === 'mg/dL' ? scr : scr / CREAT_UMOL_PER_MGDL);

export const reference = {
  // Cockcroft DW, Gault MH. Nephron 1976;16:31-41. PMID 1244564
  'cockcroft-gault': ({ age, weightKg, sex, creatinine, creatinineUnit }) => {
    const scr = toMgdl(creatinine, creatinineUnit);
    const crcl = ((140 - age) * weightKg) / (72 * scr) * (sex === 'female' ? 0.85 : 1);
    return { crcl };
  },

  // Inker LA et al. NEJM 2021;385:1737-49. PMID 34554658 (race-free 2021 equation)
  'ckd-epi-2021': ({ age, sex, creatinine, creatinineUnit }) => {
    const scr = toMgdl(creatinine, creatinineUnit);
    const f = sex === 'female';
    const k = f ? 0.7 : 0.9;
    const a = f ? -0.241 : -0.302;
    const egfr = 142 * Math.min(scr / k, 1) ** a * Math.max(scr / k, 1) ** -1.2
      * 0.9938 ** age * (f ? 1.012 : 1);
    return { egfr };
  },

  // Mosteller RD. NEJM 1987;317:1098 (PMID 3657876); DuBois & DuBois 1916 (PMID 2520314 reprint)
  bsa: ({ weightKg, heightCm }) => ({
    mosteller: Math.sqrt((weightKg * heightCm) / 3600),
    dubois: 0.007184 * weightKg ** 0.425 * heightCm ** 0.725,
  }),

  // Quetelet index; WHO adult classification
  bmi: ({ weightKg, heightCm }) => ({ bmi: weightKg / (heightCm / 100) ** 2 }),

  // Bazett 1920; Fridericia 1920; Sagie 1992 (PMID 1519533)
  qtc: ({ qtMs, heartRate }) => {
    const rr = 60 / heartRate;
    return {
      bazett: qtMs / Math.sqrt(rr),
      fridericia: qtMs / Math.cbrt(rr),
      framingham: qtMs + 154 * (1 - rr),
    };
  },

  // Payne RB et al. BMJ 1973;4:643-6 (PMID 4758544). Abstract verbatim formula:
  // "Adjusted calcium = calcium - albumin + 4.0" (mg/100 ml, g/100 ml), i.e. factor 1.0.
  // The common "+ 0.8 x (4 - albumin)" form is a later convention, NOT Payne. If OpenWard
  // uses 0.8, it must cite a source for 0.8 and carry it as a separate variant.
  'corrected-calcium': ({ calcium, albumin }) => ({ adjusted: calcium - albumin + 4.0 }),

  // Katz 1973 (PMID 4763428) 1.6/100 mg/dL; Hillier 1999 (PMID 10225241) 2.4/100 mg/dL
  'corrected-sodium': ({ sodium, glucose, glucoseUnit }) => {
    const g = glucoseUnit === 'mg/dL' ? glucose : glucose * GLUCOSE_MGDL_PER_MMOL;
    const excess = Math.max(g - 100, 0) / 100;
    return { katz: sodium + 1.6 * excess, hillier: sodium + 2.4 * excess };
  },

  // Smithline N, Gardner KD. JAMA 1976;236:1594-7 (PMID 989132), SI form
  'osmolal-gap': ({ sodium, glucose, glucoseUnit, urea, ureaUnit, measured }) => {
    const gluMmol = glucoseUnit === 'mmol/L' ? glucose : glucose / GLUCOSE_MGDL_PER_MMOL;
    const ureaMmol = ureaUnit === 'mmol/L' ? urea
      : ureaUnit === 'mg/dL BUN' ? urea * BUN_MGDL_TO_MMOL : urea / 6.006;
    const calculated = 2 * sodium + gluMmol + ureaMmol;
    return measured == null ? { calculated } : { calculated, gap: measured - calculated };
  },

  // Alveolar gas equation (RQ 0.8, water vapour 47 mmHg); Berlin ARDS (PMID 22797452)
  'aa-gradient': ({ fio2, pao2, paco2, patm }) => {
    const f = fio2 / 100;
    const alveolar = f * (patm - 47) - paco2 / 0.8;
    return { alveolar, gradient: alveolar - pao2, pf: pao2 / f };
  },

  // Activase (alteplase) US label, stroke: 0.9 mg/kg, max 90 mg; 10% bolus over 1 min, rest over 60 min.
  'alteplase-stroke': ({ weightKg }) => {
    const totalMg = Math.min(0.9 * weightKg, 90);
    return { totalMg, bolusMg: 0.1 * totalMg, infusionMg: 0.9 * totalMg, infusionRateMgPerHr: 0.9 * totalMg };
  },

  // Holliday MA, Segar WE. Pediatrics 1957;19:823-32 (PMID 13431307): 100/50/20 ml/kg/day.
  // Children only here; neonate and adult branches come from NICE tables, not a formula.
  'maintenance-fluids': ({ weightKg }) => {
    const w = weightKg;
    const day = w <= 10 ? 100 * w : w <= 20 ? 1000 + 50 * (w - 10) : 1500 + 20 * (w - 20);
    return { mlPerDay: day, mlPerHour: day / 24 };
  },

  // Adrogue HJ, Madias NE. NEJM 2000;342:1493-9 (PMID 10816188). TBW fractions per the same review.
  'free-water-deficit': ({ serumNa, desiredNa, weightKg, sex, ageYears }) => {
    const elderly = ageYears >= 65; const child = ageYears < 18;
    const tbwFraction = child ? 0.6 : sex === 'male' ? (elderly ? 0.5 : 0.6) : (elderly ? 0.45 : 0.5);
    const tbw = tbwFraction * weightKg;
    return { tbwFraction, tbw, deficit: tbw * (serumNa / desiredNa - 1) };
  },

  // Adrogue HJ, Madias NE. NEJM 2000;342:1581-9 (PMID 10824078): change per litre = (infusate Na + K - serum Na)/(TBW + 1).
  'sodium-correction': ({ serumNa, weightKg, patientGroup, infusate, addedPotassium = 0, targetChange24h }) => {
    const f = { child: 0.6, 'adult male': 0.6, 'adult female': 0.5, 'elderly male': 0.5, 'elderly female': 0.45 }[patientGroup];
    const infNa = Number(/\((\d+)\)/.exec(infusate)[1]);
    const tbw = f * weightKg;
    const changePerLitre = (infNa + addedPotassium - serumNa) / (tbw + 1);
    const volume = (targetChange24h / changePerLitre) * 1000;
    return { tbw, changePerLitre, volume, rate: volume / 24 };
  },

  // OPTN MELD-Na (policy 2016; Kim WR et al. NEJM 2008;359:1018-26, PMID 18768945).
  'meld-na': ({ creatinine, creatinineUnit, bilirubin, inr, sodium, dialysis }) => {
    const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
    const cr = dialysis ? 4 : clamp(toMgdl(creatinine, creatinineUnit), 1, 4);
    const meldI = Math.round(10 * (0.957 * Math.log(cr) + 0.378 * Math.log(Math.max(bilirubin, 1))
      + 1.12 * Math.log(Math.max(inr, 1)) + 0.643));
    const na = clamp(sodium, 125, 137);
    const score = meldI > 11 ? meldI + 1.32 * (137 - na) - 0.033 * meldI * (137 - na) : meldI;
    return { meldI, score };
  },
};
