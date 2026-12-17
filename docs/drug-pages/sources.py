# Source registry for batch 1 (drugs 1-10). Retrieved dates = when the text was read.
R = "2026-12-17"
DM = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid="
EMC = "https://www.medicines.org.uk/emc/product/"
NTG_URL = "https://ncdc.mohfw.gov.in/uploads/pdf/amr17.pdf"
def us(setid, publisher, version, title, retrieved="2026-12-15"):
    return dict(kind="label", id=f"dailymed:{setid}", publisher=publisher, version=version, title=title, url=DM+setid, retrieved=retrieved, via="WebFetch of DailyMed drugInfo page (content-gap extraction, 15 Dec 2026)")
def uk(prod, publisher, version, title):
    return dict(kind="label", id=f"emc:{prod}", publisher=publisher, version=version, title=title, url=EMC+prod+"/smpc", retrieved=R, via="WebFetch of eMC SmPC page; numbers read from section 4.2/4.3, wording not copied")
def ntg(page):
    return dict(kind="guideline", id=f"ntg-2025:p{page}", publisher="NCDC/ICMR", version="NTG v2.0, November 2025", title="National Treatment Guidelines for Antimicrobial Use in Infectious Disease Syndromes", section=f"printed page {page}", url=NTG_URL, retrieved="2026-12-15", via="OpenWard 0.8.0 NTG rows, read cell by cell against the printed page (docs/ntg-nov2025-print-check.md)")
