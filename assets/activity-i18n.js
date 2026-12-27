/* ==========================================================================
   SHARED ACTIVITY I18N & CANONICAL DATA SCHEMA — assets/activity-i18n.js
   Classic browser script (compatible with both HTTPS and file:/// URLs).
   Exposes: window.ACTIVITY_I18N

   ==========================================================================
   CANONICAL window.ACTIVITY_DATA SCHEMA
   Each activity lives at <activityDir>/data.js and assigns:
     window.ACTIVITY_DATA = { ... };

   Top-level fields:
     slug              : string            // Lowercase alphanumeric folder name (no hyphens), e.g. "islasallimite"
     lang              : string            // ISO 639-1 code: "es"|"en"|"de"|"fr"|"it"|"nl"|"pl"|"ru"|"el"|"is"|"da"
     level             : string            // CEFR level, e.g. "A1"|"A2"|"B1"|"B2"|"C1"|"C2"
     stamp             : string            // Badge label, e.g. "ESPAÑOL · B1"
     title             : string            // Worksheet headline (<h1>)
     subtitle          : string            // Subtitle under headline
     created           : string            // Unique ISO date "YYYY-MM-DD"
     user              : string | null     // Assigned learner profile slug (e.g. "edwardit"), or null
     storageKey        : string | undefined // Optional override for localStorage key (defaults to "activity_<slug>")
     icon              : {                 // Topic profile icon metadata, or null
                           file: string,   // Relative filename, e.g. "icon-islasallimite.jpg"
                           width: number,  // Intrinsic pixel width
                           height: number, // Intrinsic pixel height
                           hash: string    // Cache-bust hash
                         } | null
     audio             : string | null     // Relative path, e.g. "audio/lectura-islasallimite.mp3", or null
     searchKeywords    : string[]          // Lowercase search keywords for catalog search
     images            : Array<{
                           id: string,           // Slug ID for image
                           file: string,         // Relative path, e.g. "images/es-islasallimite-mapa.jpg"
                           title: string,        // Always-visible caption/title
                           width: number,        // Intrinsic pixel width (EXIF-adjusted)
                           height: number,       // Intrinsic pixel height (EXIF-adjusted)
                           questions: string[]   // Per-image lightbox discussion questions
                         }>
     teacherQuestions  : string[]          // Optional pre-reading questions for the teacher (omitted if empty)
     readingHtml       : string            // HTML inside <article class="reading-content"> (paragraphs, h3, dialogue, tables, .vocab-in-text, .grammar-in-text)
     grammarExamples   : Object.<string, { // Optional map of data-gkey -> popup hint info
                           word?: string,
                           gloss?: string,
                           examples?: string[],
                           title?: string,
                           note?: string,
                           rule?: string
                         }>
     grammarSectionTitle : string | undefined // Optional custom heading for the grammar quiz section
     quickQuiz         : Array<{
                           num: number,
                           question: string,
                           options: { A: string, B: string, C: string, D: string },
                           correct: "A"|"B"|"C"|"D",
                           quote: string   // Concise 1-line fact confirmation shown on click
                         }>
     deepQuiz          : Array<{
                           num: number,
                           question: string,
                           options: { A: string, B: string, C: string, D: string },
                           correct: "A"|"B"|"C"|"D",
                           explanations: { A: string, B: string, C: string, D: string }
                         }>
     grammarQuiz       : Array<{           // Same item shape as deepQuiz; omitted/empty if no grammar quiz
                           num: number,
                           question: string,
                           options: { A: string, B: string, C: string, D: string },
                           correct: "A"|"B"|"C"|"D",
                           explanations: { A: string, B: string, C: string, D: string }
                         }>
     vocab             : Array<{
                           key: string,      // Matches data-key on .vocab-in-text spans
                           word: string,     // Display word/phrase
                           pos: string,      // Part of speech in target language
                           def: string,      // Definition in target language
                           hint: string,     // Concise hint (no trailing punctuation)
                           sentence: string  // Full sentence from reading text
                         }>
     openQuestions     : Array<{
                           text: string      // Discussion question text
                         }>
     terms             : Array<{           // Optional reference glossary terms (from data/terms.dpod.txt)
                           term: string,
                           definition: string,
                           url?: string
                         }>
     relatedLinks      : Array<{           // Optional external links section
                           title: string,
                           url: string,
                           description?: string
                         }>
   ========================================================================== */

(function () {
  'use strict';

  window.ACTIVITY_I18N = {
    es: {
      name: 'Spanish',
      nativeName: 'Español',
      colorLight: '#be185d',
      colorDark: '#f45b9a',
      sections: {
        images: { title: 'Imágenes', hint: 'clic para ampliar', jump: 'Ir a Sección {N}: Imágenes', empty: 'Todavía no hay imágenes.' },
        teacherQuestions: { title: 'Preguntas para el profesor', hint: 'revisar en clase', jump: 'Ir a Sección {N}: Preguntas para el profesor' },
        reading: { title: 'Lectura', hint: 'leer en voz alta', jump: 'Ir a Sección {N}: Lectura' },
        quickQuiz: { title: 'Comprensión rápida', hint: 'opción múltiple', jump: 'Ir a Sección {N}: Comprensión rápida' },
        deepQuiz: { title: 'Comprensión', hint: 'opción múltiple', jump: 'Ir a Sección {N}: Comprensión' },
        grammarQuiz: { title: 'Gramática', hint: 'opción múltiple', jump: 'Ir a Sección {N}: Gramática' },
        vocab: { title: 'Vocabulario', hint: 'arrastrar y soltar', jump: 'Ir a Sección {N}: Vocabulario' },
        openQuestions: { title: 'Preguntas de debate', shortTitle: 'Preguntas', mobileSuffix: ' de debate', hint: 'responder y debatir', jump: 'Ir a Sección {N}: Preguntas de debate' },
        terms: { title: 'Términos', hint: 'glosario de referencia', jump: 'Ir a Sección {N}: Términos' },
        relatedLinks: { title: 'Enlaces relacionados', hint: 'abrir en nueva pestaña', jump: 'Ir a Sección {N}: Enlaces relacionados' }
      },
      ui: {
        backLink: 'Índice de Actividades',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Navegación de secciones',
        topTitle: 'Volver al inicio',
        bookmarkJumpTitle: 'Ir al siguiente marcador',
        createdForPrefix: 'creado para',
        createdForLabel: 'creado para',
        themeToggleToDark: 'Cambiar a modo oscuro',
        themeToggleToLight: 'Cambiar a modo claro',
        permalinkTitle: 'Copiar enlace de la actividad',
        permalinkCopied: 'Enlace copiado',
        audioPlay: 'Reproducir lectura',
        audioPause: 'Pausar lectura',
        audioSpeed: 'Velocidad de reproducción',
        audioSeekBack: 'Retroceder 5 segundos',
        audioSeekForward: 'Avanzar 5 segundos',
        audioProgress: 'Progreso del audio',
        vocabViewHint: 'Ver pista',
        vocabLookupWord: 'Buscar palabra en Google',
        vocabCorrectFeedback: '¡Correcto!',
        vocabWrongFeedback: 'Inténtalo de nuevo',
        discussionLookupTitle: 'Buscar respuesta sugerida en Google',
        lightboxClose: 'Cerrar',
        lightboxZoomIn: 'Acercar',
        lightboxZoomOut: 'Alejar',
        lightboxZoomReset: 'Restablecer zoom',
        lightboxPrev: 'Imagen anterior',
        lightboxNext: 'Imagen siguiente',
        lightboxQuestionsHeading: 'Preguntas sobre esta imagen',
        resetLabel: 'Reiniciar respuestas',
        confirmPrompt: '¿Reiniciar todas las respuestas y marcadores de esta actividad?',
        cancel: 'Cancelar',
        confirmYes: 'Sí, reiniciar',
        errorTitle: 'No se pudo cargar la actividad',
        errorMissing: 'No se especificó ninguna actividad. Vuelve al índice para elegir una.',
        errorLoadFailed: 'No se encontraron los datos de esta actividad.',
        errorBackLink: 'Volver al índice de actividades',
        pageTitleSuffix: 'Actividad'
      }
    },

    en: {
      name: 'English',
      nativeName: 'English',
      colorLight: '#9333ea',
      colorDark: '#c084fc',
      sections: {
        images: { title: 'Images', hint: 'click to enlarge', jump: 'Go to Section {N}: Images', empty: 'No images yet.' },
        teacherQuestions: { title: 'Questions for the Teacher', hint: 'discuss in class', jump: 'Go to Section {N}: Questions for the Teacher' },
        reading: { title: 'Reading', hint: 'read aloud', jump: 'Go to Section {N}: Reading' },
        quickQuiz: { title: 'Quick Comprehension', hint: 'multiple choice', jump: 'Go to Section {N}: Quick Comprehension' },
        deepQuiz: { title: 'Comprehension', hint: 'multiple choice', jump: 'Go to Section {N}: Comprehension' },
        grammarQuiz: { title: 'Grammar', hint: 'multiple choice', jump: 'Go to Section {N}: Grammar' },
        vocab: { title: 'Vocabulary', hint: 'drag and drop', jump: 'Go to Section {N}: Vocabulary' },
        openQuestions: { title: 'Discussion Questions', shortTitle: 'Questions', mobileSuffix: '', hint: 'answer and discuss', jump: 'Go to Section {N}: Discussion Questions' },
        terms: { title: 'Terms', hint: 'reference glossary', jump: 'Go to Section {N}: Terms' },
        relatedLinks: { title: 'Related Links', hint: 'open in new tab', jump: 'Go to Section {N}: Related Links' }
      },
      ui: {
        backLink: 'Activity Index',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Section navigation',
        topTitle: 'Back to top',
        bookmarkJumpTitle: 'Jump to next bookmark',
        createdForPrefix: 'created for',
        createdForLabel: 'created for',
        themeToggleToDark: 'Switch to dark mode',
        themeToggleToLight: 'Switch to light mode',
        permalinkTitle: 'Copy link to this activity',
        permalinkCopied: 'Link copied',
        audioPlay: 'Play reading',
        audioPause: 'Pause reading',
        audioSpeed: 'Playback speed',
        audioSeekBack: 'Back 5 seconds',
        audioSeekForward: 'Forward 5 seconds',
        audioProgress: 'Audio progress',
        vocabViewHint: 'View hint',
        vocabLookupWord: 'Look up word on Google',
        vocabCorrectFeedback: 'Correct!',
        vocabWrongFeedback: 'Try again',
        discussionLookupTitle: 'Look up a suggested answer on Google',
        lightboxClose: 'Close',
        lightboxZoomIn: 'Zoom in',
        lightboxZoomOut: 'Zoom out',
        lightboxZoomReset: 'Reset zoom',
        lightboxPrev: 'Previous image',
        lightboxNext: 'Next image',
        lightboxQuestionsHeading: 'Questions about this image',
        resetLabel: 'Reset answers',
        confirmPrompt: 'Reset all answers and bookmarks for this activity?',
        cancel: 'Cancel',
        confirmYes: 'Yes, reset',
        errorTitle: 'Could not load activity',
        errorMissing: 'No activity was specified. Return to the index to choose one.',
        errorLoadFailed: 'The data for this activity could not be found.',
        errorBackLink: 'Return to activity index',
        pageTitleSuffix: 'Activity'
      }
    },

    it: {
      name: 'Italian',
      nativeName: 'Italiano',
      colorLight: '#194d19',
      colorDark: '#56c266',
      sections: {
        images: { title: 'Immagini', hint: 'clicca per ingrandire', jump: 'Vai alla sezione {N}: Immagini', empty: 'Non ci sono ancora immagini.' },
        teacherQuestions: { title: "Domande per l'insegnante", hint: 'da discutere a lezione', jump: "Vai alla sezione {N}: Domande per l'insegnante" },
        reading: { title: 'Lettura', hint: 'leggi ad alta voce', jump: 'Vai alla sezione {N}: Lettura' },
        quickQuiz: { title: 'Comprensione rapida', hint: 'scelta multipla', jump: 'Vai alla sezione {N}: Comprensione rapida' },
        deepQuiz: { title: 'Comprensione', hint: 'scelta multipla', jump: 'Vai alla sezione {N}: Comprensione' },
        grammarQuiz: { title: 'Grammatica', hint: 'scelta multipla', jump: 'Vai alla sezione {N}: Grammatica' },
        vocab: { title: 'Vocabolario', hint: 'trascina e rilascia', jump: 'Vai alla sezione {N}: Vocabolario' },
        openQuestions: { title: 'Domande di discussione', shortTitle: 'Domande', mobileSuffix: ' di discussione', hint: 'rispondi e discuti', jump: 'Vai alla sezione {N}: Domande di discussione' },
        terms: { title: 'Termini', hint: 'glossario di riferimento', jump: 'Vai alla sezione {N}: Termini' },
        relatedLinks: { title: 'Link correlati', hint: 'apri in nuova scheda', jump: 'Vai alla sezione {N}: Link correlati' }
      },
      ui: {
        backLink: 'Indice delle attività',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Navigazione delle sezioni',
        topTitle: 'Torna su',
        bookmarkJumpTitle: 'Vai al segnalibro successivo',
        createdForPrefix: 'creato per',
        createdForLabel: 'creato per',
        themeToggleToDark: 'Passa alla modalità scura',
        themeToggleToLight: 'Passa alla modalità chiara',
        permalinkTitle: 'Copia URL di questa attività',
        permalinkCopied: 'Link copiato',
        audioPlay: 'Riproduci lettura',
        audioPause: 'Metti in pausa la lettura',
        audioSpeed: 'Velocità di riproduzione',
        audioSeekBack: 'Indietro di 5 secondi',
        audioSeekForward: 'Avanti di 5 secondi',
        audioProgress: 'Avanzamento audio',
        vocabViewHint: 'Vedi suggerimento',
        vocabLookupWord: 'Cerca parola su Google',
        vocabCorrectFeedback: 'Corretto!',
        vocabWrongFeedback: 'Riprova',
        discussionLookupTitle: 'Cerca una risposta suggerita su Google',
        lightboxClose: 'Chiudi',
        lightboxZoomIn: 'Ingrandisci',
        lightboxZoomOut: 'Riduci',
        lightboxZoomReset: 'Ripristina zoom',
        lightboxPrev: 'Immagine precedente',
        lightboxNext: 'Immagine successiva',
        lightboxQuestionsHeading: 'Domande su questa immagine',
        resetLabel: 'Reimposta risposte',
        confirmPrompt: 'Vuoi reimpostare tutte le risposte e i segnalibri di questa attività?',
        cancel: 'Annulla',
        confirmYes: 'Sì, reimposta',
        errorTitle: 'Impossibile caricare l’attività',
        errorMissing: 'Nessuna attività specificata. Torna all’indice per sceglierne una.',
        errorLoadFailed: 'I dati di questa attività non sono stati trovati.',
        errorBackLink: 'Torna all’indice delle attività',
        pageTitleSuffix: 'Attività'
      }
    },

    fr: {
      name: 'French',
      nativeName: 'Français',
      colorLight: '#333388',
      colorDark: '#6ea0ff',
      sections: {
        images: { title: 'Images', hint: 'cliquer pour agrandir', jump: 'Aller à la section {N} : Images', empty: "Pas encore d'images." },
        teacherQuestions: { title: 'Questions pour le professeur', hint: 'à aborder en cours', jump: 'Aller à la section {N} : Questions pour le professeur' },
        reading: { title: 'Lecture', hint: 'lire à voix haute', jump: 'Aller à la section {N} : Lecture' },
        quickQuiz: { title: 'Compréhension rapide', hint: 'choix multiple', jump: 'Aller à la section {N} : Compréhension rapide' },
        deepQuiz: { title: 'Compréhension', hint: 'choix multiple', jump: 'Aller à la section {N} : Compréhension' },
        grammarQuiz: { title: 'Grammaire', hint: 'choix multiple', jump: 'Aller à la section {N} : Grammaire' },
        vocab: { title: 'Vocabulaire', hint: 'glisser-déposer', jump: 'Aller à la section {N} : Vocabulaire' },
        openQuestions: { title: 'Questions de discussion', shortTitle: 'Questions', mobileSuffix: ' de discussion', hint: 'répondre et discuter', jump: 'Aller à la section {N} : Questions de discussion' },
        terms: { title: 'Termes', hint: 'glossaire de référence', jump: 'Aller à la section {N} : Termes' },
        relatedLinks: { title: 'Liens associés', hint: 'ouvrir dans un nouvel onglet', jump: 'Aller à la section {N} : Liens associés' }
      },
      ui: {
        backLink: 'Catalogue des activités',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Navigation des sections',
        topTitle: 'Retour en haut',
        bookmarkJumpTitle: 'Aller au signet suivant',
        createdForPrefix: 'créé pour',
        createdForLabel: 'créé pour',
        themeToggleToDark: 'Passer en mode sombre',
        themeToggleToLight: 'Passer en mode clair',
        permalinkTitle: 'Copier le lien de cette activité',
        permalinkCopied: 'Lien copié',
        audioPlay: 'Lire la lecture',
        audioPause: 'Mettre la lecture en pause',
        audioSpeed: 'Vitesse de lecture',
        audioSeekBack: 'Reculer de 5 secondes',
        audioSeekForward: 'Avancer de 5 secondes',
        audioProgress: 'Progression audio',
        vocabViewHint: 'Voir l’indice',
        vocabLookupWord: 'Rechercher le mot sur Google',
        vocabCorrectFeedback: 'Correct !',
        vocabWrongFeedback: 'Réessaie',
        discussionLookupTitle: 'Rechercher une réponse suggérée sur Google',
        lightboxClose: 'Fermer',
        lightboxZoomIn: 'Zoom avant',
        lightboxZoomOut: 'Zoom arrière',
        lightboxZoomReset: 'Réinitialiser le zoom',
        lightboxPrev: 'Image précédente',
        lightboxNext: 'Image suivante',
        lightboxQuestionsHeading: 'Questions sur cette image',
        resetLabel: 'Réinitialiser les réponses',
        confirmPrompt: 'Réinitialiser toutes les réponses et les signets de cette activité ?',
        cancel: 'Annuler',
        confirmYes: 'Oui, réinitialiser',
        errorTitle: 'Impossible de charger l’activité',
        errorMissing: 'Aucune activité spécifiée. Retournez au catalogue pour en choisir une.',
        errorLoadFailed: 'Les données de cette activité sont introuvables.',
        errorBackLink: 'Retour au catalogue des activités',
        pageTitleSuffix: 'Activité'
      }
    },

    nl: {
      name: 'Dutch',
      nativeName: 'Nederlands',
      colorLight: '#d97706',
      colorDark: '#f59e0b',
      sections: {
        images: { title: 'Afbeeldingen', hint: 'klik om te vergroten', jump: 'Ga naar sectie {N}: Afbeeldingen', empty: 'Nog geen afbeeldingen.' },
        teacherQuestions: { title: 'Vragen voor de docent', hint: 'bespreken in de les', jump: 'Ga naar sectie {N}: Vragen voor de docent' },
        reading: { title: 'Lezing', hint: 'hardop lezen', jump: 'Ga naar sectie {N}: Lezing' },
        quickQuiz: { title: 'Snel begrip', hint: 'meerkeuze', jump: 'Ga naar sectie {N}: Snel begrip' },
        deepQuiz: { title: 'Begrip', hint: 'meerkeuze', jump: 'Ga naar sectie {N}: Begrip' },
        grammarQuiz: { title: 'Grammatica', hint: 'meerkeuze', jump: 'Ga naar sectie {N}: Grammatica' },
        vocab: { title: 'Woordenschat', hint: 'slepen en neerzetten', jump: 'Ga naar sectie {N}: Woordenschat' },
        openQuestions: { title: 'Discussievragen', shortTitle: 'Vragen', mobileSuffix: '', hint: 'beantwoorden en bespreken', jump: 'Ga naar sectie {N}: Discussievragen' },
        terms: { title: 'Termen', hint: 'naslagwoordenlijst', jump: 'Ga naar sectie {N}: Termen' },
        relatedLinks: { title: 'Gerelateerde links', hint: 'openen in nieuw tabblad', jump: 'Ga naar sectie {N}: Gerelateerde links' }
      },
      ui: {
        backLink: 'Activiteitenoverzicht',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Sectienavigatie',
        topTitle: 'Terug naar boven',
        bookmarkJumpTitle: 'Ga naar volgende bladwijzer',
        createdForPrefix: 'gemaakt voor',
        createdForLabel: 'gemaakt voor',
        themeToggleToDark: 'Schakel naar donkere modus',
        themeToggleToLight: 'Schakel naar lichte modus',
        permalinkTitle: 'Kopieer link van deze activiteit',
        permalinkCopied: 'Link gekopieerd',
        audioPlay: 'Tekst afspelen',
        audioPause: 'Tekst pauzeren',
        audioSpeed: 'Afspeelsnelheid',
        audioSeekBack: '5 seconden terug',
        audioSeekForward: '5 seconden vooruit',
        audioProgress: 'Audiovoortgang',
        vocabViewHint: 'Bekijk hint',
        vocabLookupWord: 'Zoek woord op Google',
        vocabCorrectFeedback: 'Goed!',
        vocabWrongFeedback: 'Probeer het opnieuw',
        discussionLookupTitle: 'Zoek een voorbeeldantwoord op Google',
        lightboxClose: 'Sluiten',
        lightboxZoomIn: 'Inzoomen',
        lightboxZoomOut: 'Uitzoomen',
        lightboxZoomReset: 'Zoom resetten',
        lightboxPrev: 'Vorige afbeelding',
        lightboxNext: 'Volgende afbeelding',
        lightboxQuestionsHeading: 'Vragen over deze afbeelding',
        resetLabel: 'Antwoorden wissen',
        confirmPrompt: 'Alle antwoorden en bladwijzers voor deze activiteit wissen?',
        cancel: 'Annuleren',
        confirmYes: 'Ja, wissen',
        errorTitle: 'Kan activiteit niet laden',
        errorMissing: 'Geen activiteit opgegeven. Ga terug naar het overzicht om er een te kiezen.',
        errorLoadFailed: 'De gegevens voor deze activiteit zijn niet gevonden.',
        errorBackLink: 'Terug naar het activiteitenoverzicht',
        pageTitleSuffix: 'Activiteit'
      }
    },

    de: {
      name: 'German',
      nativeName: 'Deutsch',
      colorLight: '#7e4402',
      colorDark: '#d99b52',
      sections: {
        images: { title: 'Bilder', hint: 'zum Vergrößern klicken', jump: 'Zu Abschnitt {N}: Bilder', empty: 'Noch keine Bilder.' },
        teacherQuestions: { title: 'Fragen an die Lehrkraft', hint: 'im Unterricht besprechen', jump: 'Zu Abschnitt {N}: Fragen an die Lehrkraft' },
        reading: { title: 'Lesetext', hint: 'laut vorlesen', jump: 'Zu Abschnitt {N}: Lesetext' },
        quickQuiz: { title: 'Schnellverständnis', hint: 'Multiple Choice', jump: 'Zu Abschnitt {N}: Schnellverständnis' },
        deepQuiz: { title: 'Verständnis', hint: 'Multiple Choice', jump: 'Zu Abschnitt {N}: Verständnis' },
        grammarQuiz: { title: 'Grammatik', hint: 'Multiple Choice', jump: 'Zu Abschnitt {N}: Grammatik' },
        vocab: { title: 'Wortschatz', hint: 'Ziehen und Ablegen', jump: 'Zu Abschnitt {N}: Wortschatz' },
        openQuestions: { title: 'Diskussionsfragen', shortTitle: 'Fragen', mobileSuffix: '', hint: 'beantworten und besprechen', jump: 'Zu Abschnitt {N}: Diskussionsfragen' },
        terms: { title: 'Begriffe', hint: 'Referenzglossar', jump: 'Zu Abschnitt {N}: Begriffe' },
        relatedLinks: { title: 'Weiterführende Links', hint: 'in neuem Tab öffnen', jump: 'Zu Abschnitt {N}: Weiterführende Links' }
      },
      ui: {
        backLink: 'Aktivitätenübersicht',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Abschnittsnavigation',
        topTitle: 'Nach oben',
        bookmarkJumpTitle: 'Zum nächsten Lesezeichen',
        createdForPrefix: 'erstellt für',
        createdForLabel: 'erstellt für',
        themeToggleToDark: 'Zum Dunkelmodus wechseln',
        themeToggleToLight: 'Zum Hellmodus wechseln',
        permalinkTitle: 'Link zu dieser Aktivität kopieren',
        permalinkCopied: 'Link kopiert',
        audioPlay: 'Lesetext abspielen',
        audioPause: 'Lesetext pausieren',
        audioSpeed: 'Wiedergabegeschwindigkeit',
        audioSeekBack: '5 Sekunden zurück',
        audioSeekForward: '5 Sekunden vor',
        audioProgress: 'Audiofortschritt',
        vocabViewHint: 'Hinweis anzeigen',
        vocabLookupWord: 'Wort auf Google suchen',
        vocabCorrectFeedback: 'Richtig!',
        vocabWrongFeedback: 'Nochmal versuchen',
        discussionLookupTitle: 'Antwortvorschlag auf Google suchen',
        lightboxClose: 'Schließen',
        lightboxZoomIn: 'Vergrößern',
        lightboxZoomOut: 'Verkleinern',
        lightboxZoomReset: 'Zoom zurücksetzen',
        lightboxPrev: 'Vorheriges Bild',
        lightboxNext: 'Nächstes Bild',
        lightboxQuestionsHeading: 'Fragen zu diesem Bild',
        resetLabel: 'Antworten zurücksetzen',
        confirmPrompt: 'Alle Antworten und Lesezeichen für diese Aktivität zurücksetzen?',
        cancel: 'Abbrechen',
        confirmYes: 'Ja, zurücksetzen',
        errorTitle: 'Aktivität konnte nicht geladen werden',
        errorMissing: 'Keine Aktivität angegeben. Kehre zur Übersicht zurück.',
        errorLoadFailed: 'Die Daten für diese Aktivität wurden nicht gefunden.',
        errorBackLink: 'Zurück zur Übersicht',
        pageTitleSuffix: 'Aktivität'
      }
    },

    pl: {
      name: 'Polish',
      nativeName: 'Polski',
      colorLight: '#b8b8b8',
      colorDark: '#d4d4d8',
      sections: {
        images: { title: 'Obrazy', hint: 'kliknij, aby powiększyć', jump: 'Przejdź do sekcji {N}: Obrazy', empty: 'Nie ma jeszcze obrazów.' },
        teacherQuestions: { title: 'Pytania do nauczyciela', hint: 'do omówienia na lekcji', jump: 'Przejdź do sekcji {N}: Pytania do nauczyciela' },
        reading: { title: 'Czytanie', hint: 'czytaj na głos', jump: 'Przejdź do sekcji {N}: Czytanie' },
        quickQuiz: { title: 'Szybkie rozumienie', hint: 'wielokrotny wybór', jump: 'Przejdź do sekcji {N}: Szybkie rozumienie' },
        deepQuiz: { title: 'Zrozumienie', hint: 'wielokrotny wybór', jump: 'Przejdź do sekcji {N}: Zrozumienie' },
        grammarQuiz: { title: 'Gramatyka', hint: 'wielokrotny wybór', jump: 'Przejdź do sekcji {N}: Gramatyka' },
        vocab: { title: 'Słownictwo', hint: 'przeciągnij i upuść', jump: 'Przejdź do sekcji {N}: Słownictwo' },
        openQuestions: { title: 'Pytania do dyskusji', shortTitle: 'Pytania', mobileSuffix: ' do dyskusji', hint: 'odpowiedz i przedyskutuj', jump: 'Przejdź do sekcji {N}: Pytania do dyskusji' },
        terms: { title: 'Terminy', hint: 'słownik pojęć', jump: 'Przejdź do sekcji {N}: Terminy' },
        relatedLinks: { title: 'Powiązane linki', hint: 'otwórz w nowej karcie', jump: 'Przejdź do sekcji {N}: Powiązane linki' }
      },
      ui: {
        backLink: 'Spis aktywności',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Nawigacja po sekcjach',
        topTitle: 'Powrót na górę',
        bookmarkJumpTitle: 'Przejdź do następnej zakładki',
        createdForPrefix: 'utworzono dla',
        createdForLabel: 'utworzono dla',
        themeToggleToDark: 'Przełącz na tryb ciemny',
        themeToggleToLight: 'Przełącz na tryb jasny',
        permalinkTitle: 'Kopiuj link do tej aktywności',
        permalinkCopied: 'Skopiowano link',
        audioPlay: 'Odtwórz tekst',
        audioPause: 'Wstrzymaj tekst',
        audioSpeed: 'Prędkość odtwarzania',
        audioSeekBack: 'Cofnij o 5 sekund',
        audioSeekForward: 'Przewiń o 5 sekund',
        audioProgress: 'Postęp audio',
        vocabViewHint: 'Pokaż podpowiedź',
        vocabLookupWord: 'Szukaj słowa w Google',
        vocabCorrectFeedback: 'Dobrze!',
        vocabWrongFeedback: 'Spróbuj ponownie',
        discussionLookupTitle: 'Szukaj sugerowanej odpowiedzi w Google',
        lightboxClose: 'Zamknij',
        lightboxZoomIn: 'Powiększ',
        lightboxZoomOut: 'Pomniejsz',
        lightboxZoomReset: 'Resetuj powiększenie',
        lightboxPrev: 'Poprzedni obraz',
        lightboxNext: 'Następny obraz',
        lightboxQuestionsHeading: 'Pytania do tego obrazu',
        resetLabel: 'Resetuj odpowiedzi',
        confirmPrompt: 'Zresetować wszystkie odpowiedzi i zakładki dla tej aktywności?',
        cancel: 'Anuluj',
        confirmYes: 'Tak, resetuj',
        errorTitle: 'Nie udało się załadować aktywności',
        errorMissing: 'Nie podano aktywności. Wróć do spisu, aby ją wybrać.',
        errorLoadFailed: 'Nie znaleziono danych dla tej aktywności.',
        errorBackLink: 'Wróć do spisu aktywności',
        pageTitleSuffix: 'Aktywność'
      }
    },

    ru: {
      name: 'Russian',
      nativeName: 'Русский',
      colorLight: '#3f3f46',
      colorDark: '#a1a1aa',
      sections: {
        images: { title: 'Изображения', hint: 'нажмите для увеличения', jump: 'Перейти к разделу {N}: Изображения', empty: 'Изображений пока нет.' },
        teacherQuestions: { title: 'Вопросы к преподавателю', hint: 'обсудить на уроке', jump: 'Перейти к разделу {N}: Вопросы к преподавателю' },
        reading: { title: 'Чтение', hint: 'читать вслух', jump: 'Перейти к разделу {N}: Чтение' },
        quickQuiz: { title: 'Быстрое понимание', hint: 'множественный выбор', jump: 'Перейти к разделу {N}: Быстрое понимание' },
        deepQuiz: { title: 'Понимание', hint: 'множественный выбор', jump: 'Перейти к разделу {N}: Понимание' },
        grammarQuiz: { title: 'Грамматика', hint: 'множественный выбор', jump: 'Перейти к разделу {N}: Грамматика' },
        vocab: { title: 'Словарь', hint: 'перетащите слова', jump: 'Перейти к разделу {N}: Словарь' },
        openQuestions: { title: 'Вопросы для обсуждения', shortTitle: 'Вопросы', mobileSuffix: ' для обсуждения', hint: 'ответить и обсудить', jump: 'Перейти к разделу {N}: Вопросы для обсуждения' },
        terms: { title: 'Термины', hint: 'справочный глоссарий', jump: 'Перейти к разделу {N}: Термины' },
        relatedLinks: { title: 'Полезные ссылки', hint: 'открыть в новой вкладке', jump: 'Перейти к разделу {N}: Полезные ссылки' }
      },
      ui: {
        backLink: 'Список занятий',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Навигация по разделам',
        topTitle: 'Наверх',
        bookmarkJumpTitle: 'К следующей закладке',
        createdForPrefix: 'создано для',
        createdForLabel: 'создано для',
        themeToggleToDark: 'Переключить на тёмную тему',
        themeToggleToLight: 'Переключить на светлую тему',
        permalinkTitle: 'Скопировать ссылку на занятие',
        permalinkCopied: 'Ссылка скопирована',
        audioPlay: 'Воспроизвести текст',
        audioPause: 'Пауза',
        audioSpeed: 'Скорость воспроизведения',
        audioSeekBack: 'Назад на 5 секунд',
        audioSeekForward: 'Вперёд на 5 секунд',
        audioProgress: 'Прогресс аудио',
        vocabViewHint: 'Показать подсказку',
        vocabLookupWord: 'Найти слово в Google',
        vocabCorrectFeedback: 'Верно!',
        vocabWrongFeedback: 'Попробуйте ещё раз',
        discussionLookupTitle: 'Найти пример ответа в Google',
        lightboxClose: 'Закрыть',
        lightboxZoomIn: 'Увеличить',
        lightboxZoomOut: 'Уменьшить',
        lightboxZoomReset: 'Сбросить масштаб',
        lightboxPrev: 'Предыдущее изображение',
        lightboxNext: 'Следующее изображение',
        lightboxQuestionsHeading: 'Вопросы к изображению',
        resetLabel: 'Сбросить ответы',
        confirmPrompt: 'Сбросить все ответы и закладки для этого занятия?',
        cancel: 'Отмена',
        confirmYes: 'Да, сбросить',
        errorTitle: 'Не удалось загрузить занятие',
        errorMissing: 'Занятие не указано. Вернитесь к списку.',
        errorLoadFailed: 'Данные этого занятия не найдены.',
        errorBackLink: 'Вернуться к списку занятий',
        pageTitleSuffix: 'Занятие'
      }
    },

    el: {
      name: 'Greek',
      nativeName: 'Ελληνικά',
      colorLight: '#0d9488',
      colorDark: '#2dd4bf',
      sections: {
        images: { title: 'Εικόνες', hint: 'κλικ για μεγέθυνση', jump: 'Μετάβαση στην ενότητα {N}: Εικόνες', empty: 'Δεν υπάρχουν ακόμη εικόνες.' },
        teacherQuestions: { title: 'Ερωτήσεις για τον καθηγητή', hint: 'συζήτηση στο μάθημα', jump: 'Μετάβαση στην ενότητα {N}: Ερωτήσεις για τον καθηγητή' },
        reading: { title: 'Ανάγνωση', hint: 'διαβάστε δυνατά', jump: 'Μετάβαση στην ενότητα {N}: Ανάγνωση' },
        quickQuiz: { title: 'Γρήγορη κατανόηση', hint: 'πολλαπλής επιλογής', jump: 'Μετάβαση στην ενότητα {N}: Γρήγορη κατανόηση' },
        deepQuiz: { title: 'Κατανόηση', hint: 'πολλαπλής επιλογής', jump: 'Μετάβαση στην ενότητα {N}: Κατανόηση' },
        grammarQuiz: { title: 'Γραμματική', hint: 'πολλαπλής επιλογής', jump: 'Μετάβαση στην ενότητα {N}: Γραμματική' },
        vocab: { title: 'Λεξιλόγιο', hint: 'σύρετε και αποθέστε', jump: 'Μετάβαση στην ενότητα {N}: Λεξιλόγιο' },
        openQuestions: { title: 'Ερωτήσεις συζήτησης', shortTitle: 'Ερωτήσεις', mobileSuffix: ' συζήτησης', hint: 'απαντήστε και συζητήστε', jump: 'Μετάβαση στην ενότητα {N}: Ερωτήσεις συζήτησης' },
        terms: { title: 'Όροι', hint: 'γλωσσάρι αναφοράς', jump: 'Μετάβαση στην ενότητα {N}: Όροι' },
        relatedLinks: { title: 'Σχετικοί σύνδεσμοι', hint: 'άνοιγμα σε νέα καρτέλα', jump: 'Μετάβαση στην ενότητα {N}: Σχετικοί σύνδεσμοι' }
      },
      ui: {
        backLink: 'Κατάλογος δραστηριοτήτων',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Πλοήγηση ενοτήτων',
        topTitle: 'Επιστροφή στην κορυφή',
        bookmarkJumpTitle: 'Επόμενος σελιδοδείκτης',
        createdForPrefix: 'δημιουργήθηκε για',
        createdForLabel: 'δημιουργήθηκε για',
        themeToggleToDark: 'Εναλλαγή σε σκοτεινό θέμα',
        themeToggleToLight: 'Εναλλαγή σε φωτεινό θέμα',
        permalinkTitle: 'Αντιγραφή συνδέσμου',
        permalinkCopied: 'Ο σύνδεσμος αντιγράφηκε',
        audioPlay: 'Αναπαραγωγή ανάγνωσης',
        audioPause: 'Παύση ανάγνωσης',
        audioSpeed: 'Ταχύτητα αναπαραγωγής',
        audioSeekBack: 'Πίσω 5 δευτερόλεπτα',
        audioSeekForward: 'Μπροστά 5 δευτερόλεπτα',
        audioProgress: 'Πρόοδος ήχου',
        vocabViewHint: 'Προβολή υπόδειξης',
        vocabLookupWord: 'Αναζήτηση λέξης στο Google',
        vocabCorrectFeedback: 'Σωστό!',
        vocabWrongFeedback: 'Δοκιμάστε ξανά',
        discussionLookupTitle: 'Αναζήτηση προτεινόμενης απάντησης στο Google',
        lightboxClose: 'Κλείσιμο',
        lightboxZoomIn: 'Μεγέθυνση',
        lightboxZoomOut: 'Σμίκρυνση',
        lightboxZoomReset: 'Επαναφορά ζουμ',
        lightboxPrev: 'Προηγούμενη εικόνα',
        lightboxNext: 'Επόμενη εικόνα',
        lightboxQuestionsHeading: 'Ερωτήσεις για αυτή την εικόνα',
        resetLabel: 'Επαναφορά απαντήσεων',
        confirmPrompt: 'Επαναφορά όλων των απαντήσεων και σελιδοδεικτών;',
        cancel: 'Ακύρωση',
        confirmYes: 'Ναι, επαναφορά',
        errorTitle: 'Αδυναμία φόρτωσης δραστηριότητας',
        errorMissing: 'Δεν ορίστηκε δραστηριότητα. Επιστρέψτε στον κατάλογο.',
        errorLoadFailed: 'Δεν βρέθηκαν τα δεδομένα της δραστηριότητας.',
        errorBackLink: 'Επιστροφή στον κατάλογο',
        pageTitleSuffix: 'Δραστηριότητα'
      }
    },

    is: {
      name: 'Icelandic',
      nativeName: 'Íslenska',
      colorLight: '#06b6d4',
      colorDark: '#22d3ee',
      sections: {
        images: { title: 'Myndir', hint: 'smelltu til að stækka', jump: 'Fara í kafla {N}: Myndir', empty: 'Engar myndir ennþá.' },
        teacherQuestions: { title: 'Spurningar til kennarans', hint: 'ræða í tíma', jump: 'Fara í kafla {N}: Spurningar til kennarans' },
        reading: { title: 'Lestur', hint: 'lesa upphátt', jump: 'Fara í kafla {N}: Lestur' },
        quickQuiz: { title: 'Fljótlegur skilningur', hint: 'krossaspurningar', jump: 'Fara í kafla {N}: Fljótlegur skilningur' },
        deepQuiz: { title: 'Skilningur', hint: 'krossaspurningar', jump: 'Fara í kafla {N}: Skilningur' },
        grammarQuiz: { title: 'Málfræði', hint: 'krossaspurningar', jump: 'Fara í kafla {N}: Málfræði' },
        vocab: { title: 'Orðaforði', hint: 'draga og sleppa', jump: 'Fara í kafla {N}: Orðaforði' },
        openQuestions: { title: 'Umræðuspurningar', shortTitle: 'Spurningar', mobileSuffix: '', hint: 'svara og ræða', jump: 'Fara í kafla {N}: Umræðuspurningar' },
        terms: { title: 'Hugtök', hint: 'orðasafn til viðmiðunar', jump: 'Fara í kafla {N}: Hugtök' },
        relatedLinks: { title: 'Tengdir hlekkir', hint: 'opna í nýjum flipa', jump: 'Fara í kafla {N}: Tengdir hlekkir' }
      },
      ui: {
        backLink: 'Yfirlit verkefna',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Kaflayfirlit',
        topTitle: 'Fara efst',
        bookmarkJumpTitle: 'Fara í næsta bókamerki',
        createdForPrefix: 'búið til fyrir',
        createdForLabel: 'búið til fyrir',
        themeToggleToDark: 'Skipta í dökkt þema',
        themeToggleToLight: 'Skipta í ljóst þema',
        permalinkTitle: 'Afrita tengil á verkefni',
        permalinkCopied: 'Tengill afritaður',
        audioPlay: 'Spila lestur',
        audioPause: 'Hlé á lestri',
        audioSpeed: 'Spilunarhraði',
        audioSeekBack: 'Til baka um 5 sekúndur',
        audioSeekForward: 'Áfram um 5 sekúndur',
        audioProgress: 'Staða hljóðs',
        vocabViewHint: 'Sjá vísbendingu',
        vocabLookupWord: 'Leita að orði á Google',
        vocabCorrectFeedback: 'Rétt!',
        vocabWrongFeedback: 'Reyndu aftur',
        discussionLookupTitle: 'Leita að tillögu að svari á Google',
        lightboxClose: 'Loka',
        lightboxZoomIn: 'Aðdráttur',
        lightboxZoomOut: 'Útdráttur',
        lightboxZoomReset: 'Endurstilla aðdrátt',
        lightboxPrev: 'Fyrri mynd',
        lightboxNext: 'Næsta mynd',
        lightboxQuestionsHeading: 'Spurningar um þessa mynd',
        resetLabel: 'Endurstilla svör',
        confirmPrompt: 'Endurstilla öll svör og bókamerki fyrir þetta verkefni?',
        cancel: 'Hætta við',
        confirmYes: 'Já, endurstilla',
        errorTitle: 'Gat ekki hlaðið verkefni',
        errorMissing: 'Ekkert verkefni var tilgreint. Farðu aftur í yfirlitið.',
        errorLoadFailed: 'Gögn fyrir þetta verkefni fundust ekki.',
        errorBackLink: 'Til baka í yfirlitið',
        pageTitleSuffix: 'Verkefni'
      }
    },

    da: {
      name: 'Danish',
      nativeName: 'Dansk',
      colorLight: '#ff1493',
      colorDark: '#ff69b4',
      sections: {
        images: { title: 'Billeder', hint: 'klik for at forstørre', jump: 'Gå til afsnit {N}: Billeder', empty: 'Ingen billeder endnu.' },
        teacherQuestions: { title: 'Spørgsmål til læreren', hint: 'gennemgås i timen', jump: 'Gå til afsnit {N}: Spørgsmål til læreren' },
        reading: { title: 'Læsning', hint: 'læs højt', jump: 'Gå til afsnit {N}: Læsning' },
        quickQuiz: { title: 'Hurtig forståelse', hint: 'multiple choice', jump: 'Gå til afsnit {N}: Hurtig forståelse' },
        deepQuiz: { title: 'Forståelse', hint: 'multiple choice', jump: 'Gå til afsnit {N}: Forståelse' },
        grammarQuiz: { title: 'Grammatik', hint: 'multiple choice', jump: 'Gå til afsnit {N}: Grammatik' },
        vocab: { title: 'Ordforråd', hint: 'træk og slip', jump: 'Gå til afsnit {N}: Ordforråd' },
        openQuestions: { title: 'Diskussionsspørgsmål', shortTitle: 'Spørgsmål', mobileSuffix: '', hint: 'svar og diskuter', jump: 'Gå til afsnit {N}: Diskussionsspørgsmål' },
        terms: { title: 'Begreber', hint: 'referenceordliste', jump: 'Gå til afsnit {N}: Begreber' },
        relatedLinks: { title: 'Relaterede links', hint: 'åbn i ny fane', jump: 'Gå til afsnit {N}: Relaterede links' }
      },
      ui: {
        backLink: 'Aktivitetsoversigt',
        navActivities: 'activities',
        navNotes: 'notes',
        sectionNavAria: 'Afsnitsnavigation',
        topTitle: 'Tilbage til toppen',
        bookmarkJumpTitle: 'Gå til næste bogmærke',
        createdForPrefix: 'oprettet til',
        createdForLabel: 'oprettet til',
        themeToggleToDark: 'Skift til mørk tilstand',
        themeToggleToLight: 'Skift til lys tilstand',
        permalinkTitle: 'Kopiér link til denne aktivitet',
        permalinkCopied: 'Link kopieret',
        audioPlay: 'Afspil læsning',
        audioPause: 'Sæt læsning på pause',
        audioSpeed: 'Afspilningshastighed',
        audioSeekBack: '5 sekunder tilbage',
        audioSeekForward: '5 sekunder frem',
        audioProgress: 'Lydfremdrift',
        vocabViewHint: 'Se hint',
        vocabLookupWord: 'Slå ord op på Google',
        vocabCorrectFeedback: 'Rigtigt!',
        vocabWrongFeedback: 'Prøv igen',
        discussionLookupTitle: 'Slå et forslag til svar op på Google',
        lightboxClose: 'Luk',
        lightboxZoomIn: 'Zoom ind',
        lightboxZoomOut: 'Zoom ud',
        lightboxZoomReset: 'Nulstil zoom',
        lightboxPrev: 'Forrige billede',
        lightboxNext: 'Næste billede',
        lightboxQuestionsHeading: 'Spørgsmål til dette billede',
        resetLabel: 'Nulstil svar',
        confirmPrompt: 'Nulstil alle svar og bogmærker for denne aktivitet?',
        cancel: 'Annuller',
        confirmYes: 'Ja, nulstil',
        errorTitle: 'Kunne ikke indlæse aktiviteten',
        errorMissing: 'Ingen aktivitet angivet. Gå tilbage til oversigten.',
        errorLoadFailed: 'Data for denne aktivitet blev ikke fundet.',
        errorBackLink: 'Tilbage til aktivitetsoversigten',
        pageTitleSuffix: 'Aktivitet'
      }
    }
  };
})();
