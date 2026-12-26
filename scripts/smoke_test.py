#!/usr/bin/env python3
"""Tarayicida duman testi. Kullanim: smoke_test.py [ekran_goruntusu_klasoru]"""
import pathlib, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 390, "height": 780}, locale="tr-TR", has_touch=True)
    errs = []; pg.on("pageerror", lambda e: errs.append(e.stack or str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.goto((R / "dist/forma-arena.html").as_uri())
    ev = pg.evaluate
    snap = lambda n: shots and (pg.wait_for_timeout(350), pg.screenshot(path=str(shots / f"{n}.png")))
    act = lambda a, v=None: pg.click(f'[data-act="{a}"]' + (f'[data-v="{v}"]' if v else "") + " >> nth=0")
    wide = lambda: ev("[...document.querySelectorAll('#view,.sheet,body')].some(e => e.offsetParent!==null && e.scrollWidth > e.clientWidth+1)")
    pg.fill("#team", "Boğaziçi Yıldırımları"); pg.fill("#manager", "Erdal"); act("start")
    assert ev("[S.gems,S.evoCoins,S.gold,S.cups,S.emojis.length]") == [100, 1, 500, 0, 4]; snap("welcome"); act("welcomed")
    assert pg.locator('[data-act="test"]').count() == 0; snap("home")
    for lang in ("tr", "en"):
        for s in ("home", "shop", "first5", "club", "acc", "pass", "road"):
            ev(f"S.lang='{lang}'; screen='{s}'; render()"); assert not wide(), (lang, s)
    ev("S.lang='tr'; screen='shop'; render()"); snap("shop")
    act("daily"); assert ev("S.gold") == 650 and ev("canDaily()") is False
    assert pg.locator('[data-act="ad"]').count() == 0
    act("goldpack", "0"); assert ev("[S.gems,S.gold]") == [50, 1150]
    act("go", "first5"); snap("first5"); act("player"); pg.wait_for_timeout(1100); snap("player"); assert not wide(); act("close")
    act("go", "acc"); snap("acc"); act("emoji", "angry"); act("buyemoji"); assert ev("S.slots.length") == 5; act("close")
    ev("S.gold=99999; render()"); act("acctab", "hats"); act("hat", "crown"); snap("hats"); act("acctab", "balls"); act("ball", "galaxy")
    assert ev("[S.kit.hat,S.ball]") == ["crown", "galaxy"]
    ev("S.xp=1200; screen='pass'; passFrom=0; render()"); snap("pass"); act("claim"); assert ev("S.claimed") == 1; act("claimall"); assert ev("S.claimed") == 12
    ev("S.cups=S.maxCups=450; screen='road'; render()"); snap("road"); act("road"); assert ev("S.road") == 200
    ev("closeModal(); S.cups=S.maxCups=0; S.owned[S.deck[0]]={r:20,evo:true}; screen='home'; render()"); pg.click('[data-act="play"]', force=True)
    # surukle-birak
    pg.wait_for_timeout(200)
    box = pg.locator("[data-card]").first.bounding_box(); f = pg.locator("#pitch").bounding_box()
    pg.mouse.move(box["x"] + 20, box["y"] + 20); pg.mouse.down(); pg.mouse.move(f["x"] + f["width"] * .4, f["y"] + f["height"] * .72, steps=5); pg.mouse.up()
    assert ev("M.units.length") >= 3, "surukle-birak calismadi"
    hp = ev("M.units.find(u=>u.s===0&&!u.keeper).hp"); ev("M.teams[1].ai=false; for(let i=0;i<61;i++) step(1/30)")
    assert ev("M.units.find(u=>u.s===0&&!u.keeper).hp") == hp - 2, "can saniyede 1 azalmali"
    ev("M.teams[0].energy=20; [0,1,2].forEach(i=>play(0,M.teams[0].hand[0],90+i*90,380+i*40)); hud(true)")
    assert ev("""() => { const me=M.units.find(u=>u.s===0&&!u.keeper); me.atk=true; me.atkCd=0; const foe=unit(PLAYERS[5],1,me.x+10,me.y,{r:1}); M.units.push(foe); const h=foe.hp; attack(me,.1); return h-foe.hp===me.p.dmg && me.p.dmg>=0 }""")
    act("emotray"); act("emote"); snap("match")
    r = ev("""() => { const T=M.teams[0], id=S.deck[0]; const go=i=>{T.energy=20; play(0,i,180,420); return M.units.find(u=>u.s===0&&!u.keeper&&u.p.id===i)};
      let n=0; while(n++<20){ while(!T.hand.includes(id)) go(T.hand[0]); const u=go(id); if(u.ability){ const cd=u.ability.cd; u.ability.cd=0; useAbility(u); return cd; } } }""")
    assert r == 5
    assert ev("""() => { const seen=new Set(); const u=M.units[0], real=u.p; for(const a of DB.abilities){ if(seen.has(a.effect)) continue; seen.add(a.effect); u.p=PLAYERS.find(p=>p.evoAbilityId===a.id); u.ability={cd:0}; useAbility(u); step(1/60);} u.p=real; return seen.size }""") == 12
    act("quit"); act("stay"); ev("while(!M.over) step(1/30)"); assert ev("screen") == "home"
    res = ev("""() => { closeModal(); const out=[]; for(let k=0;k<30;k++){ startMatch(); while(!M.over){ const T=M.teams[0]; const c=T.hand.find(i=>BYID(i).cost<=T.energy);
      if(c!==undefined && Math.random()<.02) play(0,c,60+Math.random()*240,320+Math.random()*180); step(1/30);} out.push(M.teams.map(t=>t.score)); closeModal(); } return out }""")
    print("gol/mac:", round(sum(x + y for x, y in res) / 30, 1), res[:10])
    for eff in ev("Object.keys(I18N.tr).filter(k=>k.startsWith('e_')).map(k=>k.slice(2))"):
        ev(f"modal('<canvas id=demo width=280 height=140></canvas>'); playDemo(document.querySelector('#demo'),'{eff}',PLAYERS[1],S.kit,'classic')"); pg.wait_for_timeout(900)
    ev("closeModal()"); gems = ev("S.gems"); pg.reload()
    assert ev("S.gems") == gems and pg.is_hidden("#modal"), "hediye tekrar verilmemeli"
    assert not errs, errs
    print("TUM TESTLER GECTI"); b.close()
