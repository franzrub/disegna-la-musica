// Strauss padre, Marcia di Radetzky. Si battono le mani sul tema e si disegna nel resto. Formato come web/score.js.
// Forma in battiti: 0 apertura; 8 tema piano, 24 forte; 40 seconda parte; 72 tema piano, 88 forte; 104 si spegne; 112 trio (144 e 176 forte);
// 208 apertura; 216 tema piano, 232 forte, fine.
import { BLU, ROSSO } from './colori.js';
/** Colore di ogni gesto, nel gioco, nelle schede, nei video e nelle copertine. «Batti le mani»: blu piano, rosso forte. */
export const COLORI = { 'Il fulmine': BLU, 'La scala': ROSSO, 'La piuma': BLU, 'Il fiore': ROSSO, 'La stella': BLU };
import { BATTITI as T } from './tempi.js';
const S = (a, b, path, extra) => ({ t0: a, t1: b, path, ...extra });
const fn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const X = 800, Y = 400, END = 147.6, at = b => T[b] ?? END;
const linee = (p, b, passi) => p.slice(1).map((q, i) => S(at(b + passi[i]), at(b + passi[i + 1]), [p[i], q]));

// Batti le mani: un pallino per battito (le mani le disegna draw.js, grandi quanto clap)
const claps = b => fn(7, k => k).map((k, i) => S(at(b + i), at(b + i) + 0.2, fn(12, q => [X + (i - 3.5) * 170 + 13 * Math.cos(q * 2 * Math.PI), 735 + 13 * Math.sin(q * 2 * Math.PI)])));
// Il fulmine: tre linee decise
const bolt = b => linee([[1130, 20], [470, 400], [1130, 400], [470, 780]], b, [0, 3, 5, 8]);
// La scala: un gradino ogni 2 battiti, su e avanti; d = -1 scende
const stairs = (b, d) => { const p = [[160, 760]]; for (let i = 0; i < 4; i++) p.push([160 + 320 * i, 580 - 180 * i], [480 + 320 * i, 580 - 180 * i]); return linee(p.map(([x, y]) => [x, d > 0 ? y : 2 * Y - y]), b, [0, 1, 2, 3, 4, 5, 6, 7, 8]); };
// Il fiore: quattro petali che partono dal centro, uno ogni 2 battiti
const flower = b => [0, 1, 2, 3].map(i => S(at(b + 2 * i), at(b + 2 * i + 2), fn(48, k => { const g = (i - 1.5 + k) * Math.PI / 2, r = Math.sin(k * Math.PI); return [X + 470 * r * Math.sin(g), Y - 400 * r * Math.cos(g)]; })));
// La stella: quattro punte, una linea per battito
const star = b => linee(fn(8, k => { const i = k * 8, g = k * 2 * Math.PI, r = i % 2 ? 0.36 : 1; return [X + 520 * r * Math.sin(g), Y - 385 * r * Math.cos(g)]; }), b, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
// La piuma: scende dondolando mentre la nota si spegne
const feather = b => [S(at(b), at(b + 8), fn(90, k => [X + 430 * (1 - 0.35 * k) * Math.sin(k * 3 * Math.PI), 40 + 720 * k]))];

const EN = { 'Il fulmine': 'The lightning', 'Batti le mani': 'Clap your hands', 'La scala': 'The stairs', 'La piuma': 'The feather', 'Il fiore': 'The flower', 'La stella': 'The star' };
const screen = (name, at, color, strokes, extra = {}) => ({ name, at, color, strokes, ...extra });
const PIANO = 0.6, FORTE = 1;
const clap = (from, n, size) => Array.from({ length: n }, (_, i) => screen('Batti le mani', from + 8 * i, size === FORTE ? ROSSO : BLU, claps(from + 8 * i), { clap: size, again: i > 0 }));
const many = (name, from, n, f) => Array.from({ length: n }, (_, i) => screen(name, from + 8 * i, COLORI[name], f(from + 8 * i, i % 2 ? -1 : 1), { again: i > 0 }));
export const SCREENS = [
  ...many('Il fulmine', 0, 1, bolt),
  ...clap(8, 2, PIANO), ...clap(24, 2, FORTE),
  ...many('La scala', 40, 4, stairs).map(s => ({ ...s, again: false })),
  ...clap(72, 2, PIANO), ...clap(88, 2, FORTE),
  ...many('La piuma', 104, 1, feather),
  ...many('Il fiore', 112, 4, flower), ...many('La stella', 144, 2, star),
  ...many('Il fiore', 160, 2, flower), ...many('La stella', 176, 2, star),
  ...many('Il fiore', 192, 2, flower),
  ...many('Il fulmine', 208, 1, bolt),
  ...clap(216, 2, PIANO), ...clap(232, 2, FORTE),
];
SCREENS.forEach((s, i) => { s.id = i + 1; s.en = EN[s.name]; s.allena = [0, 24, 40, 104, 112, 144].includes(s.at); s.bars = [s.at, s.at]; s.show = i ? s.strokes[0].t0 - 0.12 : 0; s.from = s.strokes[0].t0 - 0.08; });
SCREENS.forEach((s, i) => {
  const next = SCREENS[i + 1];
  if (next) for (const k of s.strokes) k.t1 = Math.max(k.t0 + 0.05, Math.min(k.t1, next.show));
  s.to = next ? next.strokes[0].t0 - 0.03 : END + 1;
});
export const SONG = { from: 1.1, to: 149 };
export const DEMO = { color: BLU, path: fn(40, k => [150 + 1300 * k, 600 - 1600 * k * (1 - k)]) };
