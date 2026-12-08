// ---------- saves: the one door to localStorage ----------
// Every kus.* key is read and written here and nowhere else. Each read stands alone: a key that is missing, blocked
// (Safari's private mode, a sandboxed frame) or holds broken JSON gives its default, and the keys read after it still
// load. A write that the browser refuses (quota, private mode) is dropped: the game keeps running on what it has.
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
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};
