// Linea del tempo del Mattino: pochi gesti, vedi pochiGesti in web/timeline.js.
import { pochiGesti } from './base.js';
import { BATTITI } from './tempi.js';
export const { PRACTICE_SPEED, ORCHESTRA_SPEED, ALLENA, buildTimeline } = pochiGesti(
  { 'Le onde': 'onde', 'Cresci': 'cresci', 'Cala': 'cala', 'Il sole': 'sole', 'Il cuore': 'cuore', 'Il triangolo': 'triangolo' },
  [[BATTITI[66], 'mano'], [BATTITI[110], 'due']],
  { sfuma: 3, // come FADE in brani/mattino/brano.mjs: la registrazione e' tagliata prima della fine
    youtube: { lufs: -15, nome: { it: 'Il mattino', en: 'Morning Mood' }, autore: 'Edvard Grieg', credito: 'Edvard Grieg, Morning Mood. Czech National Symphony Orchestra (Musopen)', gesto: 'Le onde', tratti: 2, passo: (BATTITI[8] - BATTITI[0]) / 8 / 3 } });
/** Video per YouTube (node scripts/video.mjs ... youtube): 'tipo lingua' -> [film, nome del file]. */
export const YOUTUBE = { 'suona it': ['muto', 'mattino-orchestra'], 'impara it': ['titolo', 'mattino-impara'], 'impara en': ['titolo', 'mattino-learn'] };
export const FILM = [['impara', 'it', 'mattino-1-impara-i-gesti'], ['suona', 'it', 'mattino-2-con-l-orchestra'], ['impara', 'en', 'mattino-1-learn-the-moves'], ['suona', 'en', 'mattino-2-with-the-orchestra']];
