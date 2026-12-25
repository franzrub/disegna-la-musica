// Offenbach, Can can. Pochi gesti da direttore, ampi, uno alla volta. Formato come web/score.js.
// Forma in battiti: 0 introduzione piano, 48 tema A, 88 Can can (4 frasi da 16), 160 sottovoce, 200 Can can (4 frasi), 264 finale.
import { BATTITI as T } from './tempi.js';
const S = (a, b, path, extra) => ({ t0: a, t1: b, path, ...extra });
const fn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const PINK = '#d63a78', BLUE = '#1877c9', GREEN = '#23924a', ORANGE = '#e8780c', PURPLE = '#8a3fb5', RED = '#e2452f';
const X = 800, Y = 400, END = 104.8;

// La culla: il braccio dondola da un lato all'altro, una U ogni 4 battiti
const cradle = (b, n, each, w, h) => fn(n - 1, i => i).map((_, i) => S(T[b + i * each], T[b + (i + 1) * each], fn(40, k => [X + (i + k - n / 2) * w, Y - h / 2 + h * Math.sin(k * Math.PI)])));
// I cerchi: un giro ampio ogni 8 battiti, uno a sinistra e uno a destra, come allo specchio
const circle = (b, x, r, d) => S(T[b], T[b + 8], fn(72, k => [x + d * r * Math.sin(k * 2 * Math.PI), Y - r * Math.cos(k * 2 * Math.PI)]));
// Il calcio: giu', su, giu', su; un movimento per battuta (2 battiti)
const kick = (b, w, h) => [0, 1, 2, 3].map(i => S(T[b + 2 * i], T[b + 2 * i + 2], [[X + (i / 4 - 0.5) * w, Y + (i % 2 ? h : -h) / 2], [X + ((i + 1) / 4 - 0.5) * w, Y + (i % 2 ? -h : h) / 2]]));
// Sali: dal basso verso l'alto, la musica cresce
const rise = (a, b) => [S(a, b, fn(40, k => [150 + 1300 * k, 740 - 680 * k * k]))];
// La chiocciola: dal centro verso fuori, sempre piu' grande
const spiral = (a, b) => fn(3, i => i).map((_, i) => S(T[a + i * (b - a) / 4], T[a + (i + 1) * (b - a) / 4], fn(80, k => { const q = (i + k) / 4, v = q * 6 * Math.PI, r = 30 + 310 * q; return [X + 1.75 * r * Math.sin(v), Y - r * Math.cos(v)]; })));

const EN = { 'La culla': 'The cradle', 'I cerchi': 'The circles', 'Il calcio': 'The kick', 'Sali!': 'Up you go!', 'La chiocciola': 'The snail shell', 'Tre colpi e il sole': 'Three beats and the sun' };
const screen = (name, at, color, strokes, extra = {}) => ({ name, at, color, strokes, ...extra });
const down = (t0, t1, x) => S(t0, t1, [[x, 60], [x, 740]]);
const kicks = (from, w, h) => fn(7, i => i).map((_, i) => screen('Il calcio', from + 8 * i, RED, kick(from + 8 * i, w, h), { again: i > 0 }));
export const SCREENS = [
  ...[0, 16, 32].map((b, i) => screen('La culla', b, BLUE, cradle(b, 4, 4, 310, 260 + 60 * i), { again: i > 0 })),
  ...[48, 64].map((b, i) => screen('I cerchi', b, PURPLE, [circle(b, 420, 300, -1), circle(b + 8, 1180, 300, 1)], { again: i > 0 })),
  screen('Sali!', 80, ORANGE, rise(T[80], T[88])),
  ...kicks(88, 1200, 500),
  screen('La culla', 152, BLUE, cradle(152, 1, 8, 1400, 480)),
  ...[160, 176].map(b => screen('La culla', b, BLUE, cradle(b, 4, 4, 310, 260), { again: true })),
  screen('Sali!', 192, ORANGE, rise(T[192], T[200])),
  ...kicks(200, 1500, 680),
  screen('La chiocciola', 264, GREEN, spiral(264, 296)),
  screen('Sali!', 296, ORANGE, rise(T[296], T[306])), screen('Sali!', 306, ORANGE, rise(T[306], 101.1), { again: true }),
  screen('Tre colpi e il sole', 317, PINK, [down(101.17, 101.6, 130), down(101.66, 102.08, 390), down(102.13, 102.56, 650), S(102.63, END, [[1180, 620], [1180, 510]], { sun: { x: 1180, y: 320, r: 180 } })]),
];
SCREENS.forEach((s, i) => { s.id = i + 1; s.en = EN[s.name]; s.allena = [0, 48, 80, 200, 264, 317].includes(s.at); s.bars = [s.at, s.at]; s.show = i ? s.strokes[0].t0 - 0.12 : 0; s.from = s.strokes[0].t0 - 0.08; });
SCREENS.forEach((s, i) => {
  const next = SCREENS[i + 1];
  if (next) for (const k of s.strokes) k.t1 = Math.max(k.t0 + 0.05, Math.min(k.t1, next.show));
  s.to = next ? next.strokes[0].t0 - 0.03 : END + 1.2;
});
export const SONG = { from: 0, to: 106.4 };
export const DEMO = { color: PINK, path: fn(40, k => [150 + 1300 * k, 600 - 1600 * k * (1 - k)]) };
