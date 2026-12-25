// Scritte del Toreador: quelle comuni vengono da Beethoven, qui solo le differenze.
import * as base from '../lingue.js';
export const voce = base.voce;
export const TESTI = {
  it: { ...base.TESTI.it, credito: ['Musica: Bizet, Toreador (preludio di Carmen).', 'Registrazione Musopen, CC0'] },
  en: { ...base.TESTI.en, credito: ['Music: Bizet, Toreador (Prelude to Carmen).', 'Musopen recording, CC0'] },
};
export const PAGINA = {
  it: { ...base.PAGINA.it, titolo: 'Disegna la musica: Toreador', creditoMusica: 'Musica: Bizet, Toreador (preludio di Carmen). Registrazione Musopen, CC0.' },
  en: { ...base.PAGINA.en, titolo: 'Draw the Music: Toreador', creditoMusica: 'Music: Bizet, Toreador (Prelude to Carmen). Musopen recording, CC0.' },
};
export const NOMI_EN = []; // i nomi inglesi sono in score.js
