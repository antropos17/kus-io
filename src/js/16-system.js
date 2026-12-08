// ---------- the phone app's system: Android «Назад» and the share sheet (Capacitor plugins App and Share) ----------
// «Назад» does what the gamepad's B and Esc do: a window closes (the pause resumes the run), a run pauses, the end card
// goes to the menu, and the menu leaves the app. Android's WebView has no navigator.share: the Share plugin stands in.
const CAP = PLATFORM === 'app' ? window.Capacitor.Plugins || {} : {};
function sysBack() {
  const root = padRoot();
  if (root && root.id === 'menu') return CAP.App.exitApp();
  if (root && root.id === 'over') return toMenu();
  if (root && root.id === 'adm') return closeAdmin();
  if (root) return padBack(root);
  if (state === 'play') openPause();
}
if (CAP.App) CAP.App.addListener('backButton', sysBack);
if (CAP.Share && !navigator.share) navigator.share = (d) => CAP.Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: d.title });
