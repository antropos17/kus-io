// App store icons and the splash screen of the Dopaminica shell (8 December 2026): the chosen КУСЬ artwork (icon 4: the
// pink candy bites the blue one, made on Higgsfield) with the studio's O peeking from the bitten corner, and the first
// frame of the studio splash. Sources in tools/art/; composed in Chrome's canvas so the tool needs nothing installed.
//   npm run icons      writes store/:
//   icon-only.png        1024, no alpha     the App Store icon; @capacitor/assets makes every iOS and Android size from it
//   icon-foreground.png  1024, see-through  Android adaptive icon, front layer: the studio O inside the 66/108 safe circle
//   icon-background.png  1024, no alpha     Android adaptive icon, back layer: the artwork in the 72/108 visible square
//   splash.png           2732, no alpha     the splash screen: the studio splash's first frame on its navy, so the app
//                                           opens on the very frame the splash video starts from (no text, one for both languages)
//   play-512.png         512, no alpha      the Google Play listing icon
//   kus.ico              16…256             Windows: the desktop build's window, taskbar and Steam client icon
// the Android app's own files in android/app/src/main/res/: the launcher icons (legacy, and the adaptive front and back
// layers for every density) and the splash for both orientations, from the same pictures;
// and in src/index.html, inside the one file: the tab icon (64, <link rel="icon">) and the «Add to Home Screen» icon
// (180, <link rel="apple-touch-icon">), the same picture as palette PNGs of 256 colours.
// Uses the installed Chrome (CHROME=/path overrides it).
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { truePng, ico, indexedPng } from './png.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'store');
const art = (f, type) => `data:${type};base64,` + readFileSync(join(root, 'tools/art', f)).toString('base64');
// the O in the corner: as approved on the icon sheet (its height, turn and centre as parts of the side)
const MARK = { h: 0.42, turn: 38, x: 0.95, y: 0.97 };
const SAFE = 66 / 108 / 2; // Android's safe circle, radius as a part of the layer; tests/run.mjs checks the front layer
const NAVY = '#141a57'; // the splash's ground, as in #intro and the loading screen

const launch = {};
if (process.env.CHROME) launch.executablePath = process.env.CHROME;
else launch.channel = 'chrome';
const browser = await chromium.launch(launch);
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setContent('<!doctype html><title>icons</title>');
await page.evaluate(
  async (src) => {
    const load = (u) =>
      new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = u;
      });
    window.A = { icon: await load(src.icon), mark: await load(src.mark), first: await load(src.first) };
  },
  { icon: art('kus-icon.jpg', 'image/jpeg'), mark: art('dopaminica-o.png', 'image/png'), first: art('splash-first.jpg', 'image/jpeg') },
);

// Compose in the page and bring the RGBA back. kind: 'icon' (artwork + O in the corner), 'back' (artwork in the visible
// square of an Android layer), 'front' (the O alone at distance d from the centre, down and right), 'splash'.
async function draw(size, kind, d = 0, h = 0) {
  // h: a splash of size × h instead of a square
  const b64 = await page.evaluate(
    ({ size, kind, d, h, MARK, NAVY }) => {
      const { icon, mark, first } = window.A,
        c = document.createElement('canvas');
      c.width = size;
      c.height = h || size;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      const o = (cx, cy, h, turn) => {
        // the O with a short soft shadow, light from the top left (the sheet: offset 16, 26 and blur 16 at 2048)
        const k = size / 2048,
          w = (h * mark.width) / mark.height;
        g.save();
        g.shadowColor = 'rgba(18,8,6,0.5)';
        g.shadowBlur = 32 * k;
        g.shadowOffsetX = 16 * k;
        g.shadowOffsetY = 26 * k;
        g.translate(cx, cy);
        g.rotate((-turn * Math.PI) / 180);
        g.drawImage(mark, -w / 2, -h / 2, w, h);
        g.restore();
      };
      if (kind === 'icon') {
        g.drawImage(icon, 0, 0, size, size);
        o(MARK.x * size, MARK.y * size, MARK.h * size, MARK.turn);
      } else if (kind === 'back') {
        // the outer sixth on each side only shows when a launcher moves the layers: a soft blurred spill of the artwork
        g.filter = `blur(${size / 40}px)`;
        g.drawImage(icon, -size * 0.1, -size * 0.1, size * 1.2, size * 1.2);
        g.filter = 'none';
        const v = (size * 72) / 108,
          at = (size - v) / 2;
        g.drawImage(icon, at, at, v, v);
      } else if (kind === 'front') {
        const s = size / 2 + d / Math.SQRT2;
        o(s, s, 0.2 * size, -12);
      } else {
        g.fillStyle = NAVY;
        g.fillRect(0, 0, c.width, c.height);
        const w = (c.height * first.width) / first.height;
        g.drawImage(first, (c.width - w) / 2, 0, w, c.height);
      }
      const px = g.getImageData(0, 0, c.width, c.height).data;
      let s = '';
      for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode.apply(null, px.subarray(i, i + 32768));
      return btoa(s);
    },
    { size, kind, d, h, MARK, NAVY },
  );
  return Buffer.from(b64, 'base64');
}

// the front layer's O sits as far down and right as it can while every pixel of it and its shadow stays in the safe circle
function inside(rgba, size) {
  const r = SAFE * size;
  for (let i = 0; i < size * size; i++)
    if (rgba[i * 4 + 3] > 0) {
      const x = (i % size) + 0.5 - size / 2,
        y = Math.floor(i / size) + 0.5 - size / 2;
      if (x * x + y * y > r * r) return false;
    }
  return true;
}

mkdirSync(out, { recursive: true });
// a page that threw may have drawn a broken icon: stop before it overwrites a good file in store/
function write(name, file) {
  if (errors.length) throw new Error(`page errors, ${name} not written: ${errors.join(' | ')}`);
  writeFileSync(join(out, name), file);
}
function save(name, png, size, alpha) {
  // read the header back: an icon with an alpha channel is refused by App Store Connect
  if (png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size || png[25] !== (alpha ? 6 : 2))
    throw new Error(`${name}: wrong size or colour type`);
  write(name, png);
  console.log(`store/${name} ${size}x${size}${alpha ? '' : ', no alpha'}, ${Math.round(png.length / 1024)} KB`);
}

save('icon-only.png', truePng(await draw(1024, 'icon'), 1024, 1024, false), 1024, false);
let front = null,
  d = 0.25 * 1024;
for (; d > 0; d -= 4) {
  front = await draw(1024, 'front', d);
  if (inside(front, 1024)) break;
}
if (d <= 0) throw new Error('the O does not fit the safe circle');
console.log(`front layer: the O at ${Math.round(d)} px from the centre`);
save('icon-foreground.png', truePng(front, 1024, 1024), 1024, true);
save('icon-background.png', truePng(await draw(1024, 'back'), 1024, 1024, false), 1024, false);
save('splash.png', truePng(await draw(2732, 'splash'), 2732, 2732, false), 2732, false);
save('play-512.png', truePng(await draw(512, 'icon'), 512, 512, false), 512, false);

const sizes = [16, 24, 32, 48, 64, 128, 256];
const images = [];
for (const n of sizes) images.push({ size: n, png: truePng(await draw(n, 'icon'), n, n) });
const file = ico(images);
write('kus.ico', file);
console.log(`store/kus.ico ${sizes.join(', ')}, ${Math.round(file.length / 1024)} KB`);

// the page's own icons: two <link> lines in the template's <head>, replaced in place (npm run build then inlines nothing
// more: the template keeps them as they are)
const tpl = join(root, 'src/index.html');
let html = readFileSync(tpl, 'utf8');
const links = [];
for (const [rel, n] of [
  ['icon', 64],
  ['apple-touch-icon', 180],
]) {
  const png = indexedPng(await draw(n, 'icon'), n, n, 256);
  links.push(`<link rel="${rel}" type="image/png" sizes="${n}x${n}" href="data:image/png;base64,${png.toString('base64')}">`);
  console.log(`src/index.html <link rel="${rel}"> ${n}x${n}, ${Math.round(png.length / 1024)} KB`);
}
const old = /<link rel="icon"[^>]*>\n(?:<link rel="apple-touch-icon"[^>]*>\n)?/;
if (!old.test(html)) throw new Error('src/index.html: no <link rel="icon"> line to replace');
if (errors.length) throw new Error(`page errors, src/index.html not written: ${errors.join(' | ')}`);
html = html.replace(old, links.join('\n') + '\n');
writeFileSync(tpl, html);

// Android: the files Capacitor's template put in res/, drawn anew at the same names and sizes
const res = join(root, 'android/app/src/main/res');
function saveRes(name, png, w, h, alpha) {
  if (png.readUInt32BE(16) !== w || png.readUInt32BE(20) !== h || png[25] !== (alpha ? 6 : 2)) throw new Error(`${name}: wrong size or colour type`);
  if (errors.length) throw new Error(`page errors, ${name} not written: ${errors.join(' | ')}`);
  mkdirSync(dirname(join(res, name)), { recursive: true });
  writeFileSync(join(res, name), png);
}
const DPI = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [dn, k] of Object.entries(DPI)) {
  const n = 48 * k,
    f = 108 * k,
    legacy = truePng(await draw(n, 'icon'), n, n);
  saveRes(`mipmap-${dn}/ic_launcher.png`, legacy, n, n, true);
  saveRes(`mipmap-${dn}/ic_launcher_round.png`, legacy, n, n, true);
  saveRes(`mipmap-${dn}/ic_launcher_foreground.png`, truePng(await draw(f, 'front', (d * f) / 1024), f, f), f, f, true);
  saveRes(`mipmap-${dn}/ic_launcher_background.png`, truePng(await draw(f, 'back'), f, f, false), f, f, false);
}
const splash = async (name, w, h) => saveRes(name, truePng(await draw(w, 'splash', 0, h), w, h, false), w, h, false);
await splash('drawable/splash.png', 480, 320);
for (const [dn, w, h] of [
  ['mdpi', 320, 480],
  ['hdpi', 480, 800],
  ['xhdpi', 720, 1280],
  ['xxhdpi', 960, 1600],
  ['xxxhdpi', 1280, 1920],
]) {
  await splash(`drawable-port-${dn}/splash.png`, w, h);
  await splash(`drawable-land-${dn}/splash.png`, h, w);
}
console.log('android/app/src/main/res: launcher icons, adaptive layers and splashes');

await browser.close();
process.exit(0); // the Chrome pipe can keep node waiting after close
