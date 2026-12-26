// Le due pagine da stampare. La mappa si disegna dai dati veri del gioco: se le forme cambiano, cambia anche lei.
import { SCREENS } from './score.js';
import { strokes } from './draw.js';
import { PAGINA, NOMI_EN } from './lingue.js';

const SITO = 'https://franzrub.github.io/disegna-la-musica/';
const TESTI = {
  it: {
    scheda: 'La mappa della musica', insegnanti: 'Per insegnanti e genitori', gioco: 'Torna al gioco', stampa: 'Stampa',
    colori: 'A colori', daColorare: 'Da colorare', comandi: 'Scegli come stampare', canzoni: 'Schede delle canzoni',
    sotto: 'Beethoven, Sinfonia n. 5. Parti dal pallino e segui le linee con il dito o con un pastello.',
    credito: 'Musica: Beethoven, Sinfonia n. 5, primo movimento. Skidmore College Orchestra, Musopen, registrazione di pubblico dominio.',
  },
  en: {
    scheda: 'The music map', insegnanti: 'For teachers and parents', gioco: 'Back to the game', stampa: 'Print',
    colori: 'In colour', daColorare: 'To colour in', comandi: 'Choose what to print', canzoni: 'Sheets for each song',
    sotto: 'Beethoven, Symphony No. 5. Start at the dot and follow the lines with a finger or a crayon.',
    credito: 'Music: Beethoven, Symphony No. 5, first movement. Skidmore College Orchestra, Musopen, public domain recording.',
  },
};
// Gli altri brani: un foglio solo, con i disegni da allenare e la strada di tutto il brano (cartella in web/)
const BRANI = {
  grieg: {
    it: { nome: 'Grieg, Il re della montagna', credito: "Musica: Grieg, Nell'antro del re della montagna. Registrazione Musopen, pubblico dominio." },
    en: { nome: 'Grieg, The Mountain King', credito: 'Music: Grieg, In the Hall of the Mountain King. Musopen recording, public domain.' },
  },
  cancan: {
    it: { nome: 'Offenbach, Can can', credito: "Musica: Offenbach, Can can (Orfeo all'inferno). Registrazione Musopen, pubblico dominio." },
    en: { nome: 'Offenbach, Can-can', credito: 'Music: Offenbach, Can-can (Orpheus in the Underworld). Musopen recording, public domain.' },
  },
  toreador: {
    it: { nome: 'Bizet, Toreador', credito: 'Musica: Bizet, Carmen, preludio (Toreador). Registrazione Musopen, pubblico dominio.' },
    en: { nome: 'Bizet, Toreador', credito: 'Music: Bizet, Carmen, prelude (Toreador). Musopen recording, public domain.' },
  },
  mattino: {
    it: { nome: 'Grieg, Il mattino', credito: 'Musica: Grieg, Il mattino (Peer Gynt). Registrazione Musopen, pubblico dominio.' },
    en: { nome: 'Grieg, Morning Mood', credito: 'Music: Grieg, Morning Mood (Peer Gynt). Musopen recording, public domain.' },
  },
  radetzky: {
    it: { nome: 'Strauss, Marcia di Radetzky', credito: "Musica: Strauss, Marcia di Radetzky. The President's Own U.S. Marine Band, pubblico dominio." },
    en: { nome: 'Strauss, Radetzky March', credito: "Music: Strauss, Radetzky March. The President's Own U.S. Marine Band, public domain." },
  },
};
const STRADA = { it: ['La strada della musica', 'Parti dal pallino e segui le linee con il dito o con un pastello.'], en: ['The path of the music', 'Start at the dot and follow the lines with a finger or a crayon.'] };

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const pagina = document.body.dataset.pagina, brano = document.body.dataset.brano;

// Lingua, come in app.js: ?lang= nell'indirizzo, poi l'ultima scelta, poi quella del browser
const saved = () => { try { return localStorage.getItem('lingua'); } catch { return null; } };
let lang = [new URLSearchParams(location.search).get('lang'), saved(), (navigator.language || '').slice(0, 2)].find(l => TESTI[l]) ?? 'en';
let colorare = false;

const nome = i => (lang === 'en' ? SCREENS[i]?.en ?? NOMI_EN[i] : SCREENS[i]?.name) ?? '';

// ---- la mappa: fogli A4 in millimetri, due colonne ----
// Con questa misura di tela layout() non deforma: un'unita' del disegno resta un'unita' in orizzontale e in verticale.
const TELA = [1600 / 0.88, 800 / 0.66];
const n2 = v => v.toFixed(2);
const d = pts => 'M' + pts.map(p => `${n2(p[0])} ${n2(p[1])}`).join('L');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const testo = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Le due mani che battono, con la stessa forma di mani() in draw.js (apertura fissa, da fermo). clap: 0.6 piano, 1 forte (piu' grandi, con le scintille).
const APERTA = 0.35;
const CAPSULE = [[8, -30, 6, -72, 9.5], [21, -30, 24, -76, 9.5], [35, -26, 41, -68, 9], [46, -16, 56, -52, 8], [17, -14, 17, 22, 17], [34, -10, 32, 22, 17], [10, 10, -1, -18, 8]];
const POLSO = [[-2, 40], [51, 40], [53, 62], [-4, 62]];
function mani(screen, x, y, w, h, icona) {
  const forte = screen.clap > 0.8, ang = 0.12 + 0.34 * APERTA, c = Math.cos(ang), s = Math.sin(ang);
  const mano = l => p => [l * (3 + 26 * APERTA + p[0] * c - p[1] * s), 20 + p[0] * s + p[1] * c];
  const scintille = forte ? Array.from({ length: 7 }, (_, i) => { const g = -Math.PI * (0.08 + 0.84 * i / 6); return [78, 102].map(r => [r * Math.cos(g), -8 + r * Math.sin(g)]); }) : [];
  // riquadro di tutto il disegno, contorni compresi
  const punti = [-1, 1].flatMap(l => [...CAPSULE.flatMap(([a, b, e, f, r]) => [[a, b], [e, f]].flatMap(p => { const [u, v] = mano(l)(p); return [[u - r - 4.5, v - r - 4.5], [u + r + 4.5, v + r + 4.5]]; })), ...POLSO.map(mano(l))]).concat(scintille.flat());
  const xs = punti.map(p => p[0]), ys = punti.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
  // le mani piano sono piu' piccole di quelle forte: stessa scala di partenza, poi clap
  const k = Math.min(w / bw, h / bh) * (forte ? 1 : icona ? 0.72 : screen.clap);
  const map = p => [x + w / 2 + (p[0] - x0 - bw / 2) * k, y + h / 2 + (p[1] - y0 - bh / 2) * k];
  const linea = (pts, colore, spessore) => `<path d="${d(pts)}" fill="none" stroke="${colore}" stroke-width="${n2(spessore)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bordo = colorare ? '#000' : '#4a3b2a', pelle = colorare ? '#fff' : '#ffcf9f', sottile = icona ? 0.3 : 0.7;
  let out = scintille.map(p => linea(p.map(map), colorare ? '#000' : screen.color, icona ? 0.6 : 2)).join('');
  for (const l of [-1, 1]) {
    const m = p => map(mano(l)(p));
    for (const [extra, colore] of [[sottile / k, bordo], [0, pelle]]) out += CAPSULE.map(([a, b, e, f, r]) => linea([m([a, b]), m([e, f])], colore, 2 * (r + extra) * k)).join('');
    out += [[14.5, -34], [28.5, -32], [40.5, -24]].map(([q, v]) => linea([m([q, v]), m([q + 1.5, v - 22])], bordo, sottile * 0.8)).join('');
    out += `<path d="${d(POLSO.map(m))}Z" fill="${colorare ? '#fff' : screen.color}" stroke="${bordo}" stroke-width="${sottile * 1.3}" stroke-linejoin="round"/>`;
  }
  return out;
}
/** Schermo del battito: le mani e sotto gli otto pallini che contano i battiti. */
function battito(screen, x, y, w, h) {
  const passo = Math.min(8, w / 8), r = passo * 0.3;
  const pallini = screen.strokes.map((_, i) => `<circle class="battito" cx="${n2(x + w / 2 + (i - (screen.strokes.length - 1) / 2) * passo)}" cy="${n2(y + h - r)}" r="${n2(r)}" fill="${colorare ? '#fff' : screen.color}" stroke="${colorare ? '#000' : screen.color}" stroke-width=".6"/>`);
  return mani(screen, x, y, w, h - 3 * r - 1, false) + pallini.join('');
}

// icona: la forma piccola della strada, solo la linea, senza pallino ne' frecce
function forma(screen, x, y, w, h, icona = false) {
  if (screen.clap) return icona ? mani(screen, x, y, w, h, true) : battito(screen, x, y, w, h);
  const list = strokes(screen.id, ...TELA);
  const raggi = [];
  for (const s of list) if (s.sun) {
    const { c, r, ray } = s.sun;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 - 1.35;
      if (Math.abs(Math.sin(a) - 1) < 0.15) continue; // sotto arriva la linea
      raggi.push([0.7, 1.25].map(k => { const q = r + (ray - r) * k; return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)]; }));
    }
  }
  // la forma, ingrandita quanto basta per riempire il suo riquadro
  const tutti = [...list.flatMap(s => s.pts), ...raggi.flat()];
  const xs = tutti.map(p => p[0]), ys = tutti.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
  const k = Math.min(w / (bw || 1), h / (bh || 1));
  const map = p => [x + (w - bw * k) / 2 + (p[0] - x0) * k, y + (h - bh * k) / 2 + (p[1] - y0) * k];

  // i tratti attaccati formano un pezzo solo, con una freccia alla fine
  const pezzi = [];
  for (const s of list) {
    const pts = s.pts.map(map), ultimo = pezzi[pezzi.length - 1];
    if (ultimo && dist(ultimo[ultimo.length - 1], pts[0]) < 0.6) ultimo.push(...pts);
    else pezzi.push(pts);
  }
  const linee = [...pezzi, ...raggi.map(r => r.map(map))].map(d);
  const traccia = (colore, spessore) => `<g fill="none" stroke="${colore}" stroke-width="${spessore}" stroke-linecap="round" stroke-linejoin="round">${linee.map(l => `<path d="${l}"/>`).join('')}</g>`;
  const segno = colorare ? '#000' : '#4a3b2a';
  let out = colorare ? traccia('#000', 3.8) + traccia('#fff', 2.8) : traccia(screen.color, 2.8);
  if (icona) return colorare ? traccia('#000', 1.7) + traccia('#fff', 0.8) : traccia(screen.color, 1.3);

  // niente freccia sulle lineette corte: coprirebbe la linea, e il verso lo dicono gia' le altre
  const lungo = pts => pts.reduce((t, p, i) => t + (i ? dist(pts[i - 1], p) : 0), 0);
  const conFreccia = pezzi.filter(pts => lungo(pts) > 9);
  for (const pts of conFreccia.length ? conFreccia : pezzi.slice(-1)) {
    // negli altri brani: se la linea torna dov'e' partita il pallino coprirebbe la freccia, che allora sta poco dopo la partenza
    let q = pts.length - 1;
    if (brano && dist(pts[0], pts[q]) < 3) for (let t = 0, m = lungo(pts) * 0.15, j = 1; j < pts.length; j++) { t += dist(pts[j - 1], pts[j]); if (t >= m) { q = j; break; } }
    // un lato dritto ha solo i due estremi: la freccia va a un terzo del primo
    const fine = brano && q === 1 && pts.length > 1 && dist(pts[0], pts[pts.length - 1]) < 3 ? [0, 1].map(j => pts[0][j] + (pts[1][j] - pts[0][j]) * 0.45) : pts[q];
    let i = q - 1;
    while (i > 0 && dist(pts[i], fine) < 2) i--;
    const a = Math.atan2(fine[1] - pts[i][1], fine[0] - pts[i][0]) * 180 / Math.PI;
    out += `<path class="freccia" transform="translate(${n2(fine[0])} ${n2(fine[1])}) rotate(${n2(a)})" d="M2.8 0L-1.8-2.9L-.6 0L-1.8 2.9Z" fill="${segno}" stroke="#fff" stroke-width=".5" stroke-linejoin="round"/>`;
  }
  // il pallino sta un po' prima dell'inizio, per non nascondere la prima nota
  const [p0, p1] = [pezzi[0][0], pezzi[0].find(p => dist(p, pezzi[0][0]) > 0.5) ?? pezzi[0][1]];
  const via = [0, 1].map(j => p0[j] - (p1[j] - p0[j]) / (dist(p0, p1) || 1) * 2.2);
  return out + `<circle class="via" cx="${n2(via[0])}" cy="${n2(via[1])}" r="2.9" fill="${segno}" stroke="#fff" stroke-width=".9"/>`;
}

// il numero nel cerchio, il nome e la forma dentro il loro riquadro
const cella = (s, n, x, y, ch) => `<g class="forma" data-forma="${s.id}">
        <rect x="${x}" y="${n2(y + 0.8)}" width="93.5" height="${n2(ch - 1.6)}" rx="4" fill="none" stroke="${colorare ? '#999' : '#d8c9a3'}" stroke-width=".35"/>
        <circle cx="${x + 6}" cy="${n2(y + 6.6)}" r="3.9" fill="${colorare ? '#000' : '#4a3b2a'}"/>
        <text x="${x + 6}" y="${n2(y + 8)}" text-anchor="middle" font-size="4" font-weight="bold" fill="#fff">${n}</text>
        <text x="${x + 12}" y="${n2(y + 8.3)}" font-size="4.8" font-weight="bold">${testo(nome(s.id - 1))}</text>
        ${forma(s, x + 7, y + (brano ? 15.5 : 13.5), 80, ch - (brano ? 21.8 : 19.8))}
      </g>`;

// ---- il foglio degli altri brani: i disegni da allenare grandi, sotto la strada di tutto il brano ----
function foglioBrano() {
  const T = TESTI[lang], B = BRANI[brano][lang], [strada, sotto] = STRADA[lang];
  const allena = SCREENS.filter(s => s.allena);
  const ch = 60, alto = 38;
  // un numero dispari di disegni: l'ultimo sta in mezzo
  const celle = allena.map((s, i) => cella(s, i + 1, i === allena.length - 1 && i % 2 === 0 ? 58.25 : 10 + (i % 2) * 96.5, alto + Math.floor(i / 2) * ch, ch)).join('');
  // schermi di seguito con lo stesso gesto (e, per le mani, la stessa forza): un'icona sola, con il numero delle volte
  const passi = [];
  for (const s of SCREENS) { const u = passi[passi.length - 1]; if (u && u.s.name === s.name && u.s.clap === s.clap) u.n++; else passi.push({ s, n: 1 }); }
  const righe = passi.length > 7 ? 2 : 1, perRiga = Math.ceil(passi.length / righe), lw = 190 / perRiga;
  const icone = passi.map(({ s, n }, i) => {
    const col = i % perRiga, x = 10 + col * lw, y = 232 + Math.floor(i / perRiga) * 22;
    const freccia = col ? `<path d="M${n2(x - 0.8)} ${y + 5.2}l1.8 2.3l-1.8 2.3" fill="none" stroke="${colorare ? '#999' : '#b5a57c'}" stroke-width=".6"/>` : '';
    const volte = n > 1 ? `<text x="${n2(x + lw / 2)}" y="${y + 19.5}" text-anchor="middle" font-size="3.8" font-weight="bold">×${n}</text>` : '';
    return `<g class="passo" data-nome="${testo(s.name)}" data-volte="${n}"><title>${testo(nome(s.id - 1))}</title>${freccia}${forma(s, x + 3, y + 1.5, lw - 6, 12.5, true)}${volte}</g>`;
  }).join('');
  $('#fogli').innerHTML = `<section class="foglio"><svg viewBox="0 0 210 297" role="img" aria-label="${testo(T.scheda)}, ${testo(B.nome)}" fill="${colorare ? '#000' : '#4a3b2a'}">
      <text x="105" y="17" text-anchor="middle" font-size="10" font-weight="bold">${testo(T.scheda)}</text>
      <text class="brano" x="105" y="26.5" text-anchor="middle" font-size="6.6" font-weight="bold">${testo(B.nome)}</text>
      <text x="105" y="34" text-anchor="middle" font-size="3.9">${testo(sotto)}</text>
      ${celle}
      <text x="10" y="227" font-size="5" font-weight="bold">${testo(strada)}</text>
      ${icone}
      <text x="10" y="283.5" font-size="3">${testo(B.credito)}</text>
      <text x="10" y="288" font-size="3">${SITO}${brano}/</text>
    </svg></section>`;
}

function mappa() {
  const T = TESTI[lang];
  if (brano) return foglioBrano();
  // primo foglio con il titolo: 10 forme; gli altri ne tengono 12
  const fogli = [SCREENS.slice(0, 10)];
  for (let i = 10; i < SCREENS.length; i += 12) fogli.push(SCREENS.slice(i, i + 12));
  $('#fogli').innerHTML = fogli.map((forme, n) => {
    const alto = n ? 11 : 31, righe = n ? 6 : 5, ch = (279 - alto) / righe;
    const celle = forme.map((s, i) => {
      const x = 10 + (i % 2) * 96.5, y = alto + Math.floor(i / 2) * ch;
      return cella(s, s.id, x, y, ch);
    }).join('');
    const titolo = n ? '' : `<text x="105" y="18" text-anchor="middle" font-size="10" font-weight="bold">${testo(T.scheda)}</text>
      <text x="105" y="26" text-anchor="middle" font-size="3.9">${testo(T.sotto)}</text>`;
    return `<section class="foglio"><svg viewBox="0 0 210 297" role="img" aria-label="${testo(T.scheda)}, ${n + 1}/${fogli.length}" fill="${colorare ? '#000' : '#4a3b2a'}">
      ${titolo}${celle}
      <text x="10" y="283.5" font-size="2.9">${testo(T.credito)}</text>
      <text x="10" y="288" font-size="2.9">${SITO}</text>
      <text x="200" y="288" text-anchor="end" font-size="2.9">${n + 1}/${fogli.length}</text>
    </svg></section>`;
  }).join('');
}

// ---- le due pagine ----
function setLang(l) {
  lang = l;
  const T = TESTI[l];
  document.documentElement.lang = l;
  document.title = `${T[pagina]} · ${PAGINA[l].titolo}`;
  for (const e of $$('[data-t]')) e.textContent = T[e.dataset.t] ?? PAGINA[l][e.dataset.t];
  for (const e of $$('[data-a]')) e.setAttribute('aria-label', T[e.dataset.a]);
  for (const b of $$('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === l);
  // il collegamento porta con se' la lingua, anche se non si riesce a ricordarla
  for (const a of $$('[data-vai]')) a.setAttribute('href', `${a.dataset.vai}?lang=${l}`);
  for (const a of $$('article[lang]')) a.hidden = a.lang !== l;
  // nomi dei disegni e dei pulsanti del gioco: sempre quelli veri
  for (const e of $$('[data-forma-nome]')) e.textContent = nome(e.dataset.formaNome - 1);
  for (const e of $$('[data-gioco]')) e.textContent = PAGINA[e.closest('[lang]').lang][e.dataset.gioco];
  if (pagina === 'scheda') mappa();
}

setLang(lang);
for (const b of $$('[data-lang]')) b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  try { localStorage.setItem('lingua', lang); } catch { /* navigazione privata */ }
  const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(null, '', u);
});
for (const b of $$('[data-colorare]')) b.addEventListener('click', () => {
  colorare = b.dataset.colorare === '1';
  for (const o of $$('[data-colorare]')) o.setAttribute('aria-pressed', o === b);
  mappa();
});
// Si stampa con il carattere giusto: lo si aspetta, ma non piu' di 3 secondi.
const carattere = () => Promise.race([Promise.all(['400', '700'].map(p => document.fonts?.load(`${p} 20px "Comic Neue"`))), new Promise(r => setTimeout(r, 3000))]).catch(() => {});
$('#stampa').addEventListener('click', () => carattere().then(() => window.print()));
