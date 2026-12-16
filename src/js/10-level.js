// ---------- the candy's level: experience from every clean run, a rank every few levels, a little sugar per level-up ----------
// A run's experience (runXp) comes from what the run did: the root of its peak mass, its bites, its swallows whole, its
// finished missions and a win. Runs with cheats give none. The level is worked out from the total (kus.lvl), so a save
// holds one number. A level-up pays LVL.sugar through the ledger, at the end of the run, in the same turn as the run's own
// payout; docs/sugar.md has the measurement this pace was priced with.
const LVL = {
  base: 100, // experience from level 1 to 2
  step: 40, // each next level wants this much more
  sugar: [100, 15], // a level-up to level L pays sugar[0] + sugar[1] * L, about a minute of play; a new rank pays it twice
  ranks: [1, 4, 8, 12, 17, 23, 30, 40, 55], // the first level of each rank (rank.0 … rank.8 in STR)
  delay: 450, // ms after the end card shows before the bar starts to fill
};
let lvlXp = Math.max(0, save.int('kus.lvl'));
const lvlNeed = (L) => LVL.base + LVL.step * (L - 1);
function lvlOf(x) {
  // { L: the level, x: experience inside it, need: experience the level takes } for a total
  let L = 1;
  while (x >= lvlNeed(L) && L < 999) x -= lvlNeed(L++);
  return { L, x, need: lvlNeed(L) };
}
const rankOf = (L) => {
  let r = 0;
  while (r + 1 < LVL.ranks.length && L >= LVL.ranks[r + 1]) r++;
  return r;
};
const rankName = (L) => t('rank.' + rankOf(L));
const lvlSugar = (L) => (LVL.sugar[0] + LVL.sugar[1] * L) * (LVL.ranks.indexOf(L) > 0 ? 2 : 1);
function runXp(r) {
  if (r.cheated) return 0;
  return Math.round(Math.sqrt(r.max) * 3 + r.bites * 0.5 + r.kills * 4 + r.mis.length * 15 + (r.won ? 40 : 0));
}
function lvlGain(n) {
  // add a run's experience; the level-ups' sugar goes to the bank. Returns what the end card animates
  const x0 = lvlXp,
    a = lvlOf(x0);
  lvlXp += n;
  save.set('kus.lvl', String(lvlXp));
  const b = lvlOf(lvlXp);
  let paid = 0;
  for (let L = a.L + 1; L <= b.L; L++) paid += lvlSugar(L);
  if (paid) ledgerAdd(paid);
  return { x0, n, from: a.L, to: b.L, sugar: paid, rank: rankOf(b.L) > rankOf(a.L) };
}
// ---- the menu's chip: the level in a ring that fills with the experience inside it ----
const lvlChipEl = $('lvlChip');
function lvlChip() {
  const s = lvlOf(lvlXp),
    p = Math.round((360 * s.x) / s.need);
  lvlChipEl.firstChild.textContent = s.L;
  lvlChipEl.style.background = `conic-gradient(#ff5d8f ${p}deg, #ead2b9 ${p}deg)`;
  const a = t('lvl.a', s.L, rankName(s.L), s.x, s.need);
  lvlChipEl.setAttribute('aria-label', a);
  lvlChipEl.title = a;
}
// ---- the end card's row: the bar fills from the old total to the new one, and pops at every level on the way ----
const lvlEl = $('lvl');
let lvlRaf = 0;
function lvlPaint(x, g, upTo) {
  const s = lvlOf(x);
  $('lvlN').textContent = s.L;
  $('lvlFill').style.width = ((100 * s.x) / s.need).toFixed(1) + '%';
  $('lvlName').textContent = upTo
    ? g.rank && upTo === g.to
      ? t('lvl.rank', rankName(upTo), g.sugar)
      : t('lvl.up', upTo, g.sugar)
    : t('lvl.name', s.L, rankName(s.L));
  return s.L;
}
function lvlShow(g) {
  // g: lvlGain's answer, or null for a run that gave no experience
  cancelAnimationFrame(lvlRaf);
  lvlEl.classList.remove('up');
  lvlEl.classList.toggle('hidden', !g);
  if (!g) return;
  $('lvlXp').textContent = t('lvl.xp', g.n);
  const x1 = g.x0 + g.n,
    ups = g.to - g.from;
  if (calm) {
    lvlPaint(x1, g, ups ? g.to : 0);
    lvlEl.classList.toggle('up', ups > 0);
    return;
  }
  lvlPaint(g.x0, g, 0);
  const dur = clamp(700 + 450 * ups, 700, 2400),
    t0 = performance.now() + LVL.delay;
  let shown = g.from;
  const step = () => {
    if (overEl.classList.contains('hidden')) return; // the card went away: the bar stops where it is
    const k = clamp((performance.now() - t0) / dur, 0, 1),
      e = 1 - (1 - k) * (1 - k) * (1 - k),
      L = lvlPaint(g.x0 + g.n * e, g, shown > g.from ? shown : 0);
    if (L > shown) {
      // a level-up on the way: the badge pops, a bell rings a note higher each time, the hand feels it
      shown = L;
      lvlPaint(g.x0 + g.n * e, g, shown);
      lvlEl.classList.remove('up');
      void lvlEl.offsetWidth; // restart the pop from its first frame
      lvlEl.classList.add('up');
      Sfx.ding(Math.min(6, 1 + L - g.from));
      if (L === g.to) Sfx.power();
      haptic(L === g.to ? 25 : 10);
    }
    if (k < 1) lvlRaf = requestAnimationFrame(step);
  };
  lvlRaf = requestAnimationFrame(step);
}
