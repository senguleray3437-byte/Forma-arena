/* ---------- ONLINE 1v1: ev sahibi simule eder, misafir komut gonderir ve durumu cizer ---------- */
const Online = (() => {
  let room = null, role = null, offs = [], timer = 0, lobby = false, targets = [], seenEmo = 0, emo = null, lastState = 0, pending = null;
  const net = () => window.Net;
  const clean = id => Number.isInteger(id) && id >= 0 && id < PLAYERS.length;
  const myInfo = () => JSON.stringify({ name: S.team, deck: S.deck, lv: S.deck.map(i => [S.owned[i].r, +S.owned[i].evo]), kit: S.kit });
  /* rakipten gelen veriye guvenme: sinirla */
  function parseInfo(txt) {
    const d = JSON.parse(txt), deck = d.deck.slice(0, 5);
    if (deck.length !== 5 || !deck.every(clean) || new Set(deck).size !== 5) throw new Error("deck");
    const owned = Object.fromEntries(deck.map((id, i) => [id, { r: clamp(d.lv[i][0] | 0, 1, BAL.rank.max), evo: !!d.lv[i][1] }]));
    const col = c => /^#[0-9a-f]{6}$/i.test(c) ? c : "#888888", k = d.kit || {};
    return { name: String(d.name).slice(0, 22), deck, owned, level: Math.max(...deck.map(i => owned[i].r)),
      kit: { primary: col(k.primary), secondary: col(k.secondary), gk: col(k.gk), accent: col(k.accent), hat: k.hat in BAL.hats ? k.hat : "none" } };
  }
  const watch = (path, cb) => offs.push(net().on(path, cb));
  function cleanup() {
    offs.forEach(f => f()); offs = []; clearInterval(timer); clearTimeout(pending);
  }
  function leave() {
    const r = room, was = role;
    cleanup(); room = null; role = null;
    if (lobby) { lobby = false; net().cancelGone("lobby/waiting"); net().tx("lobby/waiting", v => v && v.uid === net().uid ? null : v).catch(() => {}); }
    if (!r) return;
    const p = `rooms/${r}`;
    net().set(`${p}/left/${net().uid}`, true).catch(() => {});
    if (was === "host") setTimeout(() => net().remove(p).catch(() => {}), 4000);
  }
  async function createRoom() {
    room = net().key("rooms"); role = "host";
    await net().set(`rooms/${room}`, { host: net().uid, info: { 0: myInfo() } });
    net().onGone(`rooms/${room}/left/${net().uid}`, true);
    return room;
  }
  function waitGuest(friendly) {
    watch(`rooms/${room}/info/1`, txt => {
      if (!txt || (screen === "match" && M && !M.over)) return;
      if (lobby) { lobby = false; net().cancelGone("lobby/waiting"); }
      let opp; try { opp = parseInfo(txt); } catch (e) { return cancel(); }
      startMatch({ mode: "host", opp, room, friendly });
      hostRun(friendly);
    });
  }
  function hostRun(friendly) {
    const r = room;
    watch(`rooms/${r}/left`, v => { if (v && Object.keys(v).some(u => u !== net().uid) && M && !M.over) endMatch(t("oppLeft"), "win"); });
    watch(`rooms/${r}/cmds`, all => {
      for (const [key, c] of Object.entries(all || {})) {
        net().remove(`rooms/${r}/cmds/${key}`).catch(() => {});
        if (!M || M.over) continue;
        if (c.k === "play" && clean(c.id)) play(1, c.id, W - clamp(+c.x || 0, 0, W), H - clamp(+c.y || H, H / 2, H));
        if (c.k === "power") { const u = M.units.find(x => x.s === 1 && x.p.id === c.id && x.ability && !x.ability.used && x.ability.cd === 0); if (u) useAbility(u); }
        if (c.k === "emote" && Art.EMOJI.some(e => e.id === c.id)) emote(1, c.id);
      }
    });
    let prev = performance.now(), sendAt = 0;
    timer = setInterval(() => {
      if (!M || M.over) return;
      const now = performance.now(); let dt = Math.min(1, (now - prev) / 1000); prev = now;
      while (dt > 0 && !M.over) { step(Math.min(1 / 30, dt)); dt -= 1 / 30; }
      if (!M.over && now - sendAt > 100) { sendAt = now; publish(false); }
    }, 33);
    publish(false);
  }
  const n1 = v => Math.round(v * 10) / 10;
  function publish(over) {
    const b = M.ball;
    net().set(`rooms/${room}/state`, JSON.stringify({ over, time: n1(M.time), flash: n1(M.flash), emo,
      ball: [b.x, b.y, b.vx, b.vy, b.fire].map(n1), walls: M.walls.map(w => [w.y, w.w, n1(w.t)]), hits: M.hits.map(h => [n1(h.x), n1(h.y), h.n, n1(h.t)]),
      units: M.units.map(u => [u.p.id, u.s, n1(u.x), n1(u.y), u.hp, u.max, +(u.stun > 0), +(u.buff.shield > 0), +u.moving, u.ability && !u.ability.used ? n1(u.ability.cd) : -1, +u.keeper, +u.atk]),
      teams: M.teams.map(x => ({ hand: x.hand, queue: x.queue, plays: x.plays, energy: x.energy, tick: n1(x.tick), score: x.score })) })).catch(() => {});
  }
  /* misafir: kendi tarafi hep altta (0) olacak sekilde 180 derece cevir */
  function apply(txt) {
    if (!M || M.over) return;
    const d = JSON.parse(txt); lastState = performance.now();
    M.time = d.time; M.flash = d.flash;
    const [bx, by, vx, vy, fire] = d.ball; Object.assign(M.ball, { x: W - bx, y: H - by, vx: -vx, vy: -vy, fire });
    M.walls = d.walls.map(([y, w, tm]) => ({ y: H - y, w, t: tm }));
    M.hits = d.hits.map(([x, y, n, tm]) => ({ x: W - x, y: H - y, n, t: tm }));
    const old = new Map(M.units.map(u => [u.s + ":" + u.p.id + ":" + u.keeper, u]));
    M.units = d.units.map(([id, s, x, y, hp, max, stun, shield, moving, cd, keeper, atk]) => {
      const side = 1 - s, o = old.get(side + ":" + id + ":" + !!keeper), tx = W - x, ty = H - y;
      return { p: PLAYERS[id], s: side, x: o ? o.x : tx, y: o ? o.y : ty, tx, ty, hp, max, stun, buff: { shield }, moving: !!moving, keeper: !!keeper, atk: !!atk, ability: cd < 0 ? null : { cd, used: false } };
    });
    [1, 0].forEach((mine, i) => Object.assign(M.teams[i], d.teams[mine], { plays: d.teams[mine].plays || {} }));
    if (d.emo && d.emo.n > seenEmo) { seenEmo = d.emo.n; if (d.emo.side === 0 && Art.EMOJI.some(e => e.id === d.emo.id)) emote(1, d.emo.id); }
    if (d.over) endMatch();
  }
  function smooth(dt) {
    const k = Math.min(1, dt * 12);
    for (const u of M.units) { u.x += (u.tx - u.x) * k || 0; u.y += (u.ty - u.y) * k || 0; }
    M.clock += dt; M.spin += Math.hypot(M.ball.vx, M.ball.vy) * dt / 14;
    M.ball.x += M.ball.vx * dt * .5; M.ball.y += M.ball.vy * dt * .5;
  }
  async function joinRoom(id, friendly) {
    room = id; role = "guest"; seenEmo = 0;
    const p = `rooms/${id}`;
    await net().set(`${p}/guest`, net().uid);
    await net().set(`${p}/info/1`, myInfo());
    net().onGone(`${p}/left/${net().uid}`, true);
    const opp = parseInfo(await net().get(`${p}/info/0`));
    startMatch({ mode: "guest", opp, room: id, friendly });
    lastState = performance.now();
    watch(`${p}/state`, v => v && apply(v));
    watch(`${p}/left`, v => { if (v && Object.keys(v).some(u => u !== net().uid) && M && !M.over) endMatch(t("oppLeft"), M.teams[0].score < M.teams[1].score ? "lose" : "win"); });
    timer = setInterval(() => { if (M && !M.over && performance.now() - lastState > 12000) endMatch(t("oppLeft"), "draw"); }, 1000);
  }
  function waiting(text, hint) { modal(`<div class="spinner"></div><h2>${text}</h2><p class="muted">${hint}</p>${btn("netcancel", t("cancel"), "", "ghost")}`); }
  function cancel() { leave(); closeModal(); }
  const fail = e => { console.warn(e); cancel(); toast(t("netError")); };

  async function quick() {
    if (!(await Social.connect())) return;
    leave(); waiting(t("searching"), t("searchHint"));
    try {
      const mine = await createRoom();
      if (room !== mine) return;
      let other = null;
      await net().tx("lobby/waiting", v => {
        if (v && v.uid !== net().uid && Date.now() - v.ts < 600000) { other = v; return null; }
        other = null; return { uid: net().uid, room: mine, ts: Date.now() };
      });
      if (room !== mine) return; // iptal edildi
      if (other) { net().remove(`rooms/${mine}`).catch(() => {}); await joinRoom(other.room, false); }
      else { lobby = true; net().onGone("lobby/waiting", null); waitGuest(false); }
    } catch (e) { fail(e); }
  }
  async function challenge(uid, name) {
    if (!(await Social.connect())) return;
    leave(); waiting(t("inviting", { name: esc(name) }), t("friendly"));
    try {
      const mine = await createRoom();
      await net().set(`invites/${uid}/${net().uid}`, { room: mine, name: S.team, ts: Date.now() });
      waitGuest(true);
      let sent = false;
      watch(`invites/${uid}/${net().uid}`, v => { if (v) sent = true; else if (sent) setTimeout(() => { if (room === mine && screen !== "match") { cancel(); toast(t("declined")); } }, 2500); });
      offs.push(() => net().remove(`invites/${uid}/${net().uid}`).catch(() => {}));
    } catch (e) { fail(e); }
  }
  async function accept(from, id) {
    leave(); waiting(t("connecting"), t("friendly"));
    try { await joinRoom(id, true); net().remove(`invites/${net().uid}/${from}`).catch(() => {}); } catch (e) { fail(e); }
  }
  Object.assign(ACT, { online: () => quick(), netcancel: () => cancel() });
  return { smooth, leave, challenge, accept, quick,
    finish: () => publish(true),
    cmd: c => net().push(`rooms/${room}/cmds`, c).catch(() => {}),
    emote: id => { if (!M || M.mode === "bot") return; if (M.mode === "guest") Online.cmd({ k: "emote", id }); else emo = { n: Date.now(), side: 0, id }; } };
})();
