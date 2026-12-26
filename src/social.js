/* ---------- arkadaslar, klup, sohbet ---------- */
const Social = (() => {
  const net = () => window.Net;
  const low = s => String(s).trim().toLocaleLowerCase("tr");
  const BAD = /(amk|aq\b|orospu|piç|siktir|sikeyim|yarrak|amına|ibne|fuck|shit|bitch|nigg)/i;
  let ready = null, friends = {}, requests = {}, chatOff = null, lastSent = 0, results = [], clubHits = [], inviteOpen = false;

  function connect() {
    if (!FB.databaseURL) { toast(t("notSetup")); return Promise.resolve(false); }
    if (!net()) { toast(t("apkOnly")); return Promise.resolve(false); }
    ready ||= net().start(FB).then(async () => {
      await profile(true);
      const me = net().uid;
      net().on(`friends/${me}`, v => { friends = v || {}; refresh(); });
      net().on(`requests/${me}`, v => { requests = v || {}; refresh(); });
      net().on(`invites/${me}`, v => invite(v || {}));
      return true;
    }).catch(e => { console.warn(e); ready = null; toast(t("netError")); return false; });
    return ready;
  }
  async function profile(starting) {
    if (!net()?.uid) return;
    const u = `users/${net().uid}`;
    await net().update({ [`${u}/team`]: S.team, [`${u}/manager`]: S.manager, [`${u}/teamL`]: low(S.team), [`${u}/managerL`]: low(S.manager), [`${u}/cups`]: S.cups, [`${u}/on`]: true });
    if (starting) net().onGone(`${u}/on`, false);
  }
  function invite(all) {
    const hit = Object.entries(all).find(([, v]) => Date.now() - v.ts < 120000);
    if (!hit) { if (inviteOpen) { inviteOpen = false; closeModal(); } return; }
    const [from, v] = hit;
    if (screen === "match" || S.blocked.includes(from)) return void net().remove(`invites/${net().uid}/${from}`);
    inviteOpen = true;
    modal(`<h2>${t("invite", { name: esc(String(v.name).slice(0, 22)) })}</h2><p class="muted">${t("friendly")}</p>${btn("inv_yes", t("accept"), `data-v="${esc(from)}|${esc(v.room)}"`, "green")}${btn("inv_no", t("decline"), `data-v="${esc(from)}"`, "ghost")}`);
  }

  SCREENS.club = () => `<div class="grid2">${["club", "friends"].map(k => btn("soctab", t(k) + (k === "friends" && Object.keys(requests).length ? ` (${Object.keys(requests).length})` : ""), `data-v="${k}"`, S.clubTab === k ? "gold small" : "ghost small")).join("")}</div>
    <div id="soc" class="track"><p class="muted">${t(!FB.databaseURL ? "notSetup" : !window.Net ? "apkOnly" : "connecting")}</p></div>`;
  const userRow = (id, u, actions) => `<div class="card2 row"><span class="dot ${u?.on ? "on" : ""}"></span><div class="grow"><b ${F}>${esc(u?.team || "?")}</b><small class="muted" ${F}>${esc(u?.manager || "")} · ${u?.cups | 0} ${t("cups")} · ${t(u?.on ? "isOnline" : "offline")}</small></div>${actions}</div>`;
  const small = (act, label, v, cls) => `<button class="btn small ${cls}" data-act="${act}" data-v="${esc(v)}">${label}</button>`;

  async function mount() {
    if (!FB.databaseURL || !window.Net || !(await connect()) || screen !== "club") return;
    chatOff?.(); chatOff = null;
    if (S.clubTab === "friends") return friendsView();
    return clubView();
  }
  function refresh() { if (screen === "club" && S.clubTab === "friends" && document.activeElement?.tagName !== "INPUT") render(); }
  async function friendsView() {
    const get = id => net().get(`users/${id}`);
    const reqs = await Promise.all(Object.keys(requests).filter(i => !S.blocked.includes(i)).map(async i => userRow(i, await get(i), small("fr_yes", t("accept"), i, "green") + small("fr_no", "✕", i, "ghost"))));
    const list = await Promise.all(Object.keys(friends).map(async i => userRow(i, await get(i), small("fr_play", "1v1", i, "gold") + small("fr_del", "✕", i, "ghost"))));
    const box = $("#soc"); if (!box || screen !== "club" || S.clubTab !== "friends") return;
    box.innerHTML = `<div class="send"><input id="who" maxlength="22" placeholder="${t("searchName")}" aria-label="${t("searchName")}">${small("fr_search", t("search"), "", "blue")}</div>
      <div id="found" class="track">${results.join("")}</div>${reqs.length ? `<h2 class="band">${t("requests")}</h2>${reqs.join("")}` : ""}
      <h2 class="band">${t("friends")}</h2>${list.join("") || `<p class="muted">${t("noFriends")}</p>`}`;
    fit(box);
  }
  async function search() {
    const q = low($("#who").value); if (!q) return;
    const found = { ...(await net().findBy("users", "teamL", q)), ...(await net().findBy("users", "managerL", q)) };
    delete found[net().uid];
    results = Object.entries(found).filter(([i]) => !S.blocked.includes(i)).map(([i, u]) => userRow(i, u, friends[i] ? "✓" : small("fr_add", t("add"), i, "green")));
    $("#found").innerHTML = results.join("") || `<p class="muted">${t("noResult")}</p>`; fit($("#found"));
  }
  async function clubView() {
    const me = net().uid;
    let club = S.clubId ? await net().get(`clubs/${S.clubId}`) : null;
    if (S.clubId && !club?.members?.[me]) { S.clubId = ""; save(); club = null; }
    const box = $("#soc"); if (!box || screen !== "club" || S.clubTab !== "club") return;
    if (!club) {
      box.innerHTML = `<div class="send"><input id="cname" maxlength="20" placeholder="${t("clubName")}" aria-label="${t("clubName")}">${small("cl_new", t("createClub"), "", "green")}</div>
        <div class="send"><input id="cfind" maxlength="20" placeholder="${t("findClub")}" aria-label="${t("findClub")}">${small("cl_find", t("search"), "", "blue")}</div><div id="found" class="track">${clubHits.join("")}</div>`;
      return;
    }
    const id = S.clubId;
    box.innerHTML = `<div class="card2 row"><div class="grow"><b ${F}>${esc(club.name)}</b><small class="muted">${t("members", { n: Object.keys(club.members).length })}</small></div>${small("cl_leave", t("leaveClub"), id, "ghost")}</div>
      <div id="chat" class="chat"></div><div class="send"><input id="msg" maxlength="140" placeholder="${t("message")}" aria-label="${t("message")}">${small("cl_send", t("send"), id, "green")}</div>`;
    fit(box);
    chatOff = net().last(`chat/${id}`, 40, all => {
      const el = $("#chat"); if (!el) return;
      el.innerHTML = Object.entries(all || {}).filter(([, m]) => !S.blocked.includes(m.uid)).map(([k, m]) =>
        `<button class="msg ${m.uid === me ? "me" : ""}" ${m.uid === me ? "" : `data-act="cl_msg" data-v="${esc(m.uid)}|${esc(k)}"`}><small>${esc(m.name)}</small>${esc(m.text)}</button>`).join("");
      el.scrollTop = el.scrollHeight;
    });
  }
  const guard = fn => v => Promise.resolve(fn(v)).catch(e => { console.warn(e); toast(t("netError")); });
  async function join(id) {
    const club = await net().get(`clubs/${id}`);
    if (!club) return;
    if (Object.keys(club.members || {}).length >= 30) return toast(t("clubFull"));
    await net().set(`clubs/${id}/members/${net().uid}`, true);
    S.clubId = id; clubHits = []; save(); render();
  }
  Object.assign(ACT, {
    soctab: v => { S.clubTab = v; results = []; save(); render(); },
    inv_yes: v => { inviteOpen = false; const [from, room] = v.split("|"); Online.accept(from, room); },
    inv_no: guard(async from => { inviteOpen = false; closeModal(); await net().remove(`invites/${net().uid}/${from}`); }),
    fr_search: guard(search),
    fr_add: guard(async id => { await net().set(`requests/${id}/${net().uid}`, true); toast(t("sent")); }),
    fr_yes: guard(async id => { const me = net().uid; await net().update({ [`friends/${me}/${id}`]: true, [`friends/${id}/${me}`]: true, [`requests/${me}/${id}`]: null }); }),
    fr_no: guard(id => net().remove(`requests/${net().uid}/${id}`)),
    fr_del: guard(async id => { const me = net().uid; await net().update({ [`friends/${me}/${id}`]: null, [`friends/${id}/${me}`]: null }); }),
    fr_play: guard(async id => { const u = await net().get(`users/${id}`); if (!u?.on) return toast(t("offline")); Online.challenge(id, u.team); }),
    cl_new: guard(async () => {
      const name = $("#cname").value.trim(); if (name.length < 3 || BAD.test(name)) return toast(t("badWord"));
      // ad anahtari = kimlik: ayni adla ikinci klup acilamaz
      const id = encodeURIComponent(low(name)).replace(/\./g, "%2E");
      if (await net().get(`clubs/${id}`)) return toast(t("nameTaken"));
      await net().set(`clubs/${id}`, { name, nameL: low(name), owner: net().uid, members: { [net().uid]: true } });
      S.clubId = id; save(); render();
    }),
    cl_find: guard(async () => {
      const found = await net().findBy("clubs", "nameL", low($("#cfind").value));
      clubHits = Object.entries(found || {}).map(([id, c]) => `<div class="card2 row"><div class="grow"><b>${esc(c.name)}</b><small class="muted">${t("members", { n: Object.keys(c.members || {}).length })}</small></div>${small("cl_join", t("join"), id, "green")}</div>`);
      $("#found").innerHTML = clubHits.join("") || `<p class="muted">${t("noResult")}</p>`;
    }),
    cl_join: guard(join),
    cl_leave: guard(async id => { chatOff?.(); chatOff = null; await net().remove(`clubs/${id}/members/${net().uid}`); S.clubId = ""; save(); render(); }),
    cl_send: guard(async id => {
      const el = $("#msg"), text = el.value.trim();
      if (!text || Date.now() - lastSent < 1500) return;
      if (BAD.test(text)) return toast(t("badWord"));
      lastSent = Date.now(); el.value = "";
      await net().push(`chat/${id}`, { uid: net().uid, name: S.team, text: text.slice(0, 140), ts: Date.now() });
    }),
    cl_msg: v => { const [uid, key] = v.split("|"); modal(`${btn("cl_report", t("report"), `data-v="${esc(v)}"`, "blue")}${btn("cl_block", t("block"), `data-v="${esc(uid)}"`, "purple")}${btn("close", t("cancel"), "", "ghost")}`); },
    cl_report: guard(async v => { const [uid, key] = v.split("|"), m = await net().get(`chat/${S.clubId}/${key}`);
      await net().push("reports", { by: net().uid, uid, club: S.clubId, text: String(m?.text || "").slice(0, 140), ts: Date.now() }); closeModal(); toast(t("reported")); }),
    cl_block: uid => { if (!S.blocked.includes(uid)) S.blocked.push(uid); save(); closeModal(); render(); toast(t("blocked")); }
  });
  return { connect, mount, profile: () => { if (ready) profile().catch(() => {}); }, start: () => { if (FB.databaseURL && window.Net && S.team) connect(); } };
})();
