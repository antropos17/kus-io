// ---------- pause, settings, challenge ----------
const pauseEl = $('pause');
function applySet() {
  document.body.classList.toggle('lefty', SET.lefty);
  document.body.style.setProperty('--bs', String(SET.bs));
  for (const b of $('handSeg').children) b.setAttribute('aria-pressed', String((b.dataset.v === '1') === SET.lefty));
  for (const b of $('sizeSeg').children) b.setAttribute('aria-pressed', String(+b.dataset.v === SET.bs));
  for (const b of $('gfxSeg').children) b.setAttribute('aria-pressed', String(b.dataset.v === SET.gfx));
  for (const b of $('fpsSeg').children) b.setAttribute('aria-pressed', String((b.dataset.v === '1') === SET.fps));
  for (const b of $('capSeg').children) b.setAttribute('aria-pressed', String((b.dataset.v === '1') === SET.cap));
  for (const b of $('musSeg').children) b.setAttribute('aria-pressed', String((b.dataset.v === '1') === SET.music));
  if (!SET.fps) $('fpsTag').textContent = '';
  if (SET.gfx === 'low') {
    lod = 2;
    quality = 0.75;
    probe = null;
    resize();
  } else if (SET.gfx === 'high') {
    lod = 0;
    quality = 1;
    probe = null;
    resize();
  } // 'auto' leaves it to adapt()
  save.set('kus.set', SET);
  renderSecs();
}
const setBox = $('setBox');
function setHome(inMenu) {
  // one set of settings: in the menu's section while the menu is up, on the pause card during a run
  if (inMenu) $('secSetB').insertBefore(setBox, $('rstBox'));
  else pauseEl.querySelector('.card').insertBefore(setBox, $('resume'));
}
for (const b of $('langSeg').children) b.setAttribute('aria-pressed', String(b.dataset.v === LANG));
$('langSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.dataset.v === LANG) return;
  save.set('kus.lang', b.dataset.v);
  location.reload();
});
function openPause() {
  if (state !== 'play' || !player || !player.alive || paused) return;
  paused = true;
  setHome(false);
  pauseEl.classList.remove('hidden');
  saveM();
  setTimeout(() => $('resume').focus({ preventScroll: true }), 30);
}
function closePause() {
  pauseEl.classList.add('hidden');
  paused = false;
  hudT = 0;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
$('pauseBtn').addEventListener('click', openPause);
$('resume').addEventListener('click', closePause);
$('pauseX').addEventListener('click', closePause);
$('admX').addEventListener('click', closeAdmin);
$('overX').addEventListener('click', toMenu);
if (PLATFORM !== 'web') $('pAdmin').classList.add('hidden'); // cheats look like a debug build in a store
$('pAdmin').addEventListener('click', () => {
  pauseEl.classList.add('hidden');
  paused = false;
  openAdmin();
});
$('pMenu').addEventListener('click', toMenu);
$('toMenu').addEventListener('click', toMenu);
$('handSeg').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  SET.lefty = t.dataset.v === '1';
  applySet();
});
$('sizeSeg').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  SET.bs = +t.dataset.v;
  applySet();
});
$('gfxSeg').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  SET.gfx = t.dataset.v;
  if (SET.gfx === 'auto') {
    lod = 0;
    quality = 1;
    resize();
  }
  applySet();
});
$('fpsSeg').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  SET.fps = t.dataset.v === '1';
  applySet();
});
$('musSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  SET.music = b.dataset.v === '1';
  Sfx.init(); // a tap here may be the page's first: the music starts with the sounds
  applySet();
});
$('capSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  SET.cap = b.dataset.v === '1';
  applySet();
});
$('diffSeg').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  diff = t.dataset.v;
  renderMode();
});
$('modeSeg').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  mode = t.dataset.m;
  renderMode();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveM();
    openPause();
  }
}); // switching apps must not get you eaten
addEventListener('blur', () => openPause()); // nor Alt+Tab or the Steam overlay: a PC window keeps showing, so no visibilitychange
// full screen on a PC (Steam, Steam Deck): the «Экран» row, F11 and Alt+Enter (14-input); phones and the app keep their own
const fsOk = PLATFORM !== 'app' && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
function setFull(on) {
  try {
    const p = on ? document.documentElement.requestFullscreen() : document.exitFullscreen();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function renderFull() {
  for (const b of $('fullSeg').children) b.setAttribute('aria-pressed', String((b.dataset.v === '1') === !!document.fullscreenElement));
}
if (!fsOk) for (const e of document.querySelectorAll('.fsr')) e.classList.add('hidden');
$('fullSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) setFull(b.dataset.v === '1');
});
document.addEventListener('fullscreenchange', renderFull);
renderFull();
// «Сбросить прогресс» in the menu's settings: the first press asks (for 5 s), a second one at least 0.4 s later
// (not the same double click) marks the saves for the wipe in 00-save and reloads
const rstBtn = $('resetBtn');
let rstAt = 0,
  rstTimer = 0;
function rstDisarm() {
  rstAt = 0;
  clearTimeout(rstTimer);
  rstBtn.textContent = t('set.reset');
  rstBtn.classList.remove('armed');
  $('rstNote').classList.add('hidden');
}
rstBtn.addEventListener('click', () => {
  if (!rstAt) {
    rstAt = performance.now();
    rstBtn.textContent = t('set.reset2');
    rstBtn.classList.add('armed');
    $('rstNote').classList.remove('hidden');
    rstTimer = setTimeout(rstDisarm, 5000);
    return;
  }
  if (performance.now() - rstAt < 400) return;
  save.set('kus.wipe', '1');
  location.reload();
});
// «Об игре»: the licence texts are the ones embedded with the fonts (the first comment of the page's style)
$('licBtn').addEventListener('click', () => {
  const box = $('licText'),
    show = box.classList.contains('hidden');
  if (show && !box.textContent) {
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).find((s) => s.indexOf('SIL OPEN FONT LICENSE') >= 0) || '',
      m = css.match(/\/\*([\s\S]*?)\*\//);
    box.textContent = m ? m[1].replace(/^[^\n]*\n/, '').trim() : '';
  }
  box.classList.toggle('hidden', !show);
  $('licBtn').setAttribute('aria-expanded', String(show));
});
// the address a shared link opens: the public site from an app (Android serves the page from https://localhost),
// this page's own address on the web unless it is opened from disk
function shareBase() {
  const base = PLATFORM === 'web' && /^https?:$/.test(location.protocol) ? location.origin + location.pathname : PUBLIC_URL;
  // in English the link opens en/: chats show its English preview (BITE.io), and it brings the friend here with ?lang=en
  return LANG === 'en' ? base.replace(/index\.html$/, '').replace(/\/?$/, '/') + 'en/' : base;
}
$('chalBtn').addEventListener('click', () => {
  if (run.won) return shareWin();
  // a link that carries your score: the friend sees it as the target
  const score = Math.round(run.max),
    name = (nick.value || '').trim().slice(0, 14) || t('defName');
  const base = shareBase();
  const daily = mode === 'daily' && run.rule, // a candy-of-the-day link opens the same day's run
    url = base + '?c=' + score + '&n=' + encodeURIComponent(name) + (daily ? '&d=' + run.day : ''),
    text = daily ? t('share.daily', run.rule.name, score) : t('share.free', score),
    box = $('chalLink');
  box.value = url;
  box.classList.remove('hidden');
  const pick = () => {
    try {
      box.focus();
      box.select();
    } catch (e) {}
  };
  try {
    if ((touchMode || daily) && navigator.share) {
      navigator.share({ title: t('brand'), text, url }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(text + ' ' + url).then(() => {
      $('chalBtn').textContent = t('share.copied');
    }, pick);
  } catch (e) {
    pick();
  }
});
function shareWin() {
  // the win screen's «Поделиться»: the clear time and a link to the game
  const base = shareBase(),
    text = t('share.win', mmss(run.won.secs)),
    box = $('chalLink');
  box.value = base;
  try {
    if (navigator.share) {
      navigator.share({ title: t('brand'), text, url: base }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(text + ' ' + base).then(
      () => {
        $('chalBtn').textContent = t('share.copied2');
      },
      () => box.classList.remove('hidden'),
    );
  } catch (e) {
    box.classList.remove('hidden');
  }
}
