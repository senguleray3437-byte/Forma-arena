"use strict";
const $ = s => document.querySelector(s);
const PLAYERS = DB.players, BYID = i => PLAYERS[i];
const ABIL = Object.fromEntries(DB.abilities.map(a => [a.id, a]));
const SAVE = "forma-arena-v2";
const rnd = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const RCOL = ["#9aa7c7", "#ff9f2e", "#b75cff", "#ffd23f"], ECOL = ["#8fb0c9", "#3f9bff", "#b75cff", "#18c7a6", "#ffb800"];

/* ---------- kayit: hediyeler yalnizca ilk hesapta (fresh) verilir ---------- */
function starterDeck() {
  const pool = PLAYERS.filter(p => p.pool === 0 && p.rarity === 0);
  return ["FWD", "MID", "DEF", "FWD", "MID"].reduce((d, r) => [...d, pool.find(p => p.role === r && !d.includes(p.id)).id], []);
}
function fresh() {
  const deck = starterDeck(), owned = {};
  deck.forEach(id => owned[id] = { r: 1, evo: false });
  return { lang: (navigator.language || "tr").startsWith("tr") ? "tr" : "en", team: "", manager: "", welcomed: false,
    kit: { primary: "#e8243c", secondary: "#ffffff", gk: "#f5c400", accent: "#19d3ff", hat: "none" },
    gems: BAL.start.gems, gold: BAL.start.gold, evoCoins: BAL.start.evoCoins,
    cups: 0, maxCups: 0, road: 0, xp: 0, claimed: 0, pity: 0, matchPity: 0, owned, deck,
    emojis: [...BAL.start.emojis], slots: [...BAL.start.emojis], hats: ["none"], balls: ["classic"], ball: "classic",
    dailyDate: "", dailyCount: 0 };
}
let S = fresh();
try { const x = JSON.parse(localStorage.getItem(SAVE)); if (x && x.deck && x.owned) S = { ...S, ...x }; } catch (e) {}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };

/* ---------- dil + yazi sigdirma ---------- */
const t = (k, v = {}) => (I18N[S.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? "");
function fit(root = document) {
  root.querySelectorAll("[data-fit]").forEach(el => {
    el.style.fontSize = "";
    let px = parseFloat(getComputedStyle(el).fontSize);
    while (px > 8 && el.scrollWidth > el.clientWidth) el.style.fontSize = --px + "px";
  });
}

/* ---------- ortak arayuz ---------- */
let screen = "home", passFrom = 0, accTab = "emojis", modalTimer;
const F = 'data-fit';
const btn = (act, label, extra = "", cls = "") => `<button class="btn ${cls}" data-act="${act}" ${extra}><span ${F}>${label}</span></button>`;
const img = (p, evo, kit = S.kit) => `<img src="${Portrait.url(p, kit, evo)}" alt="${esc(p.name)}" draggable="false">`;
const short = p => p.name.split(" ")[1];
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("on");
  clearTimeout(toast.id); toast.id = setTimeout(() => el.classList.remove("on"), 2200);
}
function modal(html) { clearTimeout(modalTimer); const m = $("#modal"); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; fit(m); }
const closeModal = () => { clearTimeout(modalTimer); $("#modal").hidden = true; };
const WALLET = [["cups", "cup", () => S.cups, "i_cups"], ["gold", "gold", () => S.gold, "i_gold"], ["gems", "gem", () => S.gems, "i_gems"], ["evoCoin", "evo", () => S.evoCoins, "i_evo"]];
const wallet = () => `<div class="wallet">${WALLET.map(([k, ic, v]) => `<button class="chip" data-act="info" data-v="${k}" aria-label="${t(k)}">${Art.icon(ic)}<span ${F}>${v()}</span></button>`).join("")}</div>`;
const NAV = [["shop", "shop"], ["first5", "team"], ["home", "battle"], ["acc", "style"], ["pass", "pass"]];
const nav = () => NAV.map(([s, ic]) => `<button class="tab ${screen === s ? "on" : ""}" data-act="go" data-v="${s}">${Art.icon(ic)}<span ${F}>${t(s === "home" ? "battle" : s)}</span></button>`).join("");

/* ---------- ekonomi ---------- */
const rankCost = r => Math.round(BAL.rank.costBase * BAL.rank.costGrowth ** (r - 1) / 10) * 10;
const poolOpen = () => Math.min(15, Math.floor(S.maxCups / BAL.cups.poolStep));
function spend(key, n) { if (S[key] < n) { toast(t("notEnough")); return false; } S[key] -= n; return true; }
function grant(id) {
  const p = BYID(id);
  if (S.owned[id]) { const n = BAL.dupeCoins[p.rarity]; S.gold += n; return t("dupe", { name: p.name, n }); }
  S.owned[id] = { r: 1, evo: false }; return t("newPlayer", { name: p.name });
}
function openChest(star) {
  const c = BAL.chests[star], gold = c.coins[0] + rnd(c.coins[1] - c.coins[0] + 1); S.gold += gold;
  let x = Math.random(), rar = 0; while (rar < 3 && x >= c.rarity[rar]) x -= c.rarity[rar++];
  const pool = PLAYERS.filter(p => p.pool >= 0 && p.pool <= poolOpen()), same = pool.filter(p => p.rarity === rar), list = same.length ? same : pool;
  const p = list[rnd(list.length)], line = grant(p.id);
  let evo = Math.random() < c.evo;
  if (star == 5) { S.pity++; evo = evo || S.pity >= BAL.evo.chestPity; if (evo) S.pity = 0; }
  if (evo) S.evoCoins++;
  return { p, gold, line, evo };
}
function showChest(star, head = "") {
  const r = openChest(star); save(); render();
  modal(`${head}<h2>${t("chest", { n: star })}</h2><div class="pop glow" style="--rc:${RCOL[r.p.rarity]}">${img(r.p)}</div>
    <p>${esc(r.line)}</p><p class="row c">${Art.icon("gold")} +${r.gold}</p>${r.evo ? `<p class="row c evo">${Art.icon("evo")} ${t("gotEvo")}</p>` : ""}${btn("close", t("ok"), "", "green")}`);
}
/* odul: {gold}|{gems}|{chest}|{player} */
const rewardIcon = r => r.player !== undefined ? img(BYID(r.player)) : Art.icon(r.chest ? "chest" : r.gems ? "gem" : "gold");
const rewardText = r => r.player !== undefined ? BYID(r.player).name : r.chest ? "★".repeat(r.chest) : String(r.gems || r.gold);
function give(r) {
  if (r.gold) S.gold += r.gold;
  if (r.gems) S.gems += r.gems;
  if (r.player !== undefined) toast(grant(r.player));
  if (r.chest) return showChest(r.chest);
  save(); render();
}
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-"); };
const canDaily = () => today() > S.dailyDate;
function simulateAd() {
  return new Promise(done => {
    let n = 3;
    const show = () => modal(`<h2>${n}</h2><p>${t("adSim")}</p>${btn("adSkip", "✕", "", "ghost")}`);
    const tick = () => { if (--n > 0) { show(); modalTimer = setTimeout(tick, 700); } else { closeModal(); done(true); } };
    ACT.adSkip = () => { closeModal(); done(false); };
    show(); modalTimer = setTimeout(tick, 700);
  });
}
async function watchAd() {
  if (window.NativeAds) toast(t("adWait"));
  const ok = await Ads.rewarded(simulateAd);
  if (ok) { S.gems += BAL.ads.gemsPerAd; save(); render(); toast("+" + BAL.ads.gemsPerAd + " " + t("gems")); }
  else if (ok === false && window.NativeAds) toast(t("adFail"));
}

/* ---------- pass + kupa yolu ---------- */
const passTier = () => Math.min(BAL.pass.tiers, Math.floor(S.xp / BAL.pass.xpPerTier));
const passPlayers = PLAYERS.filter(p => p.pool === -1).map(p => p.id);
function passReward(n) {
  if (n % BAL.pass.playerEvery === 0) return { player: passPlayers[n / BAL.pass.playerEvery - 1] };
  if (n % 25 === 0) return { chest: 4 };
  if (n % 10 === 0) return { chest: 2 };
  if (n % 5 === 0) return { gems: 20 };
  return { gold: 40 + Math.floor(n / 100) * 10 };
}
function claimPass(all) {
  let last = "";
  do {
    if (S.claimed >= passTier()) break;
    const r = passReward(++S.claimed);
    if (r.player !== undefined) last = grant(r.player);
    else if (r.chest) { if (!all) return showChest(r.chest); last = openChest(r.chest).line; }
    else { S.gold += r.gold || 0; S.gems += r.gems || 0; }
  } while (all);
  save(); render(); if (last) toast(last);
}
const roadReward = n => n % 1000 === 0 ? { chest: 4 } : [{ gold: 250 }, { gems: 20 }, { gold: 400 }, { chest: 2 }][(n / 200 - 1) % 4];
const roadSteps = () => Array.from({ length: BAL.road.max / BAL.road.step }, (_, i) => (i + 1) * BAL.road.step);
const arenaName = n => t("a" + Math.min(15, n));

/* ---------- ekranlar ---------- */
const demoTrio = () => ["FWD", "GK", "MID"].map(r => PLAYERS.find(p => p.role === r));
const SCREENS = {
  setup() {
    return `<div class="title"><h1 ${F}>${t("title")}</h1>${btn("lang", S.lang === "tr" ? "TR → EN" : "EN → TR", "", "ghost small")}</div>
    <label><span>${t("teamName")}</span><input id="team" maxlength="22" value="${esc(S.team)}"></label>
    <label><span>${t("manager")}</span><input id="manager" maxlength="16" value="${esc(S.manager)}"></label>
    <div class="grid2">${["primary", "secondary", "gk", "accent"].map(c => `<label><span ${F}>${t(c)}</span><input type="color" data-kit="${c}" value="${S.kit[c]}"></label>`).join("")}</div>
    <div class="trio">${demoTrio().map(p => img(p)).join("")}</div>${btn("start", t("start"), "", "gold big")}`;
  },
  home() {
    const a = poolOpen(), next = roadSteps().find(n => n > S.maxCups) || BAL.road.max;
    const ready = roadSteps().filter(n => n <= S.maxCups && n > S.road).length;
    return `<div class="title"><button class="profile" data-act="go" data-v="setup"><b ${F}>${esc(S.team)}</b><small ${F}>${esc(S.manager)} ✎</small></button>${btn("lang", S.lang === "tr" ? "TR → EN" : "EN → TR", "", "ghost small")}</div>
    <button class="arena" data-act="go" data-v="road"><span class="cupbig">${Art.icon("cup", "ic xl")}<b>${S.cups}</b></span>
      <b ${F}>${t("arena", { n: a + 1 })} · ${arenaName(a)}</b><span class="bar"><i style="width:${(S.cups % 200) / 2}%"></i></span>
      <small ${F}>${t("road")} · ${next} ${ready ? `<em>${ready}</em>` : "›"}</small></button>
    <div class="trio">${S.deck.slice(0, 3).map(id => img(BYID(id), S.owned[id].evo)).join("")}</div>
    ${btn("play", t("battle"), "", "gold huge")}
    ${canDaily() ? btn("go", "🎁 " + t("claimDaily"), 'data-v="shop"', "green") : ""}`;
  },
  shop() {
    const day = S.dailyCount % 7;
    return `<h2 class="band">${t("daily")}</h2><div class="days">${BAL.daily.map((r, i) => `<div class="day ${i < day ? "done" : i === day ? "now" : ""}"><small ${F}>${t("day", { n: i + 1 })}</small>${rewardIcon(r)}<b ${F}>${i < day ? "✓" : rewardText(r)}</b></div>`).join("")}</div>
    ${canDaily() ? btn("daily", t("claimDaily"), "", "green") : `<p class="muted">${t("tomorrow")}</p>`}
    <h2 class="band">${t("adTitle")}</h2>${btn("ad", "▶ " + t("ad"), "", "blue")}
    <h2 class="band">${t("goldShop")}</h2><div class="grid3">${BAL.goldPacks.map((g, i) => `<button class="tile" data-act="goldpack" data-v="${i}">${Art.icon("gold", "ic xl")}<b ${F}>${g.gold}</b><span class="price">${Art.icon("gem")}${g.gems}</span></button>`).join("")}</div>
    <h2 class="band">${t("chestShop")}</h2>${Object.entries(BAL.chests).map(([s, c]) => `<div class="card2 row">${Art.icon("chest", "ic xl")}<div class="grow"><b>${"★".repeat(+s)}</b><small class="muted">${t("odds", { a: Math.round(c.rarity[0] * 100), b: Math.round(c.rarity[1] * 100), c: Math.round(c.rarity[2] * 100), d: Math.round(c.rarity[3] * 100), e: Math.round(c.evo * 100) })}</small>${s == 5 ? `<small class="muted">${t("pity", { n: S.pity, m: BAL.evo.chestPity })}</small>` : ""}</div><button class="btn green small" data-act="chest" data-v="${s}">${Art.icon("gem")}${c.gems}</button></div>`).join("")}`;
  },
  first5() {
    const ids = Object.keys(S.owned).map(Number).filter(i => !S.deck.includes(i)).sort((a, b) => BYID(b).rarity - BYID(a).rarity || a - b);
    const card = id => { const p = BYID(id), o = S.owned[id]; return `<button class="pcard" style="--rc:${RCOL[p.rarity]}" data-act="player" data-v="${id}">${img(p, o.evo)}<i class="cost">${p.cost}</i><i class="hpt">♥${p.hp}</i><b ${F}>${esc(short(p))}</b><small ${F}>${t("rank", { r: o.r })}${o.evo ? " ★" : ""}</small></button>`; };
    return `<h2 class="band">${t("first5")}</h2><div class="five">${S.deck.map(card).join("")}</div>
    <p class="muted">${t("owned", { n: Object.keys(S.owned).length })}</p><h2 class="band">${t("collection")}</h2><div class="five">${ids.map(card).join("")}</div>`;
  },
  acc() {
    const tabs = `<div class="grid3">${["emojis", "hats", "balls"].map(k => btn("acctab", t(k), `data-v="${k}"`, accTab === k ? "gold small" : "ghost small")).join("")}</div>`;
    if (accTab === "emojis") return `${tabs}<p>${t("emojiSlots", { n: S.slots.length })} <small class="muted">· ${t("slotHint")}</small></p>
      <div class="slots">${Array.from({ length: 8 }, (_, i) => `<button class="slot" ${S.slots[i] ? `data-act="unslot" data-v="${S.slots[i]}"` : "disabled"} aria-label="${S.slots[i] || "-"}">${S.slots[i] ? Art.emoji(S.slots[i]) : "+"}</button>`).join("")}</div>
      ${[0, 1, 2, 3, 4].map(r => `<h2 class="band" style="--bc:${ECOL[r]}">${t("e" + r)}</h2><div class="grid4">${Art.EMOJI.filter(e => e.rarity === r).map(e => {
        const has = S.emojis.includes(e.id), used = S.slots.includes(e.id);
        return `<button class="tile" style="--rc:${ECOL[r]}" data-act="emoji" data-v="${e.id}">${Art.emoji(e.id)}${has ? `<small ${F}>${used ? "✓ " + t("equipped") : t("owned1")}</small>` : `<span class="price">${Art.icon("gold")}${BAL.emojiPrice[r]}</span>`}</button>`; }).join("")}</div>`).join("")}`;
    const hats = accTab === "hats", list = hats ? BAL.hats : BAL.balls, mine = hats ? S.hats : S.balls, cur = hats ? S.kit.hat : S.ball;
    const star = BYID(S.deck[0]);
    return `${tabs}<div class="grid2">${Object.entries(list).map(([id, price]) => `<button class="tile" data-act="${hats ? "hat" : "ball"}" data-v="${id}">${hats ? img(star, false, { ...S.kit, hat: id }) : `<canvas data-ball="${id}" width="90" height="90"></canvas>`}<b ${F}>${t((hats ? "h_" : "b_") + id)}</b>${mine.includes(id) ? `<small ${F}>${cur === id ? "✓ " + t("equipped") : t("equip")}</small>` : `<span class="price">${Art.icon("gold")}${price}</span>`}</button>`).join("")}</div>`;
  },
  pass() {
    const tier = passTier(), ready = tier - S.claimed, star = Math.min(20, Math.floor(S.claimed / 50) + 1), sid = passPlayers[star - 1];
    return `<div class="card2 passhead"><div class="row"><span class="hex">${tier}</span><div class="grow"><b>${t("tier", { n: tier })} / 1000</b><span class="bar"><i style="width:${tier >= 1000 ? 100 : S.xp % 100}%"></i></span><small>${t("toNext", { n: tier >= 1000 ? 0 : 100 - (S.xp % 100) })}</small></div></div>
      <small class="muted">${t("xpHow")}</small><small class="muted">${t("free")}</small></div>
    <div class="card2 row">${img(BYID(sid))}<div class="grow"><small>${t("nextStar")}</small><b>${esc(BYID(sid).name)}</b><small class="muted">${t("atTier", { n: star * 50 })}</small></div></div>
    ${ready > 0 ? btn("claimall", t("claimAll", { n: ready }), "", "green") : ""}
    <div class="pager">${btn("page", "◀", 'data-v="-20"', "blue small")}<input id="jump" type="number" min="1" max="1000" value="${passFrom + 1}" aria-label="${t("jump")}">${btn("page", "▶", 'data-v="20"', "blue small")}</div>
    <div class="track">${Array.from({ length: 20 }, (_, i) => passFrom + i + 1).filter(n => n <= 1000).map(n => { const r = passReward(n);
      return `<div class="tier ${n <= tier ? "open" : ""} ${n % 50 ? "" : "star"}"><span class="hex">${n}</span><div class="rew">${rewardIcon(r)}<span ${F}>${r.player !== undefined ? t("passPlayer") + ": " + esc(rewardText(r)) : r.chest ? t("chest", { n: r.chest }) : rewardText(r)}</span></div>${n <= S.claimed ? '<b class="ok">✓</b>' : n === S.claimed + 1 && n <= tier ? btn("claim", t("claim"), "", "green small") : n <= tier ? '<b class="ok">●</b>' : "<b>🔒</b>"}</div>`; }).join("")}</div>`;
  },
  road() {
    const nextNode = roadSteps().find(n => n > S.road);
    return `<div class="title">${btn("go", "‹", 'data-v="home"', "ghost small")}<h2 ${F}>${t("road")}</h2><span class="row">${Art.icon("cup")}${S.cups}</span></div>
    <div class="road">${roadSteps().reverse().map(n => { const r = roadReward(n), got = n <= S.road, can = n === nextNode && n <= S.maxCups, here = S.cups >= n - 200 && S.cups < n;
      return `${here ? `<div class="here">▲ ${t("here")} · ${S.cups}</div>` : ""}<div class="node ${n <= S.maxCups ? "open" : ""}"><span class="mile">${Art.icon("cup")}${n}</span>
      <div class="rbox">${rewardIcon(r)}<b ${F}>${rewardText(r)}</b>${got ? '<b class="ok">✓</b>' : can ? btn("road", t("claim"), "", "green small") : ""}</div></div>
      ${n % 1000 === 0 && n / 1000 <= 15 ? `<div class="gate"><b ${F}>${t("arena", { n: n / 1000 + 1 })} · ${arenaName(n / 1000)}</b><small>${t("newPool")}</small></div>` : ""}`; }).join("")}
      <div class="gate"><b>${t("arena", { n: 1 })} · ${arenaName(0)}</b></div></div>`;
  }
};

function render() {
  document.documentElement.lang = S.lang;
  const view = $("#view"), same = view.dataset.s === screen, y = view.scrollTop;
  view.dataset.s = screen;
  $("#app").hidden = screen === "match"; $("#match").hidden = screen !== "match";
  if (screen === "match") return;
  $("#top").innerHTML = screen === "setup" ? "" : wallet();
  $("#nav").innerHTML = nav(); $("#nav").hidden = screen === "setup";
  view.innerHTML = SCREENS[screen]();
  view.querySelectorAll("[data-ball]").forEach(cv => Portrait.ball(cv.getContext("2d"), 45, 45, 34, cv.dataset.ball, .5));
  fit($("#app"));
  view.scrollTop = same ? y : 0;
  if (!same && screen === "road") view.querySelector(".here")?.scrollIntoView({ block: "center" });
}

/* ---------- pencereler ---------- */
function welcome() {
  modal(`<h2>${t("welcome")}</h2>${[["gem", BAL.start.gems, "gems", "i_gems"], ["evo", BAL.start.evoCoins, "evoCoin", "i_evo"], ["gold", BAL.start.gold, "gold", "i_gold"], ["cup", 0, "cups", "i_cups"]]
    .map(([ic, n, k, d]) => `<div class="card2 row">${Art.icon(ic, "ic xl")}<div class="grow"><b>${n ? n + " " : ""}${t(k)}</b><small class="muted">${t(d)}</small></div></div>`).join("")}
    <div class="card2"><b>${t("welcomeEmoji")}</b><div class="grid4">${BAL.start.emojis.map(Art.emoji).join("")}</div></div>${btn("welcomed", t("letsGo"), "", "gold")}`);
}
function playerModal(id) {
  const p = BYID(id), o = S.owned[id], a = ABIL[p.evoAbilityId], m = 1 + BAL.rank.statPerRank * (o.r - 1);
  modal(`<div class="row left"><div class="pimg" style="--rc:${RCOL[p.rarity]}">${img(p, o.evo)}</div><div class="grow"><h2 ${F}>${esc(p.name)}</h2>
    <small>${t(p.role)} · ${DB.archetypes[p.archetype][S.lang]} · ${t("c" + p.rarity)}</small><b>${t("rank", { r: o.r })}${o.evo ? ` · <span class="evo">${t("evolved")}</span>` : ""}</b>
    <b class="hpline">♥ ${p.hp + Math.floor((o.r - 1) / 4)} ${t("hp")} · ⚡${p.cost}</b></div></div>
    <div class="stats">${Object.entries(p.baseStats).map(([k, v]) => `<span ${F}>${t(k)}</span><span class="bar"><i style="width:${Math.min(100, v * m)}%"></i></span><b>${Math.round(v * m)}</b>`).join("")}</div>
    <div class="card2"><small class="muted">${t("power")}</small><b class="evo">${t("e_" + a.effect)}</b><canvas id="demo" width="280" height="140"></canvas><small>${t("d_" + a.effect)}</small></div>
    ${o.r < BAL.rank.max ? btn("rank", t("rankUp", { n: o.r + 1, c: rankCost(o.r) }), `data-v="${id}"`, "green") : ""}
    ${o.evo ? "" : o.r >= BAL.rank.max ? btn("evolve", t("evolve"), `data-v="${id}"`, "purple") : `<small class="muted">${t("needRank")}</small>`}
    ${S.deck.includes(id) ? `<small class="muted">✓ ${t("inDeck")}</small>` : btn("deckpick", t("addDeck"), `data-v="${id}"`, "blue")}${btn("close", t("ok"), "", "ghost")}`);
  playDemo($("#demo"), a.effect, p, S.kit, S.ball);
}

/* ---------- olaylar ---------- */
const ACT = {
  lang: () => { S.lang = S.lang === "tr" ? "en" : "tr"; save(); render(); },
  start: () => {
    S.team = $("#team").value.trim(); S.manager = $("#manager").value.trim();
    if (!S.team || !S.manager) return toast(t("required"));
    screen = "home"; save(); render(); if (!S.welcomed) welcome();
  },
  welcomed: () => { S.welcomed = true; save(); closeModal(); },
  go: v => { screen = v; if (v === "pass") passFrom = Math.floor(Math.min(999, S.claimed) / 20) * 20; render(); },
  info: k => { const w = WALLET.find(x => x[0] === k); modal(`${Art.icon(w[1], "ic xxl")}<h2>${t(k)}: ${w[2]()}</h2><p>${t(w[3])}</p>${btn("close", t("ok"), "", "green")}`); },
  close: () => closeModal(), ad: () => watchAd(), play: () => startMatch(),
  daily: () => { if (!canDaily()) return; const r = BAL.daily[S.dailyCount % 7]; S.dailyDate = today(); S.dailyCount++; save(); give(r); },
  chest: v => { if (spend("gems", BAL.chests[v].gems)) showChest(+v); },
  goldpack: v => { const g = BAL.goldPacks[v]; if (!spend("gems", g.gems)) return; S.gold += g.gold; save(); render(); toast("+" + g.gold + " " + t("gold")); },
  acctab: v => { accTab = v; render(); },
  emoji: id => {
    const e = Art.EMOJI.find(x => x.id === id), has = S.emojis.includes(id), used = S.slots.includes(id);
    modal(`<div class="big">${Art.emoji(id)}</div><h2 style="color:${ECOL[e.rarity]}">${t("e" + e.rarity)}</h2>
      ${!has ? btn("buyemoji", `${t("buy")} · ${BAL.emojiPrice[e.rarity]} ${t("gold")}`, `data-v="${id}"`, "green") : used ? btn("unslot", t("removeSlot"), `data-v="${id}"`, "blue") : btn("slot", t("addSlot"), `data-v="${id}"`, "green")}${btn("close", t("ok"), "", "ghost")}`);
  },
  buyemoji: id => { if (S.emojis.includes(id) || !spend("gold", BAL.emojiPrice[Art.EMOJI.find(x => x.id === id).rarity])) return; S.emojis.push(id); if (S.slots.length < 8) S.slots.push(id); save(); render(); ACT.emoji(id); },
  slot: id => { if (S.slots.length >= 8) return toast(t("slotsFull")); if (!S.slots.includes(id)) S.slots.push(id); save(); closeModal(); render(); },
  unslot: id => { S.slots = S.slots.filter(x => x !== id); save(); closeModal(); render(); },
  hat: id => { if (!S.hats.includes(id)) { if (!spend("gold", BAL.hats[id])) return; S.hats.push(id); } S.kit.hat = id; save(); render(); },
  ball: id => { if (!S.balls.includes(id)) { if (!spend("gold", BAL.balls[id])) return; S.balls.push(id); } S.ball = id; save(); render(); },
  player: id => playerModal(+id),
  rank: v => { const o = S.owned[v]; if (o.r >= BAL.rank.max || !spend("gold", rankCost(o.r))) return; o.r++; save(); render(); playerModal(+v); },
  evolve: v => { const o = S.owned[v]; if (o.r < BAL.rank.max || o.evo || !spend("evoCoins", 1)) return; o.evo = true; save(); render(); playerModal(+v); },
  deckpick: v => modal(`<h2>${t("pickSlot")}</h2><div class="five">${S.deck.map((id, i) => `<button class="pcard" data-act="swap" data-v="${i}:${v}">${img(BYID(id), S.owned[id].evo)}<b ${F}>${esc(short(BYID(id)))}</b></button>`).join("")}</div>${btn("close", "✕", "", "ghost")}`),
  swap: v => { const [i, id] = v.split(":").map(Number); S.deck[i] = id; save(); closeModal(); render(); },
  claim: () => claimPass(false), claimall: () => claimPass(true),
  page: v => { passFrom = clamp(passFrom + +v, 0, 980); render(); },
  road: () => { const n = roadSteps().find(x => x > S.road); if (!n || n > S.maxCups) return; S.road = n; save(); give(roadReward(n)); }
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.v);
});
document.addEventListener("input", e => {
  const k = e.target.dataset.kit;
  if (k) { S.kit[k] = e.target.value; save(); document.querySelectorAll(".trio img").forEach((el, i) => el.src = Portrait.url(demoTrio()[i], S.kit)); }
  if (e.target.id === "team") S.team = e.target.value;
  if (e.target.id === "manager") S.manager = e.target.value;
});
document.addEventListener("change", e => { if (e.target.id === "jump") { passFrom = Math.floor((clamp(+e.target.value || 1, 1, 1000) - 1) / 20) * 20; render(); } });
addEventListener("resize", () => { fit(); if (screen === "match") sizePitch(); });
