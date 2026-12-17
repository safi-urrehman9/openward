import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import importlib; DRUGS = importlib.import_module(os.environ.get('BATCH','drugs1')).DRUGS
OUT = sys.argv[1]; R = "2026-12-17"
os.makedirs(f"{OUT}/verification/evidence/doses", exist_ok=True); os.makedirs(f"{OUT}/content/drugs", exist_ok=True)
KEYS = ["amount","amountLow","amountHigh","max","maxDaily","intervalHours"]
def cit(s):
    c = {"id": s["id"], "kind": "drug-label" if s["kind"]=="label" else s["kind"], "title": s["title"], "publisher": s["publisher"], "edition": s["version"], "url": s["url"], "accessed": s["retrieved"]}
    return c
for d in DRUGS:
    facts = []
    for f in d["facts"]:
        srcs = []
        for s in f["sources"]:
            x = {k: s[k] for k in ["role","kind","id","publisher","version","url","retrieved","via"] if k in s}
            if "section" in s: x["section"] = s["section"]
            x["value"] = s["value"]; srcs.append(x)
        fact = {"id": f["id"], "population": f["population"], "sources": srcs, "review": {"status": "unreviewed", "reviewer": None, "date": None}}
        if f.get("indication"): fact["indication"] = f["indication"]
        if f.get("note"): fact["note"] = f["note"]
        vals = [set(k for k in KEYS if k in s["value"]) for s in f["sources"]]
        if len(vals) > 1 and not set.intersection(*vals): fact["note"] = (fact.get("note","") + " No shared numeric field: not comparable.").strip()
        facts.append(fact)
    ids = sorted({s["id"].split(":",1)[1] for f in d["facts"] for s in f["sources"] if s["id"].startswith("dailymed:")})
    json.dump({"drug": d["id"], "ids": {"dailymedSetIds": ids}, "facts": facts}, open(f"{OUT}/verification/evidence/doses/{d['id']}.json","w"), indent=1)
    allsrc = {}
    for f in d["facts"]:
        for s in f["sources"]: allsrc[s["id"]] = cit(s)
    for s in d["labels"]: allsrc.setdefault(s["id"], cit(s))
    p = d["page"]
    page = {"id": d["id"], "name": d["name"], "class": d["cls"], "routes": d["routes"],
            "status": "draft", "review": {"status": "unreviewed", "reviewer": None, "date": None},
            "disclaimer": "Unreviewed educational draft. Not checked by a doctor. Check the current product label and local protocol before any use.",
            "sourceCheckedOn": R, "wording": "OpenWard's own summary of the cited sources; not quoted from any label.",
            "boxedWarning": p["boxed"], "adult": p["adult"], "paediatric": p["paediatric"], "maxDose": p["max"],
            "renal": p["renal"], "hepatic": p["hepatic"], "contraindications": p["contraindications"], "keyWarnings": p["warnings"],
            "flags": d["flags"], "evidence": f"verification/evidence/doses/{d['id']}.json", "citations": list(allsrc.values())}
    json.dump(page, open(f"{OUT}/content/drugs/{d['id']}.json","w"), indent=1)
print("wrote", len(DRUGS))
