#!/usr/bin/env python3
"""GDD tablolarini balance.json'dan uretir (elle yazilan sayi kaymasin)."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
B = json.loads((R/"src/balance.json").read_text())
k = B["rank"]; total = 0
rows = ["| Rank | Geçiş coini | Toplam | Stat çarpanı |", "|---|---|---|---|", "| 1 | - | 0 | 1,000 |"]
for r in range(1, k["max"]):
    c = int(round(k["costBase"]*k["costGrowth"]**(r-1)/10)*10); total += c
    rows.append(f"| {r+1} | {c} | {total} | {1+k['statPerRank']*r:.3f} |".replace(".", ","))
ch = "\n".join(f"| {s}★ | {c['gems']} | {c['coins'][0]}-{c['coins'][1]} | {'/'.join(str(round(x*100)) for x in c['rarity'])} | %{round(c['evo']*100)} |" for s, c in B["chests"].items())
exp = lambda p, n: (1-(1-p)**n)/p
e5 = exp(B["chests"]["5"]["evo"], B["evo"]["chestPity"])
em = exp(B["evo"]["matchDrop"] + B["matchChest"]["5"]*B["chests"]["5"]["evo"], B["evo"]["matchPity"])
t = (R/"docs/GDD.md.tmpl").read_text()
for a, b in [("{RANKS}", "\n".join(rows)), ("{CHESTS}", ch), ("{E5}", f"{e5:.0f}"), ("{EADS}", f"{e5*50:.0f}"), ("{EM}", f"{em:.0f}")]:
    t = t.replace(a, b)
(R/"docs/GDD.md").write_text(t)
print("OK docs/GDD.md")
