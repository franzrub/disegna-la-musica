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
const EIGHTH = 0.1875; // secondi nella registrazione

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
export function buildTimeline(kind, dur, { form = 1, speed, lang = 'it' } = {}) {
  const b = builder(dur, lang);
  if (kind === 'intro') intro(b);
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
  return b.done();
}
export const VIDEOS = { impara: '1-impara-e-allenati', suona: '2-con-l-orchestra' };
/** Tutti i video: [tipo, lingua, nome del file]. */
export const FILM = [...Object.entries(VIDEOS).map(([k, f]) => [k, 'it', f]), ['impara', 'en', '1-learn-and-practice'], ['suona', 'en', '2-with-the-orchestra']];
