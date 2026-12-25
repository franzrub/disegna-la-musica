// Scritte del Mattino: quelle comuni vengono da Beethoven, qui solo le differenze.
import * as base from '../lingue.js';
export const voce = base.voce;
const ORCHESTRA = 'Czech National Symphony Orchestra (Musopen)';
export const TESTI = {
  it: { ...base.TESTI.it, credito: ['Musica: Grieg, Il mattino.', ORCHESTRA] },
  en: { ...base.TESTI.en, credito: ['Music: Grieg, Morning Mood.', ORCHESTRA] },
};
export const PAGINA = {
  it: { ...base.PAGINA.it, titolo: 'Disegna la musica: Il mattino', creditoMusica: `Musica: Grieg, Il mattino. ${ORCHESTRA}, registrazione libera.` },
  en: { ...base.PAGINA.en, titolo: 'Draw the Music: Morning Mood', creditoMusica: `Music: Grieg, Morning Mood. ${ORCHESTRA}, free recording.` },
};
export const NOMI_EN = []; // i nomi inglesi sono in score.js
