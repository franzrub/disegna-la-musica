// Grieg, Nell'antro del re della montagna. Pochi gesti da direttore, ampi, uno alla volta.
// Il brano e' un giro (A A B B A A, frasi di 4 battute) suonato tre volte, sempre piu' forte e veloce:
// stessi tre gesti a ogni giro, sempre piu' grandi. Poi il finale. Formato come Beethoven (web/score.js).
import { OTTAVI } from './tempi.js';
const o = (b, k = 0) => OTTAVI[(b - 2) * 8 + k]; // battuta 2-89, ottavo 0-8
const S = (t0, t1, path, extra) => ({ t0, t1, path, ...extra });
const fn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const curve = (a, c, b) => fn(24, k => [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * c[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * c[1] + k * k * b[1]]);
const PINK = '#d63a78', BLUE = '#1877c9', GREEN = '#23924a', ORANGE = '#e8780c', PURPLE = '#8a3fb5';
const X = 800, Y = 400, END = 150.2;

// 1. Su e giu': il braccio sale e scende, una collina per battuta (4 battute)
const hills = (b, w, h) => [0, 1, 2, 3].map(i => S(o(b + i), o(b + i + 1), fn(40, k => [X + (i + k - 2) * w, Y + h / 2 - h * (1 - Math.cos(k * 2 * Math.PI)) / 2])));
// 2. L'otto sdraiato: parte dal centro, un anello per battuta (2 battute); il braccio attraversa il corpo
const eight = (b, w, h) => [0, 1].map(i => S(o(b + i), o(b + i + 1), fn(48, k => { const a = (i + k) * Math.PI; return [X + w * Math.sin(a), Y - h * Math.sin(2 * a)]; })));
// 3. Il serpente: quattro passate larghe da un lato all'altro, una per battuta
const snake = (b, w, h) => {
  const r = h / 6, half = w / 2 - r; // tre curve a destra e a sinistra
  return [0, 1, 2, 3].map(i => {
    const d = i % 2 ? -1 : 1, y = Y - h / 2 + i * 2 * r, a = X - d * half, z = X + d * half;
    const turn = i < 3 ? fn(20, k => [z + d * r * Math.sin(k * Math.PI), y + r * (1 - Math.cos(k * Math.PI))]) : [];
    return S(o(b + i), o(b + i + 1), [[a, y], [z, y], ...turn]);
  });
};
// allena: disegni da scegliere in allenamento (secondo giro: grandezza media); en: nome inglese
const EN = { 'Alza la bacchetta': 'Raise your baton', 'Su e giù': 'Up and down', "L'otto": 'The figure eight', 'Il serpente': 'The snake', 'Giù, giù e su!': 'Down, down, up!', 'Il sole': 'The sun' };
const screen = (name, bars, color, strokes, extra = {}) => ({ name, bars, color, strokes, ...extra });
const round = (b, big, first) => {
  const [hw, hh, ew, eh, sw, sh] = big;
  return [
    ...[0, 4].map(d => screen('Su e giù', [b + d, b + d + 3], BLUE, hills(b + d, hw, hh), { again: d > 0 })),
    ...[8, 10, 12, 14].map(d => screen("L'otto", [b + d, b + d + 1], PINK, eight(b + d, ew, eh), { again: d > 8 })),
    ...[16, 20].map(d => screen('Il serpente', [b + d, b + d + 3], GREEN, snake(b + d, sw, sh), { again: d > 16 })),
  ];
};
// Finale: due colpi in giu', poi il braccio risale
const down = (b, x) => S(o(b), o(b, 4), [[x, 60], [x, 740]]);
const finale = (b, again) => screen('Giù, giù e su!', [b, b + 3], ORANGE, [down(b, 180), down(b + 1, 520), S(o(b + 2), o(b + 4), curve([800, 740], [1300, 740], [1460, 60]))], { again });

const all = [
  screen('Alza la bacchetta', [1, 1], PURPLE, [S(0.75, 3.9, [[X, 740], [X, 60]])], { show: 0, from: 0.3 }),
  ...round(2, [250, 250, 420, 130, 900, 330]),
  ...round(26, [310, 440, 570, 215, 1200, 500]),
  ...round(50, [370, 680, 720, 320, 1500, 660]),
  finale(75), finale(79, true),
  screen('Il sole', [83, 89], ORANGE, [down(83, 180), down(84, 520), S(o(85), o(89), curve([800, 640], [1220, 900], [1220, 520])), S(o(89), END, [[1220, 520], [1220, 470]], { sun: { x: 1220, y: 300, r: 170 } })]),
];
// il terzo giro finisce con lo stop di colpo dell'orchestra
all.find(s => s.bars[0] === 70).strokes[3].t1 = 134.55;
export const SCREENS = all;
SCREENS.forEach((s, i) => { s.id = i + 1; s.en = EN[s.name]; s.allena = [26, 34, 42, 75, 83].includes(s.bars[0]); s.show ??= s.strokes[0].t0 - 0.12; s.from ??= s.strokes[0].t0 - 0.08; });
SCREENS.forEach((s, i) => {
  const next = SCREENS[i + 1];
  if (next) for (const k of s.strokes) k.t1 = Math.max(k.t0 + 0.05, Math.min(k.t1, next.show));
  s.to ??= next ? next.strokes[0].t0 - 0.03 : END + 1.2;
});
export const SONG = { from: 0.3, to: 152 };
export const DEMO = { color: PINK, path: curve([150, 520], [700, 90], [1450, 520]) };
