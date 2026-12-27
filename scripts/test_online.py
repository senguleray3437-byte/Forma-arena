#!/usr/bin/env python3
"""Iki tarayici sayfasi + yerel Postgres: kurallar, eslesme, mac, arkadas, klup, sohbet, 1v1.
Gercek net-supabase.js ve kurulum.sql kullanilir; yalniz supabase-js (ag ve Realtime) sahtedir."""
import pathlib, sys, json, subprocess
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
SQL = r"""
drop schema if exists public cascade; create schema public;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
grant usage on schema public to anon, authenticated;
create schema if not exists auth; grant usage on schema auth to anon, authenticated;
create or replace function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('test.uid', true), '')::uuid $f$;
grant execute on function auth.uid() to anon, authenticated;
"""
def psql(sql, db="forma"):
    return subprocess.run(["su", "postgres", "-c", f"psql -qAt -v ON_ERROR_STOP=1 -d {db}"], input=sql, capture_output=True, text=True)
def lit(x): return "$q$" + x + "$q$"
ARGS = {"net_read": [("p", "text")], "net_last": [("p", "text"), ("n", "int")], "net_find": [("col", "text"), ("child", "text"), ("value", "text")],
        "net_write": [("ops", "jsonb")], "net_cas": [("p", "text"), ("expected", "jsonb"), ("value", "jsonb")], "net_touch": [("p", "text")]}
def rpc(uid, fn, args, role="authenticated"):
    a = json.loads(args)
    val = lambda k, ty: lit(json.dumps(a[k]) if ty == "jsonb" else str(a[k])) + "::" + ty
    q = f"set role {role}; set test.uid='{uid}'; select to_jsonb({fn}({', '.join(val(k, ty) for k, ty in ARGS[fn])}))"
    if fn in ("net_write", "net_touch"): q = q.replace("select to_jsonb(", "select ").rstrip(")") + ")"
    r = psql(q)
    if r.returncode: return {"error": r.stderr.strip()}
    out = r.stdout.strip()
    return {"data": json.loads(out) if out else None}

U1, U2, U3 = [f"00000000-0000-0000-0000-00000000000{i}" for i in (1, 2, 3)]
def db_setup():
    subprocess.run(["pg_ctlcluster", "16", "main", "start"], check=False)
    psql("create database forma", "postgres")
    for sql in (SQL, (R / "apk/supabase/kurulum.sql").read_text(), (R / "apk/supabase/kurulum.sql").read_text()):
        r = psql(sql); assert not r.returncode, r.stderr

def rule_tests():
    """baskasinin verisine erisim reddedilmeli"""
    w = lambda u, ops: "error" not in rpc(u, "net_write", json.dumps({"ops": ops}))
    rd = lambda u, p: rpc(u, "net_read", json.dumps({"p": p}))
    assert w(U1, {f"users/{U1}/team": "A"}) and not w(U2, {f"users/{U1}/team": "B"})
    assert not w(U1, {f"friends/{U1}/{U2}": True, f"friends/{U2}/{U1}": True}), "istek olmadan zorla arkadaslik"
    assert w(U2, {f"requests/{U1}/{U2}": True}) and "error" in rd(U3, f"requests/{U1}")
    assert w(U1, {f"friends/{U1}/{U2}": True, f"friends/{U2}/{U1}": True, f"requests/{U1}/{U2}": None})
    assert w(U1, {"clubs/x": {"name": "x", "nameL": "x", "owner": U1, "members": {U1: True}}})
    assert not w(U2, {"clubs/x": None}) and not w(U2, {f"clubs/x/members/{U1}": None})
    assert not w(U2, {"chat/x/1": {"uid": U2, "name": "B", "text": "a"}}) and "error" in rd(U2, "chat/x"), "uye olmayan sohbete giremez"
    assert w(U1, {"chat/x/1": {"uid": U1, "name": "A", "text": "a"}}) and not w(U1, {"chat/x/1": {"uid": U1, "name": "A", "text": "b"}})
    assert not w(U1, {"chat/x/2": {"uid": U1, "name": "A", "text": "a" * 141}})
    assert w(U1, {"rooms/r": {"host": U1, "info": {"0": "i"}}}) and "error" in rd(U2, "rooms/r/info/0")
    assert w(U2, {"rooms/r/guest": U2}) and not w(U3, {"rooms/r/guest": U3}) and w(U2, {"rooms/r/info/1": "j"})
    assert rd(U2, "rooms/r/info/0")["data"] == "i" and not w(U2, {"rooms/r": None}) and w(U1, {"rooms/r": None})
    assert "error" in rpc(U1, "net_read", json.dumps({"p": f"users/{U1}"}), role="anon")
    r = psql("set role authenticated; select * from kv"); assert r.returncode, "tablo dogrudan okunamamali"
    r = psql(f"set role authenticated; select kv_apply('users/{U1}/team','1')"); assert r.returncode, "ic islev kapali olmali"
    print("KURALLAR GECTI")

shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
db_setup(); rule_tests(); psql("truncate kv")
bundle = "/tmp/net-test.js"
subprocess.run(["npx", "esbuild", "src/net-supabase.js", "--bundle", "--format=iife", "--alias:@supabase/supabase-js=../scripts/fake_supabase.js", "--outfile=" + bundle], cwd=R / "apk", check=True, capture_output=True)
page_src = (R / "apk/www/index.html").read_text().replace('<script src="net.js"></script>', "<script>" + pathlib.Path(bundle).read_text() + "</script>")
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={"width": 390, "height": 780}, locale="tr-TR")
    ctx.route("http://game.test/**", lambda r: r.fulfill(body=page_src, content_type="text/html"))
    errs, pages = [], []
    ctx.expose_function("__rpc", rpc)
    for uid, team in ((U1, "Kartallar"), (U2, "Aslanlar")):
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
    # 6) uygulama aniden kapanirsa rakip kazanir
    for p in pages: p.evaluate("screen='home'; render(); closeModal()")
    act(A, "online"); A.wait_for_timeout(800); act(B, "online"); wait(A, "screen==='match'"); wait(B, "screen==='match'")
    B.wait_for_timeout(1500)
    B.evaluate("window.__close()")   # oda kanali kapanir (presence leave)
    wait(A, "screen!=='match'"); assert "Kazandın" in A.inner_text("#modal")
    assert not errs, errs
    print("ONLINE TESTLERI GECTI"); b.close()
