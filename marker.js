// Ogni file musicale comincia con un segnale brevissimo seguito da silenzio. Trovarlo nell'audio
// DECODIFICATO annulla il ritardo aggiunto dalla compressione AAC, qualunque sia il lettore.
export const MARKER_AT = 0.05;  // posizione del segnale nel file prima della compressione
export const LEAD = 0.3;        // la musica comincia qui
export const SPEEDS = [0.75, 0.9, 1];
export const musicFile = speed => `esposizione_${Math.round(speed * 100)}`;

/** Secondo del file decodificato che corrisponde al secondo 0 della registrazione originale. */
export function musicZero(samples, rate) {
  const n = Math.min(samples.length, Math.round(rate * 0.25));
  for (let i = 0; i < n; i++) if (Math.abs(samples[i]) > 0.15) return i / rate - MARKER_AT + LEAD;
  throw new Error('segnale iniziale non trovato');
}
