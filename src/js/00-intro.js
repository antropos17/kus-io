// ---------- the loading screen and the studio splash ----------
// Dopaminica's splash plays once a session before the menu: the O bites the gum stick and the letters ooze into the logo
// (INTRO_MP4 from tools/splash.mjs, 4.9 s). It is silent: the source's sounds were licensed for the video only, never
// for the game. A tap, a click, a key or a pad button skips it (14-gamepad asks intro.up()); reduced motion skips it; a
// refused autoplay or a stalled video ends it by itself, so the game is never held up. Automated browsers (the tests,
// the og, icon and screenshot tools) skip it unless the address has ?intro=1.
const intro = (() => {
  const boot = document.getElementById('boot'); // the CSS loading screen: the page has arrived, the splash or the menu takes over
  if (boot) boot.parentNode.removeChild(boot);
  const el = document.getElementById('intro'),
    off = { up: () => false, end() {} };
  if (!el) return off;
  const forced = /[?&]intro=1(?:&|$)/.test(location.search);
  let seen = false;
  try {
    seen = sessionStorage.getItem('kus.intro') === '1';
  } catch (e) {}
  const still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (still || (!forced && (seen || navigator.webdriver))) {
    el.parentNode.removeChild(el);
    return off;
  }
  const v = el.querySelector('video:not(.fill)'),
    fill = el.querySelector('video.fill'), // the blurred copy round it on a wide screen; on a phone CSS hides it
    timers = [];
  let up = true;
  const end = () => {
    if (!up) return;
    up = false;
    timers.forEach(clearTimeout);
    window.removeEventListener('keydown', key, true);
    try {
      sessionStorage.setItem('kus.intro', '1');
    } catch (e) {}
    el.className = 'out'; // fades out but still takes the taps, so the tap that skipped it cannot press «Играть» below
    setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 400);
  };
  const key = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation(); // the key that skips does nothing else (Enter would start a run)
    end();
  };
  const tap = (e) => {
    e.preventDefault();
    e.stopPropagation();
    end();
  };
  el.className = '';
  v.muted = true;
  v.playsInline = true;
  v.src = INTRO_MP4;
  if (fill && getComputedStyle(fill).display !== 'none') {
    fill.muted = true;
    fill.playsInline = true;
    fill.src = INTRO_MP4;
    const q = fill.play();
    if (q && q.catch) q.catch(() => {});
  }
  v.addEventListener('ended', end);
  v.addEventListener('error', end);
  el.addEventListener('pointerdown', tap);
  el.addEventListener('touchstart', tap, { passive: false });
  window.addEventListener('keydown', key, true);
  const p = v.play();
  if (p && p.catch) p.catch(end); // autoplay refused (an iPhone in Low Power Mode): straight to the menu
  timers.push(setTimeout(() => v.currentTime > 0 || end(), 2500)); // never started
  timers.push(setTimeout(end, 8000)); // stalled on the way
  return { up: () => up, end };
})();
