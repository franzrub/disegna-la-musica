// Linea del tempo del Toreador: pochi gesti, vedi pochiGesti in web/timeline.js.
import { pochiGesti } from './base.js';
import { BATTITI } from './tempi.js';
export const { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline } = pochiGesti(
  { "L'arcobaleno": 'arcobaleno', 'Il mantello': 'mantello', 'Sali!': 'sali', "L'aquilone": 'aquilone', 'Olé!': 'ole' },
  [[BATTITI[140], 'mano'], [BATTITI[188], 'due']]);
export const FILM = [['impara', 'it', 'toreador-1-impara-i-gesti'], ['suona', 'it', 'toreador-2-con-l-orchestra'], ['impara', 'en', 'toreador-1-learn-the-moves'], ['suona', 'en', 'toreador-2-with-the-orchestra']];
