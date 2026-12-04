// ---------- loop & boot ----------
let last = 0,
  booted = false;
let perfAcc = 0,
  perfN = 0,
  goodWins = 0,
  lod = 0; // lod 0 = full detail, 1 = lighter, 2 = bare
let probe = null,
  lastUpAt = -99,
  upOffUntil = -99,
  workAcc = 0,
  lastResAt = -99;
const stepOff = { res: -99, lod: -99 }; // game time until which a kind of step is not tried again
function adapt(raw) {
  // keep the frame rate: try a smaller picture or less detail, keep whichever step actually helps
  if (SET.gfx !== 'auto' || raw > 0.1 || document.hidden) return;
  perfAcc += raw;
  perfN++;
  if (perfN < 45) return;
  const avg = perfAcc / perfN,
    work = workAcc / perfN;
  perfAcc = 0;
  perfN = 0;
  workAcc = 0; // seconds between frames; ms of our own script per frame
  const tight = work > fp * 620; // our own script fills most of a frame: frames are about to drop even if none has yet
  if (probe) {
    // did the last step buy anything? If not, undo it: the display itself is capped (iPhone low power mode) or the cause is elsewhere
    const pr = probe;
    probe = null;
    if ((pr.byWork ? work : avg) > pr.prev * 0.9) {
      if (pr.kind === 'res') {
        quality = pr.q;
        resize();
      } else lod = pr.l;
      stepOff[pr.kind] = time + 45;
      return;
    }
  }
  if (avg > 0.021 || tight) {
    const byWork = avg <= 0.021,
      prev = byWork ? work : avg; // judge the step by whatever called for it
    goodWins = 0;
    if (time - lastUpAt < 4) upOffUntil = time + 90; // the last step up was too much: stay put for a while
    const canLod = lod < 2 && time > stepOff.lod,
      canRes = quality > 0.5 && time > stepOff.res && (state !== 'play' || time - lastResAt > 12); // a new canvas size is a hitch of its own
    for (const k of byWork ? ['lod'] : work > 9 ? ['lod', 'res'] : ['res', 'lod']) {
      // less detail saves script time, a smaller picture saves drawing time
      if (k === 'lod' && canLod) {
        probe = { kind: 'lod', prev, byWork, l: lod };
        lod++;
        break;
      }
      if (k === 'res' && canRes) {
        probe = { kind: 'res', prev, byWork, q: quality };
        quality = Math.max(0.5, quality * 0.8);
        resize();
        lastResAt = time;
        break;
      }
    }
  } else if (avg < fp * 1.12 && work < Math.min(5, fp * 300)) {
    // every frame on time and most of it idle: there is room for more detail
    if (++goodWins >= 10 && time > upOffUntil) {
      goodWins = 0;
      if (lod > 0) {
        lod--;
        lastUpAt = time;
      } else if (quality < 1 && state !== 'play') {
        quality = Math.min(1, quality * 1.12);
        resize();
        lastUpAt = time;
      } // sharper picture only between rounds
    }
  } else goodWins = 0;
}
let fpsN = 0,
  fpsT = 0,
  fpsW = 0,
  fpsMax = 0;
const tick = new Float32Array(15).fill(1 / 60),
  tickS = new Float32Array(15);
let tickI = 0,
  fp = 1 / 60,
  liteLod = -1;
function frame(now) {
  const raw = (now - last) / 1000;
  last = now;
  adapt(raw);
  if (lod !== liteLod) {
    // less detail also stops the HUD's endless animations: while the canvas draws every frame the page restyles each running one
    liteLod = lod;
    document.body.classList.toggle('lite', lod > 0);
  }
  // a steady clock. The display ticks at a fixed rate while timers jitter around it (Safari rounds to whole milliseconds), so each frame
  // is snapped to a whole number of display ticks: bodies and camera then move by even steps instead of shivering
  let dt = raw > 0 ? raw : fp;
  if (raw > 0.002 && raw < 0.1) {
    tick[tickI] = raw;
    tickI = (tickI + 1) % 15;
    tickS.set(tick);
    tickS.sort();
    fp = tickS[4];
  } // the usual short frame is one display tick
  const n = Math.round(dt / fp);
  if (n >= 1 && n <= 3 && Math.abs(dt - n * fp) < fp * 0.3) dt = n * fp;
  if (dt > 0.05) dt = 0.05;
  const w0 = performance.now();
  padPoll(dt); // the gamepad, before the run reads its input
  contFrame(dt); // the «Продолжить» timer, in real time
  annFrame(dt, paused); // the big word lives in real time: the swallow's slow-down does not drag it
  if (!paused) {
    let sc = CHEAT.slow ? 0.45 : 1;
    if (slowT > 0) {
      slowT -= dt;
      sc *= 1 - slowDip * Math.sin((Math.PI * Math.max(0, slowT)) / slowLen);
    }
    update(dt * sc);
  } // swallowing someone whole: time dips and flows back, never stops
  render();
  const wk = performance.now() - w0;
  workAcc += wk;
  if (SET.fps) {
    // frames a second, the worst gap between two frames, our own work per frame, detail level
    fpsN++;
    fpsT += raw;
    fpsW += wk;
    if (raw > fpsMax) fpsMax = raw;
    if (fpsT >= 0.5) {
      $('fpsTag').textContent = t(
        'fps',
        Math.round(fpsN / fpsT),
        Math.round(fpsMax * 1000),
        (fpsW / fpsN).toFixed(1),
        `${2 - lod}/${Math.round(quality * 100)}%`,
      );
      fpsN = 0;
      fpsT = 0;
      fpsW = 0;
      fpsMax = 0;
    }
  }
  requestAnimationFrame(frame);
}
function start(data) {
  if (booted) return;
  booted = true;
  data = data || {};
  let nm = typeof data.name === 'string' ? data.name : '';
  if (!nm)
    try {
      nm = localStorage.getItem('kus.name') || '';
    } catch (e) {}
  nick.value = isDefName(nm) ? '' : nm; // an old save kept the default name: show the empty field instead
  let col = Number.isInteger(data.color) ? data.color : -1;
  if (col < 0)
    try {
      const c = parseInt(localStorage.getItem('kus.color'), 10);
      if (c >= 0) col = c;
    } catch (e) {}
  if (col >= 0 && col < PALS.length) chosen = col;
  let stored = 0;
  try {
    stored = parseInt(localStorage.getItem('kus.best'), 10) || 0;
    chosenHat = localStorage.getItem('kus.hat') || 'none';
    chosenEyes = localStorage.getItem('kus.eyes') || 'none';
    chosenTrail = localStorage.getItem('kus.trail') || 'none';
    chosenTray = localStorage.getItem('kus.tray') || 'choco';
    chosenSkin = localStorage.getItem('kus.skin') || 'plain';
    if (localStorage.getItem('kus.lbmin') === '1') $('board').classList.add('min');
  } catch (e) {}
  if (typeof data.skin === 'string') chosenSkin = data.skin;
  if (typeof data.hat === 'string') chosenHat = data.hat;
  best = Math.max(+data.best || 0, stored);
  try {
    best3 = parseInt(localStorage.getItem('kus.best3'), 10) || 0;
    const md = localStorage.getItem('kus.mode');
    if (md === 't3' || md === 'daily') mode = md;
    const st = JSON.parse(localStorage.getItem('kus.set') || '{}');
    if (st.lefty === true || (st.lefty === false && st.hv === 2)) SET.lefty = st.lefty; // an older save's false was the old default, not a choice
    if (st.gfx === 'low' || st.gfx === 'high') SET.gfx = st.gfx;
    SET.fps = st.fps === true;
    const dv = localStorage.getItem('kus.diff');
    if (DIFFS[dv]) diff = dv;
    const sn = JSON.parse(localStorage.getItem('kus.seen') || '{}');
    if (sn && typeof sn === 'object') seen = sn;
    if ([0.85, 1, 1.18].includes(st.bs)) SET.bs = st.bs;
    const m = JSON.parse(localStorage.getItem('kus.m') || 'null');
    if (m && Array.isArray(m.act) && Array.isArray(m.open)) {
      M.seq = m.seq | 0;
      M.act = m.act.filter((x) => x && typeof x.type === 'string' && x.need > 0);
      M.open = m.open.filter((x) => typeof x === 'string');
      M.owed = Math.max(0, m.owed | 0);
    }
  } catch (e) {}
  loadOwn(best);
  ledgerLoad(); // missions finished in a run the app never got to end (closed, or killed in the background): their sugar is still yours
  rollMissions();
  newcomer = best <= 0 && best3 <= 0; // the end of every run writes kus.best, so its absence means no run was ever finished
  try {
    if (localStorage.getItem('kus.best') !== null) newcomer = false;
  } catch (e) {}
  if (newcomer) {
    mode = 'free';
    diff = 'normal';
    document.body.classList.add('first');
  }
  if (challenge) {
    const dt = dailyOf(todayKey());
    // parts in .lx drop out on a phone held sideways, where the line must stay one row
    $('chal').innerHTML = !challenge.d
      ? t('chal.free', esc(challenge.n), challenge.c)
      : chalToday()
        ? t('chal.today', esc(challenge.n), challenge.c, dt.name)
        : challenge.d > dt.key
          ? t('chal.ahead', keyText(challenge.d), dt.name)
          : t('chal.old', challenge.d === prevKey(dt.key) ? t('chal.yesterday') : t('chal.dayOf', keyText(challenge.d)), dt.name);
    $('chal').classList.remove('hidden');
    mode = challenge.d ? 'daily' : 'free';
  }
  setHome(true);
  renderSwatches();
  renderSkins();
  renderHats();
  renderMissions();
  renderBank();
  renderMode();
  applySet();
  for (let i = 0; i < FOOD_TARGET; i++) addSprinkle();
  for (let i = 0; i < BOT_TARGET; i++) spawnBot(randomBotMass(true)).spawnT = 0;
  for (let i = 0; i < 50; i++) update(1 / 20); // 2.5 s of the arena before the first frame, in the largest step frame() allows
  menuTarget = pickMenuTarget();
  menuSwitchT = 14;
  if (menuTarget) {
    cam.x = menuTarget.x;
    cam.y = menuTarget.y;
  }
  last = performance.now();
  requestAnimationFrame(frame);
}
window.__kus = {
  PLATFORM,
  drawIcon,
  pad,
  PAD,
  padPoll,
  padRoot,
  padItems,
  padNav,
  padHome,
  setPad,
  setTouch,
  stick,
  input,
  get padMode() {
    return padMode;
  },
  LANG,
  t,
  STR,
  EN_NAMES,
  nameOf,
  Sfx,
  SFX_DATA,
  botStat, // what the smarter bots of hard and extreme have done (09-bots)
  get packs() {
    return packs;
  },
  get cam() {
    return cam;
  },
  get fp() {
    return fp;
  },
  get state() {
    return state;
  },
  get player() {
    return player;
  },
  get parts() {
    return parts;
  },
  // the sakuga bite (08-bite-fx)
  BFX,
  splats,
  addSplat,
  biteWhy,
  get time() {
    return time;
  },
  get darkCd() {
    return darkCd;
  },
  get blobs() {
    return blobs;
  },
  get strands() {
    return strands;
  },
  get chunks() {
    return chunks;
  },
  spawnBot,
  get streak() {
    return streak;
  },
  get stamps() {
    return stamps;
  },
  get texts() {
    return texts;
  },
  get wrap() {
    return wrap;
  },
  get reveal() {
    return reveal;
  },
  spawnWrap,
  clearWrap,
  WRAP,
  MELT,
  meltRate,
  LATE,
  lateShare,
  randomBotMass,
  sugarFly,
  hud: {
    get sugarShown() {
      return sugShown;
    },
    get air() {
      return hudSugar.air;
    },
    sugarSettle,
  },
  startGame,
  newAI,
  CHEAT,
  update,
  render,
  pause(v) {
    paused = !!v;
  },
  step(n = 1) {
    for (let i = 0; i < n; i++) update(1 / 60);
    render();
  },
  setCam(c) {
    debugCam = c;
  },
  setDiff(v) {
    diff = v;
    renderMode();
  },
  get leader() {
    return leader;
  },
  get lod() {
    return lod;
  },
  setLod(v) {
    lod = v;
    stepOff.lod = 1e9;
    upOffUntil = 1e9;
  },
  get hudBox() {
    return { boardBottom, boardLeft, btnTop }; // where the minimap takes the table's and the buttons' places from
  },
  get quality() {
    return quality;
  },
  spawnSpecial,
  mouthGeo,
  M,
  album,
  albumEat,
  albumCount,
  STICKERS,
  ALBUM_ROWS,
  BOT_NAMES,
  FLAVORS,
  NEED,
  openAlbum,
  closeAlbum,
  mission,
  rollMissions,
  renderMissions,
  misReward,
  die: runDeath,
  cont,
  CONT,
  contShow,
  contYes,
  contNo,
  contFrame,
  contMass,
  NATIVE,
  SHOP,
  AD_SUGAR,
  AD_DAY,
  adsLeft,
  adWatch,
  openShop,
  closeShop,
  shopOpen,
  PACKS,
  credit,
  buyPack,
  loadPrices,
  WARDROBE,
  SKINS,
  skinTile,
  priceOf,
  owns,
  buyItem,
  itemName,
  cheapestUnowned,
  pickClick,
  get chosenHat() {
    return chosenHat;
  },
  set chosenHat(v) {
    chosenHat = v;
  },
  get chosenEyes() {
    return chosenEyes;
  },
  set chosenEyes(v) {
    chosenEyes = v;
  },
  get chosenTrail() {
    return chosenTrail;
  },
  set chosenTrail(v) {
    chosenTrail = v;
  },
  get chosenTray() {
    return chosenTray;
  },
  set chosenTray(v) {
    setTray(v);
  },
  get parts() {
    return parts;
  },
  renderPick,
  get own() {
    return own;
  },
  get sugar() {
    return sugar;
  },
  setSugar(v) {
    sugar = v; // a test hook: the one write to the bank outside the ledger, and it does not save
    renderBank();
    renderSkins();
  },
  ledgerAdd,
  ledgerSpend,
  ledgerPot,
  ledgerClose,
  ledgerOwe,
  runEnd,
  ledgerChestBase,
  CHEST,
  get food() {
    return food;
  },
  get pickups() {
    return pickups;
  },
  setMode(m) {
    mode = m;
    renderMode();
  },
  toMenu,
  die: runDeath, // tests: a death without staging a bite
  ANN,
  get ann() {
    return ann;
  },
  annShow,
  annSwallow,
  annReset,
  annFrame,
  HEAVY,
  heavyBite,
  trophy: {
    get running() {
      return tr.running;
    },
    get frames() {
      return tr.frames;
    },
  },
  stages: {
    kind: stageKind,
    get stg() {
      return stg;
    },
    get clear() {
      return clearRec;
    },
    STAGE,
    BOSS,
  },
  daily: {
    force(id) {
      dayForce = id;
    },
    of: dailyOf,
    todayKey,
    prevKey,
    save: dailySave,
    best: dailyBest,
    streak: dailyStreak,
    get rec() {
      return dailyRec;
    },
    set day(v) {
      day = v;
    },
    get day() {
      return day;
    },
  },
  get challenge() {
    return challenge;
  },
  get run() {
    return run;
  },
  get timeLeft() {
    return timeLeft;
  },
  setTimeLeft(v) {
    timeLeft = v;
  },
  stick,
  get touch() {
    return touchMode;
  },
  place(b, x, y, face) {
    b.x = x;
    b.y = y;
    b.vx = b.vy = 0;
    if (face !== undefined) b.face = b.fa = face;
    b.tx = x;
    b.ty = y;
    b.resetPoints();
  },
};
if (window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches) setTouch(true);
addEventListener('orientationchange', () => setTimeout(resize, 250));
if (/tgWebApp/.test(location.hash) || window.TelegramWebviewProxy) {
  // opened as a Telegram Mini App
  const sc = document.createElement('script');
  sc.src = 'https://telegram.org/js/telegram-web-app.js';
  sc.onload = () => {
    try {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); // a swipe down must steer, not close the game
      if (tg.setHeaderColor) tg.setHeaderColor('#140b08');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#140b08');
      const u = tg.initDataUnsafe && tg.initDataUnsafe.user;
      if (u && u.first_name && !nick.value) nick.value = String(u.first_name).slice(0, 14);
      setTimeout(resize, 300);
    } catch (e) {}
  };
  document.head.appendChild(sc);
}
// The game's icon, a bitten candy on a dark square, drawn in a 180-unit box scaled to the side s. k scales the candy
// about the centre (Android's foreground layer must fit its safe circle); bg false leaves the square see-through.
// The tab icon and tools/icons.mjs (the app store icons) both draw with it.
function drawIcon(g, s, { bg = true, k = 1 } = {}) {
  const o = 90 - 90 / k, // the whole square in the scaled box
    w = 180 / k;
  g.save();
  g.scale(s / 180, s / 180);
  g.translate(90, 90);
  g.scale(k, k);
  g.translate(-90, -90);
  if (bg) {
    g.fillStyle = '#2b1a14';
    g.fillRect(o, o, w, w);
  }
  const gr = g.createRadialGradient(70, 62, 8, 90, 92, 80);
  gr.addColorStop(0, '#ff9ab5');
  gr.addColorStop(0.55, '#ff4f7b');
  gr.addColorStop(1, '#c8264f');
  // the bite is left out by a clip (the square minus its circle), so it never erases what is under the icon
  g.save();
  g.beginPath();
  g.rect(o, o, w, w);
  g.arc(150, 40, 30, 0, TAU);
  g.clip('evenodd');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(90, 92, 64, 0, TAU);
  g.fill();
  g.restore();
  g.fillStyle = '#fff';
  for (const x of [66, 112]) {
    g.beginPath();
    g.arc(x, 80, 13, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#24110c';
  for (const x of [69, 115]) {
    g.beginPath();
    g.arc(x, 82, 6.5, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#4a0c1f';
  g.beginPath();
  g.moveTo(62, 108);
  g.quadraticCurveTo(90, 100, 118, 108);
  g.quadraticCurveTo(90, 146, 62, 108);
  g.fill();
  g.fillStyle = '#fffaf2';
  for (const x of [70, 82, 94, 106]) g.fillRect(x - 4, 107, 8, 10);
  g.restore();
}
try {
  // an icon for the browser tab and for "Add to Home Screen"
  const ic = document.createElement('canvas');
  ic.width = ic.height = 180;
  drawIcon(ic.getContext('2d'), 180);
  const url = ic.toDataURL('image/png');
  for (const rel of ['icon', 'apple-touch-icon']) {
    const l = document.createElement('link');
    l.rel = rel;
    l.href = url;
    document.head.appendChild(l);
  }
} catch (e) {}
const hot = window.claude && window.claude.hot;
if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ name: nick.value, color: chosen, best, hat: chosenHat, skin: chosenSkin }));
if (hot && typeof hot.ready === 'function') hot.ready(start);
else start((hot && hot.data) || {});
