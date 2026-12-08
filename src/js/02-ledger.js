// ---------- the sugar ledger: the bank, the run's pot and the missions' debt (see GLOSSARY.md) ----------
// Every write to the bank (sugar) and to the run's pot (run.sugar) goes through here; anyone may read them.
// The ledger keeps the numbers and their saves; showing them is the caller's job.
let sugar = 0; // the bank, spent in the wardrobe and on the chest's reroll
function saveSugar() {
  try {
    localStorage.setItem('kus.sugar', String(sugar));
  } catch (e) {}
}
function ledgerAdd(n) {
  sugar += n;
  saveSugar();
}
function ledgerSpend(n) {
  // false and nothing taken when the bank is short
  if (sugar < n) return false;
  sugar -= n;
  saveSugar();
  return true;
}
function ledgerPot(n) {
  run.sugar += n; // nothing shown: earn() adds the HUD, the wrapper sends its cubes
}
function ledgerClose() {
  // the payout: a clean run's pot plus a bonus for its peak mass that tails off; nothing for a run with cheats
  const got = run.cheated ? 0 : Math.floor(run.sugar + Math.sqrt(run.max));
  sugar += got;
  M.owed = 0; // the missions' sugar was in the pot (or is lost with a run with cheats)
  saveSugar();
  saveM();
  return got;
}
const CHEST = { x: [1, 2, 5], reroll: 3 }; // the end card's chest: three prizes as multiples of its base; a reroll costs 3 bases
const ledgerChestBase = (got) => clamp(Math.round(got * 0.3), 3, 40);
function ledgerOwe(n) {
  // a finished mission's prize, already in the pot, is kept in the save until the payout: a run the app never ends still pays it
  M.owed = (M.owed | 0) + n;
  saveM();
}
function ledgerLoad() {
  // at boot, once the missions' save is read: the bank, plus the debt of a run that never got its payout
  try {
    sugar = Math.max(0, parseInt(localStorage.getItem('kus.sugar'), 10) || 0);
  } catch (e) {}
  if (M.owed > 0) {
    sugar += M.owed;
    M.owed = 0;
    saveSugar();
    saveM();
  }
}
