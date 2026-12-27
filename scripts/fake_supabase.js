// Test icin @supabase/supabase-js yerine gecer: rpc -> yerel Postgres, Realtime -> BroadcastChannel.
export function createClient() {
  const all = []; window.__close = () => all.forEach(c => c.close());
  const uid = window.name;
  const session = { user: { id: uid } };
  return {
    auth: { getSession: async () => ({ data: { session: null } }), signInAnonymously: async () => ({ data: { session }, error: null }) },
    rpc: async (fn, args) => { const r = await window.__rpc(uid, fn, JSON.stringify(args)); return r.error ? { data: null, error: new Error(r.error) } : { data: r.data, error: null }; },
    channel(topic, opts) {
      const bc = new BroadcastChannel(topic), h = {}; let key = opts?.config?.presence?.key, tracked = false;
      const emit = (type, event, arg) => h[type + ":" + event]?.(arg);
      bc.onmessage = ({ data }) => data.kind === "b" ? emit("broadcast", data.event, { payload: data.payload }) : emit("presence", data.kind, { key: data.key });
      const ch = {
        on(type, f, cb) { h[type + ":" + f.event] = cb; return ch; },
        subscribe(cb) { setTimeout(() => cb("SUBSCRIBED"), 30); return ch; },
        track() { tracked = true; bc.postMessage({ kind: "join", key }); },
        send: async m => bc.postMessage({ kind: "b", event: m.event, payload: m.payload }),
        httpSend: async (event, payload) => bc.postMessage({ kind: "b", event, payload }),
        close() { if (tracked) bc.postMessage({ kind: "leave", key }); tracked = false; bc.close(); }
      };
      all.push(ch); return ch;
    },
    removeChannel: ch => ch.close()
  };
}
