// ---------- saves: the one door to localStorage ----------
// Every kus.* key is read and written here and nowhere else (a test checks). Each read stands alone: a key that is
// missing, blocked (Safari's private mode, a sandboxed frame) or holds broken JSON gives its default, and the keys read
// after it still load. A write that the browser refuses (quota, private mode) is dropped: the game keeps running on what
// it has.
const save = {
  str(k, def = null) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? def : v;
    } catch (e) {
      return def;
    }
  },
  // a whole number, or def when the key is missing or not a number
  int(k, def = 0) {
    const n = parseInt(save.str(k), 10);
    return Number.isNaN(n) ? def : n;
  },
  // a parsed JSON value, or def when the key is missing or does not parse; a stored null also gives def
  json(k, def = null) {
    const v = save.str(k);
    if (v === null) return def;
    try {
      const o = JSON.parse(v);
      return o === null ? def : o;
    } catch (e) {
      return def;
    }
  },
  has(k) {
    return save.str(k) !== null;
  },
  set(k, v) {
    try {
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    } catch (e) {}
    saveMirror.later();
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
    saveMirror.later();
  },
  // every kus.* key now in storage
  keys() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('kus.') === 0) out.push(k);
      }
    } catch (e) {}
    return out;
  },
};

// ---------- the app's copy of the saves (Capacitor Preferences) ----------
// A phone may clear the WebView's localStorage when space runs low. In the app every kus.* key is also kept in one
// Preferences entry, kus.save, written half a second after a change and when the app goes to the background. A boot that
// finds localStorage without kus.live (cleared by the system) and a copy that has it puts the copy back and reloads; any
// other boot marks localStorage with kus.live and writes the copy from it (an update from a build without this layer
// moves its saves over that way). On the web nothing here runs: later() returns at once.
const saveMirror = (() => {
  let pref = null;
  try {
    const c = window.Capacitor;
    pref = (c && c.isNativePlatform && c.isNativePlatform() === true && c.Plugins && c.Plugins.Preferences) || null;
  } catch (e) {}
  let ready = false,
    timer = 0;
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    if (!ready || !save.has('kus.live')) return; // cleared under the running page: keep the copy for the next boot
    const o = {};
    for (const k of save.keys()) o[k] = save.str(k);
    pref.set({ key: 'kus.save', value: JSON.stringify(o) }).catch(() => {});
  };
  if (pref) {
    document.addEventListener('visibilitychange', () => document.hidden && flush());
    addEventListener('pagehide', flush);
    pref
      .get({ key: 'kus.save' })
      .then((r) => {
        let copy = null;
        try {
          copy = JSON.parse((r && r.value) || 'null');
        } catch (e) {}
        if (!save.has('kus.live') && copy && copy['kus.live']) {
          try {
            for (const k of save.keys()) localStorage.removeItem(k); // what this boot wrote over the empty storage
            for (const k in copy) if (k.indexOf('kus.') === 0) localStorage.setItem(k, String(copy[k]));
          } catch (e) {}
          if (save.has('kus.live')) return location.reload();
          return; // the storage does not keep what it is given: the copy stays as it is
        }
        try {
          localStorage.setItem('kus.live', '1');
        } catch (e) {}
        ready = true;
        flush();
      })
      .catch(() => {});
  }
  return {
    on: !!pref,
    later() {
      if (ready && !timer) timer = setTimeout(flush, 500);
    },
  };
})();

// ---------- «Сбросить прогресс» ----------
// The button (16-settings) only leaves the mark kus.wipe and reloads; the wipe runs here, before any file reads a save, so
// whatever the old page wrote while unloading (missions on visibilitychange, for example) is wiped too.
// Kept: the language, settings, name, flavour, mode, difficulty, the folded table and the shop's records (purchases
// already credited, ads watched today).
const KEEP_SAVES = [
  'kus.lang',
  'kus.set',
  'kus.name',
  'kus.color',
  'kus.mode',
  'kus.diff',
  'kus.lbmin',
  'kus.cheat',
  'kus.tx',
  'kus.ads',
  'kus.live',
];
if (save.has('kus.wipe')) for (const k of save.keys()) if (KEEP_SAVES.indexOf(k) < 0) save.del(k);
