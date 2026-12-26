// Linea del tempo del Can can: pochi gesti, vedi pochiGesti in web/timeline.js.
import { pochiGesti } from './base.js';
import { BATTITI } from './tempi.js';
export const { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline } = pochiGesti(
  { 'La culla': 'culla', 'I cerchi': 'cerchi', 'Sali!': 'sali', 'Il calcio': 'calcio', 'La chiocciola': 'chiocciola', 'Tre colpi e il sole': 'colpi' },
  [[BATTITI[160], 'mano'], [BATTITI[200], 'due']],
  { youtube: { lufs: -15, nome: 'Can-can', autore: 'Jacques Offenbach', credito: 'Jacques Offenbach, Can-can. Musopen', gesto: 'La culla', passo: (BATTITI[8] - BATTITI[0]) / 8 } });
/** Video per YouTube (node scripts/video.mjs ... youtube): 'tipo lingua' -> [film, nome del file]. */
export const YOUTUBE = { 'suona it': ['muto', 'cancan-orchestra'], 'impara it': ['titolo', 'cancan-impara'], 'impara en': ['titolo', 'cancan-learn'] };
export const FILM = [['impara', 'it', 'cancan-1-impara-i-gesti'], ['suona', 'it', 'cancan-2-con-l-orchestra'], ['impara', 'en', 'cancan-1-learn-the-moves'], ['suona', 'en', 'cancan-2-with-the-orchestra']];
