// Scritte di Grieg: quelle comuni vengono da Beethoven, qui solo le differenze.
import * as base from '../lingue.js';
export const voce = base.voce;
export const TESTI = {
  it: { ...base.TESTI.it, credito: ['Musica: Grieg, Nell\'antro del re della montagna.', 'Czech National Symphony Orchestra (Musopen)'] },
  en: { ...base.TESTI.en, credito: ['Music: Grieg, In the Hall of the Mountain King.', 'Czech National Symphony Orchestra (Musopen)'] },
};
export const PAGINA = {
  it: { ...base.PAGINA.it, titolo: 'Disegna la musica: Il re della montagna', creditoMusica: 'Musica: Grieg, Nell\'antro del re della montagna. Czech National Symphony Orchestra (Musopen), registrazione libera.' },
  en: { ...base.PAGINA.en, titolo: 'Draw the Music: The Mountain King', creditoMusica: 'Music: Grieg, In the Hall of the Mountain King. Czech National Symphony Orchestra (Musopen), free recording.' },
};
export const NOMI_EN = []; // i nomi inglesi sono in score.js
