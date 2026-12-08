// ---------- the loading screen and the studio splash ----------
// Dopaminica's splash plays once a session before the menu: the O bites the gum stick and the letters ooze into the logo
// (INTRO_MP4 from tools/splash.mjs, 4.9 s). Its sound was made for the game on Higgsfield (outputs ours to use), not
// taken from the studio video, whose sounds were licensed for that video only. It tries to start with sound; a browser
// that allows sound only after a tap gets the first frame and «Нажми» (#intro.wait), and that tap starts it with sound
// (a pad press unlocks no sound, so it starts silent). Once it plays, a tap, a click, a key or a pad button skips it
// (14-gamepad calls intro.press()); Escape skips it at once; reduced motion skips it; a refused or stalled video ends it
// by itself, so the game is never held up. Automated browsers (the tests, the og, icon and screenshot tools) skip it
// unless the address has ?intro=1.
const intro = (() => {
  const boot = document.getElementById('boot'); // the CSS loading screen: the page has arrived, the splash or the menu takes over
  if (boot) boot.parentNode.removeChild(boot);
  const el = document.getElementById('intro'),
    off = { up: () => false, press() {}, end() {} };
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
    tone = document.querySelector('meta[name=theme-color]'), // the phone's status bar: the splash's navy while it is up
    was = tone && tone.content,
    wide = !!fill && getComputedStyle(fill).display !== 'none',
    timers = [];
  let up = true,
    wait = false, // on the first frame, waiting for the tap that lets it play with sound
    t0 = 0; // when it started: the touch or click that started it (pointerdown, touchstart, then the lift) must not also skip it
  const clear = () => {
    timers.forEach(clearTimeout);
    timers.length = 0;
  };
  const end = () => {
    if (!up) return;
    up = false;
    wait = false;
    clear();
    window.removeEventListener('keydown', key, true);
    try {
      sessionStorage.setItem('kus.intro', '1');
    } catch (e) {}
    el.className = 'out'; // fades out but still takes the taps, so the tap that skipped it cannot press «Играть» below
    if (tone) tone.content = was;
    setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 400);
  };
  const play = (m, then, fail) => {
    const p = m.play();
    if (p && p.then) p.then(then, fail);
    else then(); // an old browser: no promise, it just plays
  };
  const moving = () => {
    // the splash runs from here: the blurred copy joins it, and the watchdogs start
    t0 = Date.now();
    if (wide) {
      try {
        fill.currentTime = 0;
      } catch (e) {}
      play(
        fill,
        () => {},
        () => {},
      );
    }
    clear();
    timers.push(setTimeout(() => v.currentTime > 0 || end(), 2500)); // never started
    timers.push(setTimeout(end, 8000)); // stalled on the way
  };
  const hold = () => {
    // the browser wants a tap before any sound: show the first frame (a muted play, then a pause: an iPhone shows nothing
    // of a video that has never played) and wait. A video that cannot even play muted (an iPhone in Low Power Mode) ends.
    wait = true;
    el.className = 'wait';
    el.removeAttribute('aria-hidden'); // «Нажми» is the one thing on screen now: let a screen reader read it
    v.muted = true;
    play(
      v,
      () => {
        if (!wait) return; // the tap came first
        v.pause();
        try {
          v.currentTime = 0;
        } catch (e) {}
      },
      end,
    );
    timers.push(setTimeout(() => v.readyState >= 2 || end(), 2500)); // the first frame never came
  };
  const start = () => {
    // the tap on the first frame: from the beginning, with sound now that there was a gesture, silent if still refused
    wait = false;
    t0 = Date.now();
    el.className = '';
    clear();
    try {
      v.currentTime = 0;
    } catch (e) {}
    v.muted = false;
    play(v, moving, () => {
      if (!up) return;
      v.muted = true;
      play(v, moving, end);
    });
  };
  const press = () => {
    // a tap, a click, a key or a pad button: on the first frame it starts the splash, while it plays it skips it
    if (!up) return;
    if (wait) start();
    else if (Date.now() - t0 > 350) end();
  };
  const key = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation(); // the key that starts or skips it does nothing else (Enter would start a run)
    if (e.key === 'Escape') end();
    else if (!e.repeat) press();
  };
  const tap = (e) => {
    // a finger or a button goes down: skips a playing splash at once
    e.preventDefault();
    e.stopPropagation();
    if (!wait) press();
  };
  const lift = (e) => {
    // and comes up: only here may a touch start sound (browsers grant it on touchend and pointerup, not on the way down)
    e.preventDefault();
    e.stopPropagation();
    if (wait) press();
  };
  el.className = '';
  if (tone) tone.content = '#141a57';
  v.playsInline = true;
  v.src = INTRO_MP4;
  if (wide) {
    fill.muted = true;
    fill.playsInline = true;
    fill.src = INTRO_MP4;
  }
  v.addEventListener('ended', end);
  v.addEventListener('error', end);
  el.addEventListener('pointerdown', tap);
  el.addEventListener('touchstart', tap, { passive: false });
  el.addEventListener('pointerup', lift);
  el.addEventListener('touchend', lift, { passive: false });
  window.addEventListener('keydown', key, true);
  v.muted = false; // with sound where the browser allows it (an app, a site the player plays often), else hold() waits
  play(v, moving, (err) => {
    if (!up) return;
    if (err && err.name === 'NotAllowedError') hold();
    else end();
  });
  t0 = Date.now(); // a tap in the first moments, before play() answers, is not taken as a skip
  return { up: () => up, press, end };
})();
