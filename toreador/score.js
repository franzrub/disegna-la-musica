// Bizet, Carmen, preludio (Toreador). Pochi gesti da direttore, ampi, uno alla volta. Formato come web/score.js.
// Forma in battiti: 0 e 32 apertura, 64 parte leggera, 100 apertura, 132 attesa, 140 Toreador piano, 188 Toreador forte, 232 apertura, 264 fine.
import { BATTITI as T } from './tempi.js';
const S = (a, b, path, extra) => ({ t0: a, t1: b, path, ...extra });
const fn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const PINK = '#d63a78', BLUE = '#1877c9', ORANGE = '#e8780c', PURPLE = '#8a3fb5', RED = '#e2452f';
const X = 800, Y = 400, END = 124.75;

// L'arcobaleno: due archi larghi da un lato all'altro, uno ogni 4 battiti
const rainbow = b => [0, 1].map(i => S(T[b + 4 * i], T[b + 4 * i + 4], fn(48, k => [X + (i - 1) * 730 + 730 * (1 - Math.cos(k * Math.PI)) / 2, 720 - 640 * Math.sin(k * Math.PI)])));
// Il mantello: la linea va a destra e fa un giro ampio, uno ogni 4 battiti
const cape = b => [0, 1].map(i => S(T[b + 4 * i], T[b + 4 * i + 4], fn(64, k => [X + (i - 1 + k) * 620 + 250 * Math.sin(k * 2 * Math.PI), Y + 210 * Math.cos(k * 2 * Math.PI)])));
// L'aquilone: quattro movimenti come il direttore quando batte in quattro, ma senza linee che si incrociano; uno ogni 2 battiti
const kite = (b, z) => { const p = [[0, -340], [-520, 0], [0, 340], [520, 0], [0, -340]].map(([x, y]) => [X + x * z, Y + y * z]); return [0, 1, 2, 3].map(i => S(T[b + 2 * i], T[b + 2 * i + 2], [p[i], p[i + 1]])); };
const rise = (a, b) => [S(T[a], T[b], fn(40, k => [150 + 1300 * k, 740 - 680 * k * k]))];

const EN = { "L'arcobaleno": 'The rainbow', 'Il mantello': 'The cape', 'Sali!': 'Up you go!', "L'aquilone": 'The kite', 'Olé!': 'Olé!' };
const screen = (name, at, color, strokes, extra = {}) => ({ name, at, color, strokes, ...extra });
const many = (name, from, n, color, f) => Array.from({ length: n }, (_, i) => screen(name, from + 8 * i, color, f(from + 8 * i), { again: i > 0 }));
export const SCREENS = [
  ...many("L'arcobaleno", 0, 8, RED, rainbow),
  ...many('Il mantello', 64, 4, PURPLE, cape), screen('Sali!', 96, ORANGE, rise(96, 100)),
  ...many("L'arcobaleno", 100, 4, RED, rainbow), screen('Sali!', 132, ORANGE, rise(132, 140)),
  ...many("L'aquilone", 140, 6, BLUE, b => kite(b, 0.65)),
  ...many("L'aquilone", 188, 5, BLUE, b => kite(b, 1)).map(s => ({ ...s, again: true })), screen('Sali!', 228, ORANGE, rise(228, 232)),
  ...many("L'arcobaleno", 232, 4, RED, rainbow),
  screen('Olé!', 264, PINK, [S(T[264], T[268], fn(40, k => [130 + 560 * k, 740 - 680 * k * k])), S(T[268], T[269] - 0.05, [[860, 60], [860, 740]]), S(T[269], END, [[1220, 620], [1220, 510]], { sun: { x: 1220, y: 320, r: 180 } })]),
];
SCREENS.forEach((s, i) => { s.id = i + 1; s.en = EN[s.name]; s.allena = [0, 64, 132, 188, 264].includes(s.at); s.bars = [s.at, s.at]; s.show = i ? s.strokes[0].t0 - 0.12 : 0; s.from = s.strokes[0].t0 - 0.08; });
SCREENS.forEach((s, i) => {
  const next = SCREENS[i + 1];
  if (next) for (const k of s.strokes) k.t1 = Math.max(k.t0 + 0.05, Math.min(k.t1, next.show));
  s.to = next ? next.strokes[0].t0 - 0.03 : END + 0.25;
});
export const SONG = { from: 0, to: 125 };
export const DEMO = { color: PINK, path: fn(40, k => [150 + 1300 * k, 600 - 1600 * k * (1 - k)]) };
