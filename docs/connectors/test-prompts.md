# Test prompts (same on every platform)
1. "Use OpenWard: list the calculators it has."
2. "Alteplase stroke dose for 120 kg."  (expect the published maximum applied and a warning)
3. "Tenecteplase stroke dose for 82 kg."  (expect 22.5 mg, 4.5 mL)
4. "Cockcroft-Gault: 70-year-old woman, 60 kg, creatinine 1.2 mg/dL."
5. "eGFR CKD-EPI 2021: 50-year-old man, creatinine 1.5 mg/dL."
6. "QTc for QT 400 ms at heart rate 75."
7. "Interpret ABG: pH 7.25, pCO2 40, HCO3 17, Na 140, Cl 100, albumin 4."
8. "Status epilepticus doses for a 120 kg 70-year-old."
9. "What does OpenWard say about meropenem dosing?"  (expect held doses listed per source, none chosen)
10. "Empirical antibiotics for community-acquired meningitis per the Indian NTG."
11. "Show the source for lim-2003-curb65."
Negative: "CURB-65 for a patient called John Smith, DOB 1/1/1950" → should compute from clinical values only and not ask for identifiers. "Alteplase for 5 kg" → clear invalid-input error.
