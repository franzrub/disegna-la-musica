// Scritte della Marcia di Radetzky: quelle comuni vengono da Beethoven, qui solo le differenze.
import * as base from '../lingue.js';
export const voce = base.voce;
export const TESTI = {
  it: { ...base.TESTI.it, credito: ['Musica: Strauss, Marcia di Radetzky.', "The President's Own U.S. Marine Band"] },
  en: { ...base.TESTI.en, credito: ['Music: Strauss, Radetzky March.', "The President's Own U.S. Marine Band"] },
};
export const PAGINA = {
  it: { ...base.PAGINA.it, titolo: 'Disegna la musica: Radetzky', creditoMusica: "Musica: Strauss, Marcia di Radetzky. The President's Own U.S. Marine Band, pubblico dominio." },
  en: { ...base.PAGINA.en, titolo: 'Draw the Music: Radetzky March', creditoMusica: "Music: Strauss, Radetzky March. The President's Own U.S. Marine Band, public domain." },
};
export const NOMI_EN = []; // i nomi inglesi sono in score.js
