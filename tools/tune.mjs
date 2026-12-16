// The game's music rendered offline to a WAV, to listen to without playing: the menu, a run and the Big Cake one after another.
//   node tools/tune.mjs [out.wav=tune.wav] [menu=8] [run=16] [boss=8]     bars of each mood
//   SFX=1 also plays a game sound every 1.1 s over it (chomp, munch, ding, gulp, pop, power, crunch, snap), to judge the mix;
//   SFX=only plays those sounds alone. Measure the loudness with: ffmpeg -i tune.wav -af ebur128=peak=true -f null -
// The music goes through the same bus, filter and mix as in the game (05-tune, 05-sound), at the level of each mood.
// Needs a fresh `npm run build`. Uses the installed Chrome (CHROME=/path overrides it).
import { chromium } from 'playwright-core';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [out = 'tune.wav', a = '8', b = '16', c = '8'] = process.argv.slice(2);
const plan = [
  ['menu', +a],
  ['run', +b],
  ['boss', +c],
];
const launch = {};
if (process.env.CHROME) launch.executablePath = process.env.CHROME;
else launch.channel = 'chrome';
const browser = await chromium.launch(launch);
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(pathToFileURL(join(root, 'index.html')).href);
await page.waitForTimeout(500);
const b64 = await page.evaluate(
  async ({ plan, sfx }) => {
    const k = window.__kus,
      sr = 44100;
    let secs = 1;
    for (const [m, n] of plan) secs += (n * 16 * 60) / k.TUNE.bpm[m] / 4;
    // the sounds' context is made by Sfx.init: hand it an offline one of the right length
    window.AudioContext = function () {
      return new OfflineAudioContext(2, Math.ceil(sr * secs), sr);
    };
    window.webkitAudioContext = undefined;
    k.Sfx.init();
    await k.Sfx.ready;
    const T = k.Tune,
      ac = k.Sfx.ac;
    clearInterval(T.timer); // the live scheduler waits for a running context; here every 16th is placed by hand
    k.Sfx.ok = function () {
      return !!this.ac;
    };
    let t = 0.05,
      step = 0;
    if (sfx !== 'only')
      for (const [m, n] of plan) {
        T.mood = m;
        T.bus.gain.setValueAtTime(k.TUNE.vol[m] * k.TUNE.gain, t);
        for (let i = 0; i < n * 16; i++) {
          T.step = step;
          T.play(step % 16, t);
          t += 60 / k.TUNE.bpm[m] / 4;
          step++;
        }
      }
    if (sfx) {
      const ev = ['chomp', 'munch', 'ding', 'gulp', 'pop', 'power', 'crunch', 'snap'];
      for (let i = 0; 1 + i * 1.1 < secs - 1; i++)
        ac.suspend(1 + i * 1.1).then(() => {
          const e = ev[i % ev.length];
          if (e === 'ding') k.Sfx.ding(3);
          else if (e === 'crunch') k.Sfx.crunch(2);
          else k.Sfx[e]();
          ac.resume();
        });
    }
    const buf = await ac.startRendering(),
      L = buf.getChannelData(0),
      R = buf.getChannelData(1),
      n = L.length,
      dv = new DataView(new ArrayBuffer(44 + n * 4)),
      ws = (o, s) => {
        for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i));
      };
    ws(0, 'RIFF');
    dv.setUint32(4, 36 + n * 4, true);
    ws(8, 'WAVEfmt ');
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true);
    dv.setUint16(22, 2, true);
    dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * 4, true);
    dv.setUint16(32, 4, true);
    dv.setUint16(34, 16, true);
    ws(36, 'data');
    dv.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) {
      dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    }
    let s = '';
    const u = new Uint8Array(dv.buffer);
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(s);
  },
  { plan, sfx: process.env.SFX === 'only' ? 'only' : process.env.SFX === '1' },
);
await browser.close();
if (errors.length) throw new Error(errors.join(' | '));
writeFileSync(out, Buffer.from(b64, 'base64'));
console.log(`${out}: ${plan.map(([m, n]) => `${m} ${n} bars`).join(', ')}`);
