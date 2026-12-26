// Linea del tempo di Grieg: pochi gesti, vedi pochiGesti in web/timeline.js.
import { pochiGesti } from './base.js';
import { OTTAVI } from './tempi.js';
const inizio = b => OTTAVI[(b - 2) * 8];
export const { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline } = pochiGesti(
  { 'Su e giù': 'sugiu', "L'otto": 'otto', 'Il serpente': 'serpente', 'Giù, giù e su!': 'colpi' },
  [[inizio(26), 'mano'], [inizio(50), 'due']],
  { youtube: { lufs: -15, nome: { it: 'Il re della montagna', en: 'In the Hall of the Mountain King' }, autore: 'Edvard Grieg', credito: 'Edvard Grieg, In the Hall of the Mountain King. Czech National Symphony Orchestra (Musopen)', gesto: 'Su e giù', tratti: 2, passo: (OTTAVI[16] - OTTAVI[0]) / 8 } });
/** Video per YouTube (node scripts/video.mjs ... youtube): 'tipo lingua' -> [film, nome del file]. */
export const YOUTUBE = { 'suona it': ['muto', 'grieg-orchestra'], 'impara it': ['titolo', 'grieg-impara'], 'impara en': ['titolo', 'grieg-learn'] };
export const FILM = [['impara', 'it', 'grieg-1-impara-i-gesti'], ['suona', 'it', 'grieg-2-con-l-orchestra'], ['impara', 'en', 'grieg-1-learn-the-moves'], ['suona', 'en', 'grieg-2-with-the-orchestra']];
