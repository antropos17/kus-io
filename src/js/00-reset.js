// ---------- «Сбросить прогресс» ----------
// The button (16-settings) only leaves the mark kus.wipe and reloads; the wipe runs here, before any file reads a save,
// so whatever the old page wrote while unloading (missions on visibilitychange, for example) is wiped too.
// Kept: the language, settings, name, flavour, mode, difficulty, the folded table and the shop's records
// (purchases already credited, ads watched today).
const KEEP_SAVES = ['kus.lang', 'kus.set', 'kus.name', 'kus.color', 'kus.mode', 'kus.diff', 'kus.lbmin', 'kus.cheat', 'kus.tx', 'kus.ads', 'kus.live'];
try {
  if (localStorage.getItem('kus.wipe')) {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.indexOf('kus.') === 0 && KEEP_SAVES.indexOf(k) < 0) localStorage.removeItem(k);
    }
  }
} catch (e) {}
