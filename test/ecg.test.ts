import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateEcg, readEcg, leadsFromDipole, layoutPaper, describeStrip, ECG_CASES, ECG_SOURCES, LIMB_LEADS, RHYTHMS,
  qtForQtc, calculate, CITATIONS, K, ValidationError, type EcgParams, type Rhythm,
} from "../src/index.js";

const sinus = (o: Partial<EcgParams> = {}): EcgParams => ({ rhythm: "sinus", rate: 72, prMs: 160, qrsMs: 90, qtMs: 400, axisDeg: 60, ...o });

// ---------------- Lead geometry: the Part I definitions ----------------

test("ECG: Einthoven's law (II = I + III) and aVR + aVL + aVF = 0 hold at every sample of every case", () => {
  for (const c of ECG_CASES) {
    const tr = generateEcg(c.params);
    for (let i = 0; i < tr.n; i++) {
      assert.ok(Math.abs(tr.leads.II[i] - tr.leads.I[i] - tr.leads.III[i]) < 1e-12, `${c.id} Einthoven at ${i}`);
      assert.ok(Math.abs(tr.leads.aVR[i] + tr.leads.aVL[i] + tr.leads.aVF[i]) < 1e-12, `${c.id} Goldberger at ${i}`);
    }
  }
});

test("ECG: a dipole along θ projects as the hexaxial model says (bipolar leads at unit scale, augmented at √3/2)", () => {
  for (const th of [-150, -90, -30, 0, 45, 60, 90, 135, 180]) {
    const r = (th * Math.PI) / 180;
    const L = leadsFromDipole(Float64Array.of(Math.cos(r)), Float64Array.of(Math.sin(r)));
    const cos = (d: number) => Math.cos(((th - d) * Math.PI) / 180);
    const close = (a: number, b: number, m: string) => assert.ok(Math.abs(a - b) < 1e-12, `${m} at ${th}°: ${a} vs ${b}`);
    close(L.I[0], cos(0), "I"); close(L.II[0], cos(60), "II"); close(L.III[0], cos(120), "III");
    close(L.aVR[0], (Math.sqrt(3) / 2) * cos(-150), "aVR"); close(L.aVL[0], (Math.sqrt(3) / 2) * cos(-30), "aVL"); close(L.aVF[0], (Math.sqrt(3) / 2) * cos(90), "aVF");
  }
});

// ---------------- Round trip: the reader gets back what the generator was asked for ----------------

test("ECG: measured rate, PR, QRS and QT are within 5 ms (rate within 0.5 bpm) of the planned values", () => {
  for (const rate of [40, 60, 72, 90, 110, 140]) for (const pr of [120, 160, 220, 300]) for (const qrs of [70, 90, 110, 130, 160]) {
    const qt = Math.min(qtForQtc(410, rate), 60000 / rate - 60);
    if (qt < qrs + 120) continue;
    const r = readEcg(generateEcg(sinus({ rate, prMs: pr, qrsMs: qrs, qtMs: qt })));
    const tag = `rate ${rate} PR ${pr} QRS ${qrs} QT ${qt}`;
    assert.ok(Math.abs(r.ventricularRate - rate) < 0.5, `${tag}: rate ${r.ventricularRate}`);
    assert.ok(Math.abs(r.prMs! - pr) <= 5, `${tag}: PR ${r.prMs}`);
    assert.ok(Math.abs(r.qrsMs - qrs) <= 5, `${tag}: QRS ${r.qrsMs}`);
    assert.ok(Math.abs(r.qtMs! - qt) <= 5, `${tag}: QT ${r.qtMs}`);
  }
});

test("ECG: axis from leads I and II comes back within 1°; the I/aVF shortcut is pulled toward 0° by at most about 4°", () => {
  let worst = 0;
  for (let a = -180; a <= 180; a += 15) {
    const r = readEcg(generateEcg(sinus({ axisDeg: a })));
    const d = Math.abs(((r.axisDeg - a + 540) % 360) - 180);
    assert.ok(d < 1, `axis ${a}: read ${r.axisDeg}`);
    const dv = Math.abs(((r.axisIaVFDeg - a + 540) % 360) - 180);
    worst = Math.max(worst, dv);
  }
  assert.ok(worst > 3.5 && worst < 4.5, `largest I/aVF shortcut error ${worst}`);
});

test("ECG: the qrs-axis calculator, fed the simulator's own net areas, agrees with the simulator", () => {
  for (const a of [-75, -45, 0, 45, 60, 100, 150]) {
    const r = readEcg(generateEcg(sinus({ axisDeg: a })));
    const b = r.beats[2];
    const mm = (x: number) => (x / Math.max(Math.abs(b.area.I), Math.abs(b.area.II), 1e-9)) * 10;
    const viaII = calculate("qrs-axis", { leadI: mm(b.area.I), secondLead: "II", secondValue: mm(b.area.II) });
    assert.ok(Math.abs((viaII.outputs.axis.raw as number) - a) < 1, `calculator via II at ${a}: ${viaII.outputs.axis.raw}`);
  }
});

test("ECG: every rhythm comes back as itself across rates, conduction ratios, axes and seeds", () => {
  const cases: Array<[EcgParams, Rhythm]> = [];
  for (let rate = 35; rate <= 160; rate += 5) for (const a of [-150, -45, 0, 60, 120]) cases.push([sinus({ rate, prMs: 150, qtMs: Math.min(qtForQtc(410, rate), 60000 / rate - 60), axisDeg: a }), "sinus"]);
  for (let s = 1; s <= 30; s++) for (const rate of [70, 100, 130]) cases.push([{ rhythm: "af", rate, prMs: 160, qrsMs: 90, qtMs: 290, axisDeg: 60, seed: s }, "af"]);
  for (const c of [2, 3, 4]) for (const ar of [240, 300, 320]) cases.push([{ rhythm: "flutter", rate: 100, atrialRate: ar, conduction: c, prMs: 160, qrsMs: 90, qtMs: Math.min(320, (60000 * c) / ar - 60), axisDeg: 60 }, "flutter"]);
  for (const c of [3, 4, 5, 6]) for (const ar of [60, 75, 90, 100]) cases.push([{ rhythm: "mobitz1", rate: 60, atrialRate: ar, conduction: c, prMs: 160, qrsMs: 90, qtMs: 380, axisDeg: 60 }, "mobitz1"]);
  for (const c of [3, 4, 5]) for (const ar of [60, 75, 90]) cases.push([{ rhythm: "mobitz2", rate: 60, atrialRate: ar, conduction: c, prMs: 180, qrsMs: 130, qtMs: 400, axisDeg: 60 }, "mobitz2"]);
  for (const ar of [60, 80, 100, 110]) cases.push([{ rhythm: "av-2to1", rate: 40, atrialRate: ar, prMs: 180, qrsMs: 90, qtMs: 400, axisDeg: 60 }, "av-2to1"]);
  for (const ar of [60, 75, 80, 90, 100]) for (const v of [25, 30, 40, 45, 50]) cases.push([{ rhythm: "chb", rate: v, atrialRate: ar, prMs: 160, qrsMs: 130, qtMs: 440, axisDeg: -30 }, "chb"]);
  for (const rate of [110, 150, 190]) for (const ar of [50, 90]) cases.push([{ rhythm: "vt", rate, atrialRate: ar, prMs: 160, qrsMs: 140, qtMs: Math.min(300, Math.max(270, 60000 / rate - 50)), axisDeg: -110 }, "vt"]);
  for (const rate of [50, 72, 100]) cases.push([{ rhythm: "bigeminy", rate, prMs: 160, qrsMs: 90, qtMs: Math.min(400, (0.6 * 60000) / rate - 50), axisDeg: 60 }, "bigeminy"]);
  for (const r of RHYTHMS) assert.ok(cases.some(([, x]) => x === r), `sweep misses ${r}`);
  const fails = cases.map(([p, want]) => ({ p, want, got: readEcg(generateEcg(p)).rhythm })).filter((x) => x.got !== x.want);
  assert.deepEqual(fails, [], `${fails.length} of ${cases.length} misread`);
});

test("ECG: flutter conduction ratio and atrial rate are read from the waveform", () => {
  for (const c of [2, 3, 4]) {
    const r = readEcg(generateEcg({ rhythm: "flutter", rate: 100, atrialRate: 300, conduction: c, prMs: 160, qrsMs: 90, qtMs: 300, axisDeg: 60 }));
    assert.ok(Math.abs(r.atrialRate! - 300) < 3, `atrial ${r.atrialRate}`);
    assert.equal(Math.round(r.atrialRate! / r.ventricularRate), c);
    assert.equal(r.atrialActivity, "flutter waves");
  }
});

test("ECG: Wenckebach PR lengthens through each group and resets after the pause", () => {
  const r = readEcg(generateEcg({ rhythm: "mobitz1", rate: 60, atrialRate: 84, conduction: 4, prMs: 160, qrsMs: 90, qtMs: 400, axisDeg: 60 }));
  const prs = r.beats.map((b) => Math.round(b.prMs!));
  assert.deepEqual(prs.slice(0, 6).map((x) => Math.round(x / 10) * 10), [160, 240, 280, 160, 240, 280]);
});

// ---------------- Limits from the knowledge base ----------------

test("ECG: rate, PR, QRS and QTc findings switch at the guideline limits", () => {
  const f = (p: EcgParams, sex?: "female" | "male") => readEcg(generateEcg(p), sex).findings.join(" ");
  assert.match(f(sinus({ rate: 48, qtMs: qtForQtc(410, 48) })), /Sinus bradycardia/);
  assert.doesNotMatch(f(sinus({ rate: 52, qtMs: qtForQtc(410, 52) })), /bradycardia/);
  assert.match(f(sinus({ rate: 102, qtMs: qtForQtc(410, 102) })), /Sinus tachycardia/);
  assert.doesNotMatch(f(sinus({ rate: 98, qtMs: qtForQtc(410, 98) })), /tachycardia/);
  assert.match(f(sinus({ prMs: 210 })), /First-degree AV block/);
  assert.doesNotMatch(f(sinus({ prMs: 190 })), /First-degree/);
  assert.match(f(sinus({ qrsMs: 126 })), /Wide QRS/);
  assert.match(f(sinus({ qrsMs: 115 })), /incomplete block or nonspecific delay/);
  assert.doesNotMatch(f(sinus({ qrsMs: 100 })), /Wide|incomplete/);
  assert.match(f(sinus({ rate: 60, qtMs: 470 }), "female"), /Long QT for a woman/);
  assert.doesNotMatch(f(sinus({ rate: 60, qtMs: 455 }), "female"), /Long QT/);
  assert.match(f(sinus({ rate: 60, qtMs: 455 }), "male"), /Long QT for a man/);
  assert.match(f(sinus({ rate: 60, qtMs: 380 })), /Short QT/);
  assert.equal(K.ecg.qtcLongWomenMs.value, 460);
});

test("ECG: atrial fibrillation gives no QTc and an irregular RR; VT gives no QTc", () => {
  const af = readEcg(generateEcg({ rhythm: "af", rate: 100, prMs: 160, qrsMs: 90, qtMs: 300, axisDeg: 60 }));
  assert.equal(af.rrRegular, false);
  assert.equal(af.atrialActivity, "fibrillatory waves");
  assert.match(af.findings.join(" "), /QTc is not reported/);
  const vt = readEcg(generateEcg({ rhythm: "vt", rate: 170, prMs: 160, qrsMs: 160, qtMs: 280, axisDeg: -110 }));
  assert.doesNotMatch(vt.findings.join(" "), /QTc/);
});

// ---------------- Input checks and determinism ----------------

test("ECG: impossible settings are refused with a reason", () => {
  assert.throws(() => generateEcg({ rhythm: "vt", rate: 170, prMs: 160, qrsMs: 90, qtMs: 280, axisDeg: 0 }), ValidationError);
  assert.throws(() => generateEcg({ rhythm: "vt", rate: 90, prMs: 160, qrsMs: 160, qtMs: 300, axisDeg: 0 }), ValidationError);
  assert.throws(() => generateEcg(sinus({ rate: 150, qtMs: 420 })), /run into the next beat/);
  assert.throws(() => generateEcg(sinus({ qtMs: 180 })), ValidationError);
  assert.throws(() => generateEcg({ ...sinus(), rhythm: "torsades" as Rhythm }), ValidationError);
  assert.throws(() => generateEcg(sinus({ rate: Number.NaN })), ValidationError);
});

test("ECG: the same settings always draw the same strip; a different seed changes atrial fibrillation", () => {
  const p: EcgParams = { rhythm: "af", rate: 100, prMs: 160, qrsMs: 90, qtMs: 300, axisDeg: 60, seed: 3 };
  assert.deepEqual([...generateEcg(p).leads.II], [...generateEcg(p).leads.II]);
  assert.notDeepEqual([...generateEcg(p).leads.II], [...generateEcg({ ...p, seed: 4 }).leads.II]);
});

// ---------------- Cases, text and paper ----------------

test("ECG: every teaching case is read as the rhythm it claims, and its text has no gaps", () => {
  const ids = new Set<string>();
  for (const c of ECG_CASES) {
    assert.ok(!ids.has(c.id), `duplicate ${c.id}`); ids.add(c.id);
    assert.equal(readEcg(generateEcg(c.params), c.sex).rhythm, c.answer, c.id);
    for (const s of [c.title, c.question, ...c.points]) assert.doesNotMatch(s, /undefined|NaN/, `${c.id}: ${s}`);
  }
  assert.ok(ECG_CASES.length >= 15);
  for (const r of RHYTHMS) assert.ok(ECG_CASES.some((c) => c.answer === r), `no case for ${r}`);
});

test("ECG: strip text gives measurements and sources, and quiz mode withholds the answer", () => {
  const c = ECG_CASES.find((x) => x.id === "chb")!;
  const full = describeStrip(c.params, { c }).text;
  assert.match(full, /Third-degree \(complete\) AV block/);
  assert.match(full, /Teaching points/);
  for (const id of ECG_SOURCES) assert.ok(CITATIONS[id], id);
  const quiz = describeStrip(c.params, { c, quiz: true }).text;
  assert.doesNotMatch(quiz, /Third-degree|Teaching points/);
  assert.match(quiz, /Ventricular rate 36 bpm/);
  const axis = describeStrip(sinus({ axisDeg: 60 })).polarities;
  assert.equal(axis.aVL, "equiphasic"); assert.equal(axis.aVR, "negative"); assert.equal(axis.II, "positive");
});

test("ECG: paper layout is 25 mm/s and 10 mm/mV, with six leads and a rhythm strip, and only numbers in its paths", () => {
  const tr = generateEcg(sinus());
  const p = layoutPaper(tr);
  assert.equal(p.widthMm, 250);
  assert.equal(p.traces.length, 7);
  assert.deepEqual(p.traces.slice(0, 6).map((t) => t.lead).sort(), [...LIMB_LEADS].sort());
  for (const s of [p.minor, p.major, p.calibration, ...p.traces.map((t) => t.d)]) assert.match(s, /^[MLHV0-9.,\-]+$/);
  // Calibration pulse is 10 mm tall (1 mV) and 5 mm wide (200 ms).
  assert.match(p.calibration, /^M2,15H4V5H9V15H8/);
});
