// render.js — draws a Midnight Sleeper panel from an element list on a 2D canvas.
// Every scene element kind has one small painter here; drawPanel() paints the
// elements in order, then the found rings, hint pulse, mistake flash and the
// keyboard focus ring on top.

import { PANEL_W, PANEL_H } from './scenes.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function circ(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function ell(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(10,6,24,0.28)';
  ell(ctx, x, y, rx, rx * 0.22);
  ctx.fill();
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = g;
  circ(ctx, x, y, r);
  ctx.fill();
  ctx.restore();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function stars(ctx, count, seed, w, h, y0 = 0) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < count; i += 1) {
    const x = rnd() * w;
    const y = y0 + rnd() * h;
    const r = 0.8 + rnd() * 1.5;
    ctx.globalAlpha = 0.45 + rnd() * 0.55;
    circ(ctx, x, y, r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const painters = {
  sky(ctx, e, scene) {
    const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
    g.addColorStop(0, scene.sky[0]);
    g.addColorStop(0.55, scene.sky[1]);
    g.addColorStop(1, scene.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    if (e.stars) stars(ctx, e.stars, e.seed ?? 1, PANEL_W, 190);
  },

  moon(ctx, e) {
    const r = 24 * e.s;
    glow(ctx, e.x, e.y, r * 2.6, '#ffeeb8');
    ctx.fillStyle = '#f7ecc8';
    circ(ctx, e.x, e.y, r);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,170,120,0.5)';
    circ(ctx, e.x - r * 0.3, e.y - r * 0.2, r * 0.18); ctx.fill();
    circ(ctx, e.x + r * 0.25, e.y + r * 0.3, r * 0.13); ctx.fill();
    circ(ctx, e.x + r * 0.1, e.y - r * 0.45, r * 0.1); ctx.fill();
  },

  sun(ctx, e) {
    const r = 30 * e.s;
    glow(ctx, e.x, e.y, r * 3.4, '#ffd98a');
    ctx.strokeStyle = 'rgba(255,205,110,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      line(ctx, e.x + Math.cos(a) * r * 1.25, e.y + Math.sin(a) * r * 1.25,
        e.x + Math.cos(a) * r * 1.6, e.y + Math.sin(a) * r * 1.6);
    }
    ctx.fillStyle = '#ffd98a';
    circ(ctx, e.x, e.y, r);
    ctx.fill();
    ctx.fillStyle = '#f2b04e';
    circ(ctx, e.x, e.y, r * 0.72);
    ctx.fill();
  },

  hills(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(0, PANEL_H);
    ctx.lineTo(0, e.y + 30);
    ctx.quadraticCurveTo(90, e.y - 26, 190, e.y + 8);
    ctx.quadraticCurveTo(300, e.y - 34, 400, e.y + 4);
    ctx.quadraticCurveTo(490, e.y - 18, PANEL_W, e.y + 16);
    ctx.lineTo(PANEL_W, PANEL_H);
    ctx.closePath();
    ctx.fill();
  },

  mountains(ctx, e) {
    ctx.fillStyle = e.color;
    const peaks = [[0, 60], [80, 6], [150, 52], [230, 0], [310, 58], [390, 14], [470, 54], [560, 20]];
    ctx.beginPath();
    ctx.moveTo(0, e.y + 90);
    for (const [x, dy] of peaks) ctx.lineTo(x, e.y + dy);
    ctx.lineTo(PANEL_W, e.y + 90);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(247,236,200,0.85)';
    for (const [x, dy] of peaks.slice(1, -1)) {
      ctx.beginPath();
      ctx.moveTo(x - 9, e.y + dy + 13);
      ctx.lineTo(x, e.y + dy);
      ctx.lineTo(x + 9, e.y + dy + 13);
      ctx.lineTo(x + 3, e.y + dy + 9);
      ctx.lineTo(x, e.y + dy + 14);
      ctx.lineTo(x - 4, e.y + dy + 8);
      ctx.closePath();
      ctx.fill();
    }
  },

  river(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, e.y, PANEL_W, 26);
    ctx.strokeStyle = 'rgba(255,238,184,0.75)';
    ctx.lineWidth = 2;
    const rnd = mulberry32(9);
    for (let i = 0; i < 14; i += 1) {
      const x = 40 + rnd() * 480;
      const y = e.y + 4 + rnd() * 18;
      line(ctx, x, y, x + 10 + rnd() * 16, y);
    }
  },

  platform(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, e.y, PANEL_W, PANEL_H - e.y);
    ctx.fillStyle = shade(e.color, 1.25);
    ctx.fillRect(0, e.y, PANEL_W, 8);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < PANEL_W; x += 56) line(ctx, x, e.y + 12, x - 8, PANEL_H);
  },

  track(ctx, e) {
    ctx.fillStyle = '#241d33';
    ctx.fillRect(0, e.y, PANEL_W, PANEL_H - e.y);
    ctx.fillStyle = '#4a3a2e';
    for (let x = 6; x < PANEL_W; x += 34) ctx.fillRect(x, e.y + 12, 20, 8);
    ctx.fillStyle = '#9aa3b5';
    ctx.fillRect(0, e.y + 8, PANEL_W, 4);
    ctx.fillRect(0, e.y + 24, PANEL_W, 4);
  },

  floor(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, e.y, PANEL_W, PANEL_H - e.y);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    for (let x = 10; x < PANEL_W; x += 44) line(ctx, x, e.y, x - 14, PANEL_H);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, e.y, PANEL_W, 4);
  },

  deck(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, e.y, PANEL_W, PANEL_H - e.y);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    for (let x = 0; x < PANEL_W; x += 38) line(ctx, x, e.y, x, PANEL_H);
  },

  carriage(ctx, e) {
    const w = 340 * e.s;
    const h = 132 * e.s;
    shadow(ctx, e.x + w / 2, e.y + h + 14, w * 0.48);
    ctx.fillStyle = shade(e.color, 0.7);
    rr(ctx, e.x - 4, e.y - 12 * e.s, w + 8, 18 * e.s, 9);
    ctx.fill();
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, w, h, 10);
    ctx.fill();
    ctx.fillStyle = e.color2;
    ctx.fillRect(e.x, e.y + h * 0.62, w, 7 * e.s);
    ctx.fillStyle = shade(e.color, 0.75);
    ctx.fillRect(e.x, e.y + h - 16 * e.s, w, 16 * e.s);
    ctx.fillStyle = '#1d1d26';
    circ(ctx, e.x + w * 0.22, e.y + h + 6, 13 * e.s); ctx.fill();
    circ(ctx, e.x + w * 0.78, e.y + h + 6, 13 * e.s); ctx.fill();
  },

  trainWindow(ctx, e) {
    const w = 54 * e.s;
    const h = 64 * e.s;
    ctx.fillStyle = '#1d2733';
    rr(ctx, e.x - w / 2 - 3, e.y - h / 2 - 3, w + 6, h + 6, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    rr(ctx, e.x - w / 2, e.y - h / 2, w, h, 6);
    ctx.fill();
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - w / 2, e.y - h / 2);
    ctx.lineTo(e.x + w / 2, e.y - h / 2);
    ctx.lineTo(e.x + w / 2, e.y - h * 0.08);
    ctx.quadraticCurveTo(e.x, e.y - h * 0.3, e.x - w / 2, e.y - h * 0.08);
    ctx.closePath();
    ctx.fill();
    if (e.n === 1) {
      ctx.fillStyle = 'rgba(43,35,80,0.85)';
      circ(ctx, e.x + 8, e.y + 8, 7 * e.s);
      ctx.fill();
      ctx.fillRect(e.x + 2, e.y + 12, 12 * e.s, 16 * e.s);
    }
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 2;
    line(ctx, e.x, e.y - h / 2, e.x, e.y + h / 2);
  },

  trainDoor(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 27, e.y, 54, 116, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    rr(ctx, e.x - 16, e.y + 10, 32, 40, 5);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    circ(ctx, e.x + 18, e.y + 66, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    rr(ctx, e.x - 20, e.y + 58, 40, 46, 4);
    ctx.stroke();
  },

  sign(ctx, e) {
    const fs = 15 * e.s;
    ctx.font = `700 ${fs}px Georgia, serif`;
    const w = Math.max(70, ctx.measureText(e.text).width + 26 * e.s);
    const h = 30 * e.s;
    shadow(ctx, e.x, e.y + h / 2 + 6, w * 0.4);
    ctx.fillStyle = e.color;
    rr(ctx, e.x - w / 2, e.y - h / 2, w, h, 5);
    ctx.fill();
    ctx.strokeStyle = e.color2;
    ctx.lineWidth = 2;
    rr(ctx, e.x - w / 2 + 3, e.y - h / 2 + 3, w - 6, h - 6, 4);
    ctx.stroke();
    ctx.fillStyle = e.color2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.text, e.x, e.y + 1);
  },

  lampPost(ctx, e) {
    shadow(ctx, e.x, e.y + 74, 18);
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 5;
    line(ctx, e.x, e.y + 72, e.x, e.y - 22);
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(e.x - 9, e.y + 66, 18, 7);
    glow(ctx, e.x, e.y - 28, 52, e.color);
    ctx.fillStyle = e.color;
    circ(ctx, e.x, e.y - 28, 10);
    ctx.fill();
    ctx.fillStyle = '#1d2733';
    ctx.beginPath();
    ctx.moveTo(e.x - 13, e.y - 36);
    ctx.lineTo(e.x + 13, e.y - 36);
    ctx.lineTo(e.x + 6, e.y - 46);
    ctx.lineTo(e.x - 6, e.y - 46);
    ctx.closePath();
    ctx.fill();
  },

  deckLamp(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 4;
    line(ctx, e.x, e.y + 26, e.x, e.y - 8);
    glow(ctx, e.x, e.y, 40, e.color);
    ctx.fillStyle = e.color;
    circ(ctx, e.x, e.y, 8);
    ctx.fill();
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 2;
    circ(ctx, e.x, e.y, 11);
    ctx.stroke();
  },

  hangLamp(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3;
    line(ctx, e.x, e.y, e.x, e.y + 20);
    glow(ctx, e.x, e.y + 32, 56, e.color);
    ctx.fillStyle = '#1d2733';
    ctx.beginPath();
    ctx.moveTo(e.x - 20, e.y + 34);
    ctx.lineTo(e.x + 20, e.y + 34);
    ctx.lineTo(e.x + 8, e.y + 18);
    ctx.lineTo(e.x - 8, e.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = e.color;
    circ(ctx, e.x, e.y + 36, 7);
    ctx.fill();
  },

  readingLamp(ctx, e) {
    const on = e.color !== '#6a6a7a';
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 4;
    line(ctx, e.x, e.y + 34, e.x, e.y + 6);
    line(ctx, e.x, e.y + 6, e.x + 12, e.y - 4);
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(e.x - 11, e.y + 32, 22, 5);
    if (on) glow(ctx, e.x + 14, e.y, 44, e.color);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x + 4, e.y - 12);
    ctx.lineTo(e.x + 26, e.y - 4);
    ctx.lineTo(e.x + 18, e.y + 8);
    ctx.lineTo(e.x + 6, e.y + 4);
    ctx.closePath();
    ctx.fill();
  },

  lantern(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3;
    line(ctx, e.x, e.y - 30, e.x, e.y + 2);
    glow(ctx, e.x, e.y + 22, 58, e.color);
    ctx.fillStyle = '#1d2733';
    rr(ctx, e.x - 13, e.y + 2, 26, 40, 5);
    ctx.fill();
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 8, e.y + 8, 16, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    circ(ctx, e.x, e.y + 22, 5);
    ctx.fill();
  },

  clock(ctx, e) {
    const r = 25 * e.s;
    shadow(ctx, e.x, e.y + r + 5, r * 0.8);
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x, e.y, r + 4);
    ctx.fill();
    ctx.fillStyle = '#f7f2e4';
    circ(ctx, e.x, e.y, r);
    ctx.fill();
    ctx.fillStyle = '#1d2733';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      circ(ctx, e.x + Math.sin(a) * r * 0.8, e.y - Math.cos(a) * r * 0.8, i % 3 === 0 ? 2.2 : 1.2);
      ctx.fill();
    }
    const minA = ((e.angle ?? 0) / 60) * Math.PI * 2;
    const hourA = (((e.n ?? 12) % 12) / 12) * Math.PI * 2 + minA / 12;
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3.5;
    line(ctx, e.x, e.y, e.x + Math.sin(hourA) * r * 0.52, e.y - Math.cos(hourA) * r * 0.52);
    ctx.lineWidth = 2.5;
    line(ctx, e.x, e.y, e.x + Math.sin(minA) * r * 0.78, e.y - Math.cos(minA) * r * 0.78);
    ctx.fillStyle = '#c9503c';
    circ(ctx, e.x, e.y, 3);
    ctx.fill();
  },

  bench(ctx, e) {
    shadow(ctx, e.x, e.y + 30, 56 * e.s);
    ctx.fillStyle = shade(e.color, 0.8);
    ctx.fillRect(e.x - 52 * e.s, e.y - 26 * e.s, 104 * e.s, 8 * e.s);
    ctx.fillRect(e.x - 52 * e.s, e.y - 12 * e.s, 104 * e.s, 7 * e.s);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - 56 * e.s, e.y, 112 * e.s, 9 * e.s);
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(e.x - 48 * e.s, e.y + 9 * e.s, 7, 20 * e.s);
    ctx.fillRect(e.x + 41 * e.s, e.y + 9 * e.s, 7, 20 * e.s);
  },

  person(ctx, e) {
    const s = e.s;
    shadow(ctx, e.x, e.y + 50 * s, 20 * s);
    ctx.fillStyle = e.color2;
    ctx.fillRect(e.x - 10 * s, e.y + 14 * s, 8 * s, 34 * s);
    ctx.fillRect(e.x + 3 * s, e.y + 14 * s, 8 * s, 34 * s);
    ctx.fillStyle = '#1d1d26';
    ctx.fillRect(e.x - 12 * s, e.y + 46 * s, 11 * s, 5 * s);
    ctx.fillRect(e.x + 2 * s, e.y + 46 * s, 11 * s, 5 * s);
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 15 * s, e.y - 22 * s, 30 * s, 40 * s, 9 * s);
    ctx.fill();
    ctx.strokeStyle = shade(e.color, 0.75);
    ctx.lineWidth = 5 * s;
    line(ctx, e.x - 14 * s, e.y - 16 * s, e.x - 20 * s, e.y + 8 * s);
    line(ctx, e.x + 14 * s, e.y - 16 * s, e.x + 20 * s, e.y + 8 * s);
    ctx.fillStyle = '#eec39a';
    circ(ctx, e.x, e.y - 34 * s, 12 * s);
    ctx.fill();
    if (e.scarf) {
      ctx.fillStyle = e.scarf;
      rr(ctx, e.x - 11 * s, e.y - 24 * s, 22 * s, 7 * s, 3);
      ctx.fill();
      ctx.fillRect(e.x + 4 * s, e.y - 18 * s, 6 * s, 14 * s);
    }
    if (e.hat) {
      ctx.fillStyle = e.color2;
      ctx.fillRect(e.x - 16 * s, e.y - 44 * s, 32 * s, 4 * s);
      rr(ctx, e.x - 10 * s, e.y - 56 * s, 20 * s, 13 * s, 3);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3a2a1e';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 36 * s, 12 * s, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  },

  suitcase(ctx, e) {
    const w = 66 * e.s;
    const h = 46 * e.s;
    shadow(ctx, e.x, e.y + h / 2 + 4, w * 0.5);
    ctx.fillStyle = e.color;
    rr(ctx, e.x - w / 2, e.y - h / 2, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = shade(e.color, 0.65);
    ctx.lineWidth = 3;
    for (let i = 0; i < (e.n ?? 1); i += 1) {
      const x = e.x - w / 2 + ((i + 1) * w) / ((e.n ?? 1) + 1);
      line(ctx, x, e.y - h / 2 + 3, x, e.y + h / 2 - 3);
    }
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(e.x, e.y - h / 2, 11 * e.s, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(e.x - 5, e.y - 4, 10, 8);
  },

  trolley(ctx, e) {
    shadow(ctx, e.x, e.y + 26, 44);
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 4;
    line(ctx, e.x - 40, e.y + 10, e.x + 40, e.y + 10);
    line(ctx, e.x + 40, e.y + 10, e.x + 52, e.y - 26);
    line(ctx, e.x - 40, e.y + 10, e.x - 40, e.y - 16);
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x - 30, e.y + 20, 8); ctx.fill();
    circ(ctx, e.x + 32, e.y + 20, 8); ctx.fill();
    ctx.fillStyle = '#a85832';
    rr(ctx, e.x - 30, e.y - 22, 52, 30, 5);
    ctx.fill();
    ctx.strokeStyle = shade('#a85832', 0.65);
    ctx.lineWidth = 2.5;
    line(ctx, e.x - 4, e.y - 22, e.x - 4, e.y + 8);
  },

  plantPot(ctx, e) {
    const s = e.s;
    shadow(ctx, e.x, e.y + 24 * s, 20 * s);
    ctx.strokeStyle = '#2e7a4f';
    ctx.lineWidth = 3;
    const n = e.n ?? 4;
    for (let i = 0; i < n; i += 1) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42;
      const x2 = e.x + Math.cos(a) * 30 * s;
      const y2 = e.y - 6 * s + Math.sin(a) * 30 * s;
      line(ctx, e.x, e.y - 4 * s, x2, y2);
      ctx.fillStyle = '#3e9a5f';
      ell(ctx, x2, y2, 8 * s, 4.5 * s);
      ctx.fill();
    }
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 15 * s, e.y);
    ctx.lineTo(e.x + 15 * s, e.y);
    ctx.lineTo(e.x + 11 * s, e.y + 22 * s);
    ctx.lineTo(e.x - 11 * s, e.y + 22 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(e.color, 1.2);
    ctx.fillRect(e.x - 17 * s, e.y - 5 * s, 34 * s, 6 * s);
  },

  cat(ctx, e) {
    const s = e.s;
    shadow(ctx, e.x, e.y + 16 * s, 20 * s);
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.arc(e.x + 16 * s, e.y + 4 * s, 11 * s, -0.4, 2.2);
    ctx.stroke();
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y + 6 * s, 17 * s, 12 * s);
    ctx.fill();
    circ(ctx, e.x - 6 * s, e.y - 8 * s, 10 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x - 14 * s, e.y - 14 * s);
    ctx.lineTo(e.x - 12 * s, e.y - 22 * s);
    ctx.lineTo(e.x - 7 * s, e.y - 15 * s);
    ctx.moveTo(e.x - 2 * s, e.y - 16 * s);
    ctx.lineTo(e.x + 1 * s, e.y - 23 * s);
    ctx.lineTo(e.x + 4 * s, e.y - 14 * s);
    ctx.fill();
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x - 9 * s, e.y - 9 * s, 1.6 * s); ctx.fill();
    circ(ctx, e.x - 3 * s, e.y - 9 * s, 1.6 * s); ctx.fill();
  },

  owl(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y, 13 * s, 16 * s);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 1.25);
    ell(ctx, e.x, e.y + 5 * s, 8 * s, 10 * s);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    circ(ctx, e.x - 5 * s, e.y - 6 * s, 4.5 * s); ctx.fill();
    circ(ctx, e.x + 5 * s, e.y - 6 * s, 4.5 * s); ctx.fill();
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x - 5 * s, e.y - 6 * s, 2 * s); ctx.fill();
    circ(ctx, e.x + 5 * s, e.y - 6 * s, 2 * s); ctx.fill();
    ctx.fillStyle = '#f2b04e';
    ctx.beginPath();
    ctx.moveTo(e.x - 3 * s, e.y - 1 * s);
    ctx.lineTo(e.x + 3 * s, e.y - 1 * s);
    ctx.lineTo(e.x, e.y + 3 * s);
    ctx.closePath();
    ctx.fill();
  },

  cloud(ctx, e) {
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y, 44, 17); ctx.fill();
    ell(ctx, e.x - 26, e.y + 5, 26, 13); ctx.fill();
    ell(ctx, e.x + 28, e.y + 4, 28, 14); ctx.fill();
    ell(ctx, e.x + 2, e.y - 10, 26, 15); ctx.fill();
  },
};

Object.assign(painters, {
  hallWall(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.fillStyle = shade(e.color, 0.78);
    ctx.fillRect(0, 300, PANEL_W, 100);
    ctx.fillStyle = shade(e.color, 1.18);
    ctx.fillRect(0, 294, PANEL_W, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    for (let x = 60; x < PANEL_W; x += 90) line(ctx, x, 0, x, 294);
  },

  carWall(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.fillStyle = shade(e.color, 0.8);
    ctx.fillRect(0, 0, PANEL_W, 26);
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    for (let x = 46; x < PANEL_W; x += 92) line(ctx, x, 26, x, PANEL_H);
    ctx.fillStyle = shade(e.color, 1.15);
    ctx.fillRect(0, 300, PANEL_W, 5);
  },

  vanWall(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let x = 28; x < PANEL_W; x += 56) line(ctx, x, 0, x, PANEL_H);
    ctx.fillStyle = shade(e.color, 0.8);
    ctx.fillRect(0, 0, PANEL_W, 18);
  },

  archWindow(ctx, e) {
    ctx.fillStyle = '#1d2733';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + 150);
    ctx.lineTo(e.x, e.y + 42);
    ctx.arc(e.x + 42, e.y + 42, 42, Math.PI, 0);
    ctx.lineTo(e.x + 84, e.y + 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2350';
    ctx.beginPath();
    ctx.moveTo(e.x + 6, e.y + 144);
    ctx.lineTo(e.x + 6, e.y + 44);
    ctx.arc(e.x + 42, e.y + 44, 36, Math.PI, 0);
    ctx.lineTo(e.x + 78, e.y + 144);
    ctx.closePath();
    ctx.fill();
    stars(ctx, 12, 5, 70, 80, e.y + 14);
    if (e.moon) {
      ctx.fillStyle = '#f7ecc8';
      circ(ctx, e.x + 56, e.y + 40, 12);
      ctx.fill();
    }
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3;
    line(ctx, e.x + 42, e.y + 8, e.x + 42, e.y + 144);
    line(ctx, e.x + 6, e.y + 86, e.x + 78, e.y + 86);
  },

  board(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, 168, 64, 6);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    rr(ctx, e.x + 3, e.y + 3, 162, 58, 5);
    ctx.stroke();
    ctx.fillStyle = '#f7e8c3';
    ctx.font = '700 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.text, e.x + 84, e.y + 18);
    ctx.font = '11px "Courier New", monospace';
    ctx.fillStyle = 'rgba(247,232,195,0.75)';
    ctx.fillText('23:55 COAST', e.x + 84, e.y + 36);
    ctx.fillText('00:20 VALLEY', e.x + 84, e.y + 50);
  },

  poster(ctx, e) {
    const w = 66 * e.s;
    const h = 92 * e.s;
    ctx.fillStyle = '#f3ead8';
    rr(ctx, e.x - w / 2 - 3, e.y - h / 2 - 3, w + 6, h + 6, 3);
    ctx.fill();
    ctx.fillStyle = e.color;
    rr(ctx, e.x - w / 2, e.y - h / 2, w, h, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,0.9)';
    circ(ctx, e.x, e.y - h * 0.22, 13 * e.s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x - w / 2, e.y + h * 0.14);
    ctx.lineTo(e.x - w * 0.12, e.y - h * 0.08);
    ctx.lineTo(e.x + w * 0.18, e.y + h * 0.06);
    ctx.lineTo(e.x + w / 2, e.y - h * 0.06);
    ctx.lineTo(e.x + w / 2, e.y + h * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7f2e4';
    ctx.font = `700 ${12 * e.s}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.text, e.x, e.y + h * 0.34);
  },

  counter(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, 260, 70, 6);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 1.3);
    ctx.fillRect(e.x - 6, e.y - 8, 272, 12);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    for (let x = e.x + 36; x < e.x + 260; x += 44) line(ctx, x, e.y + 8, x, e.y + 64);
    ctx.fillStyle = '#f2c14e';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TICKETS', e.x + 130, e.y + 34);
  },

  bell(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y + 6, 13, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(e.x - 15, e.y + 5, 30, 4);
    circ(ctx, e.x, e.y - 9, 3.5);
    ctx.fill();
  },

  carWindow(ctx, e) {
    ctx.fillStyle = '#1d2733';
    rr(ctx, e.x - 4, e.y - 4, 112, 118, 10);
    ctx.fill();
    const g = ctx.createLinearGradient(0, e.y, 0, e.y + 110);
    g.addColorStop(0, e.color);
    g.addColorStop(1, '#54407e');
    ctx.fillStyle = g;
    rr(ctx, e.x, e.y, 104, 110, 8);
    ctx.fill();
    stars(ctx, e.n ?? 16, e.seed ?? 3, 96, 70, e.y + 6);
    if (e.moon) {
      ctx.fillStyle = '#f7ecc8';
      circ(ctx, e.x + 76, e.y + 30, 13);
      ctx.fill();
    }
    ctx.fillStyle = '#241d48';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + 110);
    ctx.lineTo(e.x, e.y + 84);
    ctx.quadraticCurveTo(e.x + 40, e.y + 68, e.x + 70, e.y + 86);
    ctx.quadraticCurveTo(e.x + 92, e.y + 96, e.x + 104, e.y + 88);
    ctx.lineTo(e.x + 104, e.y + 110);
    ctx.closePath();
    ctx.fill();
  },

  curtain(ctx, e) {
    const open = (e.n ?? 2) * 7;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + 30 - open * 0.4, e.y);
    ctx.quadraticCurveTo(e.x + 12, e.y + 55, e.x + 26 - open, e.y + 110);
    ctx.lineTo(e.x, e.y + 110);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x + 104, e.y);
    ctx.lineTo(e.x + 74 + open * 0.4, e.y);
    ctx.quadraticCurveTo(e.x + 92, e.y + 55, e.x + 78 + open, e.y + 110);
    ctx.lineTo(e.x + 104, e.y + 110);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(e.x, e.y, 104, 9);
  },

  menuBoard(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, 84, 52, 5);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    rr(ctx, e.x + 3, e.y + 3, 78, 46, 4);
    ctx.stroke();
    ctx.fillStyle = '#f7e8c3';
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TONIGHT', e.x + 42, e.y + 16);
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(e.text, e.x + 42, e.y + 36);
  },

  diningTable(ctx, e) {
    shadow(ctx, e.x, e.y + 62, 66);
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(e.x - 56, e.y + 22, 8, 38);
    ctx.fillRect(e.x + 48, e.y + 22, 8, 38);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 72, e.y);
    ctx.lineTo(e.x + 72, e.y);
    ctx.lineTo(e.x + 62, e.y + 26);
    ctx.lineTo(e.x - 62, e.y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(e.color, 0.88);
    ell(ctx, e.x, e.y, 72, 9);
    ctx.fill();
  },

  cup(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 10 * s, e.y - 8 * s, 20 * s, 15 * s, 3);
    ctx.fill();
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x + 13 * s, e.y, 5 * s, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = '#5e3d24';
    ell(ctx, e.x, e.y - 7 * s, 9 * s, 2.6 * s);
    ctx.fill();
  },

  teapot(ctx, e) {
    const s = e.s;
    shadow(ctx, e.x, e.y + 16 * s, 20 * s);
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y + 2 * s, 19 * s, 14 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x - 16 * s, e.y);
    ctx.lineTo(e.x - 27 * s, e.y - 8 * s);
    ctx.lineTo(e.x - 14 * s, e.y + 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(e.x + 20 * s, e.y, 8 * s, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = shade(e.color, 0.8);
    circ(ctx, e.x, e.y - 13 * s, 4 * s);
    ctx.fill();
  },

  vase(ctx, e) {
    ctx.strokeStyle = '#2e7a4f';
    ctx.lineWidth = 2.5;
    const n = e.n ?? 3;
    const cols = ['#e88ca0', '#f2c14e', '#e86a5e', '#f7f2e4', '#c99ae8'];
    for (let i = 0; i < n; i += 1) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5;
      const x2 = e.x + Math.cos(a) * 26;
      const y2 = e.y - 8 + Math.sin(a) * 26;
      line(ctx, e.x, e.y + 4, x2, y2);
      ctx.fillStyle = cols[i % cols.length];
      for (let p = 0; p < 5; p += 1) {
        const pa = (p / 5) * Math.PI * 2;
        circ(ctx, x2 + Math.cos(pa) * 5, y2 + Math.sin(pa) * 5, 4);
        ctx.fill();
      }
      ctx.fillStyle = '#f7e8c3';
      circ(ctx, x2, y2, 3);
      ctx.fill();
    }
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 8, e.y);
    ctx.lineTo(e.x + 8, e.y);
    ctx.lineTo(e.x + 11, e.y + 20);
    ctx.lineTo(e.x - 11, e.y + 20);
    ctx.closePath();
    ctx.fill();
  },

  chair(ctx, e) {
    shadow(ctx, e.x, e.y + 42, 24);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - 18, e.y - 30, 7, 44);
    ctx.fillRect(e.x - 18, e.y - 30, 34, 7);
    ctx.fillRect(e.x - 18, e.y + 8, 38, 7);
    ctx.fillStyle = shade(e.color, 0.75);
    ctx.fillRect(e.x - 16, e.y + 15, 6, 26);
    ctx.fillRect(e.x + 12, e.y + 15, 6, 26);
  },

  deckChair(ctx, e) {
    shadow(ctx, e.x, e.y + 30, 30);
    ctx.strokeStyle = '#3a2a1e';
    ctx.lineWidth = 4;
    line(ctx, e.x - 26, e.y + 26, e.x + 30, e.y + 26);
    line(ctx, e.x - 20, e.y + 26, e.x - 28, e.y - 22);
    line(ctx, e.x + 26, e.y + 26, e.x + 12, e.y + 4);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 27, e.y - 20);
    ctx.lineTo(e.x + 14, e.y + 6);
    ctx.lineTo(e.x + 30, e.y + 24);
    ctx.lineTo(e.x + 8, e.y + 14);
    ctx.lineTo(e.x - 16, e.y - 8);
    ctx.closePath();
    ctx.fill();
  },

  plate(ctx, e) {
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y, 20, 7);
    ctx.fill();
    ctx.fillStyle = '#e8a04c';
    ell(ctx, e.x, e.y - 1, 12, 4);
    ctx.fill();
  },

  bunk(ctx, e) {
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(e.x, e.y - 22, 8, 118);
    ctx.fillRect(e.x + 232, e.y - 22, 8, 118);
    ctx.fillStyle = '#f3ead8';
    rr(ctx, e.x + 4, e.y, 232, 16, 5);
    ctx.fill();
    ctx.fillStyle = e.color;
    rr(ctx, e.x + 60, e.y + 2, 176, 26, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,0.75)';
    const n = e.n ?? 3;
    for (let i = 0; i < n; i += 1) {
      ctx.fillRect(e.x + 78 + i * (150 / Math.max(1, n)), e.y + 2, 7, 26);
    }
    ctx.strokeStyle = '#4a3226';
    ctx.lineWidth = 4;
    line(ctx, e.x + 208, e.y + 28, e.x + 208, e.y + 52);
    line(ctx, e.x + 228, e.y + 28, e.x + 228, e.y + 52);
  },

  pillow(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 26, e.y - 12, 52, 24, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    rr(ctx, e.x - 20, e.y - 7, 40, 14, 7);
    ctx.stroke();
  },

  book(ctx, e) {
    const s = e.s;
    shadow(ctx, e.x, e.y + 14 * s, 20 * s);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(-0.08);
    ctx.fillStyle = e.color;
    rr(ctx, -19 * s, -13 * s, 38 * s, 26 * s, 3);
    ctx.fill();
    ctx.fillStyle = '#f7f2e4';
    ctx.fillRect(-15 * s, -9 * s, 30 * s, 18 * s);
    ctx.strokeStyle = 'rgba(29,39,51,0.4)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) line(ctx, -11 * s, (-4 + i * 5) * s, 11 * s, (-4 + i * 5) * s);
    ctx.restore();
  },

  picture(ctx, e) {
    ctx.fillStyle = '#6b4a2f';
    rr(ctx, e.x - 30, e.y - 24, 60, 48, 3);
    ctx.fill();
    ctx.fillStyle = '#2b2350';
    ctx.fillRect(e.x - 24, e.y - 18, 48, 36);
    ctx.fillStyle = e.color;
    circ(ctx, e.x - 8, e.y - 4, 8);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    const pos = [[10, -10], [16, 4], [-16, 10]];
    for (let i = 0; i < (e.n ?? 1); i += 1) {
      const [dx, dy] = pos[i % pos.length];
      circ(ctx, e.x + dx, e.y + dy, 2.4);
      ctx.fill();
    }
  },

  sideTable(ctx, e) {
    shadow(ctx, e.x, e.y + 30, 30);
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 34, e.y - 6, 68, 9, 3);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 0.78);
    ctx.fillRect(e.x - 28, e.y + 3, 7, 26);
    ctx.fillRect(e.x + 21, e.y + 3, 7, 26);
    ctx.fillRect(e.x - 28, e.y + 20, 56, 5);
  },

  rug(ctx, e) {
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y, 150, 20);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2.5;
    ell(ctx, e.x, e.y, 132, 15);
    ctx.stroke();
    ell(ctx, e.x, e.y, 96, 10);
    ctx.stroke();
  },

  slippers(ctx, e) {
    ctx.fillStyle = e.color;
    ell(ctx, e.x - 12, e.y, 13, 6); ctx.fill();
    ell(ctx, e.x + 13, e.y + 3, 13, 6); ctx.fill();
    ctx.fillStyle = shade(e.color, 1.25);
    circ(ctx, e.x - 20, e.y - 2, 4); ctx.fill();
    circ(ctx, e.x + 5, e.y + 1, 4); ctx.fill();
  },

  shelf(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - 55, e.y, 110, 7);
    const cols = ['#7a2e3f', '#2e6f8e', '#4a7a4f', '#c9503c'];
    for (let i = 0; i < (e.n ?? 3); i += 1) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(e.x - 44 + i * 24, e.y - 22, 14, 22);
    }
    ctx.fillStyle = '#f3ead8';
    rr(ctx, e.x + 22, e.y - 16, 18, 16, 3);
    ctx.fill();
  },

  smallWindow(ctx, e) {
    ctx.fillStyle = '#1d2733';
    rr(ctx, e.x - 4, e.y - 4, 72, 72, 8);
    ctx.fill();
    const g = ctx.createLinearGradient(0, e.y, 0, e.y + 64);
    g.addColorStop(0, e.color === '#ffd98a' ? '#54407e' : e.color);
    g.addColorStop(1, '#2b2350');
    ctx.fillStyle = g;
    rr(ctx, e.x, e.y, 64, 64, 6);
    ctx.fill();
    stars(ctx, 10, 17, 56, 40, e.y + 4);
    if (e.moon) {
      ctx.fillStyle = '#f7ecc8';
      circ(ctx, e.x + 44, e.y + 20, 10);
      ctx.fill();
    }
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3;
    line(ctx, e.x + 32, e.y, e.x + 32, e.y + 64);
  },

  crate(ctx, e) {
    const w = 104 * e.s;
    const h = 64 * e.s;
    shadow(ctx, e.x + w / 2, e.y + h + 4, w * 0.5);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x, e.y, w, h);
    ctx.strokeStyle = shade(e.color, 0.7);
    ctx.lineWidth = 3;
    ctx.strokeRect(e.x + 2, e.y + 2, w - 4, h - 4);
    line(ctx, e.x, e.y + h / 3, e.x + w, e.y + h / 3);
    line(ctx, e.x, e.y + (2 * h) / 3, e.x + w, e.y + (2 * h) / 3);
    line(ctx, e.x + 4, e.y + 4, e.x + w - 4, e.y + h - 4);
    ctx.fillStyle = 'rgba(29,39,51,0.8)';
    ctx.font = `700 ${14 * e.s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.text, e.x + w / 2, e.y + h / 2);
  },

  barrel(ctx, e) {
    shadow(ctx, e.x, e.y + 38, 26);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 22, e.y - 34);
    ctx.quadraticCurveTo(e.x - 30, e.y, e.x - 22, e.y + 34);
    ctx.lineTo(e.x + 22, e.y + 34);
    ctx.quadraticCurveTo(e.x + 30, e.y, e.x + 22, e.y - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(e.color, 1.2);
    ell(ctx, e.x, e.y - 34, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3;
    line(ctx, e.x - 27, e.y - 14, e.x + 27, e.y - 14);
    line(ctx, e.x - 27, e.y + 16, e.x + 27, e.y + 16);
  },

  rope(ctx, e) {
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 4;
    for (let i = 0; i < (e.n ?? 3); i += 1) {
      circ(ctx, e.x, e.y, 20 - i * 6);
      ctx.stroke();
    }
    line(ctx, e.x, e.y - 20, e.x, e.y - 44);
  },

  tags(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 2;
    line(ctx, e.x - 50, e.y - 24, e.x + 50, e.y - 24);
    const n = e.n ?? 3;
    for (let i = 0; i < n; i += 1) {
      const x = e.x - 40 + i * (80 / Math.max(1, n - 1 || 1));
      ctx.fillStyle = e.color;
      rr(ctx, x - 9, e.y - 22, 18, 26, 3);
      ctx.fill();
      ctx.fillStyle = '#c9503c';
      circ(ctx, x, e.y - 16, 2.5);
      ctx.fill();
    }
  },

  hat(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y + 4 * s, 22 * s, 5 * s);
    ctx.fill();
    rr(ctx, e.x - 12 * s, e.y - 12 * s, 24 * s, 16 * s, 4);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(e.x - 12 * s, e.y - 2 * s, 24 * s, 4 * s);
  },
});

Object.assign(painters, {
  railing(ctx, e) {
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 5;
    line(ctx, 0, e.y, PANEL_W, e.y);
    ctx.lineWidth = 3;
    line(ctx, 0, e.y + 30, PANEL_W, e.y + 30);
    ctx.lineWidth = 4;
    for (let x = 16; x < PANEL_W; x += 46) line(ctx, x, e.y, x, e.y + 62);
  },

  telescope(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 4;
    line(ctx, e.x, e.y, e.x - 18, e.y + 40);
    line(ctx, e.x, e.y, e.x + 20, e.y + 40);
    line(ctx, e.x, e.y, e.x + 2, e.y + 42);
    ctx.save();
    ctx.translate(e.x, e.y - 4);
    ctx.rotate(-0.5);
    ctx.fillStyle = e.color;
    rr(ctx, -8, -9, 62, 18, 6);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 1.3);
    ctx.fillRect(40, -11, 14, 22);
    ctx.fillStyle = '#9fc8e8';
    circ(ctx, 54, 0, 7);
    ctx.fill();
    ctx.restore();
  },

  shelter(ctx, e) {
    ctx.fillStyle = shade(e.color, 0.8);
    ctx.fillRect(e.x, e.y + 30, 150, 96);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x + 8, e.y + 30, 9, 110);
    ctx.fillRect(e.x + 133, e.y + 30, 9, 110);
    ctx.fillStyle = '#3a2a52';
    ctx.beginPath();
    ctx.moveTo(e.x - 12, e.y + 32);
    ctx.lineTo(e.x + 75, e.y - 8);
    ctx.lineTo(e.x + 162, e.y + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,138,0.16)';
    ctx.fillRect(e.x + 20, e.y + 40, 110, 80);
  },

  signal(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 5;
    line(ctx, e.x, e.y + 96, e.x, e.y - 20);
    ctx.fillStyle = '#1d2733';
    rr(ctx, e.x - 14, e.y - 34, 28, 44, 5);
    ctx.fill();
    glow(ctx, e.x, e.y - 12, 34, e.color);
    ctx.fillStyle = e.color;
    circ(ctx, e.x, e.y - 12, 9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    circ(ctx, e.x, e.y + 2, 5);
    ctx.fill();
  },

  churn(ctx, e) {
    const s = e.s;
    shadow(ctx, e.x, e.y + 30 * s, 18 * s);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 14 * s, e.y + 28 * s);
    ctx.lineTo(e.x - 10 * s, e.y - 8 * s);
    ctx.lineTo(e.x - 6 * s, e.y - 20 * s);
    ctx.lineTo(e.x + 6 * s, e.y - 20 * s);
    ctx.lineTo(e.x + 10 * s, e.y - 8 * s);
    ctx.lineTo(e.x + 14 * s, e.y + 28 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(e.color, 0.82);
    ctx.fillRect(e.x - 8 * s, e.y - 26 * s, 16 * s, 7 * s);
    ctx.strokeStyle = shade(e.color, 0.7);
    ctx.lineWidth = 2.5;
    line(ctx, e.x - 12 * s, e.y + 6 * s, e.x + 12 * s, e.y + 6 * s);
  },

  tree(ctx, e) {
    ctx.fillStyle = '#4a3226';
    ctx.beginPath();
    ctx.moveTo(e.x - 7, e.y + 120);
    ctx.lineTo(e.x - 3, e.y + 30);
    ctx.lineTo(e.x + 3, e.y + 30);
    ctx.lineTo(e.x + 8, e.y + 120);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = e.color;
    circ(ctx, e.x, e.y, 42); ctx.fill();
    circ(ctx, e.x - 32, e.y + 18, 28); ctx.fill();
    circ(ctx, e.x + 32, e.y + 16, 30); ctx.fill();
    circ(ctx, e.x, e.y - 26, 28); ctx.fill();
    ctx.fillStyle = '#e84c4c';
    const rnd = mulberry32(23);
    const spots = [];
    for (let i = 0; i < 12; i += 1) spots.push([(rnd() - 0.5) * 76, (rnd() - 0.5) * 62]);
    for (let i = 0; i < (e.n ?? 5); i += 1) {
      const [dx, dy] = spots[i % spots.length];
      circ(ctx, e.x + dx, e.y + dy, 4.5);
      ctx.fill();
    }
  },

  bicycle(ctx, e) {
    const s = e.s;
    const r = 17 * s;
    shadow(ctx, e.x, e.y + r + 4, 44 * s);
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3.5;
    circ(ctx, e.x - 30 * s, e.y, r); ctx.stroke();
    circ(ctx, e.x + 30 * s, e.y, r); ctx.stroke();
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 4;
    line(ctx, e.x - 30 * s, e.y, e.x - 4 * s, e.y - 20 * s);
    line(ctx, e.x - 4 * s, e.y - 20 * s, e.x + 26 * s, e.y - 22 * s);
    line(ctx, e.x + 26 * s, e.y - 22 * s, e.x + 30 * s, e.y);
    line(ctx, e.x - 4 * s, e.y - 20 * s, e.x + 6 * s, e.y);
    line(ctx, e.x + 6 * s, e.y, e.x - 30 * s, e.y);
    ctx.strokeStyle = '#1d2733';
    line(ctx, e.x + 26 * s, e.y - 22 * s, e.x + 30 * s, e.y - 30 * s);
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(e.x - 12 * s, e.y - 26 * s, 14 * s, 4 * s);
  },

  fence(ctx, e) {
    ctx.fillStyle = e.color;
    for (let x = 4; x < PANEL_W; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, e.y + 44);
      ctx.lineTo(x, e.y + 6);
      ctx.lineTo(x + 6, e.y);
      ctx.lineTo(x + 12, e.y + 6);
      ctx.lineTo(x + 12, e.y + 44);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(0, e.y + 14, PANEL_W, 5);
    ctx.fillRect(0, e.y + 32, PANEL_W, 5);
  },

  boiler(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, 300, 92, 40);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 1.22);
    rr(ctx, e.x + 8, e.y + 10, 284, 22, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.8)';
    ctx.lineWidth = 4;
    for (const x of [70, 140, 210]) line(ctx, e.x + x, e.y + 6, e.x + x, e.y + 86);
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x + 24, e.y + 46, 14);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    circ(ctx, e.x + 24, e.y + 46, 5);
    ctx.fill();
  },

  chimney(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 12, e.y + 66);
    ctx.lineTo(e.x - 8, e.y + 12);
    ctx.lineTo(e.x - 16, e.y);
    ctx.lineTo(e.x + 16, e.y);
    ctx.lineTo(e.x + 8, e.y + 12);
    ctx.lineTo(e.x + 12, e.y + 66);
    ctx.closePath();
    ctx.fill();
  },

  smoke(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.globalAlpha = 0.85;
    circ(ctx, e.x, e.y, 15 * e.s); ctx.fill();
    circ(ctx, e.x + 14 * e.s, e.y + 4 * e.s, 11 * e.s); ctx.fill();
    circ(ctx, e.x - 13 * e.s, e.y + 5 * e.s, 10 * e.s); ctx.fill();
    ctx.globalAlpha = 1;
  },

  numberPlate(ctx, e) {
    ctx.fillStyle = e.color;
    ell(ctx, e.x, e.y, 30, 19);
    ctx.fill();
    ctx.strokeStyle = '#f7e8c3';
    ctx.lineWidth = 2.5;
    ell(ctx, e.x, e.y, 25, 15);
    ctx.stroke();
    ctx.fillStyle = '#f7f2e4';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.text, e.x, e.y + 1);
  },

  cab(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, 160, 178, 8);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 0.7);
    rr(ctx, e.x - 8, e.y - 14, 176, 18, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,179,71,0.14)';
    ctx.fillRect(e.x + 12, e.y + 96, 136, 70);
  },

  gauge(ctx, e) {
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x, e.y, 24);
    ctx.fill();
    ctx.fillStyle = '#f7f2e4';
    circ(ctx, e.x, e.y, 19);
    ctx.fill();
    ctx.strokeStyle = '#c9503c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 15, -0.6, 0.7);
    ctx.stroke();
    const a = -2.2 + ((e.angle ?? 0) / 100) * 2.6;
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 2.5;
    line(ctx, e.x, e.y, e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14);
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x, e.y, 2.5);
    ctx.fill();
  },

  lever(ctx, e) {
    ctx.fillStyle = '#1d2733';
    rr(ctx, e.x - 14, e.y + 18, 28, 12, 4);
    ctx.fill();
    const tilt = (e.angle ?? 0) * 0.55;
    ctx.strokeStyle = '#8a8f9a';
    ctx.lineWidth = 5;
    line(ctx, e.x, e.y + 20, e.x + Math.sin(tilt) * 34, e.y + 20 - Math.cos(tilt) * 34);
    ctx.fillStyle = e.color;
    circ(ctx, e.x + Math.sin(tilt) * 36, e.y + 18 - Math.cos(tilt) * 36, 7);
    ctx.fill();
  },

  wheel(ctx, e) {
    const r = 32 * e.s;
    ctx.fillStyle = '#1d1d26';
    circ(ctx, e.x, e.y, r);
    ctx.fill();
    ctx.fillStyle = e.color;
    circ(ctx, e.x, e.y, r * 0.82);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      line(ctx, e.x, e.y, e.x + Math.cos(a) * r * 0.78, e.y + Math.sin(a) * r * 0.78);
    }
    ctx.fillStyle = '#1d2733';
    circ(ctx, e.x, e.y, 6);
    ctx.fill();
  },

  coalPile(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 42 * s, e.y + 24 * s);
    ctx.quadraticCurveTo(e.x - 10 * s, e.y - 26 * s, e.x + 16 * s, e.y - 8 * s);
    ctx.quadraticCurveTo(e.x + 38 * s, e.y + 2 * s, e.x + 42 * s, e.y + 24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a3a4a';
    circ(ctx, e.x - 8 * s, e.y, 7 * s); ctx.fill();
    circ(ctx, e.x + 14 * s, e.y + 8 * s, 6 * s); ctx.fill();
    circ(ctx, e.x + 2 * s, e.y - 10 * s, 5 * s); ctx.fill();
  },

  desk(ctx, e) {
    shadow(ctx, e.x + 110, e.y + 66, 110);
    ctx.fillStyle = e.color;
    rr(ctx, e.x, e.y, 220, 16, 4);
    ctx.fill();
    ctx.fillStyle = shade(e.color, 0.8);
    ctx.fillRect(e.x + 10, e.y + 16, 52, 46);
    ctx.fillRect(e.x + 158, e.y + 16, 52, 46);
    ctx.fillStyle = '#f2c14e';
    circ(ctx, e.x + 36, e.y + 30, 3); ctx.fill();
    circ(ctx, e.x + 184, e.y + 30, 3); ctx.fill();
  },

  tickets(ctx, e) {
    const n = e.n ?? 3;
    for (let i = 0; i < n; i += 1) {
      ctx.save();
      ctx.translate(e.x + (i - (n - 1) / 2) * 12, e.y);
      ctx.rotate((i - (n - 1) / 2) * 0.16);
      ctx.fillStyle = e.color;
      rr(ctx, -14, -9, 28, 18, 3);
      ctx.fill();
      ctx.strokeStyle = '#c9503c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -5, 20, 10);
      ctx.restore();
    }
  },

  stamp(ctx, e) {
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(e.x - 13, e.y + 6, 26, 7);
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 6, e.y - 12, 12, 18, 4);
    ctx.fill();
    circ(ctx, e.x, e.y - 14, 7);
    ctx.fill();
  },

  parcel(ctx, e) {
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 26, e.y - 16, 52, 34, 3);
    ctx.fill();
    ctx.strokeStyle = shade(e.color, 0.7);
    ctx.lineWidth = 2.5;
    line(ctx, e.x, e.y - 16, e.x, e.y + 18);
    line(ctx, e.x - 26, e.y + 1, e.x + 26, e.y + 1);
    ctx.fillStyle = '#f7f2e4';
    ctx.fillRect(e.x - 16, e.y - 8, 32, 13);
    ctx.fillStyle = '#1d2733';
    ctx.font = '700 9px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(e.text, e.x, e.y + 2);
  },

  coat(ctx, e) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 3;
    line(ctx, e.x, e.y - 44, e.x, e.y - 34);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x - 8, e.y - 34);
    ctx.lineTo(e.x - 24, e.y - 20);
    ctx.lineTo(e.x - 18, e.y + 34);
    ctx.lineTo(e.x + 18, e.y + 34);
    ctx.lineTo(e.x + 24, e.y - 20);
    ctx.lineTo(e.x + 8, e.y - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    circ(ctx, e.x, e.y - 8, 2.5); ctx.fill();
    circ(ctx, e.x, e.y + 6, 2.5); ctx.fill();
    circ(ctx, e.x, e.y + 20, 2.5); ctx.fill();
  },

  stove(ctx, e) {
    shadow(ctx, e.x, e.y + 52, 30);
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 7;
    line(ctx, e.x + 10, e.y - 20, e.x + 10, e.y - 52);
    ctx.fillStyle = e.color;
    rr(ctx, e.x - 26, e.y - 22, 52, 70, 8);
    ctx.fill();
    ctx.fillStyle = '#14141e';
    rr(ctx, e.x - 15, e.y + 2, 30, 32, 5);
    ctx.fill();
    if (e.glow) {
      glow(ctx, e.x, e.y + 18, 30, '#ffb347');
      ctx.fillStyle = '#ffb347';
      ell(ctx, e.x, e.y + 22, 9, 7);
      ctx.fill();
      ctx.fillStyle = '#e86a3a';
      ell(ctx, e.x - 4, e.y + 24, 5, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(e.x - 20, e.y + 48, 8, 8);
    ctx.fillRect(e.x + 12, e.y + 48, 8, 8);
  },

  skyline(ctx, e) {
    ctx.fillStyle = e.color;
    const hs = [70, 110, 56, 92, 130, 64, 100, 76, 118, 60, 88, 104];
    let x = -6;
    hs.forEach((h, i) => {
      const w = 44 + ((i * 13) % 18);
      ctx.fillRect(x, e.y + 110 - h, w, h);
      ctx.fillStyle = 'rgba(255,233,176,0.85)';
      for (let wy = e.y + 110 - h + 10; wy < e.y + 100; wy += 16) {
        for (let wx = x + 7; wx < x + w - 8; wx += 13) {
          if ((wx * 7 + wy * 3) % 5 !== 0) ctx.fillRect(wx, wy, 5, 7);
        }
      }
      ctx.fillStyle = e.color;
      x += w + 4;
    });
  },

  clockTower(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x, e.y + 40, 44, 130);
    ctx.beginPath();
    ctx.moveTo(e.x - 6, e.y + 44);
    ctx.lineTo(e.x + 22, e.y);
    ctx.lineTo(e.x + 50, e.y + 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7f2e4';
    circ(ctx, e.x + 22, e.y + 66, 15);
    ctx.fill();
    const minA = ((e.angle ?? 0) / 60) * Math.PI * 2;
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 2.5;
    line(ctx, e.x + 22, e.y + 66, e.x + 22, e.y + 56);
    line(ctx, e.x + 22, e.y + 66, e.x + 22 + Math.sin(minA) * 11, e.y + 66 - Math.cos(minA) * 11);
  },

  birds(ctx, e) {
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2.5;
    const pos = [[0, 0], [34, -12], [66, 2], [96, -8], [128, 4]];
    for (let i = 0; i < (e.n ?? 3); i += 1) {
      const [dx, dy] = pos[i % pos.length];
      ctx.beginPath();
      ctx.arc(e.x + dx - 7, e.y + dy, 7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(e.x + dx + 7, e.y + dy, 7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  },

  canopy(ctx, e) {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, e.y, PANEL_W, 14);
    ctx.fillStyle = shade(e.color, 0.75);
    for (let x = 0; x < PANEL_W; x += 28) {
      ctx.beginPath();
      ctx.arc(x + 14, e.y + 14, 14, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(30, e.y + 14, 6, 60);
    ctx.fillRect(PANEL_W - 36, e.y + 14, 6, 60);
  },

  flowerStall(ctx, e) {
    shadow(ctx, e.x, e.y + 40, 36);
    ctx.fillStyle = '#5e3d24';
    ctx.fillRect(e.x - 34, e.y + 10, 68, 8);
    ctx.fillRect(e.x - 30, e.y + 18, 6, 22);
    ctx.fillRect(e.x + 24, e.y + 18, 6, 22);
    const rnd = mulberry32(37);
    for (let i = 0; i < (e.n ?? 5); i += 1) {
      const x = e.x - 26 + i * 13;
      ctx.strokeStyle = '#2e7a4f';
      ctx.lineWidth = 2;
      line(ctx, x, e.y + 10, x, e.y - 8);
      ctx.fillStyle = e.color;
      circ(ctx, x, e.y - 12, 6);
      ctx.fill();
      ctx.fillStyle = '#f7e8c3';
      circ(ctx, x, e.y - 12, 2.2);
      ctx.fill();
      void rnd;
    }
  },
});

export function drawElement(ctx, e, scene) {
  const painter = painters[e.kind];
  if (!painter) throw new Error(`no painter for element kind ${e.kind}`);
  painter(ctx, e, scene);
}

export function drawPanel(ctx, scene, elements, view = {}) {
  ctx.save();
  ctx.clearRect(0, 0, PANEL_W, PANEL_H);
  for (const e of elements) drawElement(ctx, e, scene);

  const found = view.found ?? new Set();
  for (const d of scene.differences) {
    if (!found.has(d.id)) continue;
    ctx.strokeStyle = '#37e08b';
    ctx.lineWidth = 4;
    circ(ctx, d.cx, d.cy, d.r * 0.82);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.6;
    circ(ctx, d.cx, d.cy, d.r * 0.82 + 4);
    ctx.stroke();
    ctx.strokeStyle = '#37e08b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(d.cx - 8, d.cy);
    ctx.lineTo(d.cx - 2, d.cy + 7);
    ctx.lineTo(d.cx + 10, d.cy - 8);
    ctx.stroke();
  }

  if (view.hintTarget) {
    const d = view.hintTarget;
    const t = view.hintPulseT ?? 0;
    for (let i = 0; i < 3; i += 1) {
      const phase = ((t * 0.9 + i / 3) % 1);
      ctx.strokeStyle = `rgba(255,209,102,${0.95 - phase * 0.75})`;
      ctx.lineWidth = 4 - phase * 2;
      circ(ctx, d.cx, d.cy, 8 + phase * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    circ(ctx, d.cx, d.cy, 4);
    ctx.fill();
  }

  if (view.mistake && view.mistakeAge < 0.7) {
    const { x, y } = view.mistake;
    const a = 1 - view.mistakeAge / 0.7;
    ctx.strokeStyle = `rgba(255,90,90,${a})`;
    ctx.lineWidth = 5;
    line(ctx, x - 11, y - 11, x + 11, y + 11);
    line(ctx, x + 11, y - 11, x - 11, y + 11);
  }

  if (view.focus) {
    const { x, y } = view.focus;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    circ(ctx, x, y, 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 1.5;
    circ(ctx, x, y, 29);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawThumbnail(ctx, scene, elements, w, h) {
  ctx.save();
  ctx.scale(w / PANEL_W, h / PANEL_H);
  for (const e of elements) drawElement(ctx, e, scene);
  ctx.restore();
}
