// Linea del tempo di Grieg. Carlotta parla pochissimo: solo il nome del gesto e il cambio di mano.
import { builder } from './base.js';
import { SCREENS, SONG } from './score.js';
import { OTTAVI } from './tempi.js';
import { voce } from './lingue.js';
export const PRACTICE_SPEED = 0.75, ORCHESTRA_SPEED = 1;
export const ALLENA = SCREENS.filter(s => s.allena).map(s => s.id);
const DETTO = { 'Su e giù': 'sugiu', "L'otto": 'otto', 'Il serpente': 'serpente', 'Giù, giù e su!': 'colpi' };
const inizio = b => OTTAVI[(b - 2) * 8];
/** Un gesto: prima con la mano che guida, poi tocca al bambino. */
const gesto = (b, id, speed) => { b.play(id, speed, true, DETTO[SCREENS[id - 1].name]); b.play(id, speed, false, null); };
/** Brano intero: primo giro con una mano, secondo con l'altra, terzo con tutte e due. */
function brano(b, dur, lang, speed) {
  b.play('song', speed, false, null);
  const tl = b.done(), seg = tl.segments.at(-1), musica = tl.events.findLast(e => e.kind === 'music');
  musica.sotto = [];
  // la frase finisce poco prima che cominci il giro nuovo
  for (const [bar, id] of [[26, 'mano'], [50, 'due']]) {
    const t = seg.musicAt + (inizio(bar) - SONG.from) / speed - 0.35 - dur[id];
    tl.events.push({ t, file: voce(lang, id), kind: 'voice', dur: dur[id] });
    musica.sotto.push([t - musica.t, t - musica.t + dur[id]]);
  }
}
/** kind: 'intro' | 'practice' | 'orchestra' (pagina), 'impara' | 'suona' (video) */
export function buildTimeline(kind, dur, { form = ALLENA[0], speed, lang = 'it' } = {}) {
  const b = builder(dur, lang);
  if (kind === 'practice') gesto(b, form, speed ?? PRACTICE_SPEED);
  else if (kind === 'orchestra') { brano(b, dur, lang, speed ?? ORCHESTRA_SPEED); b.scene('bravi', 'bravi', { min: 3 }); }
  else {
    b.scene('title', 'ciao', { min: 2.4 });
    if (kind !== 'suona') b.scene('finger', 'dito', { min: 2.4 });
    if (kind === 'intro') gesto(b, ALLENA[0], PRACTICE_SPEED);
    else if (kind === 'impara') { for (const id of ALLENA) gesto(b, id, PRACTICE_SPEED); b.scene('bravi', 'bravi', { min: 4 }); }
    else { brano(b, dur, lang, ORCHESTRA_SPEED); b.scene('bravi', 'bravi', { min: 4 }); }
  }
  return b.done();
}
export const FILM = [['impara', 'it', 'grieg-1-impara-i-gesti'], ['suona', 'it', 'grieg-2-con-l-orchestra'], ['impara', 'en', 'grieg-1-learn-the-moves'], ['suona', 'en', 'grieg-2-with-the-orchestra']];
