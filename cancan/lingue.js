// Scritte del Can can: quelle comuni vengono da Beethoven, qui solo le differenze.
import * as base from '../lingue.js';
export const voce = base.voce;
export const TESTI = {
  it: { ...base.TESTI.it, credito: ['Musica: Offenbach, Can can (Orfeo all\'inferno).', 'Registrazione Musopen, pubblico dominio'] },
  en: { ...base.TESTI.en, credito: ['Music: Offenbach, Can-can (Orpheus in the Underworld).', 'Musopen recording, public domain'] },
};
export const PAGINA = {
  it: { ...base.PAGINA.it, titolo: 'Disegna la musica: Can can', creditoMusica: 'Musica: Offenbach, Can can (Orfeo all\'inferno). Registrazione Musopen, pubblico dominio.' },
  en: { ...base.PAGINA.en, titolo: 'Draw the Music: Can-can', creditoMusica: 'Music: Offenbach, Can-can (Orpheus in the Underworld). Musopen recording, public domain.' },
};
export const NOMI_EN = []; // i nomi inglesi sono in score.js
