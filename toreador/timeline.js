// Linea del tempo del Toreador: pochi gesti, vedi pochiGesti in web/timeline.js.
import { pochiGesti } from './base.js';
import { BATTITI } from './tempi.js';
export const { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline } = pochiGesti(
  { "L'arcobaleno": 'arcobaleno', 'Il mantello': 'mantello', 'Sali!': 'sali', "L'aquilone": 'aquilone', 'Olé!': 'ole' },
  [[BATTITI[140], 'mano'], [BATTITI[188], 'due']],
  { youtube: { lufs: -15, nome: 'Toreador', autore: 'Georges Bizet', credito: 'Georges Bizet, Toreador. Musopen', gesto: "L'arcobaleno", passo: (BATTITI[8] - BATTITI[0]) / 8 } });
/** Video per YouTube (node scripts/video.mjs ... youtube): 'tipo lingua' -> [film, nome del file]. */
export const YOUTUBE = { 'suona it': ['muto', 'toreador-orchestra'], 'impara it': ['titolo', 'toreador-impara'], 'impara en': ['titolo', 'toreador-learn'] };
export const FILM = [['impara', 'it', 'toreador-1-impara-i-gesti'], ['suona', 'it', 'toreador-2-con-l-orchestra'], ['impara', 'en', 'toreador-1-learn-the-moves'], ['suona', 'en', 'toreador-2-with-the-orchestra']];
