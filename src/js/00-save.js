// ---------- the app's copy of the saves (Capacitor Preferences) ----------
// A phone may clear the WebView's localStorage when space runs low. In the app every kus.* key is also kept in one
// Preferences entry, kus.save, written half a second after a change and when the app goes to the background. A boot
// that finds localStorage without kus.live (cleared by the system) and a copy that has it puts the copy back and
// reloads; any other boot marks localStorage with kus.live and writes the copy from it (an update from a build without
// this layer moves its saves over that way). On the web nothing here runs.
const SAVE_PREF = (() => {
  try {
    const c = window.Capacitor;
    return (c && c.isNativePlatform && c.isNativePlatform() === true && c.Plugins && c.Plugins.Preferences) || null;
  } catch (e) {
    return null;
  }
})();
if (SAVE_PREF) {
  const set = Storage.prototype.setItem,
    del = Storage.prototype.removeItem,
    mine = (k) => String(k).indexOf('kus.') === 0;
  let ready = false,
    timer = 0;
  const keys = () => {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) if (mine(localStorage.key(i))) out.push(localStorage.key(i));
    return out;
  };
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    if (!ready) return;
    try {
      if (!localStorage.getItem('kus.live')) return; // cleared under the running page: keep the copy for the next boot
      const o = {};
      for (const k of keys()) o[k] = localStorage.getItem(k);
      SAVE_PREF.set({ key: 'kus.save', value: JSON.stringify(o) }).catch(() => {});
    } catch (e) {}
  };
  const later = function (k) {
    if (this === localStorage && mine(k) && ready && !timer) timer = setTimeout(flush, 500);
  };
  Storage.prototype.setItem = function (k, v) {
    set.call(this, k, v);
    later.call(this, k);
  };
  Storage.prototype.removeItem = function (k) {
    del.call(this, k);
    later.call(this, k);
  };
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  addEventListener('pagehide', flush);
  SAVE_PREF.get({ key: 'kus.save' })
    .then((r) => {
      let copy = null;
      try {
        copy = JSON.parse((r && r.value) || 'null');
      } catch (e) {}
      if (!localStorage.getItem('kus.live') && copy && copy['kus.live']) {
        for (const k of keys()) del.call(localStorage, k); // what this boot wrote over the empty storage
        for (const k in copy) if (mine(k)) set.call(localStorage, k, String(copy[k]));
        if (localStorage.getItem('kus.live')) return location.reload();
        return; // the storage does not keep what it is given: the copy stays as it is
      }
      set.call(localStorage, 'kus.live', '1');
      ready = true;
      flush();
    })
    .catch(() => {});
}
