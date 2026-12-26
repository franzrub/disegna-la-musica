// Linea del tempo della Marcia di Radetzky: pochi gesti, vedi pochiGesti in web/timeline.js.
import { pochiGesti } from './base.js';
import { BATTITI } from './tempi.js';
export { COLORI } from './score.js';
export const { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline } = pochiGesti(
  { 'Il fulmine': 'fulmine', 'Batti le mani': 'mani', 'La scala': 'scala', 'La piuma': 'piuma', 'Il fiore': 'fiore', 'La stella': 'stella' },
  [[BATTITI[144], 'mano']],
  { youtube: { passo: (BATTITI[8] - BATTITI[0]) / 8, nome: 'Radetzky', autore: 'Johann Strauss', credito: "Johann Strauss, Radetzky. The President's Own U.S. Marine Band" } });
/** Video per YouTube (node scripts/video.mjs ... youtube): 'tipo lingua' -> [film, nome del file]. */
export const YOUTUBE = { 'suona it': ['muto', 'radetzky-orchestra'], 'impara it': ['titolo', 'radetzky-impara'], 'impara en': ['titolo', 'radetzky-learn'] };
export const FILM = [['impara', 'it', 'radetzky-1-impara-i-gesti'], ['suona', 'it', 'radetzky-2-con-l-orchestra'], ['impara', 'en', 'radetzky-1-learn-the-moves'], ['suona', 'en', 'radetzky-2-with-the-orchestra']];
