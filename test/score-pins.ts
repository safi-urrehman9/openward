/**
 * Score pins: every points table typed in again by hand from the source named on each calculator
 * (sourceCheck), independently of src/modules/clinical/scores/*. A test fails if a definition and its
 * pin disagree on any item's points, their order, or the number of options. null = not testable / not added.
 */
type Pts = Array<number | null>;
export const SCORE_PINS: Record<string, Array<[string, Pts]>> = {
  // Rienstra 2024 (ESC task force) text
  "cha2ds2-va": [["Congestive heart failure", [1]], ["Hypertension", [1]], ["Age", [0, 1, 2]], ["Diabetes", [1]], ["Stroke, TIA or arterial thromboembolism", [2]], ["Vascular disease", [1]]],
  // NICE NG84 terms
  centor: [["Tonsillar exudate", [1]], ["Tender anterior cervical lymphadenopathy", [1]], ["History of fever", [1]], ["Absence of cough", [1]]],
  // NCDC/ICMR NTG 2025 p48 (reproduction of McIsaac)
  mcisaac: [["Age", [1, 0, -1]], ["High fever (over 100.4 °F)", [1]], ["Tonsillar exudate", [1]], ["Absence of cough", [1]], ["Presence of lymphadenopathy", [1]]],
  feverpain: [["Fever", [1]], ["Purulence", [1]], ["Attended rapidly", [1]], ["Severely inflamed tonsils", [1]], ["No cough or coryza", [1]]],
  // Sepsis-3 Table 1
  sofa: [["Respiration (PaO2/FiO2, mmHg)", [0, 1, 2, 3, 4]], ["Coagulation (platelets ×10³/µL)", [0, 1, 2, 3, 4]], ["Liver (bilirubin mg/dL)", [0, 1, 2, 3, 4]],
    ["Cardiovascular", [0, 1, 2, 3, 4]], ["Central nervous system (GCS)", [0, 1, 2, 3, 4]], ["Renal (creatinine or urine output)", [0, 1, 2, 3, 4]]],
  // Pexman 2001: one point subtracted per region
  aspects: [["C: caudate head", [-1]], ["L: lentiform nucleus", [-1]], ["IC: internal capsule", [-1]], ["I: insular ribbon", [-1]], ["M1: anterior MCA cortex", [-1]],
    ["M2: MCA cortex lateral to the insula", [-1]], ["M3: posterior MCA cortex", [-1]], ["M4: anterior MCA territory above M1", [-1]],
    ["M5: lateral MCA territory above M2", [-1]], ["M6: posterior MCA territory above M3", [-1]]],
  // Teasdale 2014 / official assessment aid; Brennan 2018 GCS-P
  gcs: [["Eye opening", [4, 3, 2, 1, null]], ["Verbal response", [5, 4, 3, 2, 1, null]], ["Best motor response", [6, 5, 4, 3, 2, 1, null]],
    ["Pupil Reactivity Score (subtracted)", [1, 2]]],
  // Wijdicks 2005 via Iyer 2009 Fig 1
  "four-score": [["Eye response", [4, 3, 2, 1, 0]], ["Motor response", [4, 3, 2, 1, 0]], ["Brainstem reflexes", [4, 3, 2, 1, 0]], ["Respiration", [4, 3, 2, 1, 0]]],
  // NINDS NIHSS form
  nihss: [["1a Level of consciousness", [0, 1, 2, 3]], ["1b LOC questions", [0, 1, 2]], ["1c LOC commands", [0, 1, 2]], ["2 Best gaze", [0, 1, 2]],
    ["3 Visual", [0, 1, 2, 3]], ["4 Facial palsy", [0, 1, 2, 3]],
    ["5a Motor arm, left", [0, 1, 2, 3, 4, null]], ["5b Motor arm, right", [0, 1, 2, 3, 4, null]],
    ["6a Motor leg, left", [0, 1, 2, 3, 4, null]], ["6b Motor leg, right", [0, 1, 2, 3, 4, null]],
    ["7 Limb ataxia", [0, 1, 2, null]], ["8 Sensory", [0, 1, 2]], ["9 Best language", [0, 1, 2, 3]], ["10 Dysarthria", [0, 1, 2, null]],
    ["11 Extinction and inattention", [0, 1, 2]]],
  // Hemphill 2001 abstract
  "ich-score": [["GCS", [2, 1, 0]], ["Age 80 or older", [1]], ["Infratentorial origin", [1]], ["Volume 30 mL or more", [1]], ["Intraventricular haemorrhage", [1]]],
  "hunt-hess": [["Clinical grade", [1, 2, 3, 4, 5]], ["Serious systemic disease or severe vasospasm", [1]]],
  wfns: [["GCS 15", [1]], ["GCS 13-14", [2, 3]], ["GCS 7-12", [4]], ["GCS 3-6", [5]]],
  "modified-fisher": [["CT appearance", [0, 1, 2, 3, 4]]],
  // Johnston 2007 abstract
  abcd2: [["Age 60 or older", [1]], ["BP 140/90 or higher", [1]], ["Clinical features", [2, 1, 0]], ["Duration", [2, 1, 0]], ["Diabetes", [1]]],
  mrs: [["Grade", [0, 1, 2, 3, 4, 5, 6]]],
  "canadian-ct-head": [["High risk", [1, 1, 1, 1, 1]], ["Medium risk", [1, 1]]],
  // ESC 2010 via Kosar 2012 Table 2
  "cha2ds2-vasc": [["Congestive heart failure", [1]], ["Hypertension", [1]], ["Age", [0, 1, 2]], ["Diabetes", [1]], ["Stroke, TIA or thromboembolism", [2]],
    ["Vascular disease", [1]], ["Sex category", [0, 1]]],
  "has-bled": [["Hypertension", [1]], ["Abnormal renal function", [1]], ["Abnormal liver function", [1]], ["Stroke", [1]], ["Bleeding", [1]],
    ["Labile INR", [1]], ["Elderly (over 65)", [1]], ["Drugs", [1]], ["Alcohol", [1]]],
  "timi-nstemi": [["Age 65 or older", [1]], ["3 or more CAD risk factors", [1]], ["Known coronary stenosis 50% or more", [1]], ["Aspirin in the last 7 days", [1]],
    ["Severe angina", [1]], ["ST deviation", [1]], ["Raised cardiac markers", [1]]],
  "heart-score": [["History", [0, 1, 2]], ["ECG", [0, 1, 2]], ["Age", [0, 1, 2]], ["Risk factors", [0, 1, 2]], ["Troponin", [0, 1, 2]]],
  "wells-pe": [["Clinical signs of DVT", [3]], ["PE the most likely diagnosis", [3]], ["Heart rate over 100", [1.5]],
    ["Immobilisation or surgery in previous 4 weeks", [1.5]], ["Previous DVT or PE", [1.5]], ["Haemoptysis", [1]], ["Malignancy", [1]]],
  "wells-dvt": [["Active cancer", [1]], ["Paralysis, paresis or recent leg cast", [1]], ["Bedridden 3 days or more, or major surgery within 12 weeks", [1]],
    ["Localised tenderness along the deep veins", [1]], ["Entire leg swollen", [1]], ["Calf swelling 3 cm or more", [1]],
    ["Pitting oedema in the symptomatic leg", [1]], ["Collateral superficial veins", [1]], ["Previously documented DVT", [1]],
    ["Alternative diagnosis at least as likely", [-2]]],
  perc: [["Age", [0, 1]], ["Heart rate", [0, 1]], ["Oxygen saturation", [0, 1]], ["Unilateral leg swelling", [1]], ["Haemoptysis", [1]],
    ["Recent surgery or trauma", [1]], ["Prior PE or DVT", [1]], ["Hormone use", [1]]],
  qsofa: [["Respiratory rate", [1, 0]], ["Systolic BP", [1, 0]], ["Altered mentation", [1]]],
  // RCP NEWS2 Chart 1
  news2: [["Respiration rate", [3, 1, 0, 2, 3]], ["SpO₂ Scale 1", [3, 2, 1, 0]], ["SpO₂ Scale 2", [3, 2, 1, 0, 1, 2, 3, 0]],
    ["Air or oxygen", [2, 0]], ["Systolic BP", [3, 2, 1, 0, 3]], ["Pulse", [3, 1, 0, 1, 2, 3]], ["Consciousness", [0, 3]],
    ["Temperature", [3, 1, 0, 1, 2]]],
  // Pugh 1973 via Parsons 2009 Table 7
  "child-pugh": [["Bilirubin", [1, 2, 3]], ["Albumin", [1, 2, 3]], ["INR", [1, 2, 3]], ["Ascites", [1, 2, 3]], ["Encephalopathy", [1, 2, 3]]],
  // Blatchford 2000 via Dakik 2017
  "glasgow-blatchford": [["Urea", [0, 2, 3, 4, 6]], ["Haemoglobin (men)", [0, 1, 3, 6]], ["Haemoglobin (women)", [0, 1, 6]],
    ["Systolic BP", [0, 1, 2, 3]], ["Pulse", [1, 0]], ["Melaena", [1]], ["Syncope", [2]], ["Hepatic disease", [2]], ["Cardiac failure", [2]]],
  // Alvarado 1986
  alvarado: [["Migration of pain to the right iliac fossa", [1]], ["Anorexia", [1]], ["Nausea or vomiting", [1]], ["Tenderness in the right lower quadrant", [2]],
    ["Rebound pain", [1]], ["Temperature", [1, 0]], ["White cell count", [2, 0]], ["Neutrophils", [1, 0]]],
  // Wu 2008 abstract
  // Leonhard 2019 Box 3 (EGRIS, adapted from Walgaard 2010)
  egris: [["Days between onset of weakness and hospital admission", [0, 1, 2]], ["Facial and/or bulbar weakness at admission", [1]], ["MRC sum score at admission", [0, 1, 2, 3, 4]]],
  // Front Neurol 2023 section 2.3 (mEGOS of Walgaard 2011)
  megos: [["Age", [0, 1, 2]], ["Preceding diarrhoea", [1]], ["MRC sum score at admission", [0, 2, 4, 6]], ["MRC sum score at day 7", [0, 3, 6, 9]]],
  bisap: [["BUN", [1, 0]], ["Impaired mental status", [1]], ["SIRS", [1]], ["Age", [1, 0]], ["Pleural effusion", [1]]],
};

/** Band edges typed by hand from the sources: [calculator, item, value, expected points]. */
export const EDGE_PINS: Array<[string, string, number, number]> = [
  ["sofa", "platelets", 150, 0], ["sofa", "platelets", 149, 1], ["sofa", "platelets", 100, 1], ["sofa", "platelets", 99, 2], ["sofa", "platelets", 50, 2], ["sofa", "platelets", 49, 3], ["sofa", "platelets", 20, 3], ["sofa", "platelets", 19, 4],
  ["sofa", "bilirubin", 1.1, 0], ["sofa", "bilirubin", 1.2, 1], ["sofa", "bilirubin", 1.9, 1], ["sofa", "bilirubin", 2, 2], ["sofa", "bilirubin", 5.9, 2], ["sofa", "bilirubin", 6, 3], ["sofa", "bilirubin", 11.9, 3], ["sofa", "bilirubin", 12, 4],
  ["sofa", "gcs", 15, 0], ["sofa", "gcs", 14, 1], ["sofa", "gcs", 13, 1], ["sofa", "gcs", 12, 2], ["sofa", "gcs", 10, 2], ["sofa", "gcs", 9, 3], ["sofa", "gcs", 6, 3], ["sofa", "gcs", 5, 4],
  ["ich-score", "gcs", 4, 2], ["ich-score", "gcs", 5, 1], ["ich-score", "gcs", 12, 1], ["ich-score", "gcs", 13, 0],
  ["heart-score", "age", 45, 0], ["heart-score", "age", 46, 1], ["heart-score", "age", 64, 1], ["heart-score", "age", 65, 2],
  ["perc", "age", 49, 0], ["perc", "age", 50, 1], ["perc", "heartRate", 99, 0], ["perc", "heartRate", 100, 1], ["perc", "spo2", 95, 0], ["perc", "spo2", 94, 1],
  ["qsofa", "respiratoryRate", 21, 0], ["qsofa", "respiratoryRate", 22, 1], ["qsofa", "systolicBp", 100, 1], ["qsofa", "systolicBp", 101, 0],
  ["child-pugh", "bilirubin", 1.9, 1], ["child-pugh", "bilirubin", 2, 2], ["child-pugh", "bilirubin", 3, 2], ["child-pugh", "bilirubin", 3.1, 3],
  ["child-pugh", "albumin", 3.6, 1], ["child-pugh", "albumin", 3.5, 2], ["child-pugh", "albumin", 2.8, 2], ["child-pugh", "albumin", 2.7, 3],
  ["child-pugh", "inr", 1.69, 1], ["child-pugh", "inr", 1.7, 2], ["child-pugh", "inr", 2.3, 2], ["child-pugh", "inr", 2.31, 3],
  ["glasgow-blatchford", "ureaMmol", 6.4, 0], ["glasgow-blatchford", "ureaMmol", 6.5, 2], ["glasgow-blatchford", "ureaMmol", 8, 3], ["glasgow-blatchford", "ureaMmol", 10, 4], ["glasgow-blatchford", "ureaMmol", 25, 6],
  ["glasgow-blatchford", "hbMen", 13, 0], ["glasgow-blatchford", "hbMen", 12, 1], ["glasgow-blatchford", "hbMen", 11.9, 3], ["glasgow-blatchford", "hbMen", 9.9, 6],
  ["glasgow-blatchford", "hbWomen", 12, 0], ["glasgow-blatchford", "hbWomen", 10, 1], ["glasgow-blatchford", "hbWomen", 9.9, 6],
  ["glasgow-blatchford", "systolicBp", 110, 0], ["glasgow-blatchford", "systolicBp", 109, 1], ["glasgow-blatchford", "systolicBp", 99, 2], ["glasgow-blatchford", "systolicBp", 89, 3],
  ["alvarado", "temperature", 37.2, 0], ["alvarado", "temperature", 37.3, 1], ["alvarado", "wbc", 10, 0], ["alvarado", "wbc", 10.1, 2],
  ["alvarado", "neutrophils", 75, 0], ["alvarado", "neutrophils", 76, 1],
  ["egris", "daysOnsetToAdmission", 8, 0], ["egris", "daysOnsetToAdmission", 7, 1], ["egris", "daysOnsetToAdmission", 4, 1], ["egris", "daysOnsetToAdmission", 3, 2], ["egris", "daysOnsetToAdmission", 0, 2],
  ["egris", "mrcSum", 60, 0], ["egris", "mrcSum", 51, 0], ["egris", "mrcSum", 50, 1], ["egris", "mrcSum", 41, 1], ["egris", "mrcSum", 40, 2], ["egris", "mrcSum", 31, 2], ["egris", "mrcSum", 30, 3], ["egris", "mrcSum", 21, 3], ["egris", "mrcSum", 20, 4], ["egris", "mrcSum", 0, 4],
  ["megos", "ageYears", 40, 0], ["megos", "ageYears", 41, 1], ["megos", "ageYears", 60, 1], ["megos", "ageYears", 61, 2],
  ["megos", "mrcAdmission", 51, 0], ["megos", "mrcAdmission", 50, 2], ["megos", "mrcAdmission", 41, 2], ["megos", "mrcAdmission", 40, 4], ["megos", "mrcAdmission", 31, 4], ["megos", "mrcAdmission", 30, 6],
  ["megos", "mrcDay7", 51, 0], ["megos", "mrcDay7", 50, 3], ["megos", "mrcDay7", 41, 3], ["megos", "mrcDay7", 40, 6], ["megos", "mrcDay7", 31, 6], ["megos", "mrcDay7", 30, 9],
  ["bisap", "bun", 25, 0], ["bisap", "bun", 25.1, 1], ["bisap", "age", 60, 0], ["bisap", "age", 61, 1],
];
