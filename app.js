import { buildTimeline, PRACTICE_SPEED, ORCHESTRA_SPEED } from './timeline.js';
import { SCREENS } from './score.js';
import { musicZero, musicFile, GIU, RAMPA } from './marker.js';
import { render } from './draw.js';
import { PAGINA, NOMI_EN } from './lingue.js';

const $ = s => document.querySelector(s);
const canvas = $('#canvas'), ctx = canvas.getContext('2d');
const home = $('#home'), stage = $('#stage'), tools = $('#tools'), status = $('#status');
const TRAIL = ['#e2452f', '#1877c9', '#23924a', '#8a3fb5', '#e8780c', '#d63a78'];
const TRAIL_BRIGHT = ['#ff7561', '#5cb8ff', '#55d683', '#cf9bff', '#ffa53d', '#ff86b6']; // le stesse, accese per il fondo scuro
const PAPER = '#fbf2dc', PAPER_DARK = '#14203a';
const TRAIL_LIFE = 1100;
const AudioCtx = window.AudioContext || window.webkitAudioContext;

let audio = null, timeline = null;
// in allenamento solo i disegni segnati con allena, se ce ne sono; il numero sul pulsante e' il posto in questo elenco
const scelte = SCREENS.some(s => s.allena) ? SCREENS.filter(s => s.allena) : SCREENS;
let mode = 'intro', form = scelte[0].id;
const speeds = { practice: PRACTICE_SPEED, orchestra: ORCHESTRA_SPEED };
let wanted = null; // la musica che si sta aspettando: solo lei scrive la percentuale
let classe = false; // modalita' classe: vale solo per questa visita, non si salva
let startAt = 0, paused = false, run = 0, sources = [], raf = 0;
const buffers = new Map(), trails = new Map(), done = [];

// Lingua: ?lang= nell'indirizzo, poi l'ultima scelta, poi quella del browser
const saved = () => { try { return localStorage.getItem('lingua'); } catch { return null; } };
let lang = [new URLSearchParams(location.search).get('lang'), saved(), (navigator.language || '').slice(0, 2)].find(l => PAGINA[l]) ?? 'en';
let T = PAGINA[lang], getDurations;
function setLang(l) {
  lang = l; T = PAGINA[l];
  document.documentElement.lang = l; document.title = T.titolo;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t];
  for (const e of document.querySelectorAll('[data-a]')) e.setAttribute('aria-label', T[e.dataset.a]);
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === l);
  for (const b of document.querySelectorAll('[data-form]')) {
    const sc = SCREENS[b.dataset.form - 1];
    b.setAttribute('aria-label', `${T.disegno} ${b.textContent}: ${l === 'en' ? sc.en ?? NOMI_EN[sc.id - 1] : sc.name}`);
  }
  // l'altro brano e le altre due pagine si aprono nella stessa lingua
  for (const a of document.querySelectorAll('.brani a')) a.setAttribute('href', `${a.getAttribute('href').split('?')[0]}?lang=${l}`);
  for (const a of document.querySelectorAll('.pagine a')) a.setAttribute('href', `${a.dataset.t}.html?lang=${l}`);
  getDurations = fetch(l === 'it' ? 'narration.json' : `narration-${l}.json`).then(r => { if (!r.ok) throw new Error('voce'); return r.json(); });
  getDurations.catch(() => {});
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
/** Audio decodificato; per la musica anche il secondo in cui comincia la registrazione. */
function load(file) {
  if (!buffers.has(file)) {
    const music = file.startsWith('esposizione');
    const p = download(`audio/${file}.m4a`, n => { if (file === wanted) status.textContent = `${T.carico} ${n}%`; })
      .then(a => audio.decodeAudioData(a))
      .then(buffer => ({ buffer, zero: music ? musicZero(buffer.getChannelData(0), buffer.sampleRate) : 0 }));
    p.catch(() => buffers.delete(file));
    buffers.set(file, p);
  }
  return buffers.get(file);
}
function play(e, { buffer, zero }) {
  const s = audio.createBufferSource(), when = startAt + e.t;
  s.buffer = buffer;
  if (e.kind === 'music') {
    const g = audio.createGain();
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
  const mine = ++run;
  stopSound();
  timeline = null;
  setPaused(false);
  $('#btn-next').hidden = true;
  if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPad e iPhone: si sente anche in modalita' silenziosa
  if (!audio) audio = new AudioCtx();
  audio.resume(); // dentro il tocco
  status.textContent = T.momento;
  try {
    const durations = await getDurations;
    const tl = buildTimeline(mode, durations, { form, speed: speeds[mode], lang });
    wanted = tl.events.find(e => e.kind === 'music')?.file;
    const bufs = await Promise.all(tl.events.map(e => load(e.file)));
    if (mine !== run) return;
    startAt = audio.currentTime + 0.12;
    tl.events.forEach((e, i) => play(e, bufs[i]));
    timeline = tl; wanted = null;
    status.textContent = '';
    if (document.hidden) setPaused(true);
  } catch (err) {
    if (mine === run) status.textContent = T.errore;
    setLang(lang); // riprova anche i tempi della voce
    console.error(err);
  }
}

function setPaused(p) {
  paused = p;
  $('#btn-pause').setAttribute('aria-label', p ? T.riprendi : T.pausa);
  $('#pause-icon').setAttribute('d', p ? 'M15 10 38 24 15 38z' : 'M17 11v26M31 11v26');
  if (audio) p ? audio.suspend() : audio.resume();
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
  resize();
  if (!canvas.width || !canvas.height) return;
  if (timeline) {
    const t = now();
    render(ctx, canvas.width, canvas.height, timeline, t, { dark: classe });
    const next = $('#btn-next');
    next.hidden = !(t >= timeline.duration && mode !== 'practice');
    next.textContent = mode === 'intro' ? T.allenati : T.ancora;
  } else {
    ctx.fillStyle = classe ? PAPER_DARK : PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  drawTrails(performance.now());
}

function open(m) {
  mode = m;
  home.hidden = true; stage.hidden = false;
  tools.hidden = m === 'intro';
  $('#forms').hidden = m !== 'practice';
  marks();
  look();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  start();
}
function goHome() {
  run++; stopSound(); timeline = null; wanted = null; setPaused(false);
  cancelAnimationFrame(raf); trails.clear(); done.length = 0;
  stage.hidden = true; home.hidden = false;
  look();
  fullScreen(false);
}
function marks() {
  for (const b of tools.querySelectorAll('[data-form]')) {
    b.setAttribute('aria-pressed', +b.dataset.form === form);
    if (+b.dataset.form === form) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  for (const b of tools.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', +b.dataset.speed === speeds[mode]);
}

$('#forms').append(...scelte.map((sc, i) => {
  const b = document.createElement('button');
  b.dataset.form = sc.id; b.textContent = i + 1;
  b.style.color = sc.color;
  b.style.setProperty('--forma', sc.color); // in modalita' classe colora il bordo
  return b;
}));
setLang(lang);
if (!AudioCtx) { $('.choices').hidden = true; $('#senza-audio').hidden = false; }
for (const b of home.querySelectorAll('[data-lang]')) b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  try { localStorage.setItem('lingua', lang); } catch { /* navigazione privata */ }
  const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(null, '', u);
});
for (const b of home.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  open(b.dataset.mode);
  if (classe) fullScreen(true); // dentro il tocco: chi era in modalita' classe torna a schermo intero
});
tools.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.form) form = +b.dataset.form; else speeds[mode] = +b.dataset.speed;
  marks(); start();
});
$('#btn-home').addEventListener('click', goHome);
$('#btn-restart').addEventListener('click', start);
$('#btn-pause').addEventListener('click', () => setPaused(!paused));
$('#btn-classe').addEventListener('click', () => setClasse(!classe));
$('#btn-next').addEventListener('click', () => open(mode === 'intro' ? 'practice' : mode));
document.addEventListener('visibilitychange', () => { if (document.hidden && !stage.hidden) setPaused(true); });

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
