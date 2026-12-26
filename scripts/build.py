#!/usr/bin/env python3
"""src/ + data/ -> dist/forma-arena.html (tek dosya), dist/artifact.html, apk/www/index.html."""
import json, pathlib, base64
R = pathlib.Path(__file__).resolve().parent.parent
read = lambda p: (R / p).read_text(encoding="utf-8")
tr, en = (json.loads(read("src/i18n.json"))[k] for k in ("tr", "en"))
assert set(tr) == set(en), f"i18n anahtar farki: {set(tr) ^ set(en)}"
mini = lambda p: json.dumps(json.loads(read(p)), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
RANGE = {"latin-ext": "U+0100-0130,U+0132-02BA,U+1E00-1EFF", "latin": "U+0000-00FF,U+0131,U+2000-206F"}
font = "".join(f"@font-face{{font-family:Arena;src:url(data:font/woff2;base64,{base64.b64encode((R/f'src/fonts/baloo-2-{n}-800-normal.woff2').read_bytes()).decode()}) format('woff2');unicode-range:{u}}}\n" for n, u in RANGE.items())
page = read("src/template.html")
js = "".join(read(f"src/{n}.js") + "\n" for n in ("portrait", "art", "demo", "game", "match", "online", "social", "boot"))
for tag, val in [("/*CSS*/", font + read("src/styles.css")), ("/*DB*/", mini("data/players.json")),
                 ("/*I18N*/", mini("src/i18n.json")), ("/*BAL*/", mini("src/balance.json")), ("/*FB*/", mini("src/firebase.json")), ("/*JS*/", js)]:
    page = page.replace(tag, val, 1)
def doc(extra=""):
    return ('<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"></head><body>\n'
            + extra + page + "</body></html>\n")
(R / "dist/artifact.html").write_text(page, encoding="utf-8")
(R / "dist/forma-arena.html").write_text(doc(), encoding="utf-8")
(R / "apk/www").mkdir(parents=True, exist_ok=True)
(R / "apk/www/index.html").write_text(doc('<script src="net.js"></script>\n'), encoding="utf-8")
print("OK", len(page) // 1024, "KB")
