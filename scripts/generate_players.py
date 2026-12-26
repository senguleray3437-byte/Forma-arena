#!/usr/bin/env python3
"""Deterministik Character DNA uretici.
Ayni MASTER_SEED -> ayni 900 futbolcu (byte byte). Cikti: data/players.json
Yayindan sonra MASTER_SEED ve listelerin SIRASI degistirilmez; yalnizca sona ekleme
bile dagilimi kaydirir, bu yuzden players.json surumlenip oyunla birlikte dagitilir."""
import json, random, hashlib, pathlib

MASTER_SEED = "arena-v1"
ROOT = pathlib.Path(__file__).resolve().parent.parent
TOTAL, PASS_COUNT, START_POOL, POOL_SIZE = 900, 20, 130, 50
ROLES = {"GK": 90, "DEF": 250, "MID": 290, "FWD": 270}
RARITY = {0: 450, 1: 270, 2: 130, 3: 50}          # Siradan, Nadir, Epik, Efsane
# arketip: (id, TR, EN, [hiz, sut, savunma, pas, dayaniklilik], tercih edilen gucler)
ARCH = {
 "GK": [("cat","Kedi Refleks","Cat Reflex",[55,30,80,50,60],["shield","magnet"]),
        ("sweeper","Libero Kaleci","Sweeper Keeper",[68,40,70,65,60],["speed","wall"]),
        ("giant","Dev Eldiven","Giant Gloves",[40,35,88,45,70],["wall","shield"])],
 "DEF":[("rock","Beton Stoper","Rock Stopper",[45,40,85,50,80],["wall","stun"]),
        ("hunter","Top Avcısı","Ball Hunter",[65,40,75,55,65],["magnet","freeze"]),
        ("bulldozer","Buldozer","Bulldozer",[55,55,80,40,75],["stun","shield"]),
        ("fullback","Motor Bek","Engine Fullback",[75,45,65,60,75],["speed","shield"])],
 "MID":[("maestro","Maestro","Maestro",[55,60,50,85,60],["curve","energy"]),
        ("dynamo","Dinamo","Dynamo",[70,55,60,65,85],["speed","energy"]),
        ("magician","Sihirbaz","Magician",[65,65,35,80,55],["blink","clone"]),
        ("sniper","Uzak Mesafe","Long Ranger",[50,85,45,65,60],["rocket","curve"])],
 "FWD":[("winger","Hızlı Kanat","Rapid Winger",[90,55,30,60,55],["speed","blink"]),
        ("blaze","Alevli Şutör","Blaze Striker",[60,90,30,45,60],["fire","rocket"]),
        ("fox","Fırsatçı","Poacher",[75,75,25,50,55],["blink","clone"]),
        ("tower","Kule Forvet","Target Tower",[45,75,55,55,80],["fire","stun"])],
}
EFFECTS = ["speed","fire","rocket","magnet","stun","freeze","blink","shield","curve","clone","wall","energy"]
SKIN   = ["#f7d7bd","#eab893","#d59a6a","#b0764a","#855335","#5c3825"]
HAIRC  = ["#17120f","#3b2416","#6b4423","#b5832f","#e3c16f","#a83a1f","#d9d9de","#2f6fd0"]
N_HAIR, N_FACE, N_BOOT, N_ACC = 10, 8, 6, 8
SYL_A = ["Ar","Bel","Cor","Dar","El","Fen","Gor","Hal","Iv","Jor","Kas","Lum","Mir","Nov","Or","Pel","Rav","Sor","Tal","Ul","Var","Yen","Zor","Kor"]
SYL_B = ["a","e","i","o","u","an","en","ar","or","ir"]
SYL_C = ["dek","vic","mar","nok","ras","tov","lin","gan","zet","ko","ren","dis","bek","mon","sal","tur"]
FIRST = ["Aren","Bora","Ciro","Dino","Efe","Faro","Gio","Hugo","Iko","Jano","Kai","Leo","Milo","Nilo","Oto","Pino","Rico","Sami","Teo","Uri","Vito","Yaro","Zeki","Nuri"]

def rng_for(*parts):
    h = hashlib.sha256("|".join(map(str, parts)).encode()).digest()
    return random.Random(int.from_bytes(h[:8], "big")), int.from_bytes(h[:4], "big")

def bag(counts, rng):
    out = [k for k, n in counts.items() for _ in range(n)]
    rng.shuffle(out); return out

def generate():
    g, _ = rng_for(MASTER_SEED, "global")
    roles, rarities = bag(ROLES, g), bag(RARITY, g)
    # edinim: 0..15 = kupa havuzu, -1 = Pass'e ozel
    sources = bag({-1: PASS_COUNT, 0: START_POOL, **{i: POOL_SIZE for i in range(1, 16)}}, g)
    names, looks, abilities, players, evo = set(), set(), set(), [], []
    for pid in range(TOTAL):
        r, seed = rng_for(MASTER_SEED, pid)
        role, rar = roles[pid], rarities[pid]
        arch = r.choice(ARCH[role])
        while True:
            name = f"{r.choice(FIRST)} {r.choice(SYL_A)}{r.choice(SYL_B)}{r.choice(SYL_C)}"
            if name not in names: names.add(name); break
        while True:
            look = (r.randrange(N_HAIR), r.randrange(len(HAIRC)), r.randrange(len(SKIN)),
                    r.randrange(N_FACE), r.randrange(N_BOOT), r.randrange(N_ACC))
            if look not in looks: looks.add(look); break
        bonus = rar * 4
        stats = dict(zip(["spd","sht","def","pas","sta"],
                         [max(20, min(99, v + bonus + r.randint(-7, 7))) for v in arch[3]]))
        effect = r.choice(arch[4]) if r.random() < .75 else r.choice(EFFECTS)
        while True:
            params = (effect, round(1.2 + rar*.12 + r.randrange(31)/100, 2),
                      round(2 + rar*.4 + r.randrange(21)/10, 1), 50 + rar*8 + r.randrange(41))
            if params not in abilities: abilities.add(params); break
        aid = f"evo_{pid:04d}"
        evo.append({"id": aid, "effect": effect, "power": params[1], "duration": params[2], "radius": params[3]})
        players.append({"id": pid, "seed": seed, "name": name, "role": role, "archetype": arch[0],
            "hairStyle": look[0], "hairColor": HAIRC[look[1]], "skinTone": SKIN[look[2]],
            "faceFeature": look[3], "bootStyle": look[4], "accessory": look[5],
            "baseStats": stats, "evoAbilityId": aid, "rarity": rar,
            "cost": 3 + rar, "hp": max(8, min(24, round(5 + stats["sta"]/8 + rar*1.5) + r.randint(-1, 2))),
            "pool": sources[pid]})
        a, _ = rng_for(MASTER_SEED, "atk", pid)
        # atk: 0 yok, 1 her zaman saldirir, 2 yalniz evrimliyken
        atk = 0 if role == "GK" else 1 if a.random() < {"DEF": .4, "MID": .18, "FWD": .15}[role] else 2 if a.random() < .22 else 0
        players[-1].update(atk=atk, dmg=(2 + (rar >= 2) + (arch[0] in ("bulldozer", "rock"))) if atk else 0)
    return {"version": 1, "masterSeed": MASTER_SEED,
            "archetypes": {a[0]: {"tr": a[1], "en": a[2]} for lst in ARCH.values() for a in lst},
            "abilities": evo, "players": players}

def validate(d):
    p = d["players"]
    assert len(p) == TOTAL and len({x["name"] for x in p}) == TOTAL and len({x["seed"] for x in p}) == TOTAL
    assert len({(x["hairStyle"],x["hairColor"],x["skinTone"],x["faceFeature"],x["bootStyle"],x["accessory"]) for x in p}) == TOTAL
    assert len({(a["effect"],a["power"],a["duration"],a["radius"]) for a in d["abilities"]}) == TOTAL
    assert sum(x["pool"] == -1 for x in p) == PASS_COUNT

if __name__ == "__main__":
    data = generate(); validate(data)
    assert data == generate(), "uretim deterministik degil"
    out = ROOT / "data" / "players.json"
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"OK {len(data['players'])} futbolcu -> {out} ({out.stat().st_size//1024} KB)")
