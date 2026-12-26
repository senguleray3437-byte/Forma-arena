// Veritabani kurallari testi (targaryen). Calistirma: npm i targaryen && node scripts/test_rules.js
const targaryen = require("targaryen");
const rules = require("../apk/database.rules.json");
const A = { uid: "a" }, B = { uid: "b" }, C = { uid: "c" };
const data = {
  users: { a: { team: "A" } }, requests: { b: { a: true } },
  clubs: { k: { name: "K", owner: "a", members: { a: true } } },
  rooms: { r: { host: "a", guest: "b", info: { 0: "x" } }, free: { host: "a" } },
  invites: { b: { a: { room: "r" } } }
};
const db = targaryen.database(rules, data);
let fail = 0;
function check(name, want, res) { if (res.allowed !== want) { fail++; console.log("HATA:", name, "beklenen", want); } }
const w = (who, path, v) => db.as(who).write(path, v), rd = (who, path) => db.as(who).read(path);
check("kendi profilim", true, w(A, "users/a/team", "Z"));
check("baskasinin profili", false, w(B, "users/a/team", "Z"));
check("istek gonder", true, w(C, "requests/b/c", true));
check("baskasi adina istek", false, w(C, "requests/b/a2", true));
check("istegi kabul: kendi listem", true, w(B, "friends/b/a", true));
check("istegi kabul: karsi liste", true, w(B, "friends/a/b", true));
check("istek yokken liste yazma", false, w(C, "friends/a/c", true));
check("kendini arkadas yapma", false, w(A, "friends/b/a", true));
check("klup kur", true, w(C, "clubs/yeni", { name: "Y", owner: "c", members: { c: true } }));
check("klubun ustune yazma", false, w(C, "clubs/k", { name: "Z", owner: "c" }));
check("klube katil", true, w(B, "clubs/k/members/b", true));
check("baskasini klube ekle", false, w(B, "clubs/k/members/c", true));
check("uye sohbet okur", true, rd(A, "chat/k"));
check("uye olmayan okuyamaz", false, rd(C, "chat/k"));
check("uye yazar", true, w(A, "chat/k/m1", { uid: "a", name: "A", text: "selam", ts: 1 }));
check("uye olmayan yazamaz", false, w(C, "chat/k/m2", { uid: "c", name: "C", text: "x", ts: 1 }));
check("baskasinin adina mesaj", false, w(A, "chat/k/m3", { uid: "b", name: "B", text: "x", ts: 1 }));
check("uzun mesaj", false, w(A, "chat/k/m4", { uid: "a", name: "A", text: "x".repeat(141), ts: 1 }));
check("oda kur", true, w(C, "rooms/n", { host: "c", info: { 0: "x" } }));
check("odaya katil", true, w(B, "rooms/free/guest", "b"));
check("dolu odaya katilma", false, w(C, "rooms/r/guest", "c"));
check("misafir bilgisi", true, w(B, "rooms/r/info/1", "y"));
check("ev sahibi durumu yazar", true, w(A, "rooms/r/state", "s"));
check("misafir durum yazamaz", false, w(B, "rooms/r/state", "s"));
check("misafir komut", true, w(B, "rooms/r/cmds/1", { k: "emote" }));
check("yabanci komut", false, w(C, "rooms/r/cmds/1", { k: "emote" }));
check("yabanci oda okuyamaz", false, rd(C, "rooms/r/state"));
check("oyuncu oda okur", true, rd(B, "rooms/r/state"));
check("ayrildim isareti", true, w(B, "rooms/r/left/b", true));
check("davet", true, w(C, "invites/a/c", { room: "n" }));
check("baskasinin daveti", false, rd(C, "invites/b"));
check("gonderen kendi davetini izler", true, rd(A, "invites/b/a"));
check("girissiz okuma", false, rd(null, "users"));
console.log(fail ? fail + " HATA" : "KURALLAR GECTI");
process.exit(fail ? 1 : 0);
