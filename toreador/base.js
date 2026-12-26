// Linea del tempo deterministica: la usano pagina, video e controlli.
import { SCREENS, SONG } from './score.js';
import { musicFile } from './marker.js';
import { voce } from './lingue.js';

export const NARRATION = {
  ciao: 'Ciao, sono Carlotta! Oggi disegniamo la musica.',
  dito: 'Oggi dirigi tu! Alza un dito, un nastro o una sciarpa, come una bacchetta.',
  segui: 'Segui in aria la linea che si colora. Se diventa grossa, fai un gesto grande!',
  prova: 'Prova con me: ta, ta, ta, taaa!',
  ancora: 'Ancora una volta!',
  bene: 'Benissimo! Adesso ci alleniamo.',
  salti: 'Ora arrivano i saltelli.',
  corno: 'Le note lunghe del corno.',
  onde: 'Le onde morbide.',
  finale: 'E il gran finale.',
  orchestra: "Alza il dito: arriva l'orchestra!",
  bravi: 'Bravi! Lo rifacciamo?',
};
export const INTRO_SPEED = 0.75;
export const PRACTICE_SPEED = 0.75;
export const ORCHESTRA_SPEED = 0.9;
export const PAGE_SPEEDS = [0.75, 0.9, 1];
export const VIDEO_PRACTICE = [1, 2, 13, 14, 22];
const FORM_VOICE = { 2: 'salti', 13: 'corno', 14: 'onde', 22: 'finale' };
const TAIL = 0.4;
const AVVISO = 3; // secondi di anticipo dell'avviso «Cambia mano!»
const EIGHTH = 0.1875; // secondi nella registrazione

/** Video muto per YouTube: quattro suoni nell'apertura, al passo del brano. Battiti di mani (Radetzky, si vedono e si
 *  sentono) oppure, con youtube.gesto, tocchi leggeri mentre il bambino disegna quel gesto. */
function apriMuto(tl, youtube, speed) {
  const { gesto, passo, tratti = 1 } = youtube;
  if (!gesto) {
    const battiti = [0, 1, 2, 3].map(i => 3 + i * passo);
    tl.events.unshift(...battiti.map(t => ({ t, kind: 'clap', file: 'clap' })));
    return { ...tl, film: { ...youtube, tipo: 'muto', battiti } };
  }
  const battiti = [0, 1, 2, 3].map(i => 2.9 + i * passo / speed);
  tl.events.unshift(...battiti.map(t => ({ t, kind: 'tick', file: 'tick' })));
  const k = SCREENS.find(s => s.name === gesto).strokes.slice(0, tratti);
  return { ...tl, film: { ...youtube, tipo: 'muto', tratti, battiti, dura: Math.min((k.at(-1).t1 - k[0].t0) / speed, 2) } };
}

export function builder(dur, lang) {
  const segments = [], events = [];
  let t = 0;
  const api = {
    // scena parlata, senza musica
    scene(type, voice, { min = 0, lead = 0.15, pad = 0.25, ...extra } = {}) {
      const d = Math.max(min, voice ? lead + dur[voice] + pad : 0);
      if (voice) events.push({ t: t + lead, file: voce(lang, voice), kind: 'voice', dur: dur[voice] });
      segments.push({ type, start: t, dur: d, voice, ...extra });
      t += d;
    },
    // voce (facoltativa), tre pallini, musica
    play(form, speed, hand, voice, { tail = TAIL } = {}) {
      const start = t;
      let at = t + 0.15;
      if (voice) { events.push({ t: at, file: voce(lang, voice), kind: 'voice', dur: dur[voice] }); at += dur[voice] + 0.15; }
      const dotStep = 2 * EIGHTH / speed;
      const countAt = at, musicAt = at + 3 * dotStep;
      const { from, to } = form === 'song' ? SONG : SCREENS[form - 1];
      const musicDur = (to - from) / speed;
      events.push({ t: musicAt, file: musicFile(speed), kind: 'music', offset: from / speed, dur: musicDur, fadeIn: 0.03, fadeOut: 0.2 });
      t = musicAt + musicDur + tail;
      segments.push({ type: 'play', start, dur: t - start, form, speed, hand, voice, countAt, dotStep, musicAt, from, to });
    },
    done: () => ({ segments, events, duration: t, lang }),
  };
  return api;
}

/** Linea del tempo dei brani con pochi gesti (Grieg, Can can): SCREENS e SONG sono quelli della cartella del brano.
 *  Carlotta parla pochissimo: solo il nome del gesto (detto: disegno -> voce).
 *  I cambi di mano si vedono e non si sentono (cambi: [[secondo della registrazione, avviso]], vedi AVVISI in draw.js).
 *  sfuma: secondi di dissolvenza in fondo al brano intero, per le registrazioni tagliate prima della fine.
 *  youtube: { nome, autore, credito, passo }, per i soli video di YouTube (buildTimeline con film); la pagina non lo usa.
 *  Con gesto (nome di un disegno di SCREENS) nell'apertura il bambino lo disegna di fronte; senza, batte le mani. */
export function pochiGesti(detto, cambi, { sfuma, youtube } = {}) {
  const PRACTICE_SPEED = 0.75, ORCHESTRA_SPEED = 1;
  const ALLENA = SCREENS.filter(s => s.allena).map(s => s.id);
  /** Un gesto: prima con la mano che guida, poi tocca al bambino. */
  const gesto = (b, id, speed) => { b.play(id, speed, true, detto[SCREENS[id - 1].name]); b.play(id, speed, false, null); };
  function brano(b, dur, lang, speed) {
    b.play('song', speed, false, null);
    const tl = b.done(), seg = tl.segments.at(-1), musica = tl.events.findLast(e => e.kind === 'music');
    if (sfuma) musica.fadeOut = sfuma;
    // l'avviso compare prima del giro nuovo e resta ancora un momento
    seg.avvisi = cambi.map(([inizio, id]) => ({ id, t: seg.musicAt + (inizio - SONG.from) / speed - AVVISO, dur: AVVISO + 1 }));
  }
  /** kind: 'intro' | 'practice' | 'orchestra' (pagina), 'impara' | 'suona' (video)
   *  film: solo video per YouTube. 'muto' (suona: senza voce e senza parole) o 'titolo' (impara: titolo con il nome del brano). */
  function buildTimeline(kind, dur, { form = ALLENA[0], speed, lang = 'it', film } = {}) {
    const b = builder(dur, lang);
    if (film === 'muto') {
      // 4,988 s = titolo parlato italiano (3,488) piu' 45 fotogrammi: da li' in poi i disegni cadono sugli stessi fotogrammi
      b.scene('title', null, { min: 4.988 });
      brano(b, dur, lang, ORCHESTRA_SPEED);
      b.scene('bravi', null, { min: 4 });
      return apriMuto(b.done(), youtube, ORCHESTRA_SPEED);
    } else if (kind === 'practice') gesto(b, form, speed ?? PRACTICE_SPEED);
    else if (kind === 'orchestra') { brano(b, dur, lang, speed ?? ORCHESTRA_SPEED); b.scene('bravi', 'bravi', { min: 3 }); }
    else {
      b.scene('title', 'ciao', { min: 2.4 });
      if (kind !== 'suona') b.scene('finger', 'dito', { min: 2.4 });
      if (kind === 'intro') gesto(b, ALLENA[0], PRACTICE_SPEED);
      else if (kind === 'impara') { for (const id of ALLENA) gesto(b, id, PRACTICE_SPEED); b.scene('bravi', 'bravi', { min: 4 }); }
      else { brano(b, dur, lang, ORCHESTRA_SPEED); b.scene('bravi', 'bravi', { min: 4 }); }
    }
    return film ? { ...b.done(), film: { ...youtube, tipo: film } } : b.done();
  }
  return { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline };
}

function intro(b) {
  b.scene('title', 'ciao', { min: 2.4 });
  b.scene('finger', 'dito', { min: 2.4 });
  b.scene('demo', 'segui', { min: 3.2 });
  b.play(1, INTRO_SPEED, true, 'prova');
  b.play(1, INTRO_SPEED, false, 'ancora');
  b.scene('party', 'bene', { min: 2.2 });
}
function practiceForm(b, f, speed) {
  b.play(f, speed, true, FORM_VOICE[f]);
  b.play(f, speed, false, null);
}
function orchestra(b, speed) {
  b.scene('finger', 'orchestra', { min: 2 });
  b.play('song', speed, false, null);
  b.scene('bravi', 'bravi', { min: 3 });
}

/** kind: 'intro' | 'practice' | 'orchestra' | 'video' (tutto) | 'impara' e 'suona' (i due video per YouTube). dur: durate delle voci in secondi. */
export function buildTimeline(kind, dur, { form = 1, speed, lang = 'it', film } = {}) {
  const b = builder(dur, lang);
  if (film === 'muto') {
    // video per YouTube senza voce e senza parole
    b.scene('title', null, { min: 4.988 });
    b.play('song', ORCHESTRA_SPEED, false, null);
    b.scene('bravi', null, { min: 4 });
    return apriMuto(b.done(), YOUTUBE_BEETHOVEN, ORCHESTRA_SPEED);
  } else if (kind === 'intro') intro(b);
  else if (kind === 'practice') practiceForm(b, form, speed ?? PRACTICE_SPEED);
  else if (kind === 'orchestra') orchestra(b, speed ?? ORCHESTRA_SPEED);
  else if (kind === 'impara') {
    intro(b);
    for (const f of VIDEO_PRACTICE) practiceForm(b, f, PRACTICE_SPEED);
    b.scene('bravi', 'bravi', { min: 4 });
  } else if (kind === 'suona') {
    b.scene('title', 'ciao', { min: 2.4 });
    orchestra(b, ORCHESTRA_SPEED);
  }
  else {
    intro(b);
    for (const f of VIDEO_PRACTICE) practiceForm(b, f, PRACTICE_SPEED);
    orchestra(b, ORCHESTRA_SPEED);
  }
  return film ? { ...b.done(), film: { ...YOUTUBE_BEETHOVEN, tipo: film } } : b.done();
}
/** Solo per i video di YouTube di Beethoven: vedi youtube in pochiGesti. */
const YOUTUBE_BEETHOVEN = { lufs: -15, nome: 'Beethoven 5', autore: 'Ludwig van Beethoven', credito: 'Ludwig van Beethoven, Symphony No. 5. Skidmore College Orchestra (Musopen)', gesto: 'Le onde morbide', tratti: 2, passo: 0.38 };
export const YOUTUBE = { 'suona it': ['muto', 'beethoven-orchestra'], 'impara it': ['titolo', 'beethoven-impara'], 'impara en': ['titolo', 'beethoven-learn'] };
export const VIDEOS = { impara: '1-impara-e-allenati', suona: '2-con-l-orchestra' };
/** Tutti i video: [tipo, lingua, nome del file]. */
export const FILM = [...Object.entries(VIDEOS).map(([k, f]) => [k, 'it', f]), ['impara', 'en', '1-learn-and-practice'], ['suona', 'en', '2-with-the-orchestra']];
