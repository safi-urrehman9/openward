import json, glob, os, sys
EV, PG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NUM = ["amount","amountLow","amountHigh","max","maxDaily","intervalHours"]
L = ["# Antibacterial drug pages, batch 1 part 1 (drugs 1-10)", "",
 "Status: **unreviewed educational drafts**, not checked by a doctor. Generated 2026-12-17. Nothing deployed.", "",
 "Sources: US label (DailyMed, primary), UK SmPC (eMC) and NCDC NTG v2.0 Nov 2025 (printed page, from the 0.8.0 rows already read against print). Clinicalcalc is not used. Facts where sources disagree are flagged, not resolved.", "",
 "Verdicts come from `verification/scripts/cross-check-doses.mjs`. 'Compared' lists the numeric fields the sources share; an agree on interval only is weak.", ""]
tot = {}
for f in sorted(glob.glob(f"{EV}/*.json")):
    d = json.load(open(f)); pg = json.load(open(f"{PG}/{d['drug']}.json"))
    L += [f"## {pg['name']}", "", "| Fact | Verdict | Compared | Detail |", "|---|---|---|---|"]
    for x in d["facts"]:
        c = x["check"]; tot[c["status"]] = tot.get(c["status"],0)+1
        vs = [set(k for k in NUM if k in s["value"]) for s in x["sources"] if s.get("value")]
        shared = sorted(set.intersection(*vs)) if len(vs) > 1 else []
        det = "; ".join(c["diffs"]) or x.get("note","")
        L.append(f"| {x['id']} | {c['status']} | {', '.join(shared) or '-'} | {det.replace('|','/')} |")
    L += ["", "Flags:"] + [f"- {fl}" for fl in pg["flags"]] + [""]
L.insert(8, f"Totals: {tot}\n")
open(OUT,"w").write("\n".join(L)); print(tot)
