// Oyun yalniz bu kucuk arayuzu kullanir; Firebase'e ozgu her sey burada.
import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, signInAnonymously, connectAuthEmulator } from "firebase/auth";
import * as d from "firebase/database";

let db;
const r = path => d.ref(db, path);
window.Net = {
  uid: null,
  async start(cfg) {
    if (!db) {
      const app = initializeApp(cfg);
      const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
      db = d.getDatabase(app);
      if (cfg.emulator) { connectAuthEmulator(auth, cfg.emulator.auth, { disableWarnings: true }); d.connectDatabaseEmulator(db, "127.0.0.1", cfg.emulator.db); }
      await auth.authStateReady();
      this.auth = auth;
    }
    this.uid = (this.auth.currentUser || (await signInAnonymously(this.auth)).user).uid;
  },
  key: path => d.push(r(path)).key,
  get: async path => (await d.get(r(path))).val(),
  set: (path, v) => d.set(r(path), v),
  update: obj => d.update(d.ref(db), obj),
  remove: path => d.remove(r(path)),
  push: (path, v) => d.set(d.push(r(path)), v),
  on: (path, cb) => d.onValue(r(path), s => cb(s.val()), e => console.warn(path, e.code)),
  last: (path, n, cb) => d.onValue(d.query(r(path), d.limitToLast(n)), s => cb(s.val()), e => console.warn(path, e.code)),
  findBy: async (path, child, value) => (await d.get(d.query(r(path), d.orderByChild(child), d.equalTo(value), d.limitToFirst(10)))).val() || {},
  tx: (path, fn) => d.runTransaction(r(path), fn, { applyLocally: false }),
  onGone: (path, v) => { const o = d.onDisconnect(r(path)); return v === null ? o.remove() : o.set(v); },
  cancelGone: path => d.onDisconnect(r(path)).cancel()
};
