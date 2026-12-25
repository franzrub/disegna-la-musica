// Grieg, Il mattino. Pochi gesti da direttore, ampi e lenti, uno alla volta. Formato come web/score.js.
// Forma in battiti (due per battuta): 0, 8, 16 melodia; 24 cresce; 40 il sole sorge (forte); 48 l'orchestra canta; 60 si spegne;
// 66 quattro ondate dell'orchestra; 98 calma; 110 torna la melodia; 126 fine.
import { BATTITI as T } from './tempi.js';
const S = (a, b, path, extra) => ({ t0: a, t1: b, path, ...extra });
const fn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const PINK = '#d63a78', BLUE = '#1877c9', GREEN = '#23924a', ORANGE = '#e8780c', PURPLE = '#8a3fb5', RED = '#e2452f';
const X = 800, Y = 400, END = 173;

// Le onde: il braccio scende e risale come la melodia, un'onda per battuta
const waves = (b, n, h) => Array.from({ length: n }, (_, i) => S(T[b + 2 * i], T[b + 2 * i + 2], fn(40, k => [X + (i + k - n / 2) * 340, Y - h / 2 * Math.cos(k * 2 * Math.PI)])));
// < e > sono segni veri degli spartiti: cresci e cala. Due linee, una ogni meta' del tempo
const less = (a, b, w, h) => { const m = (a + b) / 2, l = X - w / 2, r = X + w / 2; return [S(T[a], T[m], [[r, Y - h / 2], [l, Y]]), S(T[m], T[b], [[l, Y], [r, Y + h / 2]])]; };
const more = (a, b, w, h) => less(a, b, w, h).map(k => ({ ...k, path: k.path.map(([x, y]) => [2 * X - x, y]) }));
// Il sole: la linea sale e disegna il sole
const sun = (t0, t1) => [S(t0, t1, [[X, 750], [X, 640]], { sun: { x: X, y: 360, r: 260 } })];
// Il cuore: dal centro in alto, giu' da un lato e su dall'altro, meta' ogni battuta
const heart = b => [0, 1].map(i => S(T[b + 2 * i], T[b + 2 * i + 2], fn(60, k => { const a = (i + k) * Math.PI; return [X + 33 * 16 * Math.sin(a) ** 3, Y - 50 - 21 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; })));
// Il triangolo: su, giu' (l'orchestra e' forte, 2 battiti per lato), poi la base lenta mentre si spegne; d = -1 punta in basso
const triangle = (b, d) => { const p = [[250, 700], [800, 80], [1350, 700], [250, 700]].map(([x, y]) => [x, d > 0 ? y : 2 * Y - 20 - y]); return [[0, 2], [2, 4], [4, 8]].map(([u, v], i) => S(T[b + u], T[b + v], [p[i], p[i + 1]])); };

const EN = { 'Le onde': 'The waves', 'Cresci': 'Grow', 'Cala': 'Fade', 'Il sole': 'The sun', 'Il cuore': 'The heart', 'Il triangolo': 'The triangle' };
const screen = (name, at, color, strokes, extra = {}) => ({ name, at, color, strokes, ...extra });
export const SCREENS = [
  ...[0, 8, 16].map((b, i) => screen('Le onde', b, BLUE, waves(b, 4, 300 + 50 * i), { again: i > 0 })),
  // < e > seguono il volume misurato: cresce 24-32, cala 32-36, cresce 36-40; cala 60-64, cresce 64-66; cresce 98-104, cala 104-110
  screen('Cresci', 24, GREEN, less(24, 28, 700, 360)), screen('Cresci', 28, GREEN, less(28, 32, 950, 500), { again: true }),
  screen('Cala', 32, PINK, more(32, 36, 950, 500)), screen('Cresci', 36, GREEN, less(36, 40, 1300, 680)),
  screen('Il sole', 40, ORANGE, sun(T[40], T[48])),
  ...[48, 52, 56].map((b, i) => screen('Il cuore', b, RED, heart(b), { again: i > 0 })),
  screen('Cala', 60, PINK, more(60, 64, 1300, 680)), screen('Cresci', 64, GREEN, less(64, 66, 700, 360)),
  ...[66, 74, 82, 90].map((b, i) => screen('Il triangolo', b, PURPLE, triangle(b, i % 2 ? -1 : 1))),
  screen('Cresci', 98, GREEN, less(98, 104, 1200, 620)), screen('Cala', 104, PINK, more(104, 110, 1200, 620)),
  ...[110, 118].map((b, i) => screen('Le onde', b, BLUE, waves(b, 4, 400), { again: i > 0 })),
  screen('Il sole', 126, ORANGE, sun(T[126], T[135])),
];
SCREENS.forEach((s, i) => { s.id = i + 1; s.en = EN[s.name]; s.allena = [16, 36, 40, 48, 60, 66].includes(s.at); s.bars = [s.at, s.at]; s.show = i ? s.strokes[0].t0 - 0.12 : 0; s.from = s.strokes[0].t0 - 0.08; });
SCREENS.forEach((s, i) => {
  const next = SCREENS[i + 1];
  if (next) for (const k of s.strokes) k.t1 = Math.max(k.t0 + 0.05, Math.min(k.t1, next.show));
  s.to = next ? next.strokes[0].t0 - 0.03 : END + 1.5;
});
export const SONG = { from: 0, to: 175 };
export const DEMO = { color: PINK, path: fn(40, k => [150 + 1300 * k, 600 - 1600 * k * (1 - k)]) };
