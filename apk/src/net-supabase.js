// Oyun yalniz bu kucuk arayuzu (window.Net) kullanir; Supabase'e ozgu her sey burada.
// Kalici veri: apk/supabase/kurulum.sql islevleri. Canli mac (state, cmds): Realtime broadcast, veritabanina yazilmaz.
import { createClient } from "@supabase/supabase-js";

let sb;
const chans = {}, beats = {};
const topicOf = p => p.split("/").slice(0, 2).join("/");
const live = p => /^rooms\/[^/]+\/(state|cmds)(\/|$)/.test(p);
const overlaps = (a, b) => a === b || a.startsWith(b + "/") || b.startsWith(a + "/");
const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; };
const warn = e => console.warn(e?.message || e);
let seq = 0;
const newKey = () => Date.now().toString(36).padStart(9, "0") + (seq++ % 1296).toString(36).padStart(2, "0") + Math.random().toString(36).slice(2, 8);

function channel(topic) {
  if (chans[topic]) return chans[topic];
  const c = chans[topic] = { msg: new Set(), gone: new Set(), timers: {}, joined: false };
  c.ch = sb.channel(topic, { config: { presence: { key: Net.uid } } });
  c.ch.on("broadcast", { event: "m" }, ({ payload }) => c.msg.forEach(f => f(payload)));
  if (topic.startsWith("rooms/")) {
    c.ch.on("presence", { event: "join" }, ({ key }) => clearTimeout(c.timers[key]));
    // kisa kopmalar icin 6 sn tanin
    c.ch.on("presence", { event: "leave" }, ({ key }) => { if (key !== Net.uid) c.timers[key] = setTimeout(() => c.gone.forEach(f => f(key)), 6000); });
  }
  c.ch.subscribe(status => {
    c.joined = status === "SUBSCRIBED";
    if (c.joined && topic.startsWith("rooms/")) c.ch.track({});
  });
  return c;
}
function drop(topic) {
  const c = chans[topic];
  if (!c || c.msg.size || c.gone.size) return;
  delete chans[topic]; Object.values(c.timers).forEach(clearTimeout); sb.removeChannel(c.ch);
}
async function send(path, v) {
  const topic = topicOf(path), payload = v === undefined ? { p: path } : { p: path, v };
  const c = chans[topic];
  if (c?.joined) return c.ch.send({ type: "broadcast", event: "m", payload });
  const ch = c ? c.ch : sb.channel(topic);          // abone degilken HTTP ile yolla
  await ch.httpSend("m", payload).catch(warn);
  if (!c && !chans[topic]) sb.removeChannel(ch);
}
async function write(ops) {
  await rpc("net_write", { ops });
  const seen = new Set();
  for (const p of Object.keys(ops)) { if (!seen.has(topicOf(p))) { seen.add(topicOf(p)); send(p).catch(warn); } }
}
/* bir yolu izle: haber gelince (ve yedek olarak araliklarla) yeniden oku, degistiyse bildir */
function watch(path, read, cb) {
  const topic = topicOf(path), c = channel(topic);
  let last, busy = false, again = false, dead = false;
  const refresh = async () => {
    if (busy) return void (again = true);
    busy = true;
    try {
      do { again = false; const v = await read(); const j = JSON.stringify(v); if (!dead && j !== last) { last = j; cb(v); } } while (again && !dead);
    } catch (e) { warn(e); }
    busy = false;
  };
  const hear = m => { if (overlaps(m.p, path)) refresh(); };
  c.msg.add(hear);
  const timer = setInterval(refresh, path.startsWith("rooms/") ? 3000 : 6000);
  refresh();
  return () => { dead = true; clearInterval(timer); c.msg.delete(hear); drop(topic); };
}
function listen(path, set, fn) {
  const topic = topicOf(path), c = channel(topic);
  c[set].add(fn);
  return () => { c[set].delete(fn); drop(topic); };
}
function stopBeat(path) { clearInterval(beats[path]); delete beats[path]; }

const Net = window.Net = {
  uid: null,
  async start(cfg) {
    sb ||= createClient(cfg.url, cfg.key);
    let { data: { session } } = await sb.auth.getSession();
    if (!session) {
      const { data, error } = await sb.auth.signInAnonymously();
      if (error) throw error;
      session = data.session;
    }
    this.uid = session.user.id;
  },
  key: () => newKey(),
  get: path => rpc("net_read", { p: path }),
  set: (path, v) => live(path) ? send(path, v) : write({ [path]: v }),
  update: ops => write(ops),
  remove: path => live(path) ? Promise.resolve() : write({ [path]: null }),
  push(path, v) { const p = `${path}/${newKey()}`; return this.set(p, v); },
  on(path, cb) {
    if (/^rooms\/[^/]+\/state$/.test(path)) return listen(path, "msg", m => { if (m.p === path) cb(m.v); });
    if (/^rooms\/[^/]+\/cmds$/.test(path)) return listen(path, "msg", m => { if (m.p.startsWith(path + "/")) cb({ [m.p.slice(path.length + 1)]: m.v }); });
    const off = watch(path, () => rpc("net_read", { p: path }), cb);
    if (!/^rooms\/[^/]+\/left$/.test(path)) return off;
    const offGone = listen(path, "gone", uid => cb({ [uid]: true }));   // uygulama kapanirsa
    return () => { offGone(); off(); };
  },
  last: (path, n, cb) => watch(path, () => rpc("net_last", { p: path, n }), cb),
  findBy: (path, child, value) => rpc("net_find", { col: path, child, value }),
  async tx(path, fn) {
    for (let i = 0; i < 4; i++) {
      const cur = await rpc("net_read", { p: path }), next = fn(cur);
      if (next === undefined) return { committed: false };
      if (await rpc("net_cas", { p: path, expected: cur, value: next })) return { committed: true };
    }
    throw new Error("tx");
  },
  /* sunucuda "kopunca" yok: kalp atisi (users, lobby) ve oda icin presence */
  onGone(path) {
    if (path.startsWith("rooms/")) return Promise.resolve();
    stopBeat(path);
    beats[path] = setInterval(() => rpc("net_touch", { p: path }).catch(warn), path.startsWith("lobby/") ? 5000 : 20000);
    return Promise.resolve();
  },
  cancelGone(path) { stopBeat(path); return Promise.resolve(); }
};
