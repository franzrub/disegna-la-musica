// render(ctx, width, height, timeline, t): funzione pura di t. Niente orologi, niente casualita'.
import { SCREENS, DEMO } from './score.js';
import { TESTI } from './lingue.js';
import { forza } from './forza.js';
import { BLU, ROSSO, GIALLO, CHIARI } from './colori.js';

const LIGHT = { paper: '#fbf2dc', todo: '#ada28c', ink: '#4a3b2a', grain: 'rgba(150,120,70,0.13)', c: x => x };
// modalita' classe: fondo scuro e linee accese, da vedere bene dall'ultimo banco
const DARK = { paper: '#14203a', todo: '#71809f', ink: '#f4ead2', grain: 'rgba(255,255,255,0.05)', c: x => CHIARI[x] ?? x };
let P = LIGHT; // colori in uso: li sceglie render() a ogni fotogramma
const INK = '#4a3b2a';
// Spessore della linea: sottile quando la musica e' piano, grossa quando e' forte
export const WIDE = 1.45, THIN = 0.7;
const FONT = '"Comic Neue", "Chalkboard SE", "Comic Sans MS", "Marker Felt", system-ui, sans-serif';
const PARTY = [ROSSO, BLU, GIALLO, ROSSO, ROSSO, BLU, GIALLO];
export const HAND = 0.22;
export const PREVIEW = 2.3; // secondi di anticipo del prossimo disegno
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function layout(w, h) {
  const m = Math.min(w, h);
  const bw = w * (w > h ? 0.88 : 0.9), bh = h * 0.66;
  const sx = Math.min(bw / 1600, bh / 800 * 1.15);
  const sy = Math.min(bh / 800, sx * 2.3);
  return { m, sx, sy, ox: (w - 1600 * sx) / 2, oy: h * 0.5 - 400 * sy, lw: m * (w > h ? 0.043 : 0.036) };
}

function measure(pts) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, len, total: len[len.length - 1] };
}
function pointAt(s, k) {
  const d = clamp(k) * s.total;
  let i = 1;
  while (i < s.pts.length - 1 && s.len[i] < d) i++;
  const seg = s.len[i] - s.len[i - 1];
  return lerp(s.pts[i - 1], s.pts[i], seg ? clamp((d - s.len[i - 1]) / seg) : 0);
}

/** Tratti di una forma in pixel. */
export function strokes(form, w, h) {
  const L = layout(w, h);
  const map = p => [L.ox + p[0] * L.sx, L.oy + p[1] * L.sy];
  const list = form === 0 ? [{ path: DEMO.path, t0: 0, t1: 1 }] : SCREENS[form - 1].strokes;
  const wide = (form && SCREENS[form - 1].wide) || WIDE;
  return list.map(note => {
    const pts = note.path.map(map);
    let sun = null;
    if (note.sun) {
      const c = map([note.sun.x, note.sun.y]);
      const r = note.sun.r * Math.min(L.sy, L.sx * 1.45);
      sun = { c, r, ray: r + L.lw * 1.8 };
      // dalla fine della linea sale al bordo basso del sole, poi fa il giro
      for (let i = 0; i <= 48; i++) { const a = Math.PI / 2 - i / 48 * Math.PI * 2; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
    }
    const f = form === 0 ? k => clamp((k - 0.35) / 0.45) : k => forza(note.t0 + (note.t1 - note.t0) * k);
    return { t0: note.t0, t1: note.t1, sun, thick: k => THIN + (wide - THIN) * f(k), ...measure(pts) };
  });
}

/** Frazione colorata di un tratto al secondo u della registrazione. */
export const progress = (stroke, u) => clamp((u - stroke.t0) / (stroke.t1 - stroke.t0));

/** Posizione della punta: segue sempre l'attacco piu' recente e scivola sui salti. */
export function tipAt(list, u) {
  let i = -1;
  while (i + 1 < list.length && list[i + 1].t0 <= u) i++;
  if (i < 0) return pointAt(list[0], 0);
  const cur = list[i];
  let p = pointAt(cur, progress(cur, u));
  const next = list[i + 1];
  if (next) {
    const end = cur.pts[cur.pts.length - 1], start = next.pts[0];
    if (Math.hypot(end[0] - start[0], end[1] - start[1]) > 2) {
      // nelle pause scivola con calma; senza pausa il salto e' rapido, cosi' il dito resta sulla punta
      const lead = Math.min(0.18, Math.max(next.t0 - cur.t1, 0.07));
      p = lerp(p, start, ease((u - (next.t0 - lead)) / lead));
    }
  }
  return p;
}

function trace(ctx, s, k) {
  const d = k * s.total;
  ctx.beginPath();
  ctx.moveTo(s.pts[0][0], s.pts[0][1]);
  for (let i = 1; i < s.pts.length; i++) {
    if (s.len[i] <= d) ctx.lineTo(s.pts[i][0], s.pts[i][1]);
    else { const p = pointAt(s, k); ctx.lineTo(p[0], p[1]); break; }
  }
}
/** Linea fino a k con lo spessore che segue la musica: pezzetti corti con le punte tonde. */
function ribbon(ctx, s, k, color, lw) {
  ctx.strokeStyle = color;
  const end = k * s.total, step = lw * 0.35;
  let i = 1, d = 0, p = s.pts[0];
  while (d < end) {
    while (i < s.pts.length - 1 && s.len[i] <= d) i++;
    // non salta mai un angolo del disegno
    const to = Math.min(end, d + step, s.len[i] > d ? s.len[i] : end), q = pointAt(s, to / s.total);
    ctx.lineWidth = lw * s.thick((d + to) / 2 / s.total);
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    d = to; p = q;
  }
}
function crayon(ctx, s, k, color, lw) {
  if (k <= 0) return;
  if (s.thick) ribbon(ctx, s, k, color, lw);
  trace(ctx, s, k);
  if (!s.thick) { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); }
  // grana del pastello
  ctx.save();
  ctx.strokeStyle = 'rgba(255,250,235,0.28)';
  ctx.lineWidth = lw * 0.09;
  for (const [off, dash] of [[-0.24, [0.5, 0.35]], [0.05, [0.2, 0.55]], [0.27, [0.35, 0.3]]]) {
    ctx.setLineDash(dash.map(v => v * lw));
    ctx.translate(0, off * lw); ctx.stroke(); ctx.translate(0, -off * lw);
  }
  ctx.restore();
}
function glow(ctx, [x, y], r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(246,185,10,0.9)');
  g.addColorStop(1, 'rgba(246,185,10,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function sunExtras(ctx, sun, color, k, lw) {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = P.c(GIALLO);
  ctx.beginPath(); ctx.arc(sun.c[0], sun.c[1], Math.max(0, sun.r - lw * 0.42), 0, 7); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = lw * 0.6;
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 - 1.35;
    if (Math.abs(Math.sin(a) - 1) < 0.15) continue;
    const r0 = sun.r + lw * 0.95, r1 = r0 + (sun.ray - r0) * k;
    ctx.beginPath();
    ctx.moveTo(sun.c[0] + r0 * Math.cos(a), sun.c[1] + r0 * Math.sin(a));
    ctx.lineTo(sun.c[0] + r1 * Math.cos(a), sun.c[1] + r1 * Math.sin(a));
    ctx.stroke();
  }
  ctx.restore();
}

/** Mano che indica: la punta del dito e' in (x, y). */
export function drawHand(ctx, x, y, size, angle = 0.62) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size / 270, size / 270);
  const capsule = (x1, y1, x2, y2, r) => ({ x1, y1, x2, y2, r });
  const parts = [
    capsule(0, 24, 4, 150, 24),     // indice
    capsule(45, 112, 44, 170, 22),  // dita piegate
    capsule(80, 124, 76, 178, 20),
    capsule(108, 140, 100, 185, 17),
    capsule(2, 185, -42, 122, 21),  // pollice
    capsule(20, 165, 74, 170, 45),  // palmo
    capsule(28, 190, 62, 192, 42),
  ];
  const paint = (extra, color) => {
    ctx.strokeStyle = color;
    for (const p of parts) {
      ctx.lineWidth = (p.r + extra) * 2;
      ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.lineTo(p.x2, p.y2); ctx.stroke();
    }
  };
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(70,45,20,0.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8;
  paint(7, INK);
  ctx.shadowColor = 'transparent';
  paint(0, '#ffcf9f');
  // pieghe delle dita e unghia
  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  for (const [a, b, c, d] of [[24, 108, 24, 152], [64, 122, 62, 160], [94, 138, 91, 168]]) {
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-6, 176); ctx.quadraticCurveTo(14, 162, 22, 140); ctx.stroke();
  ctx.fillStyle = '#ffe9d8';
  ctx.beginPath(); ctx.ellipse(0, 22, 11, 15, 0, 0, 7); ctx.fill();
  // polsino
  ctx.fillStyle = P.c(BLU); ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-18, 214); ctx.lineTo(106, 214); ctx.lineTo(112, 268); ctx.lineTo(-24, 268); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function paper(ctx, w, h) {
  ctx.fillStyle = P.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = P.grain;
  const r = Math.max(1, Math.min(w, h) * 0.0018);
  for (let i = 0; i < 500; i++) ctx.fillRect(hash(i) * w, hash(i + 900) * h, r, r);
}

function shape(ctx, w, h, form, u, hand, started) {
  const L = layout(w, h), list = strokes(form, w, h);
  const color = P.c(form === 0 ? DEMO.color : SCREENS[form - 1].color);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of list) ribbon(ctx, s, 1, P.todo, L.lw);
  for (const s of list) {
    const k = progress(s, u);
    crayon(ctx, s, k, color, L.lw);
    if (s.sun) sunExtras(ctx, s.sun, color, clamp((progress(s, u) - 0.75) / 0.25), L.lw);
  }
  if (started) for (const s of list) {
    const k = progress(s, u);
    if (k > 0 && k < 1) glow(ctx, pointAt(s, k), L.lw * 1.15);
  }
  const sc = SCREENS[form - 1];
  if (sc?.clap) battito(ctx, L, sc, list, u, color);
  const tip = tipAt(list, u);
  if (hand && !sc?.clap) drawHand(ctx, tip[0], tip[1], L.m * HAND);
  return { list, color, L };
}

/** Due mani che battono. a = apertura, da 0 (unite) a 1; lampo = scintille, da 1 a 0; s = misura. */
export function mani(ctx, x, y, s, a, color, lampo) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (lampo > 0) {
    ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.globalAlpha = Math.min(1, lampo * 1.6);
    for (let i = 0; i < 7; i++) { const g = -Math.PI * (0.08 + 0.84 * i / 6), r0 = 74 + 14 * (1 - lampo), r1 = r0 + 24; ctx.beginPath(); ctx.moveTo(r0 * Math.cos(g), -8 + r0 * Math.sin(g)); ctx.lineTo(r1 * Math.cos(g), -8 + r1 * Math.sin(g)); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  for (const l of [-1, 1]) {
    ctx.save(); ctx.scale(l, 1); ctx.translate(3 + 26 * a, 20); ctx.rotate(0.12 + 0.34 * a);
    const dita = [[8, -30, 6, -72, 9.5], [21, -30, 24, -76, 9.5], [35, -26, 41, -68, 9], [46, -16, 56, -52, 8]], palmo = [[17, -14, 17, 22, 17], [34, -10, 32, 22, 17]], pollice = [[10, 10, -1, -18, 8]];
    const dip = (e, c) => { ctx.strokeStyle = c; for (const [x1, y1, x2, y2, r] of [...dita, ...palmo, ...pollice]) { ctx.lineWidth = 2 * (r + e); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); } };
    dip(4.5, INK); dip(0, '#ffcf9f');
    ctx.strokeStyle = INK; ctx.lineWidth = 3; for (const [q, w] of [[14.5, -34], [28.5, -32], [40.5, -24]]) { ctx.beginPath(); ctx.moveTo(q, w); ctx.lineTo(q + 1.5, w - 22); ctx.stroke(); }
    ctx.fillStyle = color; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(-2, 40); ctx.lineTo(51, 40); ctx.lineTo(53, 62); ctx.lineTo(-4, 62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
/** Schermo del battito di mani (clap = grandezza): le mani si chiudono a ogni battito, i pallini sotto li contano. */
function battito(ctx, L, sc, list, u, color) {
  let i = -1;
  while (i + 1 < list.length && list[i + 1].t0 <= u) i++;
  const prima = list[i]?.t0, dopo = list[i + 1]?.t0, passo = list[1].t0 - list[0].t0;
  const a = i < 0 ? clamp((dopo - u) / (passo / 2)) : Math.sin(Math.PI * clamp((u - prima) / ((dopo ?? prima + passo) - prima)));
  const s = 330 * sc.clap * Math.min(L.sy, L.sx * 1.5);
  mani(ctx, L.ox + 800 * L.sx, L.oy + 330 * L.sy, s, a, color, i < 0 ? 0 : clamp(1 - (u - prima) / (passo * 0.6)) * (sc.clap > 0.8 ? 1 : 0.45));
}

/** Cartoncino in basso con il prossimo disegno, gia' colorato: da' il tempo di prepararsi. k = comparsa 0..1 */
function upcoming(ctx, w, h, form, k) {
  const list = strokes(form, w, h), L = layout(w, h), color = P.c(SCREENS[form - 1].color), clap = SCREENS[form - 1].clap;
  const box = { h: h * 0.145, w: 0 }, pad = box.h * 0.14;
  const xs = list.flatMap(s => s.pts.map(p => p[0])), ys = list.flatMap(s => s.pts.map(p => p[1]));
  const x0 = Math.min(...xs) - L.lw / 2, x1 = Math.max(...xs) + L.lw / 2, y0 = Math.min(...ys) - L.lw / 2, y1 = Math.max(...ys) + L.lw / 2;
  const scale = Math.min((box.h - 2 * pad) / (y1 - y0), w * 0.34 / (x1 - x0));
  box.w = clap ? box.h * 1.3 : (x1 - x0) * scale + pad * 4;
  const cx = w / 2, cy = h * 0.99 - box.h / 2 + (1 - k) * box.h * 1.2;
  ctx.save();
  ctx.beginPath(); (ctx.roundRect || ctx.rect).call(ctx, cx - box.w / 2, cy - box.h / 2, box.w, box.h, box.h * 0.22);
  ctx.fillStyle = P === DARK ? '#1f2f52' : '#fffaf0'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = L.lw * 0.16; ctx.stroke();
  if (clap) { mani(ctx, cx, cy + box.h * 0.04, box.h * 0.55 * (0.6 + 0.4 * clap), 0.35, color, 0); ctx.restore(); return; }
  ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  ctx.strokeStyle = color; ctx.lineWidth = L.lw;
  for (const s of list) { trace(ctx, s, 1); ctx.stroke(); }
  ctx.restore();
}

function countdown(ctx, w, h, left, color) {
  const m = Math.min(w, h), r = m * 0.028, y = h * 0.09;
  for (let i = 0; i < 3; i++) {
    const on = i < left;
    ctx.beginPath(); ctx.arc(w / 2 + (i - 1) * r * 3.4, y, r, 0, 7);
    ctx.fillStyle = on ? color : P.paper; ctx.fill();
    ctx.strokeStyle = on ? P.ink : P.todo; ctx.lineWidth = r * 0.22; ctx.stroke();
  }
}
// "Tocca a te": manina nell'angolo quando la mano guida non c'e'
function yourTurn(ctx, w, h, t, color) {
  const m = Math.min(w, h), r = m * 0.075, x = r * 1.35, y = r * 1.35;
  const p = 1 + 0.05 * Math.sin(t * 5);
  ctx.beginPath(); ctx.arc(x, y, r * p, 0, 7);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = r * 0.12; ctx.stroke();
  drawHand(ctx, x - r * 0.06, y - r * 0.62, r * 1.35, 0);
}
/** Avvisi durante il brano, disegnati invece che detti: la voce coprirebbe la musica. */
export const AVVISI = { mano: { it: 'Cambia mano!', en: 'Switch hands!' }, due: { it: 'Tutte e due le mani!', en: 'Both hands!' } };
/** Targhetta in alto al centro: due mani e poche parole. k = comparsa 0..1, x = a che punto e' l'avviso 0..1 */
function avviso(ctx, w, h, id, lang, k, x, t) {
  const m = Math.min(w, h), alto = Math.min(m * 0.15, h * 0.15), testo = AVVISI[id][lang], mani = alto * 1.45;
  let size = alto * 0.42;
  ctx.font = `bold ${size}px ${FONT}`;
  const spazio = w * (w > h ? 0.6 : 0.94) - mani - alto * 0.6, largo = ctx.measureText(testo).width;
  if (largo > spazio) size *= spazio / largo;
  ctx.font = `bold ${size}px ${FONT}`;
  const tw = Math.min(largo, spazio), W = mani + tw + alto * 0.6, x0 = (w - W) / 2, cy = h * 0.012 + alto / 2 - (1 - k) * alto * 1.3;
  ctx.save();
  ctx.beginPath(); (ctx.roundRect || ctx.rect).call(ctx, x0, cy - alto / 2, W, alto, alto * 0.3);
  ctx.fillStyle = P === DARK ? '#1f2f52' : '#fffaf0'; ctx.fill();
  ctx.strokeStyle = P.c(ROSSO); ctx.lineWidth = alto * 0.055; ctx.stroke();
  // cambia mano: prima una, poi l'altra; tutte e due: si alzano insieme
  const cambio = ease((x - 0.35) / 0.2);
  for (const lato of [-1, 1]) {
    const viva = id === 'due' ? 1 : lato < 0 ? 1 - cambio : cambio, su = viva * alto * 0.05 * (1 + Math.sin(t * 6));
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.75 * viva;
    ctx.translate(x0 + alto * 0.2 + mani / 2 + lato * mani * 0.24, cy - alto * 0.32 - su); ctx.scale(-lato, 1);
    drawHand(ctx, -alto * 0.12, 0, alto * 0.72, 0);
    ctx.restore();
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = P.ink;
  ctx.fillText(testo, x0 + mani + alto * 0.3, cy + size * 0.04);
  ctx.restore();
}
function note(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s / 100, s / 100);
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(-18, 34, 24, 18, -0.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(3, 32); ctx.lineTo(3, -45); ctx.quadraticCurveTo(12, -20, 34, -8); ctx.stroke();
  ctx.restore();
}
function confetti(ctx, w, h, t, notes) {
  const m = Math.min(w, h);
  for (let i = 0; i < 70; i++) {
    const x = hash(i * 3 + 1) * w + Math.sin(t * 2 + i) * m * 0.02;
    const y = ((hash(i * 3 + 2) * 1.2 + t * (0.12 + hash(i * 3 + 3) * 0.18)) % 1.2 - 0.1) * h;
    const c = P.c(PARTY[i % PARTY.length]);
    ctx.globalAlpha = ease(t / 0.3);
    if (notes && i % 5 === 0) note(ctx, x, y, m * 0.07, c);
    else {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 * (hash(i) - 0.5) + i);
      ctx.fillStyle = c; ctx.fillRect(-m * 0.012, -m * 0.006, m * 0.024, m * 0.012); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
function words(ctx, lines, x, y, size, colors, maxW) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${size}px ${FONT}`;
  const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
  if (widest > maxW) size *= maxW / widest;
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  lines.forEach((l, i) => {
    const yy = y + (i - (lines.length - 1) / 2) * size * 1.2;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.18; ctx.strokeText(l, x, yy);
    ctx.fillStyle = colors[i % colors.length]; ctx.fillText(l, x, yy);
  });
}

function credit(ctx, w, h, T) {
  const m = Math.min(w, h), lines = w > h ? [T.credito.join(' ')] : T.credito;
  words(ctx, lines, w / 2, h * (w > h ? 0.93 : 0.08), m * 0.032, [INK, INK], w * 0.94);
}
function title(ctx, w, h, seg, local, T) {
  const m = Math.min(w, h), lines = w > h ? [T.titolo.join(' ')] : T.titolo;
  const k = ease((local - 0.2) / Math.max(1.4, seg.dur - 1));
  const wave = [];
  const y0 = h * (w > h ? 0.64 : 0.66);
  for (let i = 0; i <= 90; i++) wave.push([w * (0.1 + 0.8 * i / 90), y0 - Math.sin(i / 90 * Math.PI * 6) * m * 0.055]);
  const s = measure(wave), lw = m * 0.04;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  trace(ctx, s, 1); ctx.strokeStyle = P.todo; ctx.lineWidth = lw; ctx.stroke();
  crayon(ctx, s, k, P.c(ROSSO), lw);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w * (0.05 + 0.9 * k), h); ctx.clip();
  words(ctx, lines, w / 2, h * 0.38, m * 0.15, [BLU, ROSSO], w * 0.86);
  ctx.restore();
  if (k < 1) glow(ctx, pointAt(s, k), lw * 1.3);
}

// ---- solo video per YouTube (timeline.film): la pagina non passa mai di qui ----
/** Mani che battono da sole. */
function applauso(ctx, x, y, s, t, color) {
  const k = (t % 0.59) / 0.59;
  mani(ctx, x, y, s, Math.sin(Math.PI * k), color, clamp(1 - k / 0.6));
}
/** Nome del brano nei video: una scritta, oppure {it, en}; senza lingua si vedono tutte e due, una per riga. */
const nomi = (nome, lang) => typeof nome === 'string' ? [nome] : lang ? [nome[lang]] : [nome.it, nome.en];
/** Apertura senza parole (5 s): il nome del brano in alto e un bambino che fa vedere che cosa fare.
 *  Prima, di spalle, segue in aria la linea che si colora; poi si gira e batte le mani insieme ai pallini
 *  oppure, nei brani senza battito di mani (film.gesto), di fronte disegna il gesto piu' facile del brano. */
function apertura(ctx, w, h, local, film) {
  const m = Math.min(w, h);
  const righe = nomi(film.nome);
  words(ctx, righe, w / 2, h * (righe.length > 1 ? 0.13 : 0.15), m * (righe.length > 1 ? 0.125 : 0.22), [BLU], w * 0.9);
  words(ctx, [film.autore], w / 2, h * 0.305, m * 0.085, [ROSSO], w * 0.9);
  ctx.save();
  ctx.translate(w / 2 - 960 * h / 1080, 0); ctx.scale(h / 1080, h / 1080);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (local < GIRO) diSpalle(ctx, local); else if (film.gesto) diFronteGesto(ctx, local, film); else diFronte(ctx, local, film.battiti);
  ctx.restore();
}
/** Secondo in cui il bambino si gira: un taglio secco. */
export const GIRO = 2.75;
const forma = (ctx, colore, disegna) => { ctx.beginPath(); disegna(); ctx.closePath(); ctx.fillStyle = colore; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); };
/** Gomito di un braccio con due pezzi lunghi L, dalla parte di lato (-1 sinistra, 1 destra). */
function gomito(a, b, L, lato) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), su = Math.sqrt(Math.max(0, L * L - d * d / 4)) / d;
  const verso = Math.sign(dx - dy * lato) || 1; // in fuori e in basso
  return [(a[0] + b[0]) / 2 - dy * su * verso, (a[1] + b[1]) / 2 + dx * su * verso];
}
/** Braccio con un solo gomito: contorno marrone e manica. */
function braccio(ctx, ...punti) {
  for (const [colore, spessore] of [[INK, 74], [ROSSO, 60]]) {
    ctx.strokeStyle = colore; ctx.lineWidth = spessore; ctx.beginPath(); ctx.moveTo(...punti[0]);
    for (const p of punti.slice(1)) ctx.lineTo(...p);
    ctx.stroke();
  }
}
/** Disegnato in 1920 x 1080. Il braccio e' sempre lungo uguale: per arrivare lontano il bambino si sposta e si piega. */
function diSpalle(ctx, t) {
  // la linea, larga mezzo schermo, sta lontana: il dito la segue da sotto e non la tocca mai
  const via = measure(Array.from({ length: 101 }, (_, i) => [500 + 920 * i / 100, 485 - 52 * Math.sin(i / 100 * Math.PI * 2)]));
  segue(ctx, via, ease((t - 0.5) / (GIRO - 0.6)), ease(t / 0.5), BLU, false);
}
/** Di fronte: il gesto piu' facile del brano, disegnato in aria a tempo con i quattro tocchi (film.battiti). */
function diFronteGesto(ctx, t, film) {
  const punti = SCREENS.find(s => s.name === film.gesto).strokes.slice(0, film.tratti).flatMap(k => k.path);
  const xs = punti.map(p => p[0]), ys = punti.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const via = measure(punti.map(([x, y]) => [460 + 1080 * (x - x0) / (Math.max(...xs) - x0), 420 + 175 * (y - y0) / (Math.max(...ys) - y0)]));
  segue(ctx, via, clamp((t - film.battiti[0]) / film.dura), 1, SCREENS.find(s => s.name === film.gesto).color, true);
}
/** Il bambino segue la linea: di spalle (la nuca) o di fronte (il viso). su = il braccio si alza, da 0 a 1. */
function segue(ctx, via, k, su, colore, davanti) {
  const punto = pointAt(via, k);
  trace(ctx, via, 1); ctx.strokeStyle = '#ada28c'; ctx.lineWidth = 56; ctx.stroke();
  crayon(ctx, via, k, colore, 56);
  glow(ctx, punto, 62);
  const S = 220, ang = 0.15 + 0.25 * k, c = Math.cos(ang), s = Math.sin(ang), qx = 44 * S / 270, qy = 241 * S / 270;
  const meta = [punto[0] + qx * c - qy * s, punto[1] + 110 + qx * s + qy * c];
  const dx = 60 + 140 * k, X = meta[0] - dx - 142, piega = (dx - 130) / 70 * 0.06;
  const gira = ([x, y]) => [X + (x - X) * Math.cos(piega) - (y - 1150) * Math.sin(piega), 1150 + (x - X) * Math.sin(piega) + (y - 1150) * Math.cos(piega)];
  const spalla = gira([X + 142, 955]);
  const polso = lerp([spalla[0] + 215, spalla[1] + 45], meta, su), a = lerp([0.9, 0], [ang, 0], su)[0];
  ctx.save();
  braccio(ctx, gira([X - 142, 955]), gira([X - 215, 1030]), gira([X - 205, 1160]));
  braccio(ctx, spalla, gomito(spalla, polso, 172, 1), polso);
  drawHand(ctx, polso[0] - (qx * Math.cos(a) - qy * Math.sin(a)), polso[1] - (qx * Math.sin(a) + qy * Math.cos(a)), S, a);
  ctx.translate(X, 1150); ctx.rotate(piega); ctx.translate(-X, -1150);
  forma(ctx, ROSSO, () => { ctx.moveTo(X - 185, 1180); ctx.quadraticCurveTo(X - 185, 918, X - 85, 908); ctx.lineTo(X + 85, 908); ctx.quadraticCurveTo(X + 185, 918, X + 185, 1180); });
  forma(ctx, '#ffcf9f', () => ctx.rect(X - 37, 860, 74, 58));
  if (davanti) { ctx.translate(X, 798); ctx.scale(121 / 116, 121 / 116); ctx.translate(-X, -565); testa(ctx, X); ctx.restore(); return; }
  for (const lato of [-1, 1]) forma(ctx, '#ffcf9f', () => ctx.ellipse(X + lato * 117, 818, 21, 30, 0, 0, 7));
  forma(ctx, '#ffcf9f', () => ctx.arc(X, 798, 121, 0, 7));
  forma(ctx, INK, () => { ctx.arc(X, 798, 122, Math.PI * 0.86, Math.PI * 2.14); ctx.quadraticCurveTo(X + 54, 908, X, 892); ctx.quadraticCurveTo(X - 54, 908, X + 122 * Math.cos(Math.PI * 0.86), 798 + 122 * Math.sin(Math.PI * 0.86)); });
  ctx.restore();
}
/** Di fronte, al centro: batte le mani davanti al petto e i pallini si accendono insieme ai battiti. */
function diFronte(ctx, t, battiti) {
  const passo = battiti[1] - battiti[0];
  let n = -1;
  while (n + 1 < battiti.length && battiti[n + 1] <= t + 1e-6) n++;
  // mani unite (a = 0) nell'istante di ogni battito
  const a = n < 0 ? clamp((battiti[0] - t) / (passo / 2)) : Math.sin(Math.PI * clamp((t - battiti[n]) / passo));
  const X = 960, y = 815, lampo = n >= 0 ? clamp(1 - (t - battiti[n]) / (passo * 0.6)) : 0;
  battiti.forEach((_, i) => {
    ctx.beginPath(); ctx.arc(X + (i - (battiti.length - 1) / 2) * 112, 1030, i === n ? 36 : 29, 0, 7);
    ctx.fillStyle = i <= n ? ROSSO : '#fbf2dc'; ctx.fill();
    ctx.strokeStyle = i <= n ? INK : '#ada28c'; ctx.lineWidth = 7; ctx.stroke();
  });
  ctx.save();
  // un po' piu' grande, con la base ferma
  ctx.translate(X, 1000); ctx.scale(1.08, 1.08); ctx.translate(-X, -1000);
  forma(ctx, ROSSO, () => { ctx.moveTo(X - 158, 952); ctx.quadraticCurveTo(X - 168, 712, X - 70, 702); ctx.lineTo(X + 70, 702); ctx.quadraticCurveTo(X + 168, 712, X + 158, 952); });
  forma(ctx, '#ffcf9f', () => ctx.rect(X - 34, 655, 68, 54));
  testa(ctx, X);
  for (const lato of [-1, 1]) {
    const spalla = [X + lato * 132, 742], polso = [X + lato * (38 + 39 * a), 920];
    braccio(ctx, spalla, gomito(spalla, polso, 116, lato), polso);
  }
  mani(ctx, X, y, 150, a, ROSSO, 0);
  if (lampo > 0) {
    // scintille ai lati delle mani, lontane dal viso
    ctx.strokeStyle = ROSSO; ctx.lineWidth = 15; ctx.globalAlpha = Math.min(1, lampo * 1.6);
    for (const lato of [-1, 1]) for (const g of [-0.45, 0, 0.45]) {
      const r0 = 225 + 20 * (1 - lampo), r1 = r0 + 55, cx = Math.cos(g) * lato, cy = Math.sin(g);
      ctx.beginPath(); ctx.moveTo(X + r0 * cx, y + r0 * cy); ctx.lineTo(X + r1 * cx, y + r1 * cy); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
/** Viso di fronte, con il centro in (X, 565). */
function testa(ctx, X) {
  for (const lato of [-1, 1]) forma(ctx, '#ffcf9f', () => ctx.ellipse(X + lato * 114, 580, 20, 28, 0, 0, 7));
  forma(ctx, '#ffcf9f', () => ctx.arc(X, 565, 116, 0, 7));
  // capelli: calotta con la frangia
  forma(ctx, INK, () => { ctx.arc(X, 565, 117, Math.PI * 0.97, Math.PI * 2.03); ctx.quadraticCurveTo(X + 55, 505, X + 10, 510); ctx.quadraticCurveTo(X - 55, 535, X + 117 * Math.cos(Math.PI * 0.97), 565 + 117 * Math.sin(Math.PI * 0.97)); });
  ctx.fillStyle = INK;
  for (const lato of [-1, 1]) { ctx.beginPath(); ctx.arc(X + lato * 42, 578, 12, 0, 7); ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(X, 594, 46, Math.PI * 0.22, Math.PI * 0.78); ctx.stroke();
}
/** Finale dei brani senza battito di mani: il bambino esulta con le due braccia alzate. */
function evviva(ctx, w, h, t) {
  const X = 960, su = ease(t / 0.5), dondola = Math.sin(t * 6) * 18;
  ctx.save();
  ctx.translate(w / 2 - 960 * h / 1080, 0); ctx.scale(h / 1080, h / 1080);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const lato of [-1, 1]) {
    const spalla = [X + lato * 132, 742], mano = [X + lato * (170 + 110 * su) + dondola, 850 - 330 * su];
    braccio(ctx, spalla, gomito(spalla, mano, 190, lato), mano);
    drawHand(ctx, mano[0] + lato * 22, mano[1] - 135, 170, lato * 0.16);
  }
  forma(ctx, ROSSO, () => { ctx.moveTo(X - 158, 930); ctx.quadraticCurveTo(X - 168, 712, X - 70, 702); ctx.lineTo(X + 70, 702); ctx.quadraticCurveTo(X + 168, 712, X + 158, 930); });
  forma(ctx, '#ffcf9f', () => ctx.rect(X - 34, 655, 68, 54));
  testa(ctx, X);
  ctx.restore();
}
/** Titolo dei video per imparare: come title(), con il nome del brano e l'autore. */
function titoloBrano(ctx, w, h, seg, local, T, film) {
  const m = Math.min(w, h), k = ease((local - 0.2) / Math.max(1.4, seg.dur - 1)), lw = m * 0.04;
  const wave = [];
  for (let i = 0; i <= 90; i++) wave.push([w * (0.1 + 0.8 * i / 90), h * 0.77 - Math.sin(i / 90 * Math.PI * 6) * m * 0.055]);
  const s = measure(wave);
  trace(ctx, s, 1); ctx.strokeStyle = P.todo; ctx.lineWidth = lw; ctx.stroke();
  crayon(ctx, s, k, ROSSO, lw);
  words(ctx, [T.titolo.join(' ')], w / 2, h * 0.13, m * 0.1, [ROSSO], w * 0.86);
  words(ctx, nomi(film.nome, seg.lang), w / 2, h * 0.35, m * 0.25, [BLU], w * 0.9);
  words(ctx, [film.autore], w / 2, h * 0.54, m * 0.095, [INK], w * 0.9);
  if (k < 1) glow(ctx, pointAt(s, k), lw * 1.3);
}
function finale(ctx, w, h, local, film) {
  const m = Math.min(w, h);
  confetti(ctx, w, h, local, true);
  if (film.gesto) evviva(ctx, w, h, local);
  else applauso(ctx, w / 2, h * 0.52, m * 0.36 * (0.6 + 0.4 * ease(local / 0.5)), local, ROSSO);
  words(ctx, [film.credito], w / 2, h * 0.91, m * 0.038, [INK], w * 0.94);
}
/** «Cambia mano!» senza parole: una mano per lato, una freccia passa dalla prima alla seconda. In alto, lontano dal disegno.
 *  id 'due' (tutte e due le mani): le due mani si accendono e salgono insieme, senza freccia. */
function cambioMuto(ctx, w, h, id, k, x, t) {
  const m = Math.min(w, h), S = m * 0.21, y = h * 0.15 - (1 - k) * m * 0.32, cambio = ease((x - 0.35) / 0.2);
  ctx.save();
  for (const lato of [-1, 1]) {
    const px = w / 2 + lato * w * 0.34, viva = id === 'due' ? 1 : lato < 0 ? 1 - cambio : cambio, su = viva * m * (id === 'due' ? 0.016 : 0.008) * (1 + Math.sin(t * 6));
    ctx.save();
    ctx.beginPath(); ctx.arc(px, y, m * 0.128, 0, 7); ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.strokeStyle = viva > 0.5 ? GIALLO : P.todo; ctx.lineWidth = m * (0.006 + 0.01 * viva); ctx.stroke();
    ctx.globalAlpha = 0.25 + 0.75 * viva;
    ctx.translate(px, y - S * 0.48 - su); ctx.scale(-lato, 1);
    drawHand(ctx, -S * 0.17, 0, S, 0);
    ctx.restore();
  }
  // la freccia: da sinistra a destra, passando in cima
  const freccia = measure(Array.from({ length: 41 }, (_, i) => {
    const q = i / 40, a = w * 0.16 + m * 0.16, b = w * 0.84 - m * 0.16;
    return [a + (b - a) * q, h * 0.11 - Math.sin(Math.PI * q) * h * 0.075 - (1 - k) * m * 0.32];
  }));
  const f = ease((x - 0.2) / 0.35);
  if (f > 0 && id !== 'due') {
    const p = pointAt(freccia, f), q = pointAt(freccia, Math.max(0, f - 0.04)), g = Math.atan2(p[1] - q[1], p[0] - q[0]), r = m * 0.05;
    for (const [color, extra] of [[INK, m * 0.012], [ROSSO, 0]]) {
      ctx.strokeStyle = color; ctx.lineWidth = m * 0.022 + extra; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      trace(ctx, freccia, f); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p[0] - r * Math.cos(g - 0.65), p[1] - r * Math.sin(g - 0.65)); ctx.lineTo(p[0], p[1]); ctx.lineTo(p[0] - r * Math.cos(g + 0.65), p[1] - r * Math.sin(g + 0.65)); ctx.stroke();
    }
  }
  ctx.restore();
}

export function segmentAt(timeline, t) {
  const s = timeline.segments;
  let i = 0;
  while (i + 1 < s.length && s[i + 1].start <= t) i++;
  return s[i];
}
/** Secondo della registrazione che si sente al tempo t. */
export const songTime = (seg, t) => seg.from + (t - seg.musicAt) * seg.speed;
/** Nel brano intero lo schermo cambia poco prima del suo primo attacco. */
export const formAt = (seg, u) => seg.form !== 'song' ? seg.form : ([...SCREENS].reverse().find(s => s.show <= u) || SCREENS[0]).id;

/** dark: modalita' classe. */
export function render(ctx, w, h, timeline, t, { dark = false } = {}) {
  P = dark ? DARK : LIGHT;
  t = clamp(t, 0, timeline.duration);
  const seg = segmentAt(timeline, t), local = t - seg.start, m = Math.min(w, h), T = TESTI[timeline.lang ?? 'it'];
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  paper(ctx, w, h);
  const film = timeline.film, muto = film?.tipo === 'muto';
  if (seg.type === 'title') { if (muto) apertura(ctx, w, h, local, film); else if (film) titoloBrano(ctx, w, h, { ...seg, lang: timeline.lang }, local, T, film); else title(ctx, w, h, seg, local, T); }
  else if (muto && seg.type === 'bravi') finale(ctx, w, h, local, film);
  else if (seg.type === 'finger') {
    const size = m * 0.62, k = ease(local / 1.1);
    const x = w / 2 - size * 0.08, y = h * 1.05 + (h * 0.22 - h * 1.05) * k + Math.sin(local * 4) * m * 0.012 * k;
    drawHand(ctx, x, y, size, 0);
    if (k >= 1) {
      glow(ctx, [x, y - m * 0.02], m * 0.07);
      for (let i = 0; i < 8; i++) {
        // solo sopra la punta, per non coprire il dito
        const a = Math.PI * (1.08 + 0.84 * i / 7), r = m * (0.11 + 0.025 * Math.sin(local * 6 + i));
        ctx.fillStyle = P.c(PARTY[i % PARTY.length]);
        ctx.beginPath(); ctx.arc(x + r * Math.cos(a), y - m * 0.02 + r * Math.sin(a), m * 0.014, 0, 7); ctx.fill();
      }
    }
  } else if (seg.type === 'demo') {
    const u = clamp((local - 0.7) / (seg.dur - 1.2));
    shape(ctx, w, h, 0, u, true, u > 0);
  } else if (seg.type === 'party' || seg.type === 'bravi') {
    confetti(ctx, w, h, local, seg.type === 'bravi');
    const pop = 0.6 + 0.4 * ease(local / 0.5);
    words(ctx, [seg.type === 'bravi' ? T.bravi : T.bene], w / 2, h * 0.5, m * 0.2 * pop, [ROSSO], w * 0.86);
    if (seg.type === 'bravi') credit(ctx, w, h, T);
  } else {
    const u = songTime(seg, t);
    const form = formAt(seg, u);
    const { list, color, L } = shape(ctx, w, h, form, u, seg.hand, t >= seg.musicAt);
    const before = t < seg.musicAt;
    if (before) countdown(ctx, w, h, t < seg.countAt ? 3 : 3 - Math.floor((t - seg.countAt) / seg.dotStep), color);
    if (before || u < list[0].t0) {
      // cerchio pulsante dove si parte
      const p = list[0].pts[0], pulse = (t * 1.6) % 1;
      ctx.beginPath(); ctx.arc(p[0], p[1], L.lw * (0.8 + pulse), 0, 7);
      ctx.strokeStyle = color; ctx.globalAlpha = 1 - pulse * 0.7; ctx.lineWidth = L.lw * 0.22; ctx.stroke(); ctx.globalAlpha = 1;
      if (!seg.hand || seg.form === 'song') { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], L.lw * 0.45, 0, 7); ctx.fill(); }
    }
    if (seg.form === 'song') {
      const next = SCREENS[form]; // lo schermo dopo quello corrente
      // se il disegno dopo e' lo stesso (again) non serve annunciarlo
      if (next && !next.again) { const wait = (next.show - u) / seg.speed; if (wait < PREVIEW) upcoming(ctx, w, h, form + 1, ease((PREVIEW - wait) / 0.3)); }
      const av = seg.avvisi?.find(a => t >= a.t && t < a.t + a.dur);
      // in verticale la targhetta prende tutta la larghezza: le note le lasciano il posto
      if (!av || (w > h && !muto)) for (let i = 0; i < 4; i++) {
        const x = i < 2 ? w * (0.06 + i * 0.07) : w * (0.87 + (i - 2) * 0.07);
        note(ctx, x, h * 0.09 + Math.sin(t * 5 + i * 1.7) * m * 0.018, m * 0.085, P.c(PARTY[i]));
      }
      if (av) {
        const k = ease(Math.min(t - av.t, av.t + av.dur - t) / 0.3), x = (t - av.t) / av.dur;
        if (muto) cambioMuto(ctx, w, h, av.id, k, x, t); else avviso(ctx, w, h, av.id, timeline.lang ?? 'it', k, x, t);
      }
    } else if (!seg.hand) yourTurn(ctx, w, h, t, color);
  }
  ctx.restore();
}
