/**
 * Lays a trace out on standard ECG paper and returns plain geometry (numbers and SVG path strings),
 * so the web app can draw it with DOM calls and no markup from text. Paper speed and gain come from
 * the knowledge base. Layout: three rows of two columns (I, aVR / II, aVL / III, aVF), the first column
 * from the first half of the strip and the second from the second half, then a full-length rhythm strip
 * of lead II.
 */
import { K } from "../constants.js";
import type { Lead, Trace } from "./generator.js";

export interface Paper {
  widthMm: number; heightMm: number;
  /** Path data in millimetres: 1 mm lines and 5 mm lines. */
  minor: string; major: string;
  traces: Array<{ lead: Lead; label: string; d: string; labelX: number; labelY: number }>;
  calibration: string;
}

const ROW_MM = 30; // each lead row is 30 mm tall (±1.5 mV at 10 mm/mV)

function path(tr: Trace, lead: Lead, t0: number, t1: number, x0: number, y0: number, mmPerS: number, mmPerMv: number): string {
  const x = tr.leads[lead];
  const a = Math.max(0, Math.round(t0 * tr.fs)), b = Math.min(tr.n - 1, Math.round(t1 * tr.fs));
  const pts: string[] = [];
  // Two samples per pixel at most: decimate to every 2 ms (1/20 mm at 25 mm/s) for a light path.
  const step = Math.max(1, Math.round(tr.fs / 500));
  for (let i = a; i <= b; i += step) {
    const px = x0 + (i / tr.fs - t0) * mmPerS;
    const py = y0 - x[i] * mmPerMv;
    pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return `M${pts.join("L")}`;
}

export function layoutPaper(tr: Trace): Paper {
  const mmPerS = K.ecg.paperSpeedMmPerS.value, mmPerMv = K.ecg.gainMmPerMv.value;
  const stripS = Math.min(10, tr.n / tr.fs);
  const widthMm = Math.round(stripS * mmPerS);
  const heightMm = ROW_MM * 4;
  const minorParts: string[] = [], majorParts: string[] = [];
  for (let x = 0; x <= widthMm; x++) (x % 5 ? minorParts : majorParts).push(`M${x},0V${heightMm}`);
  for (let y = 0; y <= heightMm; y++) (y % 5 ? minorParts : majorParts).push(`M0,${y}H${widthMm}`);
  const half = stripS / 2; // 5 s per column on a 10 s strip
  const colW = half * mmPerS;
  const grid: Array<[Lead, number, number]> = [["I", 0, 0], ["aVR", 1, 0], ["II", 0, 1], ["aVL", 1, 1], ["III", 0, 2], ["aVF", 1, 2]];
  const traces: Paper["traces"] = grid.map(([lead, col, row]) => {
    const y0 = row * ROW_MM + ROW_MM / 2;
    const t0 = col * half, x0 = col * colW + 10; // leave 10 mm for the calibration pulse
    return { lead, label: lead, d: path(tr, lead, t0, t0 + half - 10 / mmPerS, x0, y0, mmPerS, mmPerMv), labelX: x0 + 1, labelY: row * ROW_MM + 5 };
  });
  const yR = 3 * ROW_MM + ROW_MM / 2;
  traces.push({ lead: "II", label: "II (rhythm)", d: path(tr, "II", 0, stripS - 10 / mmPerS, 10, yR, mmPerS, mmPerMv), labelX: 11, labelY: 3 * ROW_MM + 5 });
  // 1 mV, 200 ms calibration pulse at the start of each row.
  const cal = [0, 1, 2, 3].map((r) => {
    const y = r * ROW_MM + ROW_MM / 2;
    return `M2,${y}H4V${y - mmPerMv}H${4 + 0.2 * mmPerS}V${y}H8`;
  }).join("");
  return { widthMm, heightMm, minor: minorParts.join(""), major: majorParts.join(""), traces, calibration: cal };
}
