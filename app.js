// La pagina principale sceglie prima l'attivita' e poi la canzone; le pagine delle canzoni (grieg/ ...) hanno gia' la loro.
// Le scritte comuni stanno in lingue.js; tutto il resto si carica dalla cartella della canzone quando serve.
import { PAGINA } from './lingue.js';

const $ = s => document.querySelector(s);
const canvas = $('#canvas'), ctx = canvas.getContext('2d');
const home = $('#home'), list = $('#canzoni'), stage = $('#stage'), tools = $('#tools'), status = $('#status');
const TRAIL = ['#e2452f', '#1877c9', '#23924a', '#8a3fb5', '#e8780c', '#d63a78'];
const TRAIL_BRIGHT = ['#ff7561', '#5cb8ff', '#55d683', '#cf9bff', '#ffa53d', '#ff86b6']; // le stesse, accese per il fondo scuro
const PAPER = '#fbf2dc', PAPER_DARK = '#14203a';
const TRAIL_LIFE = 1100;
const AudioCtx = window.AudioContext || window.webkitAudioContext;
// Il carattere delle scritte disegnate si chiede subito. Non si aspetta: il disegno si rifa' di continuo, e senza si gioca lo stesso.
document.fonts?.load('bold 20px "Comic Neue"').catch(() => {});

let audio = null, timeline = null;
// slug: la canzone scelta; song: i suoi moduli, quando sono arrivati. Le pagine delle canzoni ne hanno una sola, quella della cartella.
let slug = list ? null : 'qui', song = null;
let mode = 'intro', form = null, speeds = {}; // speeds: solo le velocita' scelte a mano
let wanted = null; // la musica che si sta aspettando: solo lei scrive la percentuale
let classe = false; // modalita' classe: vale solo per questa visita, non si salva
let startAt = 0, paused = false, run = 0, sources = [], raf = 0;
const songs = new Map(), voices = new Map(), buffers = new Map(), trails = new Map(), done = [];

/** Tiene quello che si sta caricando; se fallisce lo si dimentica, cosi' si riprova. */
function cached(map, key, make) {
  if (!map.has(key)) {
    const p = make();
    p.catch(() => { if (map.get(key) === p) map.delete(key); });
    map.set(key, p);
  }
  return map.get(key);
}
const MODULI = ['timeline', 'score', 'marker', 'draw', 'lingue'];
let rotto = false; // un modulo che non si e' importato: il browser non lo riprova, serve ricaricare la pagina
function loadSong(id) {
  return cached(songs, id, async () => {
    const nested = list && id !== 'beethoven';
    const dir = new URL(nested ? `${id}/` : './', import.meta.url).href;
    // prima si scaricano: un file mancato con fetch si puo' richiedere, un import fallito no
    await Promise.all([...MODULI, 'tempi', 'forza', ...(nested || !list ? ['base'] : [])].map(async f => {
      const r = await fetch(`${dir}${f}.js`);
      // le pagine di Beethoven non hanno base.js
      if (!r.ok && f !== 'base') throw new Error(f);
      await r.arrayBuffer();
    }));
    const [tl, score, marker, draw, lingue] = await Promise.all(MODULI.map(f => import(`${dir}${f}.js`))).catch(e => { rotto = true; throw e; });
    return { ...marker, ...tl, dir, SCREENS: score.SCREENS, render: draw.render, T: lingue.PAGINA, NOMI_EN: lingue.NOMI_EN };
  });
}
const durations = s => {
  const url = s.dir + (lang === 'it' ? 'narration.json' : `narration-${lang}.json`);
  return cached(voices, url, () => fetch(url).then(r => { if (!r.ok) throw new Error('voce'); return r.json(); }));
};
/** In allenamento solo i disegni segnati con allena, se ce ne sono; il numero sul pulsante e' il posto in questo elenco. */
const practiceScreens = s => s.SCREENS.some(x => x.allena) ? s.SCREENS.filter(x => x.allena) : s.SCREENS;

// Lingua: ?lang= nell'indirizzo, poi l'ultima scelta, poi quella del browser
const saved = () => { try { return localStorage.getItem('lingua'); } catch { return null; } };
let lang = [new URLSearchParams(location.search).get('lang'), saved(), (navigator.language || '').slice(0, 2)].find(l => PAGINA[l]) ?? 'en';
let T = PAGINA[lang];
function setLang(l) {
  lang = l; T = PAGINA[l];
  document.documentElement.lang = l;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t];
  for (const e of document.querySelectorAll('[data-a]')) e.setAttribute('aria-label', T[e.dataset.a]);
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === l);
  // le altre pagine si aprono nella stessa lingua
  for (const a of document.querySelectorAll('[data-vai]')) a.setAttribute('href', `${a.dataset.vai}?lang=${l}`);
  title(); shapeNames();
}
/** In gioco il titolo e' quello della canzone. */
function title() { document.title = (!stage.hidden && song ? song.T[lang] : T).titolo; }
function shapeNames() {
  for (const b of tools.querySelectorAll('[data-form]')) {
    const sc = song.SCREENS[b.dataset.form - 1];
    b.setAttribute('aria-label', `${T.disegno} ${b.textContent}: ${lang === 'en' ? sc.en ?? song.NOMI_EN[sc.id - 1] : sc.name}`);
  }
}
/** I moduli della canzone sono arrivati: pulsanti dei disegni, velocita' e titolo sono i suoi. */
function useSong(s) {
  if (song === s) return;
  song = s;
  form ??= practiceScreens(s)[0].id;
  $('#forms').replaceChildren(...practiceScreens(s).map((sc, i) => {
    const b = document.createElement('button');
    b.dataset.form = sc.id; b.textContent = i + 1;
    b.style.color = sc.color;
    b.style.setProperty('--forma', sc.color); // in modalita' classe colora il bordo
    return b;
  }));
  shapeNames(); marks(); title();
}

async function download(url, report) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  const total = +r.headers.get('content-length'), reader = r.body.getReader(), parts = [];
  let got = 0;
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    parts.push(value); got += value.length;
    if (total) report(Math.round(got / total * 100));
  }
  return new Blob(parts).arrayBuffer();
}
/** Audio decodificato; per la musica anche il secondo in cui comincia la registrazione. La chiave ha la cartella: i nomi si ripetono. */
function load(s, file) {
  const url = `${s.dir}audio/${file}.m4a`;
  // una sola musica in memoria (decine di MB l'una): le frasi della voce restano tutte
  if (file.startsWith('esposizione')) for (const k of buffers.keys()) if (k !== url && k.includes('/audio/esposizione')) buffers.delete(k);
  return cached(buffers, url, () => download(url, n => { if (url === wanted) status.textContent = `${T.carico} ${n}%`; })
    .then(a => audio.decodeAudioData(a))
    .then(buffer => ({ buffer, zero: file.startsWith('esposizione') ? s.musicZero(buffer.getChannelData(0), buffer.sampleRate) : 0 })));
}
function play(e, { buffer, zero }) {
  const s = audio.createBufferSource(), when = startAt + e.t;
  s.buffer = buffer;
  if (e.kind === 'music') {
    const g = audio.createGain(), { GIU, RAMPA } = song;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(1, when + e.fadeIn);
    for (const [a, b] of e.sotto ?? []) { g.gain.setValueAtTime(1, when + a - RAMPA); g.gain.linearRampToValueAtTime(GIU, when + a); g.gain.setValueAtTime(GIU, when + b); g.gain.linearRampToValueAtTime(1, when + b + RAMPA); }
    g.gain.setValueAtTime(1, when + e.dur - e.fadeOut);
    g.gain.linearRampToValueAtTime(0, when + e.dur);
    s.connect(g); g.connect(audio.destination);
    s.start(when, zero + e.offset, e.dur);
  } else { s.connect(audio.destination); s.start(when); }
  sources.push(s);
}
function stopSound() {
  for (const s of sources) { try { s.stop(); } catch { /* gia' fermo */ } s.disconnect(); }
  sources = [];
}
const now = () => timeline ? Math.max(0, audio.currentTime - startAt) : 0;

async function start() {
  if (rotto) { location.reload(); return; }
  const mine = ++run;
  stopSound();
  timeline = null; wanted = null;
  setPaused(false);
  $('#btn-next').hidden = $('#btn-altra').hidden = true;
  if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPad e iPhone: si sente anche in modalita' silenziosa
  if (!audio) audio = new AudioCtx();
  audio.resume(); // dentro il tocco
  status.textContent = T.momento;
  try {
    const s = await loadSong(slug);
    if (mine !== run) return; // nel frattempo si e' cambiato: non si mescolano due canzoni
    useSong(s);
    const times = await durations(s);
    if (mine !== run) return;
    const tl = s.buildTimeline(mode, times, { form, speed: speeds[mode], lang });
    const music = tl.events.find(e => e.kind === 'music')?.file;
    wanted = music && `${s.dir}audio/${music}.m4a`;
    const bufs = await Promise.all(tl.events.map(e => load(s, e.file)));
    if (mine !== run) return;
    startAt = audio.currentTime + 0.12;
    tl.events.forEach((e, i) => play(e, bufs[i]));
    timeline = tl; wanted = null;
    status.textContent = '';
    if (document.hidden) setPaused(true);
  } catch (err) {
    if (mine === run) status.textContent = T.errore;
    console.error(err);
  }
}

// ---- lo schermo resta acceso finche' si gioca: le linee si seguono in aria, senza toccare ----
let sveglio = false, chiedendo = false, blocco = null;
/** Chiede o lascia il blocco solo quando si cambia idea; il browser lo toglie da se' se la pagina si nasconde. */
function veglia(on) {
  if (on === sveglio) return;
  sveglio = on;
  if (on) chiedi(); else { blocco?.release().catch(() => {}); blocco = null; }
}
async function chiedi() {
  if (chiedendo || !navigator.wakeLock) return; // mai due insieme
  chiedendo = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    if (sveglio) blocco = l; else l.release().catch(() => {}); // nel frattempo non serve piu'
  } catch { /* rifiutato: si gioca lo stesso */ }
  chiedendo = false;
}

function setPaused(p) {
  paused = p;
  $('#btn-pause').setAttribute('aria-label', p ? T.riprendi : T.pausa);
  $('#pause-icon').setAttribute('d', p ? 'M15 10 38 24 15 38z' : 'M17 11v26M31 11v26');
  if (audio) p ? audio.suspend() : audio.resume();
  if (p) veglia(false); // alla ripresa lo richiede frame()
}

// ---- modalita' classe: fondo scuro e schermo intero, per la lavagna ----
const root = document.documentElement;
const inFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
/** Se lo schermo intero non c'e' (iPhone) o viene rifiutato, resta solo il fondo scuro. */
function fullScreen(on) {
  if (inFull() === on) return;
  const f = on ? root.requestFullscreen || root.webkitRequestFullscreen : document.exitFullscreen || document.webkitExitFullscreen;
  try { f?.call(on ? root : document)?.catch(() => {}); } catch { /* rifiutato */ }
}
/** Lo scuro vale solo per il gioco: la home resta chiara. */
function look() {
  const dark = classe && !stage.hidden;
  root.classList.toggle('scuro', dark);
  $('meta[name=theme-color]').content = dark ? PAPER_DARK : PAPER;
  $('#btn-classe').setAttribute('aria-pressed', classe);
}
function setClasse(on) { classe = on; look(); fullScreen(on); }
// se lo schermo intero arriva quando ormai non serve piu' (due tocchi veloci), si esce
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { if (inFull() && (!classe || stage.hidden)) fullScreen(false); });

function resize() {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}

function drawTrails(time) {
  const w = canvas.width, h = canvas.height;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const t of [...done, ...trails.values()]) {
    for (let i = 1; i < t.points.length; i++) {
      const a = t.points[i - 1], b = t.points[i];
      const alpha = 1 - (time - b.at) / TRAIL_LIFE;
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = (classe ? TRAIL_BRIGHT : TRAIL)[t.color];
      ctx.lineWidth = Math.min(w, h) * 0.028 * (0.4 + alpha * 0.6);
      ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
    }
    while (t.points.length && time - t.points[0].at > TRAIL_LIFE) t.points.shift();
  }
  while (done.length && !done[0].points.length) done.shift();
  ctx.globalAlpha = 1;
}

function frame() {
  raf = requestAnimationFrame(frame);
  const finita = !!timeline && now() >= timeline.duration;
  veglia(!paused && !finita);
  resize();
  if (!canvas.width || !canvas.height) return;
  if (timeline) {
    const t = now();
    song.render(ctx, canvas.width, canvas.height, timeline, t, { dark: classe });
    const next = $('#btn-next');
    next.hidden = !(finita && mode !== 'practice');
    next.textContent = mode === 'intro' ? T.allenati : T.ancora;
    $('#btn-altra').hidden = !(finita && mode === 'orchestra');
  } else {
    ctx.fillStyle = classe ? PAPER_DARK : PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  drawTrails(performance.now());
}

/** Si vede una sola schermata: home, canzoni o gioco. */
function screen(el) { for (const m of [home, list, stage]) if (m) m.hidden = m !== el; }
function open(m) {
  mode = m;
  screen(stage);
  tools.hidden = m === 'intro';
  $('#forms').hidden = m !== 'practice';
  marks();
  look(); title();
  stage.focus({ preventScroll: true }); // non un pulsante: lo spazio resta alla pausa
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  start();
}
function stopGame() {
  run++; stopSound(); timeline = null; wanted = null; setPaused(false);
  cancelAnimationFrame(raf); trails.clear(); done.length = 0;
  veglia(false);
}
function goHome() {
  screen(home); title();
  $(`#home [data-mode=${mode}]`).focus();
}
/** La scelta della canzone, per l'attivita' in corso. */
function goList() {
  screen(list); look(); title();
  const b = $(`#home [data-mode=${mode}]`), head = $('.attivita');
  head.dataset.mode = mode;
  head.querySelector('svg').innerHTML = b.querySelector('svg').innerHTML;
  head.querySelector('span').dataset.t = b.querySelector('span').dataset.t;
  head.querySelector('span').textContent = b.querySelector('span').textContent;
  scrollTo(0, 0);
}
function marks() {
  for (const b of tools.querySelectorAll('[data-form]')) {
    b.setAttribute('aria-pressed', +b.dataset.form === form);
    if (+b.dataset.form === form) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const speed = speeds[mode] ?? song?.[mode === 'practice' ? 'PRACTICE_SPEED' : 'ORCHESTRA_SPEED'];
  for (const b of tools.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', +b.dataset.speed === speed);
}
/** Dentro il tocco: chi era in modalita' classe torna a schermo intero. */
const enter = () => { open(mode); if (classe) fullScreen(true); };
/** Canzone nuova: niente resta della vecchia. */
function scegli(b) {
  if (b === slug) return;
  slug = b; song = null; form = null; speeds = {};
  $('#forms').replaceChildren();
}

// ---- tasto Indietro: comanda la cronologia, un passo per schermata (home, canzoni, gioco), stesso indirizzo ----
const passo = v => ({ v, mode, brano: slug });
history.scrollRestoration = 'manual';
history.replaceState(passo('home'), '');
let inViaggio = false; // un secondo tocco sulla freccia, prima che la schermata cambi, uscirebbe dal sito
function indietro() {
  if (inViaggio) return;
  inViaggio = true;
  history.back();
}
/** Mostra la schermata del passo in cui si e' arrivati. */
function mostra(p) {
  inViaggio = false;
  let v = p?.v ?? 'home';
  if (v === 'game') {
    if (audio) { mode = p.mode; scegli(p.brano); enter(); return; }
    // l'audio si sblocca solo con un tocco: si torna al passo prima (le canzoni, o la home della canzone)
    history.back(); return;
  }
  const dalGioco = !stage.hidden;
  if (dalGioco) stopGame(); else if (v === 'list') mode = p.mode;
  if (v === 'list' && list) {
    goList();
    look();
    if (dalGioco) { history.replaceState(passo('list'), ''); $(`[data-brano=${slug}]`).focus(); } // dopo Allenati l'attivita' e' cambiata
    else list.querySelector('h2').focus();
  } else { goHome(); look(); }
  fullScreen(false);
}
addEventListener('popstate', e => mostra(e.state));
// pagina ripresa dalla memoria del browser (dopo "Un'altra canzone"): si rimette la schermata del suo passo
addEventListener('pageshow', e => { if (e.persisted) mostra(history.state); });

setLang(lang);
if (!AudioCtx) { $('.choices').hidden = true; $('#senza-audio').hidden = false; }
for (const b of home.querySelectorAll('[data-lang]')) b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  try { localStorage.setItem('lingua', lang); } catch { /* navigazione privata */ }
  const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(history.state, '', u);
});
for (const b of home.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  mode = b.dataset.mode;
  if (!list) { enter(); history.pushState(passo('game'), ''); return; }
  goList();
  list.querySelector('h2').focus();
  history.pushState(passo('list'), '');
});
for (const b of document.querySelectorAll('[data-brano]')) b.addEventListener('click', () => {
  scegli(b.dataset.brano);
  enter();
  history.pushState(passo('game'), '');
});
$('#btn-indietro')?.addEventListener('click', indietro);
tools.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.form) form = +b.dataset.form; else speeds[mode] = +b.dataset.speed;
  marks(); start();
});
$('#btn-home').addEventListener('click', indietro);
$('#btn-restart').addEventListener('click', start);
$('#btn-pause').addEventListener('click', () => setPaused(!paused));
$('#btn-classe').addEventListener('click', () => setClasse(!classe));
$('#btn-next').addEventListener('click', () => {
  open(mode === 'intro' ? 'practice' : mode);
  history.replaceState(passo('game'), ''); // stesso passo: Indietro non si allunga
});
$('#btn-altra').addEventListener('click', () => { if (list) indietro(); else location.replace(`../?lang=${lang}`); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !stage.hidden) setPaused(true); });
// la canzone di una pagina e' gia' scelta: si prepara subito
if (!list) loadSong(slug).then(s => { useSong(s); return durations(s); }).catch(() => {});

// Tastiera (tastiere delle lavagne e dei computer): spazio = pausa, R = ricomincia, F = modalita' classe
document.addEventListener('keydown', e => {
  if (stage.hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  // con un pulsante a fuoco lo spazio lo preme gia' il browser: non si fa due volte
  if (key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); setPaused(!paused); }
  else if (key === 'r') start();
  else if (key === 'f') setClasse(!classe);
});
// dopo un tocco o un clic il pulsante non tiene il fuoco, cosi' lo spazio resta alla pausa
stage.addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });

// Scia del dito o del mouse: nessun giudizio, solo colore
let colorIndex = 0;
const point = e => {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, at: performance.now() };
};
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  trails.set(e.pointerId, { color: colorIndex++ % TRAIL.length, points: [point(e)] });
});
canvas.addEventListener('pointermove', e => trails.get(e.pointerId)?.points.push(point(e)));
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => {
  const t = trails.get(e.pointerId);
  if (t) { done.push(t); trails.delete(e.pointerId); }
});
