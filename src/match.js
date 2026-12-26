/* ---------- MAC ---------- */
const W = 360, H = 560, GOAL = 120, DPR = Math.min(3, window.devicePixelRatio || 1);
const pitch = $("#pitch");
let M = null, last = 0, hudKey = "", drag = false;

function side(ids, owned, ai) {
  const q = [...ids].sort(() => Math.random() - .5);
  return { ai, owned, hand: q.slice(0, BAL.match.handSize), queue: q.slice(BAL.match.handSize), plays: {}, energy: BAL.match.energyStart, tick: 0, score: 0, think: 1.5 };
}
function sizePitch() {
  const box = $("#field"), s = Math.min(box.clientWidth / W, box.clientHeight / H) || 1;
  pitch.style.width = W * s + "px"; pitch.style.height = H * s + "px";
}
function startMatch() {
  const level = Math.max(...S.deck.map(i => S.owned[i].r));
  const pool = PLAYERS.filter(p => p.pool >= 0 && p.pool <= poolOpen() && p.role !== "GK" && p.rarity <= 1);
  const rIds = []; while (rIds.length < 5) { const id = pool[rnd(pool.length)].id; if (!rIds.includes(id)) rIds.push(id); }
  const gks = PLAYERS.filter(p => p.role === "GK" && p.pool === 0);
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const dist = (a, b) => hex(a).reduce((s, v, i) => s + (v - hex(b)[i]) ** 2, 0);
  const col = ["#1746d6", "#111827", "#ff8a00", "#f4f4f5", "#8b1fd1"].sort((a, b) => dist(b, S.kit.primary) - dist(a, S.kit.primary))[0];
  const rivals = ["Demir Kartallar", "Kuzey Yıldızı", "Liman FK", "Volkan Spor", "Gece Kurtları", "Atlas United"];
  M = { time: BAL.match.seconds, clock: 0, sel: null, over: false, paused: false, flash: 0, spin: 0, units: [], walls: [], rival: rivals[rnd(rivals.length)], emoAt: -9,
    teams: [side(S.deck, S.owned, false), side(rIds, Object.fromEntries(rIds.map(i => [i, { r: level, evo: false }])), true)],
    kits: [S.kit, { primary: col, secondary: col === "#f4f4f5" ? "#111827" : "#ffffff", gk: "#22c55e", accent: "#f43f5e", hat: "none" }],
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, fire: 0, curve: 0, power: 1 } };
  [0, 1].forEach(s => M.units.push(unit(gks[s], s, W / 2, s ? 52 : H - 36, { r: level }, true)));
  screen = "match"; render();
  pitch.width = W * DPR; pitch.height = H * DPR; $("#tray").hidden = true; $("#emo0").innerHTML = $("#emo1").innerHTML = "";
  hud(true); sizePitch(); last = performance.now(); requestAnimationFrame(loop);
}
function unit(p, s, x, y, o, keeper) {
  const m = 1 + BAL.rank.statPerRank * (o.r - 1), hp = p.hp + Math.floor((o.r - 1) / 4);
  return { p, s, x, y, hx: x, hy: y, keeper, st: Object.fromEntries(Object.entries(p.baseStats).map(([k, v]) => [k, v * m])),
    hp: keeper ? Infinity : hp, max: hp, hpTick: 0, stun: 0, kick: 0, buff: {}, ability: null, moving: false };
}
function play(s, id, x, y) {
  const T = M.teams[s], p = BYID(id), i = T.hand.indexOf(id);
  if (M.over || i < 0 || T.energy < p.cost) return false;
  if (s === 0 ? y < H / 2 : y > H / 2) { toast(t("ownHalf")); return false; }
  T.energy -= p.cost; T.plays[id] = (T.plays[id] || 0) + 1;
  M.units = M.units.filter(u => u.keeper || u.s !== s || u.p.id !== id);
  const u = unit(p, s, clamp(x, 18, W - 18), clamp(y, 30, H - 24), T.owned[id]);
  if (T.owned[id].evo && (!BAL.match.abilityRequiresReturn || T.plays[id] > 1)) u.ability = { cd: BAL.match.abilityCooldown, used: false };
  M.units.push(u);
  T.hand.splice(i, 1, T.queue.shift()); T.queue.push(id);
  return true;
}
function kick(u, power) {
  const b = M.ball, tx = W / 2 + (Math.random() - .5) * GOAL * (2.4 - u.st.pas / 100), ty = u.s ? H + 20 : -20;
  const d = Math.hypot(tx - b.x, ty - b.y) || 1, v = (190 + u.st.sht * 1.6) * power;
  b.vx = (tx - b.x) / d * v; b.vy = (ty - b.y) / d * v; b.power = power; b.fire = 0; b.curve = 0;
}
function useAbility(u) {
  const a = ABIL[u.p.evoAbilityId], b = M.ball, foes = M.units.filter(f => f.s !== u.s);
  u.ability.used = true;
  ({
    speed: () => u.buff.speed = a.duration,
    fire: () => u.buff.fire = a.duration + 2,
    rocket: () => { u.x = b.x; u.y = b.y + (u.s ? -14 : 14); kick(u, a.power * 1.15); b.fire = 1; },
    magnet: () => u.buff.magnet = a.duration,
    stun: () => foes.filter(f => Math.hypot(f.x - u.x, f.y - u.y) < a.radius * 1.4).forEach(f => f.stun = a.duration * .6),
    freeze: () => foes.filter(f => !f.keeper).forEach(f => f.stun = a.duration * .35),
    blink: () => { u.x = b.x; u.y = b.y + (u.s ? -14 : 14); u.buff.speed = 1.5; },
    shield: () => { u.buff.shield = a.duration + 2; u.stun = 0; },
    curve: () => u.buff.curve = a.duration + 2,
    clone: () => { const c = unit(u.p, u.s, W - u.x, u.y, M.teams[u.s].owned[u.p.id] || { r: 1 }); c.hp = c.max = Math.ceil(a.duration / 2) + 1; M.units.push(c); },
    wall: () => M.walls.push({ y: u.s ? 76 : H - 66, w: 60 + a.radius, t: a.duration + 1 }),
    energy: () => M.teams[u.s].energy = Math.min(BAL.match.energyMax, M.teams[u.s].energy + Math.round(a.power * 2))
  })[a.effect]();
  toast(`${t("e_" + a.effect)}: ${t("d_" + a.effect)}`);
}
function emote(side, id) {
  const el = $("#emo" + side);
  el.innerHTML = Art.emoji(id); clearTimeout(el.tid); el.tid = setTimeout(() => el.innerHTML = "", 2200);
}
function think(T, dt) {
  if ((T.think -= dt) > 0) return;
  T.think = 1 + Math.random() * 2;
  const can = T.hand.filter(id => BYID(id).cost <= T.energy);
  if (can.length) play(1, can[rnd(can.length)], clamp(M.ball.x + rnd(120) - 60, 20, W - 20), clamp(M.ball.y - 60, 70, H / 2 - 10));
}
function step(dt) {
  M.time -= dt; M.clock += dt;
  if (M.flash > 0) { M.flash -= dt; if (M.time <= 0) endMatch(); return; }
  const b = M.ball;
  M.teams.forEach((T, s) => {
    if (T.energy < BAL.match.energyMax && (T.tick += dt) >= BAL.match.secondsPerEnergy) { T.tick -= BAL.match.secondsPerEnergy; T.energy++; }
    if (T.ai) think(T, dt);
  });
  M.walls = M.walls.filter(w => (w.t -= dt) > 0);
  // Can: her 2 saniyede 1 azalir, biten oyuncu sahadan cikar
  for (const u of M.units) if (!u.keeper && (u.hpTick += dt) >= BAL.match.secondsPerHp) { u.hpTick -= BAL.match.secondsPerHp; u.hp--; }
  M.units = M.units.filter(u => u.hp > 0);
  for (const u of M.units) {
    for (const k in u.buff) u.buff[k] -= dt;
    u.kick -= dt; u.moving = false;
    if (u.ability && !u.ability.used) u.ability.cd = Math.max(0, u.ability.cd - dt);
    if ((u.stun -= dt) > 0 && !(u.buff.shield > 0)) continue;
    let tx = b.x, ty = b.y + (u.s ? -8 : 8);
    if (u.keeper) { tx = clamp(b.x, W / 2 - GOAL / 2, W / 2 + GOAL / 2); ty = u.hy; }
    else if (u.p.role === "DEF") ty = u.s ? Math.min(ty, H * .55) : Math.max(ty, H * .45);
    const d = Math.hypot(tx - u.x, ty - u.y) || 1;
    const v = (26 + u.st.spd * .75) * (u.buff.speed > 0 ? ABIL[u.p.evoAbilityId].power : 1);
    const mv = Math.min(d, v * dt); u.x += (tx - u.x) / d * mv; u.y += (ty - u.y) / d * mv; u.moving = mv > .2;
    const bd = Math.hypot(b.x - u.x, b.y - u.y);
    if (u.buff.magnet > 0 && bd < ABIL[u.p.evoAbilityId].radius * 1.6) { b.vx += (u.x - b.x) * 9 * dt; b.vy += (u.y - b.y) * 9 * dt; }
    if (bd < (u.keeper ? 22 : 16) && u.kick <= 0) {
      u.kick = u.keeper ? .25 : .9;
      if (b.power > 1.3 && Math.random() > u.st.def / 100 / b.power) continue;
      const boosted = u.buff.fire > 0 || u.buff.curve > 0;
      kick(u, boosted ? ABIL[u.p.evoAbilityId].power : u.keeper ? .9 : .8 + Math.random() * .3);
      if (u.buff.fire > 0) { b.fire = 1; u.buff.fire = 0; }
      if (u.buff.curve > 0) { b.curve = (Math.random() < .5 ? -1 : 1) * 260; b.vx -= b.curve * .5; u.buff.curve = 0; }
    }
  }
  b.vx += b.curve * dt; b.x += b.vx * dt; b.y += b.vy * dt;
  const drag_ = Math.exp(-.75 * dt), speed = Math.hypot(b.vx, b.vy); b.vx *= drag_; b.vy *= drag_; M.spin += speed * dt / 14;
  if (speed < 90) { b.fire = 0; b.power = 1; b.curve = 0; }
  if (b.x < 10 || b.x > W - 10) { b.x = clamp(b.x, 10, W - 10); b.vx *= -.85; b.curve = 0; }
  for (const w of M.walls) if (Math.abs(b.y - w.y) < 10 && Math.abs(b.x - W / 2) < w.w / 2 && (w.y > H / 2 ? b.vy > 0 : b.vy < 0)) b.vy *= -.9;
  if (b.y < 18 || b.y > H - 8) {
    if (Math.abs(b.x - W / 2) < GOAL / 2) {
      const who = b.y < 18 ? 0 : 1;
      M.teams[who].score++; M.flash = 2;
      if (who === 1 && Math.random() < .6) emote(1, ["laugh", "cool", "happy"][rnd(3)]);
      M.units.forEach(u => { u.x = u.hx; u.y = u.hy; });
      Object.assign(b, { x: W / 2, y: H / 2, vx: 0, vy: 0, fire: 0, curve: 0, power: 1 });
    } else { b.y = clamp(b.y, 18, H - 8); b.vy *= -.85; }
  }
  if (speed < 15 && (b.x < 30 || b.x > W - 30)) b.vx += (W / 2 - b.x) * .4;
  if (M.time <= 0) endMatch();
}

/* ---------- cizim ---------- */
function goal(c, y, top) {
  const x = W / 2 - GOAL / 2, h = top ? 30 : 22, yy = top ? y : y - h;
  c.fillStyle = "#0004"; c.fillRect(x + 4, yy + 5, GOAL, h);
  c.strokeStyle = "#ffffff80"; c.lineWidth = 1;
  for (let i = 0; i <= GOAL; i += 10) { c.beginPath(); c.moveTo(x + i, yy); c.lineTo(x + i, yy + h); c.stroke(); }
  for (let j = 0; j <= h; j += 7) { c.beginPath(); c.moveTo(x, yy + j); c.lineTo(x + GOAL, yy + j); c.stroke(); }
  c.lineCap = "round"; c.strokeStyle = "#fff"; c.lineWidth = 6;
  c.beginPath(); c.moveTo(x, top ? yy + h : yy); c.lineTo(x, top ? yy : yy + h); c.lineTo(x + GOAL, top ? yy : yy + h); c.lineTo(x + GOAL, top ? yy + h : yy); c.stroke();
}
function pill(c, text, x, y, color, size = 9, maxW = 62) {
  c.font = `${size}px Arena, system-ui`; c.textAlign = "center";
  const w = Math.min(maxW, c.measureText(text).width) + 8;
  c.fillStyle = color; c.beginPath(); c.roundRect(x - w / 2, y - size, w, size + 4, 4); c.fill();
  c.fillStyle = "#fff"; c.fillText(text, x, y, maxW);
}
function draw() {
  const c = pitch.getContext("2d"); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#5bbf3f" : "#6cce4a"; c.fillRect(0, i * H / 10, W, H / 10); }
  const g = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, H * .7); g.addColorStop(0, "#fff0"); g.addColorStop(1, "#0b3d1466"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffffffcc"; c.lineWidth = 3; c.strokeRect(8, 18, W - 16, H - 26);
  c.beginPath(); c.moveTo(8, H / 2); c.lineTo(W - 8, H / 2); c.stroke();
  c.beginPath(); c.arc(W / 2, H / 2, 50, 0, 7); c.stroke();
  c.strokeRect(W / 2 - 90, 18, 180, 66); c.strokeRect(W / 2 - 90, H - 74, 180, 66);
  if (M.sel !== null) { c.fillStyle = "#4db8ff40"; c.fillRect(8, H / 2, W - 16, H / 2 - 8); }
  if (M.sel === null) { c.fillStyle = "#0000"; }
  goal(c, 0, true);
  pill(c, M.rival, 62, 36, "#c2185bcc", 12, 108);
  pill(c, S.team, 62, H - 16, "#1565c0cc", 12, 108);
  for (const w of M.walls) { c.fillStyle = "#1a7fa0"; c.fillRect(W / 2 - w.w / 2, w.y, w.w, 8); c.fillStyle = "#9ff0ff"; c.fillRect(W / 2 - w.w / 2, w.y - 12, w.w, 12); }
  const b = M.ball, items = [...M.units, { y: b.y, isBall: true }].sort((p, q) => p.y - q.y);
  for (const u of items) {
    if (u.isBall) {
      const speed = Math.hypot(b.vx, b.vy);
      if (b.fire) for (let i = 1; i < 7; i++) Portrait.ball3(c, b.x - b.vx * i * .013, b.y - b.vy * i * .013, 10 - i, "#ff7a00");
      Portrait.ball(c, b.x, b.y, 10, S.ball, M.spin, speed > 200 ? Math.abs(Math.sin(M.spin)) * 8 : 0);
      continue;
    }
    const sc = .92 + .3 * (u.y / H), evo = !u.keeper && M.teams[u.s].owned[u.p.id]?.evo;
    c.strokeStyle = evo ? "#e14dff" : u.s ? "#ff4d6d" : "#3fb6ff"; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(u.x, u.y + 14 * sc, 16 * sc, 7 * sc, 0, 0, 7); c.stroke();
    Portrait.sprite(c, u.x, u.y, u.p, M.kits[u.s], M.clock, sc, u.moving);
    if (u.stun > 0 && !(u.buff.shield > 0)) { c.fillStyle = "#8ee8ff88"; c.beginPath(); c.arc(u.x, u.y - 6, 18, 0, 7); c.fill(); }
    if (u.buff.shield > 0) { c.strokeStyle = "#7ee8ff"; c.beginPath(); c.arc(u.x, u.y - 8, 22, 0, 7); c.stroke(); }
    const top = u.y - 30 * sc - (M.kits[u.s].hat !== "none" ? 8 : 0);
    if (!u.keeper) {
      c.fillStyle = "#000a"; c.fillRect(u.x - 17, top - 8, 34, 8);
      c.fillStyle = u.s ? "#ff4d6d" : "#6dff5c"; c.fillRect(u.x - 16, top - 7, 32 * u.hp / u.max, 6);
      c.font = "8px Arena, system-ui"; c.textAlign = "center"; c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.lineWidth = 2; c.strokeText(u.hp, u.x, top - 1.5); c.fillText(u.hp, u.x, top - 1.5);
    }
    pill(c, short(u.p), u.x, top - (u.keeper ? 1 : 12), u.s ? "#8e1238cc" : "#0d47a1cc");
  }
  goal(c, H, false);
  if (M.flash > 0) {
    c.font = "64px Arena, system-ui"; c.textAlign = "center"; c.lineWidth = 10; c.strokeStyle = "#7a2b00"; c.fillStyle = "#ffd23f";
    c.strokeText(t("goal"), W / 2, H / 2 - 70, W - 40); c.fillText(t("goal"), W / 2, H / 2 - 70, W - 40);
  }
}
function hud(force) {
  const me = M.teams[0], sec = Math.max(0, Math.ceil(M.time));
  $("#clock").innerHTML = `<small>${t("timeLeft")}</small><b>${sec / 60 | 0}:${String(sec % 60).padStart(2, "0")}</b>`;
  $("#score").innerHTML = `<b class="red">${M.teams[1].score}</b><b class="blue">${me.score}</b>`;
  $("#ebar").style.width = (me.energy + (me.energy < BAL.match.energyMax ? me.tick / BAL.match.secondsPerEnergy : 0)) / BAL.match.energyMax * 100 + "%";
  $("#enum").textContent = me.energy;
  const abil = M.units.filter(u => u.s === 0 && u.ability && !u.ability.used);
  const key = [S.lang, me.hand, me.queue, M.sel, me.hand.map(i => BYID(i).cost <= me.energy), abil.map(u => u.p.id + ":" + Math.ceil(u.ability.cd))].join("|");
  if (!force && key === hudKey) return;
  hudKey = key;
  $("#powers").innerHTML = abil.map(u => { const cd = Math.ceil(u.ability.cd);
    return `<button class="btn purple small power" data-act="power" data-v="${u.p.id}" ${cd ? "disabled" : ""}><span ${F}>${cd ? cd + "s" : "★"} ${t("e_" + ABIL[u.p.evoAbilityId].effect)}</span></button>`; }).join("");
  const nx = me.queue[0];
  $("#next").innerHTML = `<small ${F}>${t("next")}</small>${img(BYID(nx), me.owned[nx].evo)}`;
  $("#hand").innerHTML = me.hand.map(id => {
    const p = BYID(id), o = me.owned[id], tag = o.evo ? t(me.plays[id] ? "ready" : "powerBack") : t(p.role);
    return `<button class="hcard ${M.sel === id ? "sel" : ""} ${p.cost > me.energy ? "poor" : ""}" style="--rc:${RCOL[p.rarity]}" data-card="${id}">${img(p, o.evo)}<i class="hpt">♥${p.hp + Math.floor((o.r - 1) / 4)}</i><b ${F}>${esc(short(p))}</b><small ${F} class="${o.evo ? "evo" : ""}">${tag}</small><i class="drop">${Art.icon("drop")}<em>${p.cost}</em></i></button>`;
  }).join("");
  $("#emobtn").innerHTML = Art.icon("smile");
  fit($("#match"));
}
function loop(now) {
  if (!M || M.over) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!M.paused) step(dt);
  if (M.over) return;
  draw(); hud(); requestAnimationFrame(loop);
}
function endMatch() {
  M.over = true; drag = false;
  const [a, b] = M.teams.map(x => x.score), res = a > b ? "win" : a < b ? "lose" : "draw";
  const delta = res === "lose" ? BAL.cups.loss : BAL.cups[res], floor = Math.floor(S.maxCups / BAL.cups.poolStep) * BAL.cups.poolStep;
  const before = S.cups; S.cups = Math.max(floor, S.cups + delta); S.maxCups = Math.max(S.maxCups, S.cups);
  const xp = BAL.pass[{ win: "xpWin", draw: "xpDraw", lose: "xpLoss" }[res]], gold = BAL.match.matchGold[res];
  S.xp += xp; S.gold += gold;
  const evo = Math.random() < BAL.evo.matchDrop || ++S.matchPity >= BAL.evo.matchPity;
  if (evo) { S.evoCoins++; S.matchPity = 0; }
  const head = `<h1 class="${res}">${t(res)}</h1><h2>${a} - ${b}</h2><p class="row c">${Art.icon("cup")} ${(S.cups >= before ? "+" : "") + (S.cups - before)} ${Art.icon("gold")} +${gold} ${Art.icon("pass")} +${xp} XP</p>${evo ? `<p class="row c evo">${Art.icon("evo")} ${t("gotEvo")}</p>` : ""}`;
  screen = "home"; save(); render();
  if (res !== "win") return modal(head + btn("close", t("ok"), "", "green"));
  let x = Math.random(), star = 1; while (star < 5 && x >= BAL.matchChest[star]) x -= BAL.matchChest[star++];
  showChest(star, head);
}

Object.assign(ACT, {
  power: v => { const u = M.units.find(x => x.s === 0 && x.p.id === +v && x.ability && !x.ability.used && x.ability.cd === 0); if (u) { useAbility(u); hud(true); } },
  emotray: () => { const tr = $("#tray"); tr.hidden = !tr.hidden; tr.innerHTML = S.slots.map(id => `<button data-act="emote" data-v="${id}" aria-label="${id}">${Art.emoji(id)}</button>`).join("") || "–"; },
  emote: id => { $("#tray").hidden = true; if (M.clock - M.emoAt < 2) return; M.emoAt = M.clock; emote(0, id); if (Math.random() < .35) setTimeout(() => !M.over && emote(1, Art.EMOJI[rnd(12)].id), 1200); },
  quit: () => { M.paused = true; modal(`<p>${t("quitAsk")}</p>${btn("stay", t("stay"), "", "green")}${btn("leave", t("quit"), "", "ghost")}`); },
  stay: () => { closeModal(); M.paused = false; },
  leave: () => { M.over = true; closeModal(); screen = "home"; render(); }
});
/* kart: dokun-sec-dokun veya surukle-birak */
function tryPlay(x, y) {
  const r = pitch.getBoundingClientRect();
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
  if (play(0, M.sel, (x - r.left) * W / r.width, (y - r.top) * H / r.height)) M.sel = null;
  hud(true); return true;
}
document.addEventListener("pointerdown", e => {
  const card = e.target.closest("[data-card]");
  if (card && M && !M.over) { M.sel = +card.dataset.card; drag = true; hud(true); }
});
document.addEventListener("pointerup", e => { if (drag) { drag = false; tryPlay(e.clientX, e.clientY); } });
document.addEventListener("pointercancel", () => drag = false);
pitch.addEventListener("pointerdown", e => {
  if (!M || M.over) return;
  $("#tray").hidden = true;
  if (M.sel === null) return toast(t("tapPitch"));
  tryPlay(e.clientX, e.clientY);
});
screen = S.team && S.manager ? "home" : "setup";
render();
if (screen === "home" && !S.welcomed) welcome();
document.fonts?.ready.then(() => fit());
