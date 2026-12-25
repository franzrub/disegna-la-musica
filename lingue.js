// Scritte dentro ai disegni e ai video, per lingua. La voce sta in audio/n_*.wav (italiano) e audio/n_en_*.wav.
export const TESTI = {
  it: { titolo: ['Disegna', 'la musica'], bene: 'Benissimo!', bravi: 'Bravi!', credito: ['Musica: Beethoven, Sinfonia n. 5.', 'Skidmore College Orchestra (Musopen)'] },
  en: { titolo: ['Draw', 'the Music'], bene: 'Wonderful!', bravi: 'Bravo!', credito: ['Music: Beethoven, Symphony No. 5.', 'Skidmore College Orchestra (Musopen)'] },
};
export const voce = (lingua, nome) => (lingua === 'it' ? 'n_' : `n_${lingua}_`) + nome;

/** Scritte della pagina web. */
export const PAGINA = {
  it: {
    titolo: 'Disegna la musica', h1a: 'Disegna', h1b: 'la musica', guarda: 'Guarda come si fa', allenati: 'Allenati', orchestra: "Con l'orchestra", ancora: 'Ancora!', altra: "Un'altra canzone",
    scegliCanzone: 'Scegli la canzone', beethoven: 'Quinta Sinfonia', grieg: 'Il re della montagna', cancan: 'Can can', toreador: 'Toreador', mattino: 'Il mattino', radetzky: 'Radetzky',
    canzoni: 'Torna alle canzoni', tutte: 'Tutte le canzoni', crediti: 'Crediti delle musiche', schede: 'Schede da stampare',
    classe: 'Modalità classe', scheda: 'Scheda da stampare', insegnanti: 'Per insegnanti e genitori',
    comandi: 'Comandi', inizio: "Torna all'inizio", pausa: 'Pausa', riprendi: 'Riprendi', ricomincia: 'Ricomincia', tela: 'Linee che si colorano a tempo di musica',
    scegliDisegno: 'Scegli il disegno', scegliVelocita: 'Scegli la velocità', lumaca: 'lumaca', coniglio: 'coniglio', razzo: 'razzo',
    momento: 'Un momento…', carico: 'Carico la musica…', errore: 'Non riesco a caricare la musica. Tocca ricomincia.', disegno: 'Disegno',
    creditoMusica: 'Musica: Beethoven, Sinfonia n. 5, primo movimento. Skidmore College Orchestra (Musopen), registrazione di pubblico dominio.',
    creditoGrieg: 'Musica: Grieg, Nell\'antro del re della montagna. Czech National Symphony Orchestra (Musopen), registrazione libera.',
    creditoCancan: 'Musica: Offenbach, Can can (Orfeo all\'inferno). Registrazione Musopen, pubblico dominio.',
    creditoToreador: 'Musica: Bizet, Toreador (preludio di Carmen). Registrazione Musopen, CC0.',
    creditoMattino: 'Musica: Grieg, Il mattino. Czech National Symphony Orchestra (Musopen), registrazione libera.',
    creditoRadetzky: "Musica: Strauss, Marcia di Radetzky. The President's Own U.S. Marine Band, pubblico dominio.",
    creditoVoce: 'La voce di Carlotta è una voce artificiale creata con ElevenLabs.',
    genitori: 'Per i genitori: niente pubblicità, niente iscrizione, nessun tracciamento. Sul dispositivo si ricorda solo la lingua scelta.',
    senzaAudio: 'Per giocare serve un browser più nuovo, che sappia suonare la musica. Prova ad aggiornarlo o ad aprirne un altro.',
  },
  en: {
    titolo: 'Draw the Music', h1a: 'Draw', h1b: 'the Music', guarda: 'See how it works', allenati: 'Practice', orchestra: 'With the orchestra', ancora: 'Again!', altra: 'Another song',
    scegliCanzone: 'Choose a song', beethoven: 'Symphony No. 5', grieg: 'The Mountain King', cancan: 'Can-can', toreador: 'Toreador', mattino: 'Morning Mood', radetzky: 'Radetzky March',
    canzoni: 'Back to the songs', tutte: 'All the songs', crediti: 'Music credits', schede: 'Printable sheets',
    classe: 'Classroom mode', scheda: 'Printable sheet', insegnanti: 'For teachers and parents',
    comandi: 'Controls', inizio: 'Back to the start', pausa: 'Pause', riprendi: 'Resume', ricomincia: 'Start again', tela: 'Lines that fill with color in time with the music',
    scegliDisegno: 'Choose a shape', scegliVelocita: 'Choose the speed', lumaca: 'snail', coniglio: 'rabbit', razzo: 'rocket',
    momento: 'Just a moment…', carico: 'Loading the music…', errore: "I can't load the music. Tap start again.", disegno: 'Shape',
    creditoMusica: 'Music: Beethoven, Symphony No. 5, first movement. Skidmore College Orchestra (Musopen), public domain recording.',
    creditoGrieg: 'Music: Grieg, In the Hall of the Mountain King. Czech National Symphony Orchestra (Musopen), free recording.',
    creditoCancan: 'Music: Offenbach, Can-can (Orpheus in the Underworld). Musopen recording, public domain.',
    creditoToreador: 'Music: Bizet, Toreador (Prelude to Carmen). Musopen recording, CC0.',
    creditoMattino: 'Music: Grieg, Morning Mood. Czech National Symphony Orchestra (Musopen), free recording.',
    creditoRadetzky: "Music: Strauss, Radetzky March. The President's Own U.S. Marine Band, public domain.",
    creditoVoce: "Carlotta's voice is an AI voice made with ElevenLabs.",
    genitori: 'For parents: no ads, no sign-up, no tracking. Only the chosen language is remembered on this device.',
    senzaAudio: 'To play you need a newer browser that can play the music. Try updating it, or open another one.',
  },
};
/** Nomi inglesi dei 22 disegni, nell'ordine di SCREENS (i nomi italiani sono in score.js). */
export const NOMI_EN = ['The castle', 'Little hops', 'More little hops', 'Slides', 'The peaks', 'The castle again', 'Pass it on', 'Pass it on again', 'Higher and higher', 'The staircase', 'Waterfalls', 'Big beats', 'The horn', 'Gentle waves', 'More waves', 'Growing waves', 'Tall waves', 'The big slide down', 'Down again', 'Bounces', 'More bounces', 'The grand finale'];
