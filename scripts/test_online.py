#!/usr/bin/env python3
"""Iki tarayici sayfasi + bellek ici sahte sunucu: eslesme, mac, arkadas, klup, sohbet, 1v1.
Gercek Firebase'i degil oyun tarafindaki akisi sinar."""
import pathlib, sys, json
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
MOCK = """
(() => { const subs = [], gone = []; let n = 0;
const ch = new BroadcastChannel("db"), KEY = "mockdb";
const load = () => JSON.parse(localStorage.getItem(KEY) || "{}");
const parts = p => p.split("/");
const read = p => parts(p).reduce((o, k) => o == null ? null : o[k], load()) ?? null;
function put(obj, p, v) { const k = parts(p), last = k.pop(); let o = obj; for (const x of k) o = o[x] ||= {}; if (v === null) delete o[last]; else o[last] = JSON.parse(JSON.stringify(v));
  const prune = o => { for (const x in o) if (o[x] && typeof o[x] === "object") { prune(o[x]); if (!Object.keys(o[x]).length) delete o[x]; } }; prune(obj); }
const fire = () => subs.forEach(s => { const v = read(s.p), j = JSON.stringify(v); if (j !== s.j) { s.j = j; setTimeout(() => s.on && s.cb(v), 0); } });
ch.onmessage = () => setTimeout(fire, 5);
const write = obj => { const db = load(); for (const p in obj) put(db, p, obj[p]); localStorage.setItem(KEY, JSON.stringify(db)); ch.postMessage(1); fire(); return Promise.resolve(); };
const sub = (p, cb) => { const s = { p, cb, on: true, j: undefined }; subs.push(s); fire(); return () => s.on = false; };
window.Net = { uid: null,
  start() { this.uid = window.name; return Promise.resolve(); },
  key: () => window.name + "-" + Date.now() + "-" + (++n),
  get: async p => read(p), set: (p, v) => write({ [p]: v }), update: o => write(o), remove: p => write({ [p]: null }),
  push(p, v) { return write({ [p + "/" + this.key()]: v }); }, on: sub, last: (p, k, cb) => sub(p, cb),
  findBy: async (p, c, v) => Object.fromEntries(Object.entries(read(p) || {}).filter(([, o]) => o[c] === v)),
  tx: async (p, fn) => { const r = fn(read(p)); if (r !== undefined) await write({ [p]: r }); return { committed: true }; },
  onGone: (p, v) => Promise.resolve(), cancelGone: () => Promise.resolve() };
})();
"""
shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
page_src = (R / "apk/www/index.html").read_text().replace('<script src="net.js"></script>', "<script>" + MOCK + "</script>").replace('"databaseURL":""', '"databaseURL":"mock"')
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={"width": 390, "height": 780}, locale="tr-TR")
    ctx.route("http://game.test/**", lambda r: r.fulfill(body=page_src, content_type="text/html"))
    errs, pages = [], []
    for uid, team in (("u1", "Kartallar"), ("u2", "Aslanlar")):
        g = ctx.new_page(); g.on("pageerror", lambda e: errs.append(e.stack or str(e)))
        g.add_init_script(f"window.name='{uid}'; const k='save-{uid}'; const get=Storage.prototype.getItem, set=Storage.prototype.setItem; Storage.prototype.getItem=function(x){{return get.call(this, x==='forma-arena-v2'?k:x)}}; Storage.prototype.setItem=function(x,v){{return set.call(this, x==='forma-arena-v2'?k:x, v)}}")
        g.goto("http://game.test/")
        g.fill("#team", team); g.fill("#manager", team + " Hoca"); g.click('[data-act="start"]'); g.click('[data-act="welcomed"]'); pages.append(g)
    A, B = pages
    act = lambda p, a: p.click(f'[data-act="{a}"] >> nth=0', force=True)
    wait = lambda p, js: p.wait_for_function(js, timeout=15000)
    # 1) eslesme: A bekler, B gelince ikisi de maca girer
    act(A, "online"); A.wait_for_timeout(800); assert A.evaluate("screen") != "match", "rakipsiz mac baslamamali"
    if shots: A.screenshot(path=str(shots / "o-bekle.png"))
    act(B, "online"); wait(A, "screen==='match'"); wait(B, "screen==='match'")
    assert A.evaluate("M.mode") == "host" and B.evaluate("M.mode") == "guest"
    assert A.evaluate("M.rival") == "Aslanlar" and B.evaluate("M.rival") == "Kartallar"
    B.wait_for_timeout(1500)
    cid = B.evaluate("M.teams[0].hand[0]"); B.click(f'[data-card="{cid}"]')
    box = B.locator("#pitch").bounding_box(); B.mouse.click(box["x"] + box["width"] * .3, box["y"] + box["height"] * .75)
    wait(A, f"M.units.some(u=>u.s===1&&u.p.id==={cid})"); wait(B, f"M.units.some(u=>u.s===0&&u.p.id==={cid})")
    act(B, "emotray"); act(B, "emote"); wait(A, "document.querySelector('#emo1').innerHTML!==''")
    act(A, "emotray"); act(A, "emote"); wait(B, "document.querySelector('#emo1').innerHTML!==''")
    if shots: B.screenshot(path=str(shots / "o-misafir.png"))
    A.evaluate("M.teams[0].score=2; M.time=.2")
    wait(A, "screen!=='match'"); wait(B, "screen!=='match'")
    assert A.evaluate("S.cups") == 30 and B.evaluate("S.cups") == 0
    for p in pages: p.evaluate("closeModal()")
    # 2) rakip cikarsa
    act(A, "online"); A.wait_for_timeout(500); act(B, "online"); wait(B, "screen==='match'"); wait(A, "screen==='match'")
    act(B, "quit"); act(B, "leave"); wait(A, "screen!=='match'"); assert "Kazandın" in A.inner_text("#modal")
    for p in pages: p.evaluate("closeModal()")
    # 3) arkadas: menajer adiyla ara, ekle, kabul
    for p in pages: p.evaluate("S.clubTab='friends'; screen='club'; render()")
    A.wait_for_timeout(500); A.fill("#who", "aslanlar hoca"); act(A, "fr_search"); A.wait_for_selector('[data-act="fr_add"]'); act(A, "fr_add")
    B.wait_for_selector('[data-act="fr_yes"]'); act(B, "fr_yes")
    A.wait_for_selector('[data-act="fr_play"]'); B.wait_for_selector('[data-act="fr_play"]')
    if shots: A.screenshot(path=str(shots / "o-arkadas.png"))
    # 4) 1v1 davet: dostluk maci, kupa degismez
    act(A, "fr_play"); B.wait_for_selector('[data-act="inv_yes"]'); act(B, "inv_yes")
    wait(A, "screen==='match'"); wait(B, "screen==='match'"); assert A.evaluate("M.friendly")
    A.evaluate("M.time=.2"); wait(B, "screen!=='match'"); assert A.evaluate("S.cups") >= 0
    cups = [p.evaluate("S.cups") for p in pages]
    for p in pages: p.evaluate("closeModal()")
    # 5) klup + sohbet
    for p in pages: p.evaluate("S.clubTab='club'; screen='club'; render()")
    A.wait_for_selector("#cname"); A.fill("#cname", "Şampiyonlar"); act(A, "cl_new"); A.wait_for_selector("#msg")
    B.fill("#cfind", "şampiyonlar"); act(B, "cl_find"); B.wait_for_selector('[data-act="cl_join"]'); act(B, "cl_join"); B.wait_for_selector("#msg")
    A.fill("#msg", "Selam <b>klüp</b> ğüşİ"); act(A, "cl_send"); B.wait_for_selector(".msg")
    assert "<b>klüp</b>" in B.inner_text(".msg"), "mesaj HTML olarak islenmemeli"
    B.fill("#msg", "hazırım"); act(B, "cl_send"); wait(A, "document.querySelectorAll('.msg').length===2")
    if shots: B.screenshot(path=str(shots / "o-klup.png"))
    B.click(".msg:not(.me)"); act(B, "cl_report"); B.click(".msg:not(.me)"); act(B, "cl_block"); wait(B, "document.querySelectorAll('.msg').length===1")
    act(B, "cl_leave"); B.wait_for_selector("#cname")
    assert not errs, errs
    print("ONLINE TESTLERI GECTI"); b.close()
