// ---------- the sakuga bite: the hit, the juice and the falling crumbs (docs/bite-fx.md) ----------
// The new parts live in `parts` with a numeric `fx` kind; drops and sugar also carry a height over the tray (h, vh).
const BFX = { darkT: 0.05, darkCd: 0.4, starCd: 0.15, splatMax: 24, splatT: 1.1, wetT: 0.6, g: 1800 };
const FX_STAR = 1,
  FX_SPEED = 2,
  FX_WEDGE = 3,
  FX_MOON = 4,
  FX_XTAL = 5,
  FX_CREAM = 6,
  FX_DROP = 7,
  FX_SUGAR = 8;
const splats = []; // filling stains on the tray, oldest first
const CRUMB_SHAPE = [1, 0.78, 1.05, 0.7, 0.95]; // one torn outline shared by every crumb, turned by its own angle
const airCrumbs = []; // crumbs in the air this frame (refilled by updateFood): drawn over the bodies
let darkCd = 0; // one cooldown for the dark blink across all victims: fewer than 3 flashes a second on screen
const juice = (p) => hsl(p.h, Math.min(100, p.s + 5), Math.min(78, p.l + 4));
const creamOf = (p) => hsl(p.fl[0], Math.round(p.fl[1] * 0.5), 93);

function biteStar(x, y, r, edge, mid, core) {
  const pts = [];
  for (let i = 0; i < 18; i++) pts.push(i % 2 ? rand(0.34, 0.48) : rand(0.72, 1.25));
  parts.push({ fx: FX_STAR, x, y, vx: 0, vy: 0, r, edge, mid, core, pts, rot: rand(TAU), t: 0, T: 0.16 });
}
function biteCrystals(x, y, out, n, chunkR, white) {
  const s = clamp(chunkR / 22, 0.8, 1.6);
  for (let i = 0; i < n; i++) {
    const a = out + rand(-1.6, 1.6),
      sp = rand(260, 620);
    parts.push({
      fx: FX_XTAL,
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      r: rand(3.2, 6) * s,
      rot: rand(TAU),
      spin: rand(-14, 14),
      t: 0,
      T: rand(0.45, 0.7),
      c: white ? '#ffffff' : ['#ffffff', '#e8f6ff', '#fff4c2'][i % 3],
    });
  }
}
// drops of filling fly up off the wound and fall; on the tray they leave a stain (splat) or are gone
function biteDrops(x, y, pal, out, n, size, splat) {
  for (let i = 0; i < n; i++) {
    const a = out + rand(-1.2, 1.2),
      sp = rand(200, 520);
    parts.push({
      fx: FX_DROP,
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      h: 0.01,
      vh: rand(260, 480),
      r: clamp(size * 0.17, 3, 9) * rand(0.8, 1.3),
      t: 0,
      T: 2,
      c: juice(pal),
      splat,
    });
  }
}
function wetWound(w) {
  if (w) w.wetT = time + BFX.wetT;
}

// the player's bite, full set by the streak step (combo), sized by the piece (chunkR); out points away from the victim's middle
function sakugaBite(B, bx, by, out, chunkR, combo, big, hg, wnd) {
  if (!calm) {
    biteStar(bx, by, chunkR * (big ? 1.75 : 1.45), B.pal.rim, flesh(B.pal, 1), '#fff4c2');
    if (lod < 2) {
      for (let i = 0; i < 12; i++)
        parts.push({
          fx: FX_SPEED,
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          a: (i / 12) * TAU + rand(-0.12, 0.12),
          r: chunkR * 1.3,
          L: chunkR * rand(1.8, 3),
          t: 0,
          T: 0.1,
        });
      const n = combo >= 3 ? 7 : combo >= 2 ? 5 : 3;
      for (let i = 0; i < n; i++)
        parts.push({
          fx: FX_WEDGE,
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          a: out + (i / (n - 1) - 0.5) * 2.4 + rand(-0.15, 0.15),
          r: chunkR * 0.5,
          L: chunkR * rand(1.3, 2.3),
          w: chunkR * rand(0.2, 0.32),
          c: i % 2 ? flesh(B.pal, 1) : '#ffffff',
          t: 0,
          T: rand(0.18, 0.26),
        });
      if (combo >= 2 && !lod)
        for (const s of [-1, 1]) {
          const a = out + s * 0.95;
          parts.push({
            fx: FX_MOON,
            x: bx,
            y: by,
            vx: Math.cos(a) * chunkR * 22,
            vy: Math.sin(a) * chunkR * 22,
            r: chunkR * 0.95,
            rot: a,
            spin: s * 9,
            c: B.pal.light,
            t: 0,
            T: 0.3,
          });
        }
    }
    if (combo >= 3 && time >= darkCd) {
      B.darkUntil = time + BFX.darkT; // the victim's body goes dark for a blink; the world keeps moving
      darkCd = time + BFX.darkCd; // fewer than 3 blinks a second on the whole screen: the photosensitive limit
    }
  }
  biteCrystals(bx, by, out, lod === 2 ? 4 : 5 + Math.min(combo, 5), chunkR, false);
  if (!lod)
    for (let i = 0; i < 3; i++) {
      const a = out + rand(-1.3, 1.3),
        sp = rand(60, 140);
      parts.push({
        fx: FX_CREAM,
        x: bx,
        y: by,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: chunkR * rand(0.28, 0.4),
        c: creamOf(B.pal),
        t: 0,
        T: rand(0.45, 0.62),
        rot: rand(TAU),
      });
    }
  if (lod < 2) {
    for (let i = 0; i < 9; i++) {
      const a = out + rand(-1.7, 1.7),
        sp = rand(80, 280);
      parts.push({
        fx: FX_SUGAR,
        x: bx,
        y: by,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        h: 0.01,
        vh: rand(160, 360),
        r: rand(1.3, 2.3),
        t: 0,
        T: 1.5,
        c: i % 3 ? '#fff6e6' : '#ffe1ec',
      });
    }
    const nd = 3 + Math.min(combo, 5);
    biteDrops(bx, by, B.pal, out, lod ? Math.ceil(nd / 2) : nd, chunkR * hg, combo >= 2 && !lod);
  }
  wetWound(wnd);
}
// a bot (or the boss) bites the player: where it landed, in red, and the player's own filling, no stains
function hurtFx(B, bx, by, out, chunkR, wnd) {
  if (!calm && time >= B.starAt) {
    biteStar(bx, by, chunkR * 1.3, '#ff2d55', '#ffd0da', '#ffffff');
    B.starAt = time + BFX.starCd;
  }
  biteCrystals(bx, by, out, 4, chunkR, true);
  if (lod < 2) biteDrops(bx, by, B.pal, out, 2 + randi(2), chunkR, false);
  wetWound(wnd);
}
// why a bite is worth more, one reason by priority: the cherry, the wound, the leader, the lunge ('' for a plain bite)
const biteWhy = (weak, wound, king, dash) => (weak ? 'float.weak' : wound ? 'float.wound' : king ? 'float.king' : dash ? 'float.dash' : '');
const BITE_WORD_C = { 'float.weak': '#ff8fb0', 'float.wound': '#ff8fb0', 'float.king': '#ffd23f', 'float.dash': '#ffffff' };
// one word for a special bite, in bubble letters; not while the big word of swallows is up
function biteWord(x, y, s, color) {
  if (ann.step > 0) return;
  texts.push({ x, y, s: s.toUpperCase(), color, size: 24, t: 0, T: 0.55, bub: rand(-0.12, -0.04) });
}

// height over the tray: up, down, one small bounce, then it lies. Returns false when a drop has landed (it is gone).
function hopStep(p, dt) {
  if (!(p.h > 0)) return true;
  p.vh -= BFX.g * dt;
  p.h += p.vh * dt;
  if (p.h > 0) return true;
  if (p.fx === FX_DROP) {
    if (p.splat) addSplat(p);
    return false;
  }
  if (!p.b && p.vh < -90) {
    p.h = 0.01;
    p.vh = -p.vh * 0.36;
    p.b = 1;
    p.vx *= 0.55;
    p.vy *= 0.55;
  } else {
    p.h = 0;
    p.vh = 0;
  }
  return true;
}
function addSplat(p) {
  if (splats.length >= BFX.splatMax) splats.shift(); // the oldest goes first
  splats.push({ x: p.x, y: p.y, r: p.r * rand(1.5, 2.2), c: p.c, seed: rand(TAU), t: 0 });
}
function updateSplats(dt) {
  for (let i = splats.length - 1; i >= 0; i--) {
    splats[i].t += dt;
    if (splats[i].t >= BFX.splatT) splats.splice(i, 1);
  }
}

// ---------- drawing (world transform) ----------
function splatPath(s, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = s.seed + i * 1.6,
      cx = x + Math.cos(a) * r * 0.35,
      cy = y + Math.sin(a) * r * 0.35;
    ctx.moveTo(cx + r * 0.62, cy);
    ctx.arc(cx, cy, r * 0.62, 0, TAU);
  }
  for (let i = 0; i < 3; i++) {
    const a = s.seed + 0.8 + i * 2.2,
      cx = x + Math.cos(a) * r * 1.45,
      cy = y + Math.sin(a) * r * 1.45;
    ctx.moveTo(cx + r * 0.18, cy);
    ctx.arc(cx, cy, r * 0.18, 0, TAU);
  }
}
function drawSplats(x0, y0, x1, y1) {
  for (const s of splats) {
    if (s.x < x0 - 40 || s.x > x1 + 40 || s.y < y0 - 40 || s.y > y1 + 40) continue;
    const e = s.t / BFX.splatT,
      r = s.r * (s.t < 0.08 ? 0.55 + (0.45 * s.t) / 0.08 : 1) * (e < 0.45 ? 1 : 1 - (e - 0.45) * 0.9); // dries up: shrinks, then goes
    ctx.globalAlpha = e < 0.75 ? 1 : 1 - (e - 0.75) / 0.25;
    ctx.fillStyle = 'rgba(10,4,2,0.45)';
    splatPath(s, s.x, s.y + 2.5, r); // the pooled, wet edge
    ctx.fill();
    ctx.fillStyle = s.c;
    splatPath(s, s.x, s.y, r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(s.x - r * 0.25, s.y - r * 0.3, r * 0.3, r * 0.13, -0.5, 0, TAU);
    ctx.moveTo(s.x + r * 0.38, s.y + r * 0.05);
    ctx.arc(s.x + r * 0.3, s.y + r * 0.05, r * 0.08, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function crumbPath(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * TAU,
      q = r * CRUMB_SHAPE[i];
    i ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}
// a crumb of food: the candy's skin with the torn side showing the filling; y is where it is drawn (lifted while it flies)
function drawCrumb(f, y) {
  const r = f.r * (1 + Math.min(0.35, f.h / 400));
  crumbPath(f.x, y, r, f.rot);
  ctx.fillStyle = f.pal.base;
  ctx.fill();
  if (!lod) {
    ctx.strokeStyle = f.pal.rim;
    ctx.lineWidth = r * 0.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.fillStyle = flesh(f.pal, 0.9);
  ctx.beginPath();
  ctx.arc(f.x + r * 0.18, y + r * 0.12, r * 0.45, 0, TAU);
  ctx.fill();
}
function hopShadow(x, y, r, h) {
  const lift = Math.min(1, h / 160),
    s = r * (1 - lift * 0.4);
  const ga = ctx.globalAlpha; // a fixed colour faded by alpha: no new string per shadow per frame
  ctx.globalAlpha = ga * 0.32 * (1 - lift);
  ctx.fillStyle = '#0a0402';
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y + 2, s * 1.05, s * 0.6, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = ga;
}
function drawAirCrumbs(x0, y0, x1, y1) {
  for (const f of airCrumbs) {
    const y = f.y - f.h; // culled where it is drawn, lifted over its shadow
    if (f.x < x0 - 12 || f.x > x1 + 12 || y < y0 - 12 || y > y1 + 12) continue;
    drawCrumb(f, y);
  }
}
// under the bodies: shadows of what flies and the sugar that has landed
function drawBiteFxUnder(p) {
  if (p.h > 0) {
    ctx.globalAlpha = 1;
    hopShadow(p.x, p.y, p.r, p.h);
  } else if (p.fx === FX_SUGAR) {
    const e = p.t / p.T;
    ctx.globalAlpha = e < 0.6 ? 1 : 1 - (e - 0.6) / 0.4;
    ctx.fillStyle = p.c;
    ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  }
}
function drawBiteFx(p, e, z) {
  const k = p.fx;
  if (k === FX_DROP || k === FX_SUGAR) {
    if (!(p.h > 0)) return; // landed: drawn under the bodies (sugar) or gone into a stain (drops)
    const up = 1 + Math.min(0.35, p.h / 400),
      s = p.r * up,
      y = p.y - p.h;
    ctx.fillStyle = p.c;
    if (k === FX_SUGAR) {
      ctx.globalAlpha = 1;
      ctx.fillRect(p.x - s, y - s, s * 2, s * 2);
      return;
    }
    const st = clamp(1 + Math.abs(p.vh) / 900, 1, 1.5); // stretched along the fall
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(p.x, y, s / Math.sqrt(st), s * st, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(p.x - s * 0.3, y - s * 0.35 * st, s * 0.28, 0, TAU);
    ctx.fill();
    return;
  }
  if (k === FX_STAR) {
    const sc = e < 0.3 ? 0.55 + 0.65 * (1 - Math.pow(1 - e / 0.3, 3)) : 1.2 - 0.45 * ((e - 0.3) / 0.7),
      R = Math.max(p.r, 12 / z) * sc, // never smaller than ~24 px across on screen
      n = p.pts.length;
    ctx.globalAlpha = e < 0.55 ? 1 : 1 - (e - 0.55) / 0.45;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        r = R * p.pts[i];
      i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 6;
    ctx.strokeStyle = p.edge;
    ctx.lineWidth = Math.max(3 / z, R * 0.16);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    starLayer(p, R * 0.7, 0.18, p.mid); // the filling layer and the core, a little turned
    starLayer(p, R * 0.42, -0.12, p.core);
    ctx.lineJoin = 'round';
    return;
  }
  if (k === FX_SPEED) {
    const c = Math.cos(p.a),
      s = Math.sin(p.a),
      d0 = p.r + p.L * 0.7 * e,
      d1 = p.r + p.L * (0.5 + e);
    ctx.globalAlpha = 1 - e;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1 / z, 2.4 * (1 - e));
    ctx.beginPath();
    ctx.moveTo(p.x + c * d0, p.y + s * d0);
    ctx.lineTo(p.x + c * d1, p.y + s * d1);
    ctx.stroke();
    return;
  }
  if (k === FX_WEDGE) {
    const ee = 1 - Math.pow(1 - e, 3),
      d = p.r + p.L * 0.9 * ee,
      len = p.L * (1 - e * 0.55),
      w = p.w * (1 - e * 0.8),
      c = Math.cos(p.a),
      s = Math.sin(p.a),
      bx = p.x + c * d,
      by = p.y + s * d;
    ctx.globalAlpha = 1 - e * e;
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(bx - s * w, by + c * w);
    ctx.lineTo(bx + c * len, by + s * len);
    ctx.lineTo(bx + s * w, by - c * w);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (k === FX_MOON) {
    const r = p.r * (0.7 + 0.5 * e),
      a = p.rot + p.spin * p.t;
    ctx.globalAlpha = e < 0.5 ? 1 : 1 - (e - 0.5) / 0.5;
    ctx.fillStyle = p.c;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.25, 1.25);
    ctx.arc(-r * 0.38, 0, r * 0.86, 1.1, -1.1, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  if (k === FX_XTAL) {
    const s = p.r * (1 - e * 0.4),
      a = p.rot + p.spin * p.t,
      c = Math.cos(a),
      sn = Math.sin(a);
    ctx.globalAlpha = (1 - e * e) * (0.7 + 0.3 * Math.sin(p.t * 40 + p.rot));
    ctx.fillStyle = p.c;
    ctx.beginPath(); // a diamond of sugar, turned by hand: no save/restore per crystal
    ctx.moveTo(p.x - sn * -s, p.y + c * -s);
    ctx.lineTo(p.x + c * s * 0.62, p.y + sn * s * 0.62);
    ctx.lineTo(p.x - sn * s, p.y + c * s);
    ctx.lineTo(p.x - c * s * 0.62, p.y - sn * s * 0.62);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (k === FX_CREAM) {
    const r = p.r * (0.6 + 0.9 * (1 - (1 - e) * (1 - e)));
    ctx.globalAlpha = 0.85 * (1 - e);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = p.rot + i * 2.1,
        cx = p.x + Math.cos(a) * r * 0.55,
        cy = p.y + Math.sin(a) * r * 0.55;
      ctx.moveTo(cx + r * 0.7, cy);
      ctx.arc(cx, cy, r * 0.7, 0, TAU);
    }
    ctx.fill();
  }
}
function starLayer(p, R, turn, color) {
  const n = p.pts.length;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = p.rot + turn + (i / n) * TAU,
      r = R * p.pts[i];
    i ? ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r) : ctx.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}
// the special bite's word over the numbers, in screen space (drawTexts)
function drawBiteWord(tx, sx, sy) {
  const sp = Math.max(0, 1 - Math.exp(-tx.t * 16) * Math.cos(tx.t * 30)),
    e = tx.t / tx.T;
  ctx.save();
  ctx.translate(sx, sy - 14 * e);
  ctx.rotate(tx.bub);
  ctx.scale(sp, sp);
  ctx.globalAlpha = e < 0.65 ? 1 : 1 - (e - 0.65) / 0.35;
  ctx.font = `400 ${tx.size}px "Rubik Bubbles", ${FONT}`;
  ctx.lineWidth = tx.size * 0.3;
  ctx.strokeStyle = '#2b1236';
  ctx.strokeText(tx.s, 0, 0);
  ctx.fillStyle = tx.color;
  ctx.fillText(tx.s, 0, 0);
  ctx.restore();
}
