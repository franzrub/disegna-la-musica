// Gli schermi come dati: ogni tratto ha inizio e fine in secondi nella registrazione originale
// (vedi tempi.js). Disegno e suono usano gli stessi numeri. Spazio di disegno 1600 x 800.
import { OTTAVI, RELEASES } from './tempi.js';

const curve = (a, c, b) => {
  const p = [];
  for (let i = 0; i <= 20; i++) {
    const k = i / 20, m = 1 - k;
    p.push([m * m * a[0] + 2 * m * k * c[0] + k * k * b[0], m * m * a[1] + 2 * m * k * c[1] + k * k * b[1]]);
  }
  return p;
};
const arch = (x, y, w, h) => Array.from({ length: 21 }, (_, i) => { const k = i / 20; return [x + w * k, y - h * 4 * k * (1 - k)]; });
const wave = (x, y, w, h) => Array.from({ length: 49 }, (_, i) => { const k = i / 48; return [x + w * k, y - h * Math.sin(k * Math.PI * 2)]; });
const line = (x1, y1, x2, y2) => [[x1, y1], [x2, y2]];
const S = (t0, t1, path, extra) => ({ t0, t1, path, ...extra });
// o(battuta, ottavo 0-3): secondo in cui quell'ottavo suona davvero nella registrazione
const o = (b, k = 0) => OTTAVI[(b - 1) * 4 + k];
const bar = n => o(n);

// Schermi 2, 3, 4: gli stessi disegni della prima prova. u = ottavo contato da 40 alla battuta 6.
const at = u => o(6 + Math.floor((u - 40) / 4), (u - 40) % 4);
const U = (u, d, path) => S(at(u), at(u + d), path);
const hops = (s, x, y, d) => [
  ...[0, 1, 2].map(i => U(s + i, 1, arch(x + i * 95, y, 95, 125))),
  U(s + 3, d, [...curve([x + 285, y], [x + 320, y + 45], [x + 390, y + 45]), [x + 650, y + 45]]),
];
const slide = (s, x) => [
  U(s, 1, line(x, 200, x + 130, 200)),
  U(s + 1, 1, line(x + 195, 200, x + 325, 200)),
  U(s + 2, 1, curve([x + 325, 200], [x + 430, 200], [x + 490, 420]).concat(curve([x + 490, 420], [x + 530, 590], [x + 570, 600]))),
  U(s + 3, 3, line(x + 570, 600, x + 710, 600)),
];
// Il castello: tre merli (ta ta ta), poi giu' sul ponte lungo (taaa). u = larghezza di un merlo
const castle = (t, x, y, end, { u = 138, h = 175, drop = 130, to = x + 700 } = {}) => [
  ...[0, 1, 2].map(i => { const a = x + i * u, m = a + u * 0.52; return S(t[i], t[i + 1], [[a, y], [a, y - h], [m, y - h], [m, y], [a + u, y]]); }),
  S(t[3], end, [[x + 3 * u, y], [x + 3 * u, y + drop], [to, y + drop]]),
];
// Tre lineette staccate che salgono (ta ta ta)
const dashes = (t, x, y) => [0, 1, 2].map(i => S(t[i], t[i + 1], line(x + i * 130, y - i * 70, x + i * 130 + 60, y - i * 70)));
// Un "ta ta ta taa": tre archetti (ottavi 2, 3, 4 della battuta) e l'atterraggio sulla battuta dopo.
// dy > 0: la musica scende. until: quando finisce la nota lunga.
const motif = (b, x, y, dy, until, { w = 80, h = 130, land = 110 } = {}) => [
  ...[0, 1, 2].map(i => S(o(b, i + 1), i < 2 ? o(b, i + 2) : o(b + 1), arch(x + i * w, y, w, h))),
  S(o(b + 1), until, [...curve([x + 3 * w, y], [x + 3 * w + 15, y + dy], [x + 3 * w + 50, y + dy]), [x + 3 * w + land, y + dy]]),
];
// Tre entrate di seguito, una per battuta; l'ultima nota si tiene, cosi' c'e' tempo per cambiare schermo
const three = (b, ys, dy) => ys.map((y, i) => motif(b + i, 60 + i * 480, y, dy, i < 2 ? o(b + i + 1, 1) : o(b + 4), { w: 95, land: i < 2 ? 160 : 230 })).flat();
// Collina: parte dal basso, arriva in cima a peak (0-1) e ridiscende, come la melodia
const hill = (from, to, x, y, w, h, peak = 0.5, dy = 0) => S(bar(from), bar(to), Array.from({ length: 49 }, (_, i) => {
  const k = i / 48, q = k < peak ? k / peak : 1 - (k - peak) / (1 - peak);
  return [x + w * k, y + (k > peak ? dy : 0) * (1 - q) - h * (1 - Math.cos(q * Math.PI)) / 2];
}));
// Grande discesa: nota tenuta in alto, scivolo, tre rimbalzi (uno per battuta), risalita
const descent = b => [
  S(o(b), o(b + 1, 1), line(60, 120, 330, 120)),
  S(o(b + 1, 1), o(b + 4), [...curve([330, 120], [560, 120], [610, 330]), ...curve([610, 330], [650, 470], [770, 470])]),
  ...[0, 1, 2].map(i => S(o(b + 4 + i), o(b + 5 + i), arch(770 + i * 200, 470 + i * 60, 200, 200).map(([x, y], k) => [x, y + 60 * k / 20]))),
  S(o(b + 7), o(b + 8), [...curve([1370, 650], [1490, 650], [1530, 200])]),
];

const RED = '#e2452f', BLUE = '#1877c9', GREEN = '#23924a', PURPLE = '#8a3fb5', ORANGE = '#e8780c', PINK = '#d63a78', TEAL = '#0f8b8d';
const quarter = b => [o(b, 1), o(b, 2), o(b, 3), o(b + 1)]; // ta ta ta taa
const A = [...quarter(1), ...quarter(3)], R = quarter(22), C = [...quarter(59), o(61), o(62)];
const V = [...quarter(18), o(20), o(21)], F = [...quarter(119), ...quarter(121)];
// wide: spessore massimo della linea, piu' piccolo dove i tratti sono fitti
// show: da quando lo schermo compare nel brano; from/to: il pezzo di registrazione usato per allenarsi
const screen = (name, bars, color, strokes, extra = {}) => ({ name, bars, color, strokes, ...extra });

export const SCREENS = [
  screen('Il castello', [1, 5], PURPLE, [...castle(A.slice(0, 4), 50, 270, RELEASES.mib), ...castle(A.slice(4, 8), 850, 560, RELEASES.re)], { show: 0, from: 0.45, to: 7.95, wide: 1.1 }),
  screen('Saltelli', [6, 9], PINK, [...hops(41, 40, 660, 12), ...hops(45, 450, 460, 8), ...hops(49, 880, 260, 8)], { show: 7.9, from: o(6), to: o(10) - 0.03 }),
  screen('Ancora saltelli', [10, 13], GREEN, [...hops(57, 40, 450, 12), ...hops(61, 450, 680, 8), ...hops(65, 880, 230, 6)], { show: o(10) - 0.05 }),
  screen('Scivoli', [14, 17], TEAL, [...slide(73, 70), ...slide(81, 840)], { show: o(14) - 0.05 }),
  screen('Le cime', [18, 21], ORANGE, [
    ...[0, 1, 2].map(i => { const x = 60 + i * 110, y = 700 - i * 90; return S(V[i], V[i + 1], [[x, y], [x, y - 90], [x + 110, y - 90]]); }),
    S(V[3], V[4], [[390, 430], [520, 100], [640, 430]]),
    S(V[4], V[5], [[640, 430], [770, 100], [890, 430]]),
    S(V[5], RELEASES.sol, [...curve([890, 430], [920, 660], [1050, 660]), [1300, 660], ...curve([1300, 660], [1500, 660], [1520, 430])]),
  ], { show: V[0] - 0.3 }),
  screen('Di nuovo il castello', [22, 24], PURPLE, castle(R, 60, 400, RELEASES.fa, { u: 190, h: 220, drop: 170, to: 1540 }), { show: RELEASES.sol, wide: 1.3 }),
  screen('Passaparola', [25, 28], BLUE, three(25, [240, 410, 590], 70), { show: RELEASES.fa + 0.03, wide: 1.15 }),
  screen('Ancora passaparola', [29, 32], TEAL, three(29, [240, 410, 590], 70), { show: o(29) - 0.25, wide: 1.15 }),
  screen('Sempre più in alto', [33, 37], GREEN, [
    ...motif(33, 60, 640, 30, o(35), { w: 95, land: 170 }), ...motif(35, 560, 450, 30, o(37), { w: 95, land: 170 }), ...motif(37, 1060, 260, 30, o(38, 1), { w: 95, land: 170 }),
  ], { show: o(33) - 0.25, wide: 1.15 }),
  screen('La scala', [38, 43], PURPLE, [0, 1, 2, 3, 4, 5].flatMap(i => {
    const x = 60 + i * 245, y = 710 - i * 100, b = 38 + i;
    return [S(o(b, 1), o(b + 1), [[x, y], [x + 130, y], [x + 170, y - 100]]), S(o(b + 1), o(b + 1, 1), line(x + 170, y - 100, x + 245, y - 100))];
  }), { show: o(38) + 0.09 }),
  screen('Le cascate', [44, 51], BLUE, [0, 1].flatMap(c => [0, 1, 2, 3].map(i => {
    const x = 60 + c * 780 + i * 175, y = 120 + i * 145, b = 44 + c * 4 + i;
    return S(o(b, 1), o(b + 1, 1), [[x, y], [x + 130, y], [x + 175, y + 145]]);
  })), { show: o(44) + 0.09 }),
  screen('I colpi grandi', [52, 58], ORANGE, [
    ...[0, 1, 2, 3].flatMap(i => motif(52 + i, 40 + i * 275, 230 + i * 115, 60, i < 3 ? o(53 + i, 1) : o(56) + 0.2, { w: 65, land: 62, h: 110 })),
    S(o(58), o(58) + 0.5, line(1400, 110, 1400, 690)),
  ], { show: o(52) + 0.05, wide: 0.92 }),
  screen('Il corno', [59, 62], '#b07a00', [
    ...[0, 1, 2].map(i => S(C[i], C[i + 1], line(70 + i * 180, 200, 180 + i * 180, 200))),
    S(C[3], C[4], line(640, 560, 890, 560)), S(C[4], C[5], line(960, 370, 1210, 370)), S(C[5], RELEASES.corno, line(1280, 650, 1530, 650)),
  ], { show: o(58) + 0.55, from: o(59) - 0.02, to: o(63) - 0.03 }),
  screen('Le onde morbide', [63, 70], TEAL, [hill(63, 67, 60, 610, 740, 400, 0.55), hill(67, 71, 800, 610, 740, 400, 0.55)], { show: o(63) - 0.25, from: o(63) - 0.05, to: o(71) - 0.03 }),
  screen('Altre onde', [71, 78], BLUE, [hill(71, 75, 60, 640, 740, 430, 0.55), hill(75, 79, 800, 640, 740, 250, 0.3)], { show: o(71) - 0.12 }),
  screen('Onde che crescono', [79, 86], GREEN, [hill(79, 83, 60, 690, 660, 260, 0.3), hill(83, 85, 720, 690, 410, 340, 0.5, -90), hill(85, 87, 1130, 600, 410, 340, 0.5, -90)], { show: o(79) - 0.12 }),
  screen('Onde alte', [87, 93], PINK, [hill(87, 89, 60, 700, 400, 260, 0.5, -90), hill(89, 91, 460, 610, 400, 260, 0.5, -90), hill(91, 93, 860, 520, 400, 260, 0.5, -90), S(o(93), o(94), curve([1260, 430], [1420, 430], [1520, 110]))], { show: o(87) - 0.12 }),
  screen('La grande discesa', [94, 101], PURPLE, descent(94), { show: o(94) - 0.12 }),
  screen('Di nuovo giù', [102, 109], ORANGE, descent(102), { show: o(102) - 0.12 }),
  screen('Rimbalzi', [110, 113], RED, three(110, [240, 410, 590], 70), { show: o(110) - 0.02, wide: 1.15 }),
  screen('Ancora rimbalzi', [114, 118], TEAL, [
    ...[0, 1, 2].flatMap(i => motif(114 + i, 50 + i * 360, 250 + i * 160, 70, o(115 + i, 1), { w: 80, land: 110 })),
    ...motif(117, 1130, 560, -230, o(119), { w: 80, land: 150 }),
  ], { show: o(114) - 0.25, wide: 1 }),
  screen('Il gran finale', [119, 124], '#e8780c', [
    ...dashes(F.slice(0, 4), 60, 650), S(F[3], F[4], line(450, 440, 560, 440)),
    ...dashes(F.slice(4, 8), 650, 620),
    S(F[7], RELEASES.fine, [...curve([1040, 480], [1090, 660], [1220, 660]), ...curve([1220, 660], [1360, 660], [1360, 500])], { sun: { x: 1360, y: 330, r: 105 } }),
  ], { show: o(119) - 0.1, from: o(119) - 0.02, to: RELEASES.fine + 0.5 }),
];

// Completa i dati: numeri, tagli ai cambi di schermo, pezzi per l'allenamento
SCREENS.forEach((s, i) => {
  s.id = i + 1;
  const next = SCREENS[i + 1];
  if (next) for (const k of s.strokes) k.t1 = Math.max(k.t0 + 0.05, Math.min(k.t1, next.show));
  s.from ??= s.strokes[0].t0 - 0.08;
  // si ferma appena prima dell'attacco successivo
  s.to ??= next ? next.strokes[0].t0 - 0.03 : s.strokes[s.strokes.length - 1].t1;
});
export const SONG = { from: 0.45, to: RELEASES.fine + 0.5 };
// Linea semplice della spiegazione (senza musica)
export const DEMO = { color: '#d63a78', path: [...curve([150, 520], [420, 90], [700, 420]), ...curve([700, 420], [980, 750], [1450, 280])] };
