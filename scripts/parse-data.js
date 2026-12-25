const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const SITE_ORIGIN = 'https://language-learning-activities.vercel.app';
const ROOT_DIR = path.resolve(__dirname, '..');
const TOPICS_DIR = path.join(ROOT_DIR, 'topics');
const IMPORT_IMAGES_DIR = path.join(ROOT_DIR, 'import-images');
const LEGACY_IMAGEPARSE_DIR = path.join(ROOT_DIR, 'imageparse');
const IMPORT_TEXT_DIR = path.join(ROOT_DIR, 'import-text');
const IMPORT_DPOD_PATH = path.join(IMPORT_TEXT_DIR, 'import.dpod.txt');
const NOTES_DATA_DIR = path.join(ROOT_DIR, 'data', 'notes');
const NOTES_DIR = path.join(ROOT_DIR, 'notes');
const NOTES_HTML_PATH = path.join(NOTES_DIR, 'index.html');
const SUPPORTED_EXTS = new Set(['.jpg', '.png', '.gif']);

const SECTION_QUESTIONS_I18N = {
  es: {
    sectionTitle: 'Preguntas para el profesor',
    actionHint: 'revisar en clase',
    jumpTitle: 'Ir a Sección {N}: Preguntas para el profesor',
    topTitle: 'Volver al inicio'
  },
  en: {
    sectionTitle: 'Questions for the Teacher',
    actionHint: 'discuss in class',
    jumpTitle: 'Go to Section {N}: Questions for the Teacher',
    topTitle: 'Back to top'
  },
  de: {
    sectionTitle: 'Fragen an die Lehrkraft',
    actionHint: 'im Unterricht besprechen',
    jumpTitle: 'Zu Abschnitt {N}: Fragen an die Lehrkraft',
    topTitle: 'Nach oben'
  },
  fr: {
    sectionTitle: 'Questions pour le professeur',
    actionHint: 'à aborder en cours',
    jumpTitle: 'Aller à la section {N} : Questions pour le professeur',
    topTitle: 'Retour en haut'
  },
  it: {
    sectionTitle: "Domande per l'insegnante",
    actionHint: 'da discutere a lezione',
    jumpTitle: "Vai alla sezione {N}: Domande per l'insegnante",
    topTitle: 'Torna su'
  },
  nl: {
    sectionTitle: 'Vragen voor de docent',
    actionHint: 'bespreken in de les',
    jumpTitle: 'Ga naar sectie {N}: Vragen voor de docent',
    topTitle: 'Terug naar boven'
  },
  pl: {
    sectionTitle: 'Pytania do nauczyciela',
    actionHint: 'do omówienia na lekcji',
    jumpTitle: 'Przejdź do sekcji {N}: Pytania do nauczyciela',
    topTitle: 'Powrót na górę'
  },
  ru: {
    sectionTitle: 'Вопросы к преподавателю',
    actionHint: 'обсудить на уроке',
    jumpTitle: 'Перейти к разделу {N}: Вопросы к преподавателю',
    topTitle: 'Наверх'
  },
  el: {
    sectionTitle: 'Ερωτήσεις για τον καθηγητή',
    actionHint: 'συζήτηση στο μάθημα',
    jumpTitle: 'Μετάβαση στην ενότητα {N}: Ερωτήσεις για τον καθηγητή',
    topTitle: 'Επιστροφή στην κορυφή'
  },
  is: {
    sectionTitle: 'Spurningar til kennarans',
    actionHint: 'ræða í tíma',
    jumpTitle: 'Fara í kafla {N}: Spurningar til kennarans',
    topTitle: 'Fara efst'
  },
  da: {
    sectionTitle: 'Spørgsmål til læreren',
    actionHint: 'gennemgås i timen',
    jumpTitle: 'Gå til afsnit {N}: Spørgsmål til læreren',
    topTitle: 'Tilbage til toppen'
  }
};

const SECTION_RELATED_LINKS_I18N = {
  es: {
    sectionTitle: 'Enlaces relacionados',
    actionHint: 'abrir en nueva pestaña',
    jumpTitle: 'Ir a Sección {N}: Enlaces relacionados',
    topTitle: 'Volver al inicio'
  },
  en: {
    sectionTitle: 'Related Links',
    actionHint: 'open in new tab',
    jumpTitle: 'Go to Section {N}: Related Links',
    topTitle: 'Back to top'
  },
  de: {
    sectionTitle: 'Weiterführende Links',
    actionHint: 'in neuem Tab öffnen',
    jumpTitle: 'Zu Abschnitt {N}: Weiterführende Links',
    topTitle: 'Nach oben'
  },
  fr: {
    sectionTitle: 'Liens associés',
    actionHint: 'ouvrir dans un nouvel onglet',
    jumpTitle: 'Aller à la section {N} : Liens associés',
    topTitle: 'Retour en haut'
  },
  it: {
    sectionTitle: 'Link correlati',
    actionHint: 'apri in nuova scheda',
    jumpTitle: 'Vai alla sezione {N}: Link correlati',
    topTitle: 'Torna su'
  },
  nl: {
    sectionTitle: 'Gerelateerde links',
    actionHint: 'openen in nieuw tabblad',
    jumpTitle: 'Ga naar sectie {N}: Gerelateerde links',
    topTitle: 'Terug naar boven'
  },
  pl: {
    sectionTitle: 'Powiązane linki',
    actionHint: 'otwórz w nowej karcie',
    jumpTitle: 'Przejdź do sekcji {N}: Powiązane linki',
    topTitle: 'Powrót na górę'
  },
  ru: {
    sectionTitle: 'Полезные ссылки',
    actionHint: 'открыть в новой вкладке',
    jumpTitle: 'Перейти к разделу {N}: Полезные ссылки',
    topTitle: 'Наверх'
  },
  el: {
    sectionTitle: 'Σχετικοί σύνδεσμοι',
    actionHint: 'άνοιγμα σε νέα καρτέλα',
    jumpTitle: 'Μετάβαση στην ενότητα {N}: Σχετικοί σύνδεσμοι',
    topTitle: 'Επιστροφή στην κορυφή'
  },
  is: {
    sectionTitle: 'Tengdir hlekkir',
    actionHint: 'opna í nýjum flipa',
    jumpTitle: 'Fara í kafla {N}: Tengdir hlekkir',
    topTitle: 'Fara efst'
  },
  da: {
    sectionTitle: 'Relaterede links',
    actionHint: 'åbn i ny fane',
    jumpTitle: 'Gå til afsnit {N}: Relaterede links',
    topTitle: 'Tilbage til toppen'
  }
};

const SECTION_IMAGES_I18N = {
  es: {
    sectionTitle: 'Imágenes',
    actionHint: 'clic para ampliar',
    jumpTitle: 'Ir a Sección {N}: Imágenes',
    topTitle: 'Volver al inicio'
  },
  en: {
    sectionTitle: 'Images',
    actionHint: 'click to enlarge',
    jumpTitle: 'Go to Section {N}: Images',
    topTitle: 'Back to top'
  },
  de: {
    sectionTitle: 'Bilder',
    actionHint: 'zum Vergrößern klicken',
    jumpTitle: 'Zu Abschnitt {N}: Bilder',
    topTitle: 'Nach oben'
  },
  fr: {
    sectionTitle: 'Images',
    actionHint: 'cliquer pour agrandir',
    jumpTitle: 'Aller à la section {N} : Images',
    topTitle: 'Retour en haut'
  },
  it: {
    sectionTitle: 'Immagini',
    actionHint: 'clicca per ingrandire',
    jumpTitle: 'Vai alla sezione {N}: Immagini',
    topTitle: 'Torna su'
  },
  nl: {
    sectionTitle: 'Afbeeldingen',
    actionHint: 'klik om te vergroten',
    jumpTitle: 'Ga naar sectie {N}: Afbeeldingen',
    topTitle: 'Terug naar boven'
  },
  pl: {
    sectionTitle: 'Obrazy',
    actionHint: 'kliknij, aby powiększyć',
    jumpTitle: 'Przejdź do sekcji {N}: Obrazy',
    topTitle: 'Powrót na górę'
  },
  ru: {
    sectionTitle: 'Изображения',
    actionHint: 'нажмите для увеличения',
    jumpTitle: 'Перейти к разделу {N}: Изображения',
    topTitle: 'Наверх'
  },
  el: {
    sectionTitle: 'Εικόνες',
    actionHint: 'κλικ για μεγέθυνση',
    jumpTitle: 'Μετάβαση στην ενότητα {N}: Εικόνες',
    topTitle: 'Επιστροφή στην κορυφή'
  },
  is: {
    sectionTitle: 'Myndir',
    actionHint: 'smelltu til að stækka',
    jumpTitle: 'Fara í kafla {N}: Myndir',
    topTitle: 'Fara efst'
  },
  da: {
    sectionTitle: 'Billeder',
    actionHint: 'klik for at forstørre',
    jumpTitle: 'Gå til afsnit {N}: Billeder',
    topTitle: 'Tilbage til toppen'
  }
};

const SECTION_READING_I18N = {
  es: 'Lectura',
  en: 'Reading',
  de: 'Lesetext',
  fr: 'Lecture',
  it: 'Lettura',
  nl: 'Lezing',
  pl: 'Czytanie',
  ru: 'Чтение',
  el: 'Ανάγνωση',
  is: 'Lestur',
  da: 'Læsning'
};

const SECTION_VOCAB_I18N = {
  es: 'Vocabulario',
  en: 'Vocabulary',
  de: 'Wortschatz',
  fr: 'Vocabulaire',
  it: 'Vocabolario',
  nl: 'Woordenschat',
  pl: 'Słownictwo',
  ru: 'Словарь',
  el: 'Λεξιλόγιο',
  is: 'Orðaforði',
  da: 'Ordforråd'
};

const SECTION_QUICK_QUIZ_I18N = {
  es: 'Comprensión rápida',
  en: 'Quick Comprehension',
  de: 'Schnellverständnis',
  fr: 'Compréhension rapide',
  it: 'Comprensione rapida',
  nl: 'Snel begrip',
  pl: 'Szybkie rozumienie',
  ru: 'Быстрое понимание',
  el: 'Γρήγορη κατανόηση',
  is: 'Fljótlegur skilningur',
  da: 'Hurtig forståelse'
};

const SECTION_QUIZ_I18N = {
  es: 'Comprensión',
  en: 'Comprehension',
  de: 'Verständnis',
  fr: 'Compréhension',
  it: 'Comprensione',
  nl: 'Begrip',
  pl: 'Zrozumienie',
  ru: 'Понимание',
  el: 'Κατανόηση',
  is: 'Skilningur',
  da: 'Forståelse'
};

const SECTION_GRAMMAR_QUIZ_I18N = {
  es: 'Gramática',
  en: 'Grammar',
  de: 'Grammatik',
  fr: 'Grammaire',
  it: 'Grammatica',
  nl: 'Grammatica',
  pl: 'Gramatyka',
  ru: 'Грамматика',
  el: 'Γραμματική',
  is: 'Málfræði',
  da: 'Grammatik'
};


const SECTION_INSTRUCTIONS_LABEL_I18N = {
  es: 'INSTRUCCIONES',
  en: 'INSTRUCTIONS',
  de: 'ANLEITUNG',
  fr: 'CONSIGNES',
  it: 'ISTRUZIONI',
  nl: 'INSTRUCTIES',
  pl: 'INSTRUKCJE',
  ru: 'ИНСТРУКЦИИ',
  el: 'ΟΔΗΓΙΕΣ',
  is: 'LEIÐBEININGAR',
  da: 'INSTRUKTIONER'
};

const SECTION_INSTRUCTIONS_TEXT_I18N = {
  questions: {
    es: 'Estas son preguntas generales sobre el texto que tengas y que puedes aclarar con tu profesor aquí antes de leer el texto en voz alta.',
    en: 'These are general questions about the text that the student has which can be cleared up here before reading the text aloud.',
    de: 'Dies sind allgemeine Fragen zum Text, die vor dem lauten Vorlesen mit der Lehrkraft geklärt werden können.'
  },
  images: {
    es: 'Estas son imágenes de cosas y conceptos mencionados en el texto. <span class="desktop-only-inline">Arrastra y suelta las etiquetas sobre las fotos correctas.</span><span class="mobile-only-inline">Toca cualquier imagen para ampliarla y conversar sobre ella con tu profesor.</span>',
    en: 'These are images of places and things mentioned in the text. <span class="desktop-only-inline">Drag and drop the labels onto the correct photos as you discuss them with your professor.</span><span class="mobile-only-inline">Tap any image to enlarge it and discuss it with your professor.</span>',
    de: 'Dies sind Bilder zu Orten und Dingen aus dem Text. <span class="desktop-only-inline">Ziehe die Beschriftungen auf die passenden Fotos, während du sie mit deiner Lehrkraft besprichst.</span><span class="mobile-only-inline">Tippe auf ein beliebiges Bild, um es zu vergrößern und mit deiner Lehrkraft zu besprechen.</span>'
  },
  imagesDesktop: {
    es: 'Estas son imágenes de cosas y conceptos mencionados en el texto. Arrastra y suelta las etiquetas sobre las fotos correctas.',
    en: 'These are images of places and things mentioned in the text. Drag and drop the labels onto the correct photos as you discuss them with your professor.',
    de: 'Dies sind Bilder zu Orten und Dingen aus dem Text. Ziehe die Beschriftungen auf die passenden Fotos, während du sie mit deiner Lehrkraft besprichst.'
  },
  imagesMobile: {
    es: 'Estas son imágenes de cosas y conceptos mencionados en el texto. Míralas y conversa sobre ellas con tu profesor.',
    en: 'These are images of places and things mentioned in the text. Discuss them with your professor.',
    de: 'Dies sind Bilder zu Orten und Dingen aus dem Text. Schau sie dir an und besprich sie mit deiner Lehrkraft.'
  },
  vocab: {
    es: 'Arrastra y suelta las palabras en sus definiciones correctas y lee el texto.',
    en: 'Drag and drop the words to their correct definitions and read the text. Your professor will correct your pronunciation and help you understand the words.',
    de: 'Ziehe die Wörter zu ihren passenden Definitionen und lies den Text. Deine Lehrkraft korrigiert deine Aussprache und hilft dir, die Wörter zu verstehen.'
  },
  reading: {
    es: 'Lee este texto en voz alta. Tu profesor te corregirá en tiempo real.',
    en: 'Read this text aloud. Your tutor will correct you in real time.',
    de: 'Lies diesen Text laut vor. Deine Lehrkraft korrigiert dich in Echtzeit.'
  },
  comprehension: {
    es: 'Comenta las preguntas con tu profesor y encuentra la respuesta correcta.',
    en: 'Discuss the questions with your teacher and find the correct answer.',
    de: 'Besprich die Fragen mit deiner Lehrkraft und finde die richtige Antwort.'
  },
  discuss: {
    es: 'El profesor y el estudiante se turnan para responder a las preguntas.',
    en: 'Professor and student take turns answering the questions.',
    de: 'Lehrkraft und Lernende beantworten die Fragen abwechselnd.'
  }
};

const SECTION_DISCUSS_I18N = {
  es: 'Preguntas',
  en: 'Questions',
  de: 'Fragen',
  fr: 'Questions',
  it: 'Domande',
  nl: 'Vragen',
  pl: 'Pytania',
  ru: 'Вопросы',
  el: 'Ερωτήσεις',
  is: 'Spurningar',
  da: 'Spørgsmål'
};

function normalize(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function extractCreatedDateFromHtml(html) {
  const metaMatch = html.match(/<meta\s+name=["']activity-created["']\s+content=["'](\d{4}-\d{2}-\d{2})["'][^>]*>/i)
    || html.match(/<meta\s+content=["'](\d{4}-\d{2}-\d{2})["']\s+name=["']activity-created["'][^>]*>/i);
  return metaMatch ? metaMatch[1] : null;
}

function extractActivityUserFromHtml(html) {
  const metaMatch = html.match(/<meta\s+name=["']activity-user["']\s+content=["']([^"']+)["'][^>]*>/i)
    || html.match(/<meta\s+content=["']([^"']+)["']\s+name=["']activity-user["'][^>]*>/i);
  return metaMatch ? metaMatch[1].trim().toLowerCase() : null;
}

function parseUserCliArgs(argv) {
  const byFolder = new Map();
  let defaultUser = null;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    let val = null;
    if (arg === '--user' && i + 1 < argv.length) {
      val = argv[++i];
    } else if (arg.startsWith('--user=')) {
      val = arg.slice('--user='.length);
    }
    if (!val) continue;
    const eqIdx = val.indexOf('=');
    if (eqIdx > 0) {
      const folder = val.slice(0, eqIdx).trim().toLowerCase();
      const user = val.slice(eqIdx + 1).trim().toLowerCase();
      if (folder && user) byFolder.set(folder, user);
    } else {
      const user = val.trim().toLowerCase();
      if (user) defaultUser = user;
    }
  }

  return { byFolder, defaultUser };
}

function askQuestion(rl, question) {
  return new Promise(resolve => rl.question(question, resolve));
}

async function assignMissingActivityUsers(activities, userConfigMap, cliUserOpts = { byFolder: new Map(), defaultUser: null }) {
  const usersByTargetLang = new Map();
  const allUsers = [];
  for (const [user, cfg] of userConfigMap.entries()) {
    allUsers.push(user);
    if (!cfg || !cfg.targetLang) continue;
    if (!usersByTargetLang.has(cfg.targetLang)) {
      usersByTargetLang.set(cfg.targetLang, []);
    }
    usersByTargetLang.get(cfg.targetLang).push(user);
  }

  // Apply explicit per-folder CLI overrides first (e.g., --user bankerinbrazil=thalles or --user siliconvalleybug=none)
  for (const act of activities) {
    const override = cliUserOpts.byFolder.get(act.folderName.toLowerCase());
    if (override) {
      act.assignedUser = override;
      console.log(`Assigned user ${override} to topics/${act.folderName} (from --user).`);
    }
  }

  const needsPrompt = [];
  for (const act of activities) {
    if (act.assignedUser) continue;
    const targetLang = String(act.lang || '').trim().toLowerCase();
    const candidates = usersByTargetLang.get(targetLang) || [];

    if (candidates.length === 1) {
      act.assignedUser = candidates[0];
      console.log(`Assigned user ${candidates[0]} to topics/${act.folderName}.`);
    } else if (cliUserOpts.defaultUser) {
      act.assignedUser = cliUserOpts.defaultUser;
      console.log(`Assigned user ${cliUserOpts.defaultUser} to topics/${act.folderName} (from --user).`);
    } else {
      needsPrompt.push({ act, targetLang, candidates });
    }
  }

  if (needsPrompt.length === 0) return;

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    for (const { act, targetLang, candidates } of needsPrompt) {
      const candText = candidates.length > 0 ? `candidates: ${candidates.join(', ')}` : 'no configured users for language';
      console.warn(`Warning: topics/${act.folderName} (${targetLang || 'unknown'}) has no assigned user (${candText}). Pass --user ${act.folderName}=<user|none> or run interactively.`);
    }
    return;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (const { act, targetLang, candidates } of needsPrompt) {
      const options = candidates.length > 0 ? candidates : allUsers;
      console.log(`\nActivity "topics/${act.folderName}" ("${act.title}", lang: ${targetLang || 'unknown'}) needs a user:`);
      options.forEach((u, idx) => console.log(`  ${idx + 1}) ${u}`));
      console.log('  0) none (no user — do not ask again)');
      console.log('  Enter) skip for now');

      let resolved = false;
      while (!resolved) {
        const rawAnswer = (await askQuestion(rl, 'Choose user number, username, "none", or press Enter to skip: ')).trim().toLowerCase();
        if (!rawAnswer || rawAnswer === 'skip') {
          console.log(`Skipped user assignment for topics/${act.folderName}.`);
          resolved = true;
        } else if (rawAnswer === '0' || rawAnswer === 'none' || rawAnswer === 'null') {
          act.assignedUser = 'none';
          console.log(`Marked topics/${act.folderName} as unassigned (none).`);
          resolved = true;
        } else if (/^\d+$/.test(rawAnswer)) {
          const idx = parseInt(rawAnswer, 10) - 1;
          if (idx >= 0 && idx < options.length) {
            act.assignedUser = options[idx];
            console.log(`Assigned user ${options[idx]} to topics/${act.folderName}.`);
            resolved = true;
          } else {
            console.log(`Invalid choice "${rawAnswer}". Please enter 0-${options.length} or a username.`);
          }
        } else if (userConfigMap.has(rawAnswer)) {
          act.assignedUser = rawAnswer;
          console.log(`Assigned user ${rawAnswer} to topics/${act.folderName}.`);
          resolved = true;
        } else {
          console.log(`Unknown user "${rawAnswer}". Configured users: ${allUsers.join(', ')}.`);
        }
      }
    }
  } finally {
    rl.close();
  }
}

function assignMissingActivityDates(activities) {
  let latestDate = null;
  for (const act of activities) {
    if (act.createdDate && (!latestDate || act.createdDate > latestDate)) {
      latestDate = act.createdDate;
    }
  }

  // Walk oldest to newest (reverse catalog order) so older activities keep their dates
  // and any missing or duplicate dates advance strictly to latestDate + 1 day.
  const ordered = [...activities].reverse();
  const seenDates = new Set();
  const today = getLocalTodayIso();

  for (const act of ordered) {
    if (act.createdDate && !seenDates.has(act.createdDate)) {
      seenDates.add(act.createdDate);
      continue;
    }

    const prevDate = act.createdDate;
    const assigned = latestDate ? addDaysIso(latestDate, 1) : today;
    act.createdDate = assigned;
    if (!latestDate || assigned > latestDate) {
      latestDate = assigned;
    }
    seenDates.add(assigned);
    if (prevDate) {
      console.log(`Reassigned duplicate creation date ${prevDate} -> ${assigned} for topics/${act.folderName}.`);
    } else {
      console.log(`Assigned creation date ${assigned} to topics/${act.folderName}.`);
    }
  }
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]*>/g, '').trim();
}

function capitalizeFirstWord(title) {
  const str = String(title || '').normalize('NFC').trim();
  if (!str) return '';
  // Preserve intentional lower-camelCase brand names like "jQuery"
  if (/^\p{Ll}\p{Lu}/u.test(str)) return str;
  return str.replace(/^([^\p{L}]*)(\p{L})/u, (_, prefix, firstChar) => prefix + firstChar.toLocaleUpperCase());
}

function formatImageTitle(rawName) {
  const formatted = String(rawName || '')
    .normalize('NFC')
    .split(/[_\s]+/)
    .filter(Boolean)
    .join(' ');
  return capitalizeFirstWord(formatted);
}

function cleanImageSlug(rawName) {
  return normalize(rawName).replace(/[_\s,()'’‘`´"]+/g, '');
}

function getFileShortHash(filePath) {
  try {
    const buf = fs.readFileSync(filePath);
    return crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  } catch (e) {
    return '';
  }
}

function getImageDimensions(filePath) {
  try {
    const buf = fs.readFileSync(filePath);
    if (!buf || buf.length < 10) return { width: 200, height: 150 };

    // PNG
    if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      if (width > 0 && height > 0) return { width, height };
    }

    // GIF
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
      const width = buf.readUInt16LE(6);
      const height = buf.readUInt16LE(8);
      if (width > 0 && height > 0) return { width, height };
    }

    // JPEG (with EXIF orientation support)
    if (buf[0] === 0xFF && buf[1] === 0xD8) {
      let offset = 2;
      let exifOrientation = 1;

      while (offset + 3 < buf.length) {
        if (buf[offset] !== 0xFF) {
          offset++;
          continue;
        }
        while (offset < buf.length && buf[offset] === 0xFF) {
          offset++;
        }
        if (offset >= buf.length) break;
        const marker = buf[offset++];

        if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
          continue;
        }
        if (marker === 0xD9 || marker === 0xDA) {
          break;
        }
        if (offset + 1 >= buf.length) break;
        const segLen = buf.readUInt16BE(offset);
        if (segLen < 2 || offset + segLen > buf.length) break;

        // APP1 EXIF orientation check
        if (marker === 0xE1 && segLen >= 16 &&
            buf[offset + 2] === 0x45 && buf[offset + 3] === 0x78 &&
            buf[offset + 4] === 0x69 && buf[offset + 5] === 0x66 &&
            buf[offset + 6] === 0x00 && buf[offset + 7] === 0x00) {
          const tiff = offset + 8;
          const little = buf[tiff] === 0x49 && buf[tiff + 1] === 0x49;
          const readU16 = pos => little ? buf.readUInt16LE(pos) : buf.readUInt16BE(pos);
          const readU32 = pos => little ? buf.readUInt32LE(pos) : buf.readUInt32BE(pos);
          if (tiff + 8 <= offset + segLen) {
            const ifdOffset = readU32(tiff + 4);
            const dirStart = tiff + ifdOffset;
            if (dirStart + 2 <= offset + segLen) {
              const entries = readU16(dirStart);
              for (let i = 0; i < entries; i++) {
                const entryPos = dirStart + 2 + i * 12;
                if (entryPos + 12 > offset + segLen) break;
                if (readU16(entryPos) === 0x0112) {
                  exifOrientation = readU16(entryPos + 8);
                  break;
                }
              }
            }
          }
        }

        // SOF markers
        if (marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
          if (offset + 6 < buf.length) {
            let height = buf.readUInt16BE(offset + 3);
            let width = buf.readUInt16BE(offset + 5);
            if (exifOrientation >= 5 && exifOrientation <= 8) {
              const tmp = width;
              width = height;
              height = tmp;
            }
            if (width > 0 && height > 0) return { width, height };
          }
        }

        offset += segLen;
      }
    }
  } catch (e) {}
  return { width: 200, height: 150 };
}

function ensureNoHyphenTopicDirs() {
  if (!fs.existsSync(TOPICS_DIR)) return;
  const entries = fs.readdirSync(TOPICS_DIR, { withFileTypes: true });
  const rootIndexPath = path.join(ROOT_DIR, 'index.html');
  let rootIndexHtml = fs.existsSync(rootIndexPath) ? fs.readFileSync(rootIndexPath, 'utf8') : '';
  let rootIndexChanged = false;

  for (const entry of entries) {
    if (entry.isDirectory() && entry.name.includes('-')) {
      const oldName = entry.name;
      const oldPath = path.join(TOPICS_DIR, oldName);
      const oldIndexPath = path.join(oldPath, 'index.html');
      if (fs.existsSync(oldIndexPath)) {
        const oldHtml = fs.readFileSync(oldIndexPath, 'utf8');
        if (oldHtml.includes('data-redirect-page="true"')) {
          continue;
        }
      }
      const newName = oldName.replace(/-/g, '');
      const newPath = path.join(TOPICS_DIR, newName);
      if (!fs.existsSync(newPath)) {
        fs.renameSync(oldPath, newPath);
        console.log(`Renamed activity folder: topics/${oldName} -> topics/${newName}`);
        if (rootIndexHtml.includes(`topics/${oldName}/`)) {
          rootIndexHtml = rootIndexHtml.split(`topics/${oldName}/`).join(`topics/${newName}/`);
          rootIndexChanged = true;
        }
      }
    }
  }

  if (rootIndexChanged) {
    fs.writeFileSync(rootIndexPath, rootIndexHtml, 'utf8');
    console.log('Updated topic links in root index.html');
  }
}

function ensureImportImagesDir() {
  if (fs.existsSync(LEGACY_IMAGEPARSE_DIR) && !fs.existsSync(IMPORT_IMAGES_DIR)) {
    fs.renameSync(LEGACY_IMAGEPARSE_DIR, IMPORT_IMAGES_DIR);
    console.log('Renamed folder: imageparse -> import-images');
  } else if (!fs.existsSync(IMPORT_IMAGES_DIR)) {
    fs.mkdirSync(IMPORT_IMAGES_DIR, { recursive: true });
  }
}

function getCatalogTopicOrder() {
  const rootIndexPath = path.join(ROOT_DIR, 'index.html');
  if (!fs.existsSync(rootIndexPath)) return [];
  const html = fs.readFileSync(rootIndexPath, 'utf8');
  const matches = Array.from(html.matchAll(/topics\/([a-zA-Z0-9]+)(?:\/index\.html|\/)?(?=['"])/g), m => m[1].toLowerCase());
  return [...new Set(matches)];
}

function loadActivities() {
  if (!fs.existsSync(TOPICS_DIR)) return [];
  const entries = fs.readdirSync(TOPICS_DIR, { withFileTypes: true });
  const activities = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folderName = entry.name;
    const folderPath = path.join(TOPICS_DIR, folderName);
    const indexPath = path.join(folderPath, 'index.html');
    if (!fs.existsSync(indexPath)) continue;

    const html = fs.readFileSync(indexPath, 'utf8');
    if (html.includes('data-redirect-page="true"')) continue;
    const langMatch = html.match(/<html[^>]*\blang=["']([^"']+)["']/i);
    const lang = langMatch ? langMatch[1].toLowerCase().trim() : 'es';

    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const title = h1Match ? stripTags(h1Match[1]) : folderName;
    const createdDate = extractCreatedDateFromHtml(html);
    const assignedUser = extractActivityUserFromHtml(html);

    const folderStat = fs.statSync(folderPath);
    const indexStat = fs.statSync(indexPath);
    const timestamp = folderStat.birthtimeMs || folderStat.mtimeMs || indexStat.mtimeMs;

    // Check for topic icon in topic folder
    let iconFile = null;
    for (const ext of ['.jpg', '.png', '.gif']) {
      const candidate = `icon-${folderName}${ext}`;
      if (fs.existsSync(path.join(folderPath, candidate))) {
        iconFile = candidate;
        break;
      }
    }

    const recordedTitles = {};
    const recordedImageOrder = [];
    const hasCustomImageOrder = /<div\b[^>]*\bclass="images-grid"[^>]*\bdata-custom-order="true"/i.test(html);
    const existingImgAltMatches = html.matchAll(/<img\b[^>]*\bsrc="images\/([^"]+)"[^>]*\balt="([^"]+)"/g);
    for (const m of existingImgAltMatches) {
      const imgFile = m[1];
      if (!recordedImageOrder.includes(imgFile)) {
        recordedImageOrder.push(imgFile);
      }
      const existingAlt = m[2]
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .normalize('NFC')
        .trim();
      if (existingAlt) {
        recordedTitles[imgFile] = capitalizeFirstWord(existingAlt);
      }
    }

    activities.push({
      folderName,
      folderPath,
      indexPath,
      lang,
      title,
      normTitle: normalize(title),
      normFolder: normalize(folderName),
      timestamp,
      mtimeMs: folderStat.mtimeMs,
      iconFile,
      recordedTitles,
      recordedImageOrder,
      hasCustomImageOrder,
      createdDate,
      assignedUser
    });
  }

  // Sort activities by catalog order first, then timestamp
  const catalogOrder = getCatalogTopicOrder();
  activities.sort((a, b) => {
    const idxA = catalogOrder.indexOf(a.folderName.toLowerCase());
    const idxB = catalogOrder.indexOf(b.folderName.toLowerCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
    return b.mtimeMs - a.mtimeMs;
  });

  return activities;
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function findMatchingActivity(identifier, activities) {
  const normId = normalize(identifier);
  if (!normId) return null;

  let matches = activities.filter(
    act => act.normTitle.includes(normId) || act.normFolder.includes(normId)
  );

  if (matches.length === 0 && (normId === 'los' || normId === 'las')) {
    const altId = normId === 'los' ? 'las' : 'los';
    matches = activities.filter(
      act => act.normTitle.includes(altId) || act.normFolder.includes(altId)
    );
  }

  if (matches.length === 0) {
    if (normId === 'como') {
      matches = activities.filter(act => act.normFolder.includes('colombia'));
    } else {
      matches = activities.filter(act => {
        const folderPrefix = act.normFolder.slice(0, normId.length);
        const titlePrefix = act.normTitle.slice(0, normId.length);
        return levenshtein(normId, folderPrefix) <= 1 || levenshtein(normId, titlePrefix) <= 1;
      });
    }
  }

  if (matches.length === 0) return null;
  return matches[0];
}

function processImportImagesFolder(activities) {
  ensureImportImagesDir();
  const files = fs.readdirSync(IMPORT_IMAGES_DIR, { withFileTypes: true });
  let processedCount = 0;

  for (const fileEntry of files) {
    if (!fileEntry.isFile()) continue;
    const fileName = fileEntry.name;
    const ext = path.extname(fileName).toLowerCase();

    if (!SUPPORTED_EXTS.has(ext)) {
      console.warn(`Skipping "${fileName}": unsupported extension "${ext}" (only .jpg, .png, .gif are supported).`);
      continue;
    }

    const baseName = fileName.slice(0, fileName.length - ext.length);
    const srcPath = path.join(IMPORT_IMAGES_DIR, fileName);

    // 1. Check if filename matches an activity folder name directly (Topic Icon)
    const matchedIconActivity = activities.find(
      act => act.folderName.toLowerCase() === baseName.toLowerCase() ||
             act.normFolder === normalize(baseName)
    );

    if (matchedIconActivity) {
      const destIconName = `icon-${matchedIconActivity.folderName}${ext}`;
      const destPath = path.join(matchedIconActivity.folderPath, destIconName);
      fs.copyFileSync(srcPath, destPath);
      fs.unlinkSync(srcPath);
      matchedIconActivity.iconFile = destIconName;
      processedCount++;
      console.log(`Parsed topic icon: ${fileName} -> topics/${matchedIconActivity.folderName}/${destIconName}`);
      continue;
    }

    // 2. Otherwise handle as gallery image: <identifier>-<imagename>.<ext>
    let identifier = '';
    let imageNameWithoutId = '';
    const matchSep = baseName.match(/^([a-zA-Z0-9]+)[-_\s](.+)$/);

    if (matchSep) {
      identifier = matchSep[1];
      imageNameWithoutId = matchSep[2].normalize('NFC');
    } else {
      const dashIndex = baseName.indexOf('-');
      if (dashIndex <= 0 || dashIndex === baseName.length - 1) {
        console.warn(`Skipping "${fileName}": filename must match topic name or format "<identifier>-<imagename>${ext}".`);
        continue;
      }
      identifier = baseName.slice(0, dashIndex);
      imageNameWithoutId = baseName.slice(dashIndex + 1).normalize('NFC');
    }

    const matchedActivity = findMatchingActivity(identifier, activities);
    if (!matchedActivity) {
      console.warn(`Skipping "${fileName}": no activity found matching "${identifier}".`);
      continue;
    }

    const slug = cleanImageSlug(imageNameWithoutId);
    const recordedTitle = formatImageTitle(imageNameWithoutId);
    const newFileName = `${matchedActivity.lang}-${matchedActivity.folderName}-${slug}${ext}`.toLowerCase();
    const targetImagesDir = path.join(matchedActivity.folderPath, 'images');
    fs.mkdirSync(targetImagesDir, { recursive: true });

    const destPath = path.join(targetImagesDir, newFileName);
    fs.copyFileSync(srcPath, destPath);
    fs.unlinkSync(srcPath);
    matchedActivity.recordedTitles[newFileName] = recordedTitle;
    processedCount++;

    console.log(`Parsed image: ${fileName} -> topics/${matchedActivity.folderName}/images/${newFileName} ("${recordedTitle}")`);
  }

  if (processedCount === 0) {
    console.log('No new matching images to process in /import-images.');
  }
}

function parseAndSyncImportTextDpod(activities) {
  if (!fs.existsSync(IMPORT_TEXT_DIR)) {
    fs.mkdirSync(IMPORT_TEXT_DIR, { recursive: true });
  }

  const rawTopicQuestions = {};
  if (fs.existsSync(IMPORT_DPOD_PATH)) {
    const content = fs.readFileSync(IMPORT_DPOD_PATH, 'utf8');
    const lines = content.split(/\r?\n/);
    let currentTopic = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      const topicMatch = line.match(/^##\s+([a-zA-Z0-9_\-]+)/);
      if (topicMatch) {
        currentTopic = topicMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!rawTopicQuestions[currentTopic]) {
          rawTopicQuestions[currentTopic] = [];
        }
      } else if (currentTopic) {
        if (line.length > 5) {
          rawTopicQuestions[currentTopic].push(line);
        }
      }
    }
  }

  // Rescan activities in most recent first order and rewrite import.dpod.txt
  const blocks = [];
  for (const activity of activities) {
    const folder = activity.folderName;
    const questions = rawTopicQuestions[folder] || [];
    if (questions.length > 0) {
      blocks.push(`## ${folder}\n\n${questions.join('\n')}`);
    } else {
      blocks.push(`## ${folder}\n`);
    }
  }

  const newDpodContent = blocks.join('\n\n') + '\n';
  fs.writeFileSync(IMPORT_DPOD_PATH, newDpodContent, 'utf8');
  console.log('Synced import-text/import.dpod.txt with all current topics.');

  return rawTopicQuestions;
}

const SECTION_QUESTIONS_CSS = `
    /* =========================================================
       SECTION 1: QUESTIONS FOR TEACHER
       ========================================================= */
    .teacher-questions-section {
      margin-top: 14px;
      margin-bottom: 28px;
    }

    .teacher-questions-card {
      background: var(--paper-sheet);
      border: 1px solid var(--ink-rule);
      border-radius: 3px;
      padding: 18px 24px;
      box-shadow: 0 2px 6px rgba(45, 40, 35, 0.04);
    }

    .teacher-questions-list {
      list-style-type: disc;
      padding-left: 22px;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .teacher-questions-list li {
      font-family: var(--font-body);
      font-size: 16.5px;
      line-height: 1.6;
      color: var(--ink-main);
    }
`;

const SECTION_RELATED_LINKS_CSS = `
    /* =========================================================
       RELATED LINKS
       ========================================================= */
    .related-links-section {
      background: transparent;
      border: none;
      padding: 0;
      margin-top: 18px;
    }

    .related-links-list {
      list-style-type: disc;
      padding-left: 22px;
      margin: 0;
      font-family: var(--font-body);
      font-size: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      color: var(--ink-main);
    }

    .related-links-list li {
      padding-left: 4px;
      line-height: 1.55;
    }

    .related-link-anchor {
      color: var(--ink-main);
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-thickness: 1.5px;
    }
`;

const PROFILE_ZOOM_BTN_SVG = `<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"></circle><line x1="13" y1="13" x2="18" y2="18"></line><line x1="8.5" y1="6" x2="8.5" y2="11"></line><line x1="6" y1="8.5" x2="11" y2="8.5"></line></svg>`;

const TOPIC_HEADER_ICON_CSS = `
    /* Topic Header Icon & Clickable Navigation */
    @keyframes img-skeleton-sheen {
      0% { background-position: 120% 0; }
      100% { background-position: -20% 0; }
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 4px;
      margin-bottom: 0;
      border-bottom: none;
      flex-wrap: nowrap;
      gap: 20px;
    }

    .topic-header-icon-wrap {
      position: relative;
      flex-shrink: 0;
      width: 68px;
      height: 68px;
      border: 1px solid var(--ink-rule);
      border-radius: 3px;
      overflow: hidden;
      background: var(--paper-sheet);
      box-shadow: 0 1px 4px rgba(45, 40, 35, 0.06);
      margin-right: 0;
      cursor: pointer;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    .topic-header-icon-wrap::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 2px;
      pointer-events: none;
      z-index: 0;
      background-color: #ece6d9;
      background-image: linear-gradient(
        110deg,
        rgba(255, 253, 249, 0) 28%,
        rgba(255, 253, 249, 0.62) 48%,
        rgba(255, 253, 249, 0) 68%
      );
      background-size: 240% 100%;
      background-repeat: no-repeat;
      box-shadow: inset 0 0 0 1px rgba(34, 32, 30, 0.055), inset 0 1px 3px rgba(34, 32, 30, 0.04);
      animation: img-skeleton-sheen 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      transition: opacity 0.36s ease-out;
    }

    html[data-theme="dark"] .topic-header-icon-wrap::before,
    :host([data-theme="dark"]) .topic-header-icon-wrap::before {
      background-color: #2e2b27;
      background-image: linear-gradient(
        110deg,
        rgba(234, 228, 217, 0) 28%,
        rgba(234, 228, 217, 0.085) 48%,
        rgba(234, 228, 217, 0) 68%
      );
      box-shadow: inset 0 0 0 1px rgba(255, 253, 249, 0.055), inset 0 1px 3px rgba(0, 0, 0, 0.3);
    }

    .topic-header-icon-wrap.is-loaded::before {
      opacity: 0;
      animation: none;
    }

    .topic-header-icon-wrap.is-cached::before {
      transition: none !important;
    }

    .topic-header-icon-wrap.is-error::before {
      opacity: 1;
      animation: none !important;
      background-image: none !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .topic-header-icon-wrap::before {
        animation: none !important;
        background-image: none !important;
      }
    }

    .topic-header-icon-wrap:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 10px rgba(45, 40, 35, 0.12);
    }

    .topic-header-icon-wrap:active {
      transform: scale(0.97);
    }

    .topic-header-icon {
      position: relative;
      z-index: 1;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      opacity: 0;
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .topic-header-icon-wrap.is-loaded .topic-header-icon {
      opacity: 1;
    }

    .topic-header-icon-wrap.is-cached .topic-header-icon {
      transition: none !important;
      opacity: 1;
    }

    .topic-header-icon-wrap.is-error .topic-header-icon {
      opacity: 0 !important;
      visibility: hidden;
    }

    .profile-zoom-btn {
      position: absolute;
      right: 4px;
      bottom: 4px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(20, 18, 16, 0.76);
      color: #fffdf9;
      border: 1px solid rgba(255, 255, 255, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1), transform 0.15s ease, background 0.15s ease;
      z-index: 2;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    .topic-header-icon-wrap:not(.is-loaded) .profile-zoom-btn,
    .topic-header-icon-wrap.is-error .profile-zoom-btn {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    .topic-header-icon-wrap.is-cached .profile-zoom-btn {
      transition: opacity 0.18s ease, transform 0.15s ease, background 0.15s ease;
    }

    .profile-zoom-btn:hover {
      background: rgba(20, 18, 16, 0.95);
      transform: scale(1.12);
      border-color: rgba(255, 255, 255, 0.65);
    }

    .profile-zoom-btn:active {
      transform: scale(0.94);
    }

    .profile-zoom-btn svg {
      display: block;
      pointer-events: none;
    }

    @media (hover: hover) {
      .profile-zoom-btn {
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.15s ease, background 0.15s ease;
      }
      .topic-header-icon-wrap.is-loaded:hover .profile-zoom-btn,
      .activity-card-icon-wrap.is-loaded:hover .profile-zoom-btn {
        opacity: 1;
        pointer-events: auto;
      }
    }

    @media (hover: none) {
      .topic-header-icon-wrap.is-loaded .profile-zoom-btn {
        opacity: 0.85;
        pointer-events: auto;
      }
    }

    .handout-title-group h1 {
      font-size: 26px;
      letter-spacing: -0.3px;
      line-height: 1.15;
      text-transform: none;
      font-family: var(--font-body);
      font-weight: 700;
      color: var(--ink-main);
      margin-bottom: 0;
      cursor: pointer;
      display: inline-block;
      transition: opacity 0.15s ease;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    .handout-title-group h1:hover {
      opacity: 0.82;
    }

    @media (max-width: 680px) {
      .header-top {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        justify-content: flex-start;
        flex-wrap: wrap;
        gap: 12px;
      }
      .topic-header-icon-wrap {
        width: 56px;
        height: 56px;
        flex: 0 0 56px;
        margin: 0;
      }
      .profile-zoom-btn {
        width: 19px;
        height: 19px;
        right: 3px;
        bottom: 3px;
      }
      .profile-zoom-btn svg {
        width: 10px;
        height: 10px;
      }
      .handout-title-group {
        flex: 1 1 calc(100% - 68px);
        width: calc(100% - 68px);
        min-width: 0;
        text-align: left;
      }
      .handout-title-group h1 {
        font-size: 20px;
        line-height: 1.15;
        letter-spacing: -0.2px;
        text-align: left;
      }
      .stamp-badge {
        width: auto;
        max-width: max-content;
        margin: 6px auto 0 auto;
        order: 3;
        text-align: center;
      }
    }
`;

const SECTION_IMAGES_CSS = `
    /* =========================================================
       IMAGES & FULLSCREEN LIGHTBOX
       ========================================================= */
    @keyframes img-skeleton-sheen {
      0% { background-position: 120% 0; }
      100% { background-position: -20% 0; }
    }

    .images-section {
      margin-top: 18px;
      margin-bottom: 24px;
    }

    .images-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      align-items: flex-start;
      justify-content: center;
    }

    .image-thumb-wrap {
      background: var(--paper-sheet);
      border: 1px solid var(--ink-rule);
      padding: 4px;
      border-radius: 2px;
      box-shadow: 0 2px 6px rgba(45, 40, 35, 0.06);
      cursor: zoom-in;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s, background-color 0.15s;
      display: inline-flex;
      flex-direction: column;
      max-width: 100%;
      position: relative;
      overflow: hidden;
    }

    .image-thumb-wrap::before {
      content: "";
      position: absolute;
      inset: 4px;
      border-radius: 1px;
      pointer-events: none;
      z-index: 0;
      background-color: #ece6d9;
      background-image: linear-gradient(
        110deg,
        rgba(255, 253, 249, 0) 28%,
        rgba(255, 253, 249, 0.62) 48%,
        rgba(255, 253, 249, 0) 68%
      );
      background-size: 240% 100%;
      background-repeat: no-repeat;
      box-shadow: inset 0 0 0 1px rgba(34, 32, 30, 0.055), inset 0 1px 3px rgba(34, 32, 30, 0.04);
      animation: img-skeleton-sheen 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      transition: opacity 0.36s ease-out;
    }

    html[data-theme="dark"] .image-thumb-wrap::before,
    :host([data-theme="dark"]) .image-thumb-wrap::before {
      background-color: #2e2b27;
      background-image: linear-gradient(
        110deg,
        rgba(234, 228, 217, 0) 28%,
        rgba(234, 228, 217, 0.085) 48%,
        rgba(234, 228, 217, 0) 68%
      );
      box-shadow: inset 0 0 0 1px rgba(255, 253, 249, 0.055), inset 0 1px 3px rgba(0, 0, 0, 0.3);
    }

    .image-thumb-wrap.is-loaded::before {
      opacity: 0;
      animation: none;
    }

    .image-thumb-wrap.is-cached::before {
      transition: none !important;
    }

    .image-thumb-wrap.is-error::before {
      opacity: 1;
      animation: none !important;
      background-image: none !important;
    }

    .image-thumb-wrap:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(45, 40, 35, 0.12);
      border-color: var(--stamp-blue);
    }

    .image-thumb {
      height: 150px;
      width: calc(150px * var(--img-ratio, 1.3333));
      max-width: 100%;
      object-fit: cover;
      display: block;
      border-radius: 1px;
      pointer-events: none;
      position: relative;
      z-index: 1;
      opacity: 0;
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .image-thumb-wrap.is-loaded .image-thumb {
      opacity: 1;
    }

    .image-thumb-wrap.is-cached .image-thumb {
      transition: none !important;
      opacity: 1;
    }

    .image-thumb-wrap.is-error .image-thumb {
      opacity: 0 !important;
      visibility: hidden;
    }

    .image-thumb-title {
      position: relative;
      z-index: 2;
      width: 0;
      min-width: 100%;
      background: rgba(244, 239, 228, 0.92);
      border-top: 1px solid rgba(138, 128, 112, 0.3);
      color: var(--ink-main);
      font-family: var(--font-typewriter);
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      padding: 5px 6px;
      line-height: 1.25;
      pointer-events: none;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
      box-sizing: border-box;
      opacity: 0;
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .image-thumb-wrap.is-loaded .image-thumb-title {
      opacity: 1;
    }

    .image-thumb-wrap.is-cached .image-thumb-title {
      transition: none !important;
    }

    @media (min-width: 681px) and (max-width: 760px) {
      .section-action-hint {
        font-size: 11.5px;
      }
    }

    /* Thumbnail Question/Statement Badges */
    .image-thumb-questions {
      position: absolute;
      top: 8px;
      right: 8px;
      display: flex;
      align-items: center;
      gap: 4px;
      pointer-events: none;
      z-index: 2;
      opacity: 0;
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .image-thumb-wrap.is-loaded .image-thumb-questions {
      opacity: 1;
    }

    .image-thumb-wrap.is-cached .image-thumb-questions {
      transition: none !important;
    }

    .image-thumb-q-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
      pointer-events: none;
    }

    .image-thumb-q-badge svg {
      width: 20px;
      height: 20px;
      display: block;
      pointer-events: none;
    }

    .image-lightbox-overlay {
      display: none;
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(24, 22, 20, 0.9);
      z-index: 10000;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      cursor: zoom-out;
      touch-action: none;
    }

    .image-lightbox-overlay.active {
      display: flex;
    }

    .image-lightbox-overlay.is-zoomed {
      cursor: grab;
    }

    .image-lightbox-overlay.is-panning {
      cursor: grabbing;
    }

    .image-lightbox-stage {
      display: inline-flex;
      flex-direction: column;
      align-items: flex-end;
      max-width: 94vw;
      max-height: 92vh;
      position: relative;
    }

    .image-lightbox-img-wrap {
      position: relative;
      display: inline-block;
      line-height: 0;
      max-width: 94vw;
      max-height: 86vh;
    }

    .image-lightbox-img-wrap::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 2px;
      pointer-events: none;
      z-index: 0;
      background-color: #2b2825;
      background-image: linear-gradient(
        110deg,
        rgba(234, 228, 217, 0) 28%,
        rgba(234, 228, 217, 0.09) 48%,
        rgba(234, 228, 217, 0) 68%
      );
      background-size: 240% 100%;
      background-repeat: no-repeat;
      box-shadow: 0 12px 42px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 253, 249, 0.08);
      animation: img-skeleton-sheen 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      transition: opacity 0.36s ease-out;
    }

    .image-lightbox-img-wrap.is-loaded::before {
      opacity: 0;
      animation: none;
    }

    .image-lightbox-img-wrap.is-cached::before {
      transition: none !important;
    }

    .image-lightbox-img-wrap.is-error::before {
      opacity: 1;
      animation: none !important;
      background-image: none !important;
    }

    .image-lightbox-img {
      position: relative;
      z-index: 1;
      max-width: 94vw;
      max-height: 86vh;
      width: auto;
      height: auto;
      object-fit: contain;
      box-shadow: 0 12px 42px rgba(0, 0, 0, 0.5);
      border-radius: 2px;
      transform-origin: center center;
      will-change: transform;
      user-select: none;
      -webkit-user-drag: none;
      display: block;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .image-lightbox-img-wrap.is-loaded .image-lightbox-img {
      opacity: 1;
    }

    .image-lightbox-img-wrap.is-cached .image-lightbox-img {
      transition: none !important;
      opacity: 1;
    }

    .image-lightbox-img-wrap.is-error .image-lightbox-img {
      opacity: 0 !important;
      visibility: hidden;
    }

    /* Lightbox Questions List Overlay in lower-left */
    .image-lightbox-questions {
      position: absolute;
      bottom: 12px;
      left: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-width: calc(100% - 24px);
      z-index: 5;
      pointer-events: auto;
      opacity: 0;
      transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .image-lightbox-img-wrap.is-loaded .image-lightbox-questions {
      opacity: 1;
    }

    .image-lightbox-img-wrap.is-cached .image-lightbox-questions {
      transition: opacity 0.2s ease;
    }

    .image-lightbox-overlay.is-zoomed .image-lightbox-questions {
      opacity: 0;
      pointer-events: none;
    }

    .image-lightbox-q-pill {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      background: rgba(24, 22, 20, 0.82);
      color: #fffdf9;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 4px;
      padding: 6px 10px;
      font-family: var(--font-typewriter);
      font-size: 14px;
      font-weight: 400;
      line-height: 1.4;
      text-align: left;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(4px);
      cursor: text;
      user-select: text;
      -webkit-user-select: text;
      max-width: fit-content;
    }

    .image-lightbox-q-icon {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-top: 0;
      line-height: 1;
      filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.5));
    }

    .image-lightbox-q-icon svg {
      width: 16px;
      height: 16px;
      display: block;
    }

    .image-lightbox-q-text {
      flex: 1;
      min-width: 0;
    }

    .image-lightbox-q-pill::selection,
    .image-lightbox-q-text::selection {
      background: var(--highlight);
      color: var(--ink-main);
    }

    .image-lightbox-caption {
      margin-top: 10px;
      font-family: var(--font-typewriter);
      font-size: 15px;
      font-weight: 700;
      text-transform: none;
      letter-spacing: 0.5px;
      color: var(--ink-main);
      background: rgba(244, 239, 228, 0.92);
      border: 1px solid rgba(138, 128, 112, 0.3);
      border-radius: 3px;
      padding: 6px 14px;
      text-align: right;
      align-self: flex-end;
      line-height: 1.2;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(2px);
      transition: opacity 0.2s ease;
      pointer-events: auto;
      cursor: text;
      user-select: text;
      -webkit-user-select: text;
    }

    .image-lightbox-caption::selection {
      background: var(--highlight);
      color: var(--ink-main);
    }

    .image-lightbox-overlay.is-zoomed .image-lightbox-caption {
      opacity: 0;
      pointer-events: none;
    }

    .mobile-only-inline {
      display: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .image-thumb-wrap::before,
      .image-lightbox-img-wrap::before {
        animation: none !important;
        background-image: none !important;
      }
    }

    @media print {
      .image-thumb-wrap::before,
      .topic-header-icon-wrap::before {
        display: none !important;
      }
      .image-thumb,
      .topic-header-icon {
        opacity: 1 !important;
        visibility: visible !important;
      }
    }

    @media (max-width: 680px) {
      .desktop-only-inline {
        display: none !important;
      }
      .mobile-only-inline {
        display: inline !important;
      }
      .images-grid .image-thumb {
        height: 130px;
        width: calc(130px * var(--img-ratio, 1.3333));
      }
      .image-lightbox-img-wrap {
        max-width: 98vw;
      }
    }
`;

const SECTION_LIGHTBOX_HTML = `
  <!-- Fullscreen Image Lightbox -->
  <div class="image-lightbox-overlay" id="image-lightbox" onclick="handleLightboxClick(event)">
    <div class="image-lightbox-stage" id="image-lightbox-stage">
      <div class="image-lightbox-img-wrap" id="image-lightbox-img-wrap">
        <img src="" alt="" class="image-lightbox-img" id="image-lightbox-img">
        <div class="image-lightbox-questions" id="image-lightbox-questions"></div>
      </div>
      <div class="image-lightbox-caption" id="image-lightbox-caption"></div>
    </div>
  </div>`;

const SECTION_LIGHTBOX_JS = `
    // =========================================================
    // IMAGE LIGHTBOX (DESKTOP & MOBILE PINCH-ZOOM)
    // =========================================================
    let lbScale = 1;
    let lbTranslateX = 0;
    let lbTranslateY = 0;
    let lbPinchStartDist = 0;
    let lbPinchStartScale = 1;
    let lbPanStartX = 0;
    let lbPanStartY = 0;
    let lbLastTouchX = 0;
    let lbLastTouchY = 0;
    let lbMouseDown = false;
    let lbSelectingCaption = false;
    let lbLastMouseX = 0;
    let lbLastMouseY = 0;
    let lbGestureMoved = false;
    let lbIgnoreNextClick = false;
    let lbLoadToken = 0;
    const LB_MAX_SCALE = 50;

    function syncWorksheetImages(preferCached) {
      document.querySelectorAll('.topic-header-icon, .image-thumb').forEach(img => {
        const wrap = img.parentElement;
        if (!wrap || wrap.classList.contains('is-loaded') || wrap.classList.contains('is-error')) return;
        if (img.complete) {
          if (img.naturalWidth > 0) {
            if (window.__markImgLoaded) window.__markImgLoaded(img, Boolean(preferCached));
            else wrap.classList.add('is-loaded');
          } else if (img.getAttribute('src')) {
            if (window.__markImgError) window.__markImgError(img);
            else wrap.classList.add('is-error');
          }
        }
      });
    }

    function applyLightboxTransform() {
      const overlay = document.getElementById('image-lightbox');
      const img = document.getElementById('image-lightbox-img');
      if (img) {
        img.style.transform = \`translate3d(\${lbTranslateX}px, \${lbTranslateY}px, 0) scale(\${lbScale})\`;
      }
      if (overlay) {
        overlay.classList.toggle('is-zoomed', lbScale > 1.01);
      }
    }

    function openImageLightbox(src, alt, questionsJson) {
      const overlay = document.getElementById('image-lightbox');
      const img = document.getElementById('image-lightbox-img');
      const imgWrap = document.getElementById('image-lightbox-img-wrap');
      const caption = document.getElementById('image-lightbox-caption');
      const questionsContainer = document.getElementById('image-lightbox-questions');
      if (!overlay || !img) return;

      const token = ++lbLoadToken;
      if (imgWrap) {
        imgWrap.classList.remove('is-loaded', 'is-cached', 'is-error');
        imgWrap.style.width = '';
        imgWrap.style.height = '';
        const sourceImg = Array.from(document.images).find(el => el !== img && el.getAttribute('src') === src);
        const rawW = sourceImg ? (sourceImg.naturalWidth || parseFloat(sourceImg.getAttribute('width')) || 0) : 0;
        const rawH = sourceImg ? (sourceImg.naturalHeight || parseFloat(sourceImg.getAttribute('height')) || 0) : 0;
        const w = rawW > 0 ? rawW : 600;
        const h = rawH > 0 ? rawH : 450;
        const maxW = window.innerWidth * (window.innerWidth <= 680 ? 0.98 : 0.94);
        const maxH = window.innerHeight * 0.86;
        const fit = Math.min(1, maxW / w, maxH / h);
        imgWrap.style.width = Math.max(80, Math.round(w * fit)) + 'px';
        imgWrap.style.height = Math.max(80, Math.round(h * fit)) + 'px';
      }

      img.onload = () => {
        if (token !== lbLoadToken || !imgWrap || imgWrap.classList.contains('is-loaded')) return;
        const finish = () => {
          if (token !== lbLoadToken) return;
          imgWrap.style.width = '';
          imgWrap.style.height = '';
          imgWrap.classList.add('is-loaded');
        };
        if (typeof img.decode === 'function') {
          img.decode().then(finish, finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        if (token !== lbLoadToken || !imgWrap) return;
        imgWrap.classList.add('is-error');
      };

      img.alt = alt || '';
      img.src = src;
      if (imgWrap && img.complete && img.naturalWidth > 0) {
        imgWrap.style.width = '';
        imgWrap.style.height = '';
        imgWrap.classList.add('is-cached', 'is-loaded');
      }

      if (caption) {
        caption.textContent = alt || '';
      }
      if (questionsContainer) {
        questionsContainer.innerHTML = '';
        let qList = [];
        try {
          if (Array.isArray(questionsJson)) qList = questionsJson;
          else if (typeof questionsJson === 'string' && questionsJson) qList = JSON.parse(questionsJson);
        } catch (e) {}
        if (qList && qList.length > 0) {
          const pillBubbleSvg = '<svg viewBox="0 0 20 20" width="16" height="16" fill="rgba(20, 18, 16, 0.88)" stroke="#ffffff" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5c-4.418 0-8 3.134-8 7 0 1.434.493 2.767 1.338 3.877L2 16.5l3.917-.98A8.841 8.841 0 0010 16.5c4.418 0 8-3.134 8-7s-3.582-7-8-7z"/></svg>';
          qList.forEach(q => {
            const pill = document.createElement('div');
            pill.className = 'image-lightbox-q-pill';

            const iconSpan = document.createElement('span');
            iconSpan.className = 'image-lightbox-q-icon';
            iconSpan.innerHTML = pillBubbleSvg;

            const textSpan = document.createElement('span');
            textSpan.className = 'image-lightbox-q-text';
            textSpan.textContent = q;

            pill.appendChild(iconSpan);
            pill.appendChild(textSpan);
            questionsContainer.appendChild(pill);
          });
          questionsContainer.style.display = 'flex';
        } else {
          questionsContainer.style.display = 'none';
        }
      }
      lbScale = 1;
      lbTranslateX = 0;
      lbTranslateY = 0;
      lbMouseDown = false;
      lbSelectingCaption = false;
      lbGestureMoved = false;
      lbIgnoreNextClick = false;
      overlay.classList.remove('is-zoomed', 'is-panning');
      applyLightboxTransform();
      overlay.classList.add('active');
    }

    function closeImageLightbox() {
      const overlay = document.getElementById('image-lightbox');
      const img = document.getElementById('image-lightbox-img');
      const imgWrap = document.getElementById('image-lightbox-img-wrap');
      const caption = document.getElementById('image-lightbox-caption');
      const questionsContainer = document.getElementById('image-lightbox-questions');
      if (!overlay) return;
      ++lbLoadToken;
      if (window.getSelection) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && caption && caption.contains(sel.anchorNode)) {
          sel.removeAllRanges();
        }
      }
      overlay.classList.remove('active', 'is-zoomed', 'is-panning');
      if (img) {
        img.onload = null;
        img.onerror = null;
        img.removeAttribute('src');
        img.style.transform = '';
      }
      if (imgWrap) {
        imgWrap.classList.remove('is-loaded', 'is-cached', 'is-error');
        imgWrap.style.width = '';
        imgWrap.style.height = '';
      }
      if (caption) {
        caption.textContent = '';
      }
      if (questionsContainer) {
        questionsContainer.innerHTML = '';
      }
      lbScale = 1;
      lbTranslateX = 0;
      lbTranslateY = 0;
      lbMouseDown = false;
      lbSelectingCaption = false;
    }

    function handleLightboxClick(e) {
      if (lbIgnoreNextClick) {
        lbIgnoreNextClick = false;
        return;
      }
      if (e && e.target && (e.target.closest('.image-lightbox-caption') || e.target.closest('.image-lightbox-questions'))) {
        return;
      }
      const isImgClick = e && e.target && (e.target.id === 'image-lightbox-img' || e.target.closest('#image-lightbox-img'));
      if (isImgClick) {
        const questionsContainer = document.getElementById('image-lightbox-questions');
        const hasQuestions = questionsContainer && questionsContainer.children.length > 0;
        if (hasQuestions) {
          questionsContainer.style.display = questionsContainer.style.display === 'none' ? 'flex' : 'none';
        } else {
          closeImageLightbox();
        }
        return;
      }
      closeImageLightbox();
    }

    function dismissActiveVocabModal() {
      const detailArea = document.getElementById('vocab-completed-detail');
      if (detailArea && detailArea.getAttribute('data-active-word')) {
        detailArea.innerHTML = '';
        detailArea.removeAttribute('data-active-word');
        return true;
      }
      if (typeof activeModalCard !== 'undefined' && activeModalCard) {
        if (activeModalCard.id === 'active-hint-modal') {
          hideModal();
          return true;
        } else if (activeModalCard.classList.contains('state-wrong')) {
          if (typeof dismissWrongState === 'function') dismissWrongState(activeModalCard);
          else hideModal();
          return true;
        } else if (activeModalCard.classList.contains('state-correct')) {
          const targetKey = activeModalCard.getAttribute('data-target-key');
          if (typeof dismissCorrectState === 'function') dismissCorrectState(targetKey);
          else hideModal();
          return true;
        } else {
          hideModal();
          return true;
        }
      }
      const existingHint = document.getElementById('active-hint-modal');
      if (existingHint) {
        hideModal();
        return true;
      }
      return false;
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        const overlay = document.getElementById('image-lightbox');
        if (overlay && overlay.classList.contains('active')) {
          closeImageLightbox();
          return;
        }
        if (typeof dismissActiveVocabModal === 'function') {
          dismissActiveVocabModal();
        }
      }
    });

    (function setupLightboxTouchZoom() {
      document.addEventListener('DOMContentLoaded', () => {
        const overlay = document.getElementById('image-lightbox');
        if (!overlay) return;

        overlay.addEventListener('wheel', (e) => {
          if (!overlay.classList.contains('active')) return;
          e.preventDefault();
          const zoomFactor = Math.exp(-e.deltaY * 0.0022);
          const newScale = Math.min(Math.max(1, lbScale * zoomFactor), LB_MAX_SCALE);

          if (newScale > 1.005) {
            const cx = window.innerWidth / 2;
            const cy = window.innerHeight / 2;
            const offsetX = e.clientX - cx;
            const offsetY = e.clientY - cy;
            const ratio = newScale / lbScale;
            lbTranslateX = offsetX - (offsetX - lbTranslateX) * ratio;
            lbTranslateY = offsetY - (offsetY - lbTranslateY) * ratio;
            lbScale = newScale;
          } else {
            lbScale = 1;
            lbTranslateX = 0;
            lbTranslateY = 0;
          }
          applyLightboxTransform();
        }, { passive: false });

        overlay.addEventListener('touchstart', (e) => {
          if (!overlay.classList.contains('active')) return;
          if (e.touches.length === 2) {
            e.preventDefault();
            lbGestureMoved = false;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            lbPinchStartDist = Math.hypot(dx, dy);
            lbPinchStartScale = lbScale;
            lbLastTouchX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            lbLastTouchY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          } else if (e.touches.length === 1) {
            lbPanStartX = e.touches[0].clientX;
            lbPanStartY = e.touches[0].clientY;
            lbLastTouchX = e.touches[0].clientX;
            lbLastTouchY = e.touches[0].clientY;
            lbGestureMoved = false;
          }
        }, { passive: false });

        overlay.addEventListener('touchmove', (e) => {
          if (!overlay.classList.contains('active')) return;
          if (e.touches.length === 2 && lbPinchStartDist > 0) {
            e.preventDefault();
            lbGestureMoved = true;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            lbScale = Math.min(Math.max(1, lbPinchStartScale * (dist / lbPinchStartDist)), LB_MAX_SCALE);

            const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            if (lbScale > 1) {
              lbTranslateX += (midX - lbLastTouchX);
              lbTranslateY += (midY - lbLastTouchY);
            } else {
              lbTranslateX = 0;
              lbTranslateY = 0;
            }
            lbLastTouchX = midX;
            lbLastTouchY = midY;
            applyLightboxTransform();
          } else if (e.touches.length === 1) {
            const curX = e.touches[0].clientX;
            const curY = e.touches[0].clientY;
            if (Math.hypot(curX - lbPanStartX, curY - lbPanStartY) > 8) {
              lbGestureMoved = true;
            }
            if (lbScale > 1 && lbGestureMoved) {
              e.preventDefault();
              lbTranslateX += (curX - lbLastTouchX);
              lbTranslateY += (curY - lbLastTouchY);
              lbLastTouchX = curX;
              lbLastTouchY = curY;
              applyLightboxTransform();
            }
          }
        }, { passive: false });

        overlay.addEventListener('touchend', (e) => {
          if (e.touches.length < 2) {
            lbPinchStartDist = 0;
          }
          if (e.touches.length === 1) {
            lbLastTouchX = e.touches[0].clientX;
            lbLastTouchY = e.touches[0].clientY;
          }
          if (e.touches.length === 0) {
            if (lbScale <= 1.02) {
              lbScale = 1;
              lbTranslateX = 0;
              lbTranslateY = 0;
              applyLightboxTransform();
            }
            if (lbGestureMoved) {
              lbIgnoreNextClick = true;
              setTimeout(() => { lbIgnoreNextClick = false; }, 350);
            }
          }
        });
      });
    })();

    document.addEventListener('DOMContentLoaded', () => {
      syncWorksheetImages(false);
    });
    window.addEventListener('pageshow', () => {
      syncWorksheetImages(true);
    });
`;

function buildSectionQuestionsHtml(activity, questions, sectionNum) {
  const i18n = SECTION_QUESTIONS_I18N[activity.lang] || SECTION_QUESTIONS_I18N.es;
  const num = sectionNum || 1;
  const listItems = questions
    .map(q => {
      const safeQ = q.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `          <li>${safeQ}</li>`;
    })
    .join('\n');

  return `    <!-- SECTION ${num}: QUESTIONS FOR TEACHER -->
    <h2 class="section-title" id="seccion-${num}">
      <a href="#top" class="section-title-link" onclick="scrollToTop(event)" title="${i18n.topTitle}">
        <span class="section-num">${num}</span> ${i18n.sectionTitle}
      </a>
    </h2>

    <section class="teacher-questions-section" id="teacher-questions-section">
      <div class="teacher-questions-card">
        <ul class="teacher-questions-list">
${listItems}
        </ul>
      </div>
    </section>`;
}

const RELATED_LINK_LINE_REGEX = /^\[([^\]]+)\]\((https?:\/\/\S+)\)\s+-\s+(.+)$/;

function escapeHtmlText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractRelatedLinks(rawLines) {
  const relatedLinks = [];
  const remainingLines = [];

  for (const rawLine of rawLines || []) {
    const trimmed = String(rawLine || '').trim();
    const match = trimmed.match(RELATED_LINK_LINE_REGEX);
    if (match) {
      const title = match[1].trim();
      const url = match[2].trim();
      const description = match[3].trim();
      if (title && url && description) {
        relatedLinks.push({ title, url, description });
        continue;
      }
    }
    remainingLines.push(rawLine);
  }

  return { relatedLinks, remainingLines };
}

function buildSectionRelatedLinksHtml(activity, relatedLinks, sectionNum) {
  const i18n = SECTION_RELATED_LINKS_I18N[activity.lang] || SECTION_RELATED_LINKS_I18N.es;
  const num = sectionNum || 7;
  const listItems = relatedLinks
    .map(link => {
      const safeTitle = escapeHtmlText(link.title);
      const safeUrl = escapeHtmlText(link.url);
      const safeDesc = escapeHtmlText(link.description);
      return `        <li><a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="related-link-anchor">${safeTitle}</a> — ${safeDesc}</li>`;
    })
    .join('\n');

  return `    <!-- SECTION ${num}: RELATED LINKS -->
    <h2 class="section-title" id="seccion-${num}" data-section-type="related-links">
      <a href="#top" class="section-title-link" onclick="scrollToTop(event)" title="${i18n.topTitle}">
        <span class="section-num">${num}</span> ${i18n.sectionTitle}
      </a>
      <span class="section-action-hint">${i18n.actionHint}</span>
    </h2>

    <section class="related-links-section" id="related-links-section">
      <ul class="related-links-list">
${listItems}
      </ul>
    </section>`;
}

function matchQuestionsToImages(rawQuestions, imageFiles, activity) {
  const teacherQuestions = [];
  const imageQuestions = {}; // file -> array of questions
  for (const file of imageFiles) {
    imageQuestions[file] = [];
  }

  for (const rawLine of rawQuestions) {
    const colonIdx = rawLine.indexOf(':');
    if (colonIdx > 0) {
      const prefix = rawLine.slice(0, colonIdx).trim();
      const questionText = rawLine.slice(colonIdx + 1).trim();
      const normPrefix = normalize(prefix);

      // Find matching image file (prefer exact match over partial match)
      let exactMatchFile = null;
      let partialMatchFile = null;
      for (const file of imageFiles) {
        const ext = path.extname(file);
        const base = file.slice(0, file.length - ext.length);
        const actPrefix = `${activity.lang}-${activity.folderName}-`;
        const rawSlug = base.startsWith(actPrefix) ? base.slice(actPrefix.length) : base;
        const title = (activity.recordedTitles && activity.recordedTitles[file]) || formatImageTitle(rawSlug);

        const normTitle = normalize(title);
        const normSlug = normalize(rawSlug);
        const normFile = normalize(file);

        if (normTitle === normPrefix || normSlug === normPrefix) {
          exactMatchFile = file;
          break;
        }
        if (!partialMatchFile && (normTitle.includes(normPrefix) || normFile.includes(normPrefix))) {
          partialMatchFile = file;
        }
      }
      const matchedFile = exactMatchFile || partialMatchFile;

      if (matchedFile) {
        imageQuestions[matchedFile].push(questionText);
        continue;
      }
    }

    teacherQuestions.push(rawLine);
  }

  return { teacherQuestions, imageQuestions };
}

const NO_IMAGES_YET_I18N = {
  es: 'Todavía no hay imágenes.',
  en: 'No images yet.',
  de: 'Noch keine Bilder.',
  fr: 'Pas encore d\'images.',
  it: 'Non ci sono ancora immagini.',
  nl: 'Nog geen afbeeldingen.',
  pl: 'Brak jeszcze obrazów.',
  ru: 'Изображений пока нет.',
  el: 'Δεν υπάρχουν εικόνες ακόμα.',
  is: 'Engar myndir ennþá.',
  da: 'Ingen billeder endnu.'
};

const SECTION_DISCUSS_HEADING_I18N = {
  es: '<span>Preguntas<span class="hide-mobile"> de debate</span></span>',
  en: '<span>Discussion<span class="hide-mobile"> Questions</span></span>',
  de: '<span>Diskussions<span class="hide-mobile">fragen</span></span>',
  fr: '<span>Questions<span class="hide-mobile"> de discussion</span></span>',
  it: '<span>Domande<span class="hide-mobile"> di discussione</span></span>',
  nl: '<span>Discussie<span class="hide-mobile">vragen</span></span>',
  pl: '<span>Pytania<span class="hide-mobile"> do dyskusji</span></span>',
  ru: '<span>Вопросы<span class="hide-mobile"> для обсуждения</span></span>',
  el: '<span>Ερωτήσεις<span class="hide-mobile"> συζήτησης</span></span>',
  is: '<span>Umræðu<span class="hide-mobile">spurningar</span></span>',
  da: '<span>Diskussions<span class="hide-mobile">spørgsmål</span></span>'
};

function buildSectionImagesHtml(activity, imageFiles, imageQuestionsMap, sectionNum) {
  const i18n = SECTION_IMAGES_I18N[activity.lang] || SECTION_IMAGES_I18N.es;
  const inlineImgSyncScript = `\n      <script>(function(){document.querySelectorAll('.topic-header-icon,.image-thumb').forEach(function(i){if(i.complete){if(i.naturalWidth>0)window.__markImgLoaded&&window.__markImgLoaded(i,true);else if(i.getAttribute('src'))window.__markImgError&&window.__markImgError(i);}});})();</script>`;

  if (!imageFiles || imageFiles.length === 0) {
    const emptyText = NO_IMAGES_YET_I18N[activity.lang] || NO_IMAGES_YET_I18N.es;
    return `    <!-- SECTION ${sectionNum}: IMAGES -->
    <h2 class="section-title" id="seccion-${sectionNum}">
      <a href="#top" class="section-title-link" onclick="scrollToTop(event)" title="${i18n.topTitle}">
        <span class="section-num">${sectionNum}</span> ${i18n.sectionTitle}
      </a>
    </h2>

    <section class="images-section" id="images-section">
      <p class="images-empty-note" style="font-style: italic; color: var(--ink-muted); margin: 4px 0 24px 0;">${emptyText}</p>${inlineImgSyncScript}
    </section>`;
  }
  const thumbsHtml = imageFiles
    .map(file => {
      const ext = path.extname(file);
      const base = file.slice(0, file.length - ext.length);
      const prefix = `${activity.lang}-${activity.folderName}-`;
      const rawSlug = base.startsWith(prefix) ? base.slice(prefix.length) : base;
      const recordedTitle = capitalizeFirstWord(
        (activity.recordedTitles && activity.recordedTitles[file]) ||
        formatImageTitle(rawSlug)
      );
      const safeAlt = recordedTitle.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const safeAltJs = recordedTitle.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

      const dims = getImageDimensions(path.join(activity.folderPath, 'images', file));
      const ratio = (dims.width / dims.height).toFixed(4);
      const imgAttrs = `src="images/${file}" alt="${safeAlt}" width="${dims.width}" height="${dims.height}" style="--img-ratio: ${ratio};" class="image-thumb" decoding="async" onload="window.__markImgLoaded&&window.__markImgLoaded(this,false)" onerror="window.__markImgError&&window.__markImgError(this)"`;

      const qList = (imageQuestionsMap && imageQuestionsMap[file]) || [];
      const safeQuestionsJson = JSON.stringify(qList).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

      let qBadgesHtml = '';
      if (qList.length > 0) {
        const bubbleSvg = '<svg viewBox="0 0 20 20" width="20" height="20" fill="rgba(20, 18, 16, 0.88)" stroke="#ffffff" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5c-4.418 0-8 3.134-8 7 0 1.434.493 2.767 1.338 3.877L2 16.5l3.917-.98A8.841 8.841 0 0010 16.5c4.418 0 8-3.134 8-7s-3.582-7-8-7z"/></svg>';
        const badges = qList.map(() => `<span class="image-thumb-q-badge">${bubbleSvg}</span>`).join('');
        qBadgesHtml = `\n          <div class="image-thumb-questions">${badges}</div>`;
      }

      const safeRawSlug = rawSlug.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const safeFileJs = file.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
      return `        <div class="image-thumb-wrap" data-image-id="${safeRawSlug}" data-image-title="${safeAlt}" onclick="openImageLightbox('images/${safeFileJs}', '${safeAltJs}', '${safeQuestionsJson}')">\n          <img ${imgAttrs}>\n          <div class="image-thumb-title">${safeAlt}</div>${qBadgesHtml}\n        </div>`;
    })
    .join('\n');

  const gridCustomOrderAttr = activity.hasCustomImageOrder ? ' data-custom-order="true"' : '';
  return `    <!-- SECTION ${sectionNum}: IMAGES -->
    <h2 class="section-title" id="seccion-${sectionNum}">
      <a href="#top" class="section-title-link" onclick="scrollToTop(event)" title="${i18n.topTitle}">
        <span class="section-num">${sectionNum}</span> ${i18n.sectionTitle}
      </a>
      <span class="section-action-hint">${i18n.actionHint}</span>
    </h2>

    <section class="images-section" id="images-section">
      <div class="images-grid"${gridCustomOrderAttr}>
${thumbsHtml}
      </div>${inlineImgSyncScript}
    </section>`;
}

function ensureLightboxAssets(html) {
  let out = html;

  // 1. Ensure <head> script sets <base> for slashless URLs, strips trailing slash/index.html, initializes dark theme, and defines image helpers
  const redirectScript = `<script>
    if (window.location.protocol.startsWith('http')) {
      var __p = window.location.pathname;
      var __cleanP = __p.replace(/\\/index\\.html$/i, '').replace(/\\/+$/, '') || '/';
      var __base = document.createElement('base');
      __base.href = __cleanP === '/' ? '/' : __cleanP + '/';
      document.head.appendChild(__base);
      if (__p !== __cleanP) {
        try {
          window.history.replaceState(null, '', __cleanP + window.location.search + window.location.hash);
        } catch (e) {}
      }
    }
    try {
      if (localStorage.getItem('site_theme') !== 'light') {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch (e) {}
    window.__markImgLoaded = function(img, isCached) {
      if (!img) return;
      var wrap = img.parentElement;
      if (!wrap || wrap.classList.contains('is-loaded')) return;
      wrap.classList.remove('is-error');
      if (isCached) {
        wrap.classList.add('is-cached', 'is-loaded');
      } else {
        var reveal = function() { wrap.classList.add('is-loaded'); };
        if (typeof img.decode === 'function') {
          img.decode().then(reveal, reveal);
        } else {
          reveal();
        }
      }
    };
    window.__markImgError = function(img) {
      if (!img) return;
      var wrap = img.parentElement;
      if (wrap && !wrap.classList.contains('is-loaded')) {
        wrap.classList.add('is-error');
      }
    };
  </script>`;
  out = out.replace(/<head>\s*<script>[\s\S]*?<\/script>/i, `<head>\n  ${redirectScript}`);

  // 2. Ensure CSS contains the latest images & lightbox CSS
  const imagesCssRegex = /\/\* =========================================================\s*(?:SECTION \d+:\s*)?IMAGES & FULLSCREEN LIGHTBOX[\s\S]*?(?=\s*<\/style>|\s*\/\* ===|\s*\/\* Topic Header Icon|\s*\/\* Responsive|\s*\/\* Simple Audio Player)/;
  const legacyLightboxCssRegex = /\/\* Fullscreen Image Lightbox & Zoom Overlay \*\/[\s\S]*?(?=\s*\/\* Responsive|\s*@media \(max-width: 680px\)|\s*\/\* Simple Audio Player|\s*<\/style>)/;
  if (imagesCssRegex.test(out)) {
    out = out.replace(imagesCssRegex, SECTION_IMAGES_CSS.trim());
  } else if (legacyLightboxCssRegex.test(out)) {
    out = out.replace(legacyLightboxCssRegex, `${SECTION_IMAGES_CSS.trim()}\n\n    `);
  } else if (!out.includes('.images-section') || !out.includes('.image-lightbox-overlay')) {
    out = out.replace('</style>', `${SECTION_IMAGES_CSS}  </style>`);
  }

  // 3. Ensure HTML lightbox overlay (strip any existing/legacy #image-lightbox* block anywhere in the page, then insert canonical markup at top of <body>)
  const stripOverlayDivById = (src, targetId) => {
    let cur = src;
    const openRe = new RegExp(`(?:[ \\t]*<!--\\s*(?:Fullscreen Image Lightbox|Fullscreen Lightbox Overlay|Lightbox Modal)\\s*-->[ \\t]*\\r?\\n)*[ \\t]*<div\\b[^>]*\\bid="${targetId}"[^>]*>`, 'g');
    let match;
    while ((match = openRe.exec(cur)) !== null) {
      const startIdx = match.index;
      let pos = openRe.lastIndex;
      let depth = 1;
      const divTokenRe = /<div\b[^>]*>|<\/div>/gi;
      divTokenRe.lastIndex = pos;
      let tok;
      while ((tok = divTokenRe.exec(cur)) !== null) {
        if (tok[0].toLowerCase().startsWith('</div')) {
          depth--;
          if (depth === 0) {
            pos = divTokenRe.lastIndex;
            break;
          }
        } else {
          depth++;
        }
      }
      if (depth !== 0) break;
      let endIdx = pos;
      const trailingNl = cur.slice(endIdx).match(/^[ \t]*(?:\r?\n){1,2}/);
      if (trailingNl) endIdx += trailingNl[0].length;
      cur = cur.slice(0, startIdx) + cur.slice(endIdx);
      openRe.lastIndex = startIdx;
    }
    return cur;
  };
  out = stripOverlayDivById(out, 'image-lightbox-overlay');
  out = stripOverlayDivById(out, 'image-lightbox');

  const mainIdx = out.search(/<main\b/i);
  const vocabOverlayMatch = out.match(/<div class="(?:vocab-overlay|vocab-dim-overlay)"[^>]*><\/div>/);
  if (vocabOverlayMatch && (mainIdx === -1 || vocabOverlayMatch.index < mainIdx)) {
    out = out.replace(
      /(<div class="(?:vocab-overlay|vocab-dim-overlay)"[^>]*><\/div>)/,
      `$1\n${SECTION_LIGHTBOX_HTML}`
    );
  } else if (out.includes('<div class="utility-bar">')) {
    out = out.replace(
      /(<div class="utility-bar">)/,
      `${SECTION_LIGHTBOX_HTML}\n\n  $1`
    );
  } else {
    out = out.replace(
      /(<body[^>]*>)/i,
      `$1\n${SECTION_LIGHTBOX_HTML}`
    );
  }

  // 4. Clean out any previous/duplicate copies of SECTION_LIGHTBOX_JS and legacy drag & drop game
  out = out.replace(/[ \t]*\/\/ Fullscreen Lightbox logic\s*function openImageLightbox\(src,\s*caption\)\s*\{[\s\S]*?function closeImageLightbox\(e\)\s*\{[\s\S]*?\n    \}\s*/g, '');
  const anyLightboxJsRegex = /\/\/\s*=========================================================\s*\r?\n\s*\/\/\s*(?:SECTION \d+:\s*)?IMAGE LIGHTBOX[\s\S]*?(?:(?:initImageLabelsGame\(\);|syncWorksheetImages\(false\);)\s*\}\);(?:\s*window\.addEventListener\('pageshow',\s*\(\)\s*=>\s*\{\s*syncWorksheetImages\(true\);\s*\}\);)?|setupLightboxTouchZoom\(\);\s*\}\)\(\);?)/gi;
  out = out.replace(anyLightboxJsRegex, '');
  // Strip any stray/duplicate setupLightboxTouchZoom IIFEs left outside SECTION_LIGHTBOX_JS
  out = out.replace(/[ \t]*\(function setupLightboxTouchZoom\(\) \{[\s\S]*?\}\)\(\);[ \t]*\r?\n?/g, '');

  const anyDragDropJsRegex = /\/\/\s*=========================================================\s*\r?\n\s*\/\/\s*IMAGE LABELS DRAG & DROP GAME[\s\S]*?pool\.style\.display\s*=\s*\(validChips\.length\s*>\s*0\s*&&\s*remainingChips\.length\s*===\s*0\)\s*\?\s*'none'\s*:\s*'flex';\s*\}(?:\s*document\.addEventListener\('DOMContentLoaded',\s*\(\)\s*=>\s*\{\s*initImageLabelsGame\(\);\s*\}\);?)?/gi;
  out = out.replace(anyDragDropJsRegex, '');

  // Strip any leftover legacy .image-labels-pool / .image-drop-hover CSS blocks (e.g. dark theme or mobile overrides)
  out = out.replace(/\s*html\[data-theme="dark"\]\s*\.image-labels-pool,\s*:host\(\[data-theme="dark"\]\)\s*\.image-labels-pool\s*\{[^}]*\}/g, '');
  out = out.replace(/\s*html\[data-theme="dark"\]\s*\.image-thumb-wrap\.image-drop-hover,\s*:host\(\[data-theme="dark"\]\)\s*\.image-thumb-wrap\.image-drop-hover\s*\{[^}]*\}/g, '');
  out = out.replace(/\s*\.image-labels-pool\s*\{[^}]*\}/g, '');

  // Strip duplicate declarations of solvedImageIds or lbScale
  out = out.replace(/(?:[ \t]*let solvedImageIds\s*=\s*\[\];\s*)+/g, '');
  out = out.replace(/(?:[ \t]*let lbScale\s*=\s*1;\s*)+/g, '');

  // 5. Inject exactly ONE copy of SECTION_LIGHTBOX_JS in the main script at the bottom of the page
  if (out.includes('function dismissActiveVocabModal')) {
    out = out.replace('function dismissActiveVocabModal', `${SECTION_LIGHTBOX_JS.trim()}\n\n    function dismissActiveVocabModal`);
  } else if (out.includes('// STATE MANAGEMENT')) {
    out = out.replace('// STATE MANAGEMENT', `${SECTION_LIGHTBOX_JS.trim()}\n\n    // STATE MANAGEMENT`);
  } else {
    const lastScriptIdx = out.lastIndexOf('</script>');
    if (lastScriptIdx !== -1) {
      out = out.slice(0, lastScriptIdx) + SECTION_LIGHTBOX_JS.trim() + '\n  ' + out.slice(lastScriptIdx);
    }
  }

  return out;
}

function updateAllSectionHeadings(html, nums) {
  return html.replace(/<h2 class="section-title"[^>]*>[\s\S]*?<\/h2>/g, (headingHtml) => {
    // 1. Questions for teacher
    if (headingHtml.includes('Preguntas para el profesor') || headingHtml.includes('Questions for the Teacher') || headingHtml.includes('Questions pour le professeur') || headingHtml.includes('Vragen voor de docent') || headingHtml.includes('Fragen an die Lehrkraft') || headingHtml.includes("Domande per l'insegnante") || headingHtml.includes('revisar en clase') || headingHtml.includes('réviser en cours') || headingHtml.includes('bespreken in de les')) {
      if (!nums.questionsNum) return headingHtml;
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.questionsNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.questionsNum}</span>`);
    }

    // 2. Images
    if (headingHtml.includes('Imágenes') || headingHtml.includes('Immagini') || headingHtml.includes('Images') || headingHtml.includes('Bilder') || headingHtml.includes('Afbeeldingen') || headingHtml.includes('clic para ampliar') || headingHtml.includes('click to enlarge') || headingHtml.includes('cliquer pour agrandir') || headingHtml.includes('clicca per ingrandire') || headingHtml.includes('klik om te vergroten')) {
      if (!nums.imagesNum) return headingHtml;
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.imagesNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.imagesNum}</span>`);
    }

    // 3. Reading
    if (headingHtml.includes('leer en voz alta') || headingHtml.includes('read aloud') || headingHtml.includes('lire à haute voix') || headingHtml.includes('leggi ad alta voce') || headingHtml.includes('lees hardop') || headingHtml.includes('Lectura') || headingHtml.includes('Reading') || headingHtml.includes('Lecture') || headingHtml.includes('Lettura') || headingHtml.includes('Lezing') || headingHtml.includes('Lesetext')) {
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.readingNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.readingNum}</span>`);
    }

    // 4. Vocabulary
    if (headingHtml.includes('arrastrar y soltar') || headingHtml.includes('drag and drop') || headingHtml.includes('glisser-déposer') || headingHtml.includes('trascina e rilascia') || headingHtml.includes('sleep en zet neer') || headingHtml.includes('Vocabulario') || headingHtml.includes('Vocabulary') || headingHtml.includes('Vocabulaire') || headingHtml.includes('Vocabolario') || headingHtml.includes('Woordenschat') || headingHtml.includes('Wortschatz')) {
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.vocabNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.vocabNum}</span>`);
    }

    // 5a. Quick Comprehension (when present)
    if (nums.quickQuizNum && (headingHtml.includes('Comprensione rapida') || headingHtml.includes('Comprensión rápida') || headingHtml.includes('Compréhension rapide') || headingHtml.includes('Quick Comprehension') || headingHtml.includes('Schnellverständnis') || headingHtml.includes('Snel begrip'))) {
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.quickQuizNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.quickQuizNum}</span>`);
    }

    // 5b. Grammar Quiz (when present — check before general Quiz/Comprehension because it also uses multiple choice)
    if (nums.grammarQuizNum && (headingHtml.includes('data-section-type="grammar-quiz"') || headingHtml.includes('Gramática') || headingHtml.includes('Grammatica') || headingHtml.includes('Grammaire') || headingHtml.includes('Grammar') || headingHtml.includes('Grammatik') || headingHtml.includes('Gramatyka') || headingHtml.includes('Грамматика') || headingHtml.includes('Γραμματική') || headingHtml.includes('Málfræði') || headingHtml.includes('Grammatik'))) {
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.grammarQuizNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.grammarQuizNum}</span>`);
    }

    // 5c. Quiz / Comprehension
    if (headingHtml.includes('opción múltiple') || headingHtml.includes('multiple choice') || headingHtml.includes('choix multiple') || headingHtml.includes('scelta multipla') || headingHtml.includes('meerkeuze') || headingHtml.includes('Comprensión') || headingHtml.includes('Comprehension') || headingHtml.includes('Compréhension') || headingHtml.includes('Comprensione') || headingHtml.includes('Diepgaand begrip') || headingHtml.includes('Begrip')) {
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.quizNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.quizNum}</span>`);
    }

    // 6. Discussion Questions (also normalize old "Open Questions" headings to "Discussion Questions")
    if (headingHtml.includes('responder y debatir') || headingHtml.includes('answer and discuss') || headingHtml.includes('répondre et débattre') || headingHtml.includes('rispondi e discuti') || headingHtml.includes('beantwoord en bespreek') || headingHtml.includes('abiertas') || headingHtml.includes('ouvertes') || headingHtml.includes('aperte') || headingHtml.includes('de debate') || headingHtml.includes('di discussione') || headingHtml.includes('de discussion') || headingHtml.includes('Discussion') || headingHtml.includes('Discussie')) {
      let updated = headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.discussNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.discussNum}</span>`);
      if (nums.discussHeadingHtml) {
        updated = updated.replace(
          /(<span class="section-num">\d+<\/span>\s*)[\s\S]*?(\s*<\/a>)/,
          `$1${nums.discussHeadingHtml}$2`
        );
      }
      return updated;
    }

    // 7. Related Links (when present)
    if (nums.relatedLinksNum && headingHtml.includes('data-section-type="related-links"')) {
      return headingHtml
        .replace(/id="seccion-\d+"/, `id="seccion-${nums.relatedLinksNum}"`)
        .replace(/<span class="section-num">\d+<\/span>/, `<span class="section-num">${nums.relatedLinksNum}</span>`);
    }

    return headingHtml;
  });
}

function syncActivityCreatedDate(html, activity) {
  if (!activity.createdDate) return html;
  let out = html;
  const dateStr = activity.createdDate;
  const metaTag = `<meta name="activity-created" content="${dateStr}">`;

  if (/<meta\s+(?:name=["']activity-created["'][^>]*|content=["'][^"']*["']\s+name=["']activity-created["'][^>]*)>/i.test(out)) {
    out = out.replace(
      /<meta\s+(?:name=["']activity-created["'][^>]*|content=["'][^"']*["']\s+name=["']activity-created["'][^>]*)>/i,
      metaTag
    );
  } else if (/<meta\s+name=["']description["'][^>]*>/i.test(out)) {
    out = out.replace(/(<meta\s+name=["']description["'][^>]*>)/i, `$1\n  ${metaTag}`);
  } else if (/<\/title>/i.test(out)) {
    out = out.replace(/(<\/title>)/i, `$1\n  ${metaTag}`);
  }

  // Ensure subtle footer date CSS exists in <style>
  if (!/\.activity-created-date\s*\{/.test(out)) {
    const dateCss = `
    /* Activity Created Date (Subtle) */
    .handout-footer,
    .site-footer {
      flex-wrap: wrap;
    }
    .activity-created-date {
      flex-basis: 100%;
      width: 100%;
      text-align: center;
      margin-top: 8px;
      font-family: var(--font-typewriter);
      font-size: 10.5px;
      letter-spacing: 0.4px;
      line-height: 1.2;
      color: var(--ink-muted);
      opacity: 0.38;
    }
  `;
    out = out.replace(/<\/style>/i, `${dateCss}</style>`);
  }

  // Ensure subtle date element exists inside <footer class="handout-footer"> or <footer class="site-footer">
  const dateEl = `<div class="activity-created-date">${dateStr}</div>`;
  if (/<div class=["']activity-created-date["'][^>]*>[\s\S]*?<\/div>/i.test(out)) {
    out = out.replace(/<div class=["']activity-created-date["'][^>]*>[\s\S]*?<\/div>/i, dateEl);
  } else {
    out = out.replace(
      /(<footer\s+class=["'](?:handout-footer|site-footer)["'][^>]*>[\s\S]*?)([ \t]*<\/footer>)/i,
      (m, before, closing) => {
        const trimmedBefore = before.replace(/[ \t]*$/, '');
        const indentMatch = closing.match(/^([ \t]*)/);
        const baseIndent = indentMatch ? indentMatch[1] : '    ';
        return `${trimmedBefore}\n${baseIndent}  ${dateEl}\n${closing}`;
      }
    );
  }

  return out;
}

function syncActivitySeoAndFavicon(html, activity) {
  let out = html;
  const canonicalUrl = `${SITE_ORIGIN}/topics/${activity.folderName}`;

  let ogImageUrl;
  let mimeType = 'image/jpeg';
  let dims = { width: 512, height: 512 };
  let faviconHref = '../../images/og-main.svg';
  let faviconType = 'image/svg+xml';

  if (activity.iconFile) {
    const iconDiskPath = path.join(activity.folderPath, activity.iconFile);
    dims = getImageDimensions(iconDiskPath);
    const hash = getFileShortHash(iconDiskPath);
    const ver = hash ? `?v=${hash}` : '';
    const ext = path.extname(activity.iconFile).toLowerCase();
    mimeType = ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : 'image/jpeg';
    ogImageUrl = `${SITE_ORIGIN}/topics/${activity.folderName}/${activity.iconFile}${ver}`;
    faviconHref = `${activity.iconFile}${ver}`;
    faviconType = mimeType;
  } else {
    const ogMainPath = path.join(ROOT_DIR, 'images', 'og-main.jpg');
    if (fs.existsSync(ogMainPath)) {
      dims = getImageDimensions(ogMainPath);
      const hash = getFileShortHash(ogMainPath);
      const ver = hash ? `?v=${hash}` : '';
      ogImageUrl = `${SITE_ORIGIN}/images/og-main.jpg${ver}`;
    } else {
      ogImageUrl = `${SITE_ORIGIN}/images/og-main.jpg`;
    }
  }

  out = out.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${canonicalUrl}">`);

  if (/<link\s+rel=["']icon["'][^>]*>/i.test(out)) {
    out = out.replace(/<link\s+rel=["']icon["'][^>]*>/i, `<link rel="icon" type="${faviconType}" href="${faviconHref}">`);
  } else {
    out = out.replace(
      /(<link\s+rel=["']canonical["'][^>]*>)/i,
      `$1\n  <link rel="icon" type="${faviconType}" href="${faviconHref}">`
    );
  }

  out = out.replace(/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${canonicalUrl}">`);
  out = out.replace(/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${ogImageUrl}">`);
  out = out.replace(/<meta\s+property=["']og:image:secure_url["'][^>]*>/i, `<meta property="og:image:secure_url" content="${ogImageUrl}">`);
  out = out.replace(/<meta\s+property=["']og:image:type["'][^>]*>/i, `<meta property="og:image:type" content="${mimeType}">`);
  out = out.replace(/<meta\s+property=["']og:image:width["'][^>]*>/i, `<meta property="og:image:width" content="${dims.width}">`);
  out = out.replace(/<meta\s+property=["']og:image:height["'][^>]*>/i, `<meta property="og:image:height" content="${dims.height}">`);
  out = out.replace(/<meta\s+name=["']twitter:card["'][^>]*>/i, `<meta name="twitter:card" content="summary">`);
  out = out.replace(/<meta\s+name=["']twitter:image["'][^>]*>/i, `<meta name="twitter:image" content="${ogImageUrl}">`);

  return out;
}

function normalizePunctuationSpacesInHtml(html) {
  const bodyMatch = html.match(/<body\b[^>]*>[\s\S]*<\/body>/i);
  if (!bodyMatch) return html;

  const bodyStart = bodyMatch.index;
  const bodyEnd = bodyStart + bodyMatch[0].length;
  const bodyHtml = bodyMatch[0];

  const normalizedBody = bodyHtml
    .split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/gi)
    .map(part => {
      if (!part || part.startsWith('<')) return part;
      return part
        .replace(/(^|[^\r\n\t ])[ \t]+(?=[;:!?%»]|&raquo;)/g, '$1&nbsp;')
        .replace(/(«|&laquo;)[ \t]+/g, '$1&nbsp;');
    })
    .join('');

  return html.slice(0, bodyStart) + normalizedBody + html.slice(bodyEnd);
}

const CREATED_FOR_LABELS = {
  en: 'created for',
  es: 'creado para',
  it: 'creato per',
  fr: 'créé pour',
  de: 'erstellt für',
  nl: 'gemaakt voor',
  pl: 'utworzone dla',
  ru: 'создано для',
  el: 'δημιουργήθηκε για',
  is: 'búið til fyrir',
  da: 'oprettet til'
};

const ACTIVITY_CREATED_FOR_CSS = `    /* Activity Created For (Subtle) */
    .activity-created-for {
      margin: 5px 0 0 0;
      text-align: right;
      font-family: var(--font-typewriter);
      font-size: 11.5px;
      line-height: 1.3;
      color: var(--ink-muted);
      opacity: 0.72;
    }
    .activity-created-for a {
      color: inherit;
      font-style: italic;
      text-decoration: underline;
      text-decoration-color: var(--ink-border);
      text-underline-offset: 2px;
      transition: color 0.14s ease, opacity 0.14s ease;
    }
    .activity-created-for a:hover {
      color: var(--ink-main);
      opacity: 1;
    }
    @media (max-width: 680px) {
      .activity-created-for {
        text-align: center;
      }
    }
    @media print {
      .activity-created-for {
        display: none !important;
      }
    }`;

function syncActivityUser(html, activity, notesUsersSet) {
  let out = html;
  const assignedUser = activity.assignedUser ? String(activity.assignedUser).trim().toLowerCase() : '';

  if (assignedUser) {
    const metaTag = `<meta name="activity-user" content="${escapeHtmlAttr(assignedUser)}">`;
    if (/<meta\s+(?:name=["']activity-user["'][^>]*|content=["'][^"']*["']\s+name=["']activity-user["'][^>]*)>/i.test(out)) {
      out = out.replace(
        /<meta\s+(?:name=["']activity-user["'][^>]*|content=["'][^"']*["']\s+name=["']activity-user["'][^>]*)>/i,
        metaTag
      );
    } else if (/<meta\s+name=["']activity-created["'][^>]*>/i.test(out)) {
      out = out.replace(/(<meta\s+name=["']activity-created["'][^>]*>)/i, `$1\n  ${metaTag}`);
    } else if (/<meta\s+name=["']description["'][^>]*>/i.test(out)) {
      out = out.replace(/(<meta\s+name=["']description["'][^>]*>)/i, `$1\n  ${metaTag}`);
    } else if (/<\/title>/i.test(out)) {
      out = out.replace(/(<\/title>)/i, `$1\n  ${metaTag}`);
    }
  }

  const hasNotesForUser = Boolean(assignedUser && assignedUser !== 'none' && notesUsersSet && notesUsersSet.has(assignedUser));
  const cssRegex = /[ \t]*\/\* Activity Created For \(Subtle\) \*\/[\s\S]*?\.activity-created-for\s*\{\s*display:\s*none\s*!important;\s*\}\s*\}/;
  const existingElRegex = /\r?\n?[ \t]*<div\s+class=["']activity-created-for["'][^>]*>[\s\S]*?<\/div>/i;

  if (!hasNotesForUser) {
    out = out.replace(existingElRegex, '');
    return out;
  }

  if (cssRegex.test(out)) {
    out = out.replace(cssRegex, ACTIVITY_CREATED_FOR_CSS);
  } else {
    out = out.replace(/<\/style>/i, `\n${ACTIVITY_CREATED_FOR_CSS}\n  </style>`);
  }

  const langCode = String(activity.lang || 'en').trim().toLowerCase();
  const label = CREATED_FOR_LABELS[langCode] || CREATED_FOR_LABELS.en;
  const encodedUser = encodeURIComponent(assignedUser);
  const creditEl = `<div class="activity-created-for">${label} <a href="../../notes/${encodedUser}" onclick="if(window.location.protocol==='file:'){this.href='../../notes/${encodedUser}/index.html';}">${escapeHtmlAttr(assignedUser)}</a></div>`;

  if (/<div\s+class=["']activity-created-for["'][^>]*>[\s\S]*?<\/div>/i.test(out)) {
    out = out.replace(/<div\s+class=["']activity-created-for["'][^>]*>[\s\S]*?<\/div>/i, creditEl);
  } else {
    out = out.replace(
      /([ \t]*<(p|div)\s+class=["']handout-subtitle["'][^>]*>[\s\S]*?<\/\2>)/i,
      (match) => {
        const indentMatch = match.match(/^([ \t]*)/);
        const indent = indentMatch ? indentMatch[1] : '      ';
        return `${match}\n${indent}${creditEl}`;
      }
    );
  }

  return out;
}

function updateActivityHtml(activity, rawQuestions, imageFiles, { userConfigMap = new Map(), notesUsersSet = new Set() } = {}) {
  const originalHtml = fs.readFileSync(activity.indexPath, 'utf8');
  let html = originalHtml;

  // Extract strict Markdown link lines before matching questions to images/teacher
  const { relatedLinks, remainingLines } = extractRelatedLinks(rawQuestions);

  // Split remaining lines between matched image questions and general teacher questions
  const { teacherQuestions, imageQuestions } = matchQuestionsToImages(remainingLines, imageFiles, activity);
  const questions = teacherQuestions;

  const hasQuestions = questions && questions.length > 0;
  const hasImages = imageFiles && imageFiles.length > 0;
  const hasRelatedLinks = relatedLinks && relatedLinks.length > 0;

  // 1. Topic Header Icon synchronization & Clickable Header Navigation
  if (activity.iconFile) {
    if (!/\.topic-header-icon-wrap\s*\{/.test(html)) {
      const darkPos = html.search(/\/\* =========================================================\s*SITE-WIDE DARK MODE/);
      if (darkPos !== -1) {
        html = html.slice(0, darkPos) + TOPIC_HEADER_ICON_CSS.trim() + '\n\n    ' + html.slice(darkPos);
      } else {
        html = html.replace('</style>', `${TOPIC_HEADER_ICON_CSS}  </style>`);
      }
    } else if (/\/\* Topic Header Icon/.test(html)) {
      html = html.replace(
        /\/\* Topic Header Icon[\s\S]*?(?=\s*<\/style>|\s*\/\* ===|\s*\/\* Simple Audio Player)/,
        TOPIC_HEADER_ICON_CSS.trim()
      );
    }
    const safeTitle = activity.title.replace(/"/g, '&quot;');
    const safeTitleJs = activity.title.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
    const iconDims = getImageDimensions(path.join(activity.folderPath, activity.iconFile));
    const zoomBtn = `<button type="button" class="profile-zoom-btn" onclick="event.stopPropagation(); openImageLightbox('${activity.iconFile}', '${safeTitleJs}');" title="Ampliar imagen" aria-label="Ampliar imagen">\n            ${PROFILE_ZOOM_BTN_SVG}\n          </button>`;
    const iconTag = `<div class="topic-header-icon-wrap" onclick="handleBackNavigation(event, '../../index.html')" title="Volver a Índice de Actividades">\n          <img src="${activity.iconFile}" alt="${safeTitle}" width="${iconDims.width}" height="${iconDims.height}" class="topic-header-icon" fetchpriority="high" decoding="async" onload="window.__markImgLoaded&&window.__markImgLoaded(this,false)" onerror="window.__markImgError&&window.__markImgError(this)">\n          ${zoomBtn}\n        </div>`;
    // Clean out existing icon
    html = html.replace(/\s*<div class="topic-header-icon-wrap"[^>]*>[\s\S]*?<\/div>/g, '');
    // Insert icon on far left right after <div class="header-top">
    html = html.replace(
      /(<div class="header-top"[^>]*>)/,
      `$1\n        ${iconTag}`
    );
  } else {
    html = html.replace(/\s*<div class="topic-header-icon-wrap"[^>]*>[\s\S]*?<\/div>/g, '');
  }

  // Ensure title in header is wrapped with clickable back navigation
  html = html.replace(
    /(<div class="handout-title-group"[^>]*>)\s*<h1[^>]*>([\s\S]*?)<\/h1>/i,
    `$1\n          <h1 onclick="handleBackNavigation(event, '../../index.html')" title="Volver a Índice de Actividades">$2</h1>`
  );

  // 2. CSS synchronization
  if (hasQuestions && !html.includes('.teacher-questions-card')) {
    html = html.replace('</style>', `${SECTION_QUESTIONS_CSS}  </style>`);
  }
  const relatedLinksCssRegex = /\s*\/\* =========================================================\s*RELATED LINKS\s*=========================================================\s*\*\/[\s\S]*?\.related-link-anchor\s*\{[^}]*\}(?:\s*\.related-link-anchor:hover\s*\{[^}]*\})?/;
  if (hasRelatedLinks) {
    if (relatedLinksCssRegex.test(html)) {
      html = html.replace(relatedLinksCssRegex, `\n    ${SECTION_RELATED_LINKS_CSS.trim()}`);
    } else if (!html.includes('.related-links-section')) {
      html = html.replace('</style>', `${SECTION_RELATED_LINKS_CSS}  </style>`);
    }
  } else if (relatedLinksCssRegex.test(html)) {
    html = html.replace(relatedLinksCssRegex, '');
  }
  html = ensureLightboxAssets(html);

  // 3. Strip any existing Questions, Images, and Related Links sections so core sections can be cleanly placed
  html = html.replace(/[ \t]*<!--[ \t]*(?:SECTION|Section)[ \t]*\d+:[ \t]*(?:IMAGES|QUESTIONS FOR TEACHER|Questions|RELATED LINKS)[^\r\n]*-->\s*/gi, '');
  html = html.replace(/<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Preguntas para el profesor|Questions for the Teacher|Questions pour le professeur|Fragen an die Lehrkraft|Domande per l'insegnante|Vragen voor de docent|revisar en clase|bespreken in de les)[\s\S]*?<\/h2>\s*/gi, '');
  html = html.replace(/<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Imágenes|Immagini|Images|Bilder|Afbeeldingen|clic para ampliar|clicca per ingrandire|cliquer pour agrandir|click to enlarge|klik om te vergroten)[\s\S]*?<\/h2>\s*/gi, '');
  html = html.replace(/<h2 class="section-title"[^>]*data-section-type="related-links"[^>]*>[\s\S]*?<\/h2>\s*/gi, '');
  html = html.replace(/<div class="section-instructions-box[^>]*>[\s\S]*?(?:images-instructions|cosas y conceptos|places and things|Orten und Dingen|lugares, cosas y conceptos|usos y contrastes|fotos correctas|correct photos|passenden Fotos)[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*/gi, '');
  html = html.replace(/<div class="section-instructions-box[^>]*>[\s\S]*?(?:preguntas generales sobre el texto|general questions about the text|allgemeine Fragen zum Text)[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*/gi, '');
  html = html.replace(/[ \t]*<!-- Section 5: Images -->[\s\S]*?<\/section>\s*/gi, '');
  html = html.replace(/<section class="images-section"[^>]*>[\s\S]*?<\/section>\s*/gi, '');
  html = html.replace(/<section class="teacher-questions-section"[^>]*>[\s\S]*?<\/section>\s*/gi, '');
  html = html.replace(/<section class="related-links-section"[^>]*>[\s\S]*?<\/section>\s*/gi, '');

  // Strip any orphan section-instructions-box sitting before the first section heading
  const firstH2Match = html.match(/<h2 class="section-title"/i);
  if (firstH2Match) {
    const headPart = html.slice(0, firstH2Match.index);
    const restPart = html.slice(firstH2Match.index);
    const cleanedHead = headPart.replace(/<div class="section-instructions-box[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*/gi, '');
    html = cleanedHead + restPart;
  }

  // Extract vocab section cleanly regardless of its current position
  let vocabBlock = '';
  const vocabRegex = /(?:[ \t]*<!--[ \t]*(?:SECTION|Section)[ \t]*\d+:[ \t]*Vocab[^\r\n]*-->\s*)?(?:<section class="vocab-section">[\s\S]*?<\/section>|<section>\s*<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Vocabulario|Vocabolario|Vocabulaire|Vocabulary|Wortschatz|Woordenschat)[\s\S]*?<\/section>|<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Vocabulario|Vocabolario|Vocabulaire|Vocabulary|Wortschatz|Woordenschat)[\s\S]*?<\/h2>\s*<section class="vocab-container"[^>]*>[\s\S]*?<\/section>)/i;

  const vocabMatch = html.match(vocabRegex);
  if (vocabMatch) {
    vocabBlock = vocabMatch[0].trim();
    html = html.replace(vocabRegex, '');
  }

  // Extract quick-quiz section cleanly regardless of its current position
  let quickQuizBlock = '';
  const quickQuizStartRegex = /(?:[ \t]*<!--[ \t]*(?:Section \d+:\s*)?Quick Comprehension[^\r\n]*-->\s*)?<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Comprensión rápida|Comprensione rapida|Compréhension rapide|Quick Comprehension|Schnellverständnis|Snel begrip)[\s\S]*?<\/h2>\s*<div class="quick-quiz-container" id="quick-quiz-container">/i;
  const qqStartMatch = html.match(quickQuizStartRegex);
  if (qqStartMatch) {
    const startIdx = qqStartMatch.index;
    const containerOpenIdx = html.indexOf('<div class="quick-quiz-container" id="quick-quiz-container">', startIdx);
    // Find matching closing </div> for quick-quiz-container by counting nested <div / </div
    let depth = 0;
    const divTokenRegex = /<div\b|<\/div>/gi;
    divTokenRegex.lastIndex = containerOpenIdx;
    let endIdx = -1;
    let tok;
    while ((tok = divTokenRegex.exec(html)) !== null) {
      if (tok[0].toLowerCase().startsWith('<div')) {
        depth++;
      } else {
        depth--;
        if (depth === 0) {
          endIdx = tok.index + tok[0].length;
          break;
        }
      }
    }
    if (endIdx !== -1) {
      quickQuizBlock = html.slice(startIdx, endIdx).trim();
      html = html.slice(0, startIdx) + html.slice(endIdx);
    }
  }

  // 4. Calculate section numbering according to canonical order:
  // 1. Images (ALWAYS shown; displays localized "no images yet" when empty)
  // [optional] Questions for the Teacher (if present)
  // 2. Reading (Lectura / Lettura / Lecture)
  // 3. Rapid Comprehension (Comprensión rápida / Comprensione rapida / Compréhension rapide)
  // 4. Deep Comprehension (Comprensión profunda / Comprensione approfondita / Compréhension approfondie)
  // 5. Vocabulary (Vocabulario / Vocabolario / Vocabulaire)
  // 6. Discussion Questions (Preguntas de debate / Domande di discussione / Questions de discussion)
  let currentNum = 1;
  const imagesNum = currentNum++;
  let questionsNum = null;
  if (hasQuestions) {
    questionsNum = currentNum++;
  }

  const hasQuickQuiz = Boolean(quickQuizBlock) || html.includes('id="quick-quiz-container"');
  const hasGrammarQuiz = html.includes('data-section-type="grammar-quiz"') || html.includes('id="grammar-quiz-container"');
  const readingNum = currentNum++;
  const quickQuizNum = hasQuickQuiz ? currentNum++ : null;
  const quizNum = currentNum++;
  const grammarQuizNum = hasGrammarQuiz ? currentNum++ : null;
  const vocabNum = currentNum++;
  const discussNum = currentNum++;
  const relatedLinksNum = hasRelatedLinks ? currentNum++ : null;
  const totalSections = hasRelatedLinks ? relatedLinksNum : discussNum;

  // 5. Update Jump Navigation
  const jumpLinks = [];
  const qI18n = SECTION_QUESTIONS_I18N[activity.lang] || SECTION_QUESTIONS_I18N.es;
  const imgI18n = SECTION_IMAGES_I18N[activity.lang] || SECTION_IMAGES_I18N.es;
  const rlI18n = SECTION_RELATED_LINKS_I18N[activity.lang] || SECTION_RELATED_LINKS_I18N.es;
  const readingTitle = SECTION_READING_I18N[activity.lang] || SECTION_READING_I18N.es;
  const vocabTitle = SECTION_VOCAB_I18N[activity.lang] || SECTION_VOCAB_I18N.es;
  const quizTitle = SECTION_QUIZ_I18N[activity.lang] || SECTION_QUIZ_I18N.es;
  const discussTitle = SECTION_DISCUSS_I18N[activity.lang] || SECTION_DISCUSS_I18N.es;

  jumpLinks.push(`<a href="#seccion-${imagesNum}" class="jump-num" title="${imgI18n.jumpTitle.replace('{N}', imagesNum)}">${imagesNum}</a>`);
  if (hasQuestions) {
    jumpLinks.push(`<a href="#seccion-${questionsNum}" class="jump-num" title="${qI18n.jumpTitle.replace('{N}', questionsNum)}">${questionsNum}</a>`);
  }
  jumpLinks.push(`<a href="#seccion-${readingNum}" class="jump-num" title="Ir a Sección ${readingNum}: ${readingTitle}">${readingNum}</a>`);
  if (hasQuickQuiz) {
    const quickQuizTitle = SECTION_QUICK_QUIZ_I18N[activity.lang] || SECTION_QUICK_QUIZ_I18N.es;
    jumpLinks.push(`<a href="#seccion-${quickQuizNum}" class="jump-num" title="Ir a Sección ${quickQuizNum}: ${quickQuizTitle}">${quickQuizNum}</a>`);
  }
  jumpLinks.push(`<a href="#seccion-${quizNum}" class="jump-num" title="Ir a Sección ${quizNum}: ${quizTitle}">${quizNum}</a>`);
  if (hasGrammarQuiz) {
    const grammarQuizTitle = SECTION_GRAMMAR_QUIZ_I18N[activity.lang] || SECTION_GRAMMAR_QUIZ_I18N.es;
    jumpLinks.push(`<a href="#seccion-${grammarQuizNum}" class="jump-num" title="Ir a Sección ${grammarQuizNum}: ${grammarQuizTitle}">${grammarQuizNum}</a>`);
  }
  jumpLinks.push(`<a href="#seccion-${vocabNum}" class="jump-num" title="Ir a Sección ${vocabNum}: ${vocabTitle}">${vocabNum}</a>`);
  jumpLinks.push(`<a href="#seccion-${discussNum}" class="jump-num" title="Ir a Sección ${discussNum}: ${discussTitle}">${discussNum}</a>`);
  if (hasRelatedLinks) {
    jumpLinks.push(`<a href="#seccion-${relatedLinksNum}" class="jump-num" title="${rlI18n.jumpTitle.replace('{N}', relatedLinksNum)}">${relatedLinksNum}</a>`);
  }

  const jumpNavHtml = `<nav class="jump-nav" aria-label="Navegación de secciones">\n        ${jumpLinks.join('\n        ')}\n      </nav>`;
  html = html.replace(/<nav class="jump-nav"[^>]*>[\s\S]*?<\/nav>/i, jumpNavHtml);

  // 6. Build and inject prefix blocks before Reading:
  // Order: Images -> [Questions if present] -> Reading -> Rapid Comp -> Deep Comp -> Vocab -> Discussion Questions
  let prefixBlocks = buildSectionImagesHtml(activity, imageFiles, imageQuestions, imagesNum) + '\n\n';
  if (hasQuestions) {
    prefixBlocks += buildSectionQuestionsHtml(activity, questions, questionsNum) + '\n\n';
  }

  // Find the start of Reading section
  const readingMarkerRegex = /(?:<!--[ \t]*(?:SECTION|Section)[ \t]*\d+:[ \t]*(?:READING|Reading)[^\r\n]*-->\s*)?(?:<section[^>]*>\s*)?<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Lectura|Lettura|Lecture|Reading|Lesetext|Lezing)[\s\S]*?<\/h2>/i;
  if (prefixBlocks) {
    const match = html.match(readingMarkerRegex);
    if (match) {
      const idx = match.index;
      html = html.slice(0, idx) + prefixBlocks + html.slice(idx);
    } else {
      html = html.replace(/(<\/header>\s*)/, `$1\n${prefixBlocks}`);
    }
  }

  // Inject Quick Comprehension right before Deep Comprehension
  if (quickQuizBlock) {
    const deepCompMarkerRegex = /(?:<!--[ \t]*(?:SECTION|Section)[ \t]*\d+:[ \t]*(?:Interactive\s+)?(?:COMPREHENSION|Comprehension)[^\r\n]*-->\s*)?(?:<section[^>]*>\s*)?<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:Comprensión profunda|Comprensione approfondita|Compréhension approfondie|Deep Comprehension|Diepgaand begrip|Comprensión|Comprensione|Compréhension|Comprehension|Begrip)[\s\S]*?<\/h2>/i;
    const dcMatch = html.match(deepCompMarkerRegex);
    if (dcMatch) {
      const idx = dcMatch.index;
      html = html.slice(0, idx) + quickQuizBlock + '\n\n    ' + html.slice(idx);
    }
  }

  // Inject Vocabulary right before Discussion Questions
  if (vocabBlock) {
    const discussMarkerRegex = /(?:<!--[ \t]*(?:SECTION|Section)[ \t]*\d+:[ \t]*(?:OPEN|Open|DISCUSSION|Discussion)[^\r\n]*-->\s*)?(?:<section[^>]*>\s*)?<h2 class="section-title"[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:responder y debatir|rispondi e discuti|répondre et débattre|answer and discuss|beantwoord en bespreek|abiertas|aperte|ouvertes|de debate|di discussione|de discussion|Discussion|Discussie)[\s\S]*?<\/h2>/i;
    const dMatch = html.match(discussMarkerRegex);
    if (dMatch) {
      const idx = dMatch.index;
      html = html.slice(0, idx) + vocabBlock + '\n\n    ' + html.slice(idx);
    }
  }

  // Inject Related Links at the end of the activity (right before Bottom Actions / Footer)
  if (hasRelatedLinks) {
    const relatedLinksBlock = buildSectionRelatedLinksHtml(activity, relatedLinks, relatedLinksNum);
    const bottomActionsRegex = /(?:[ \t]*<!--\s*Bottom Actions[^>]*-->\s*)?<div class="bottom-actions-bar"/i;
    const footerRegex = /(?:[ \t]*<!--\s*Footer\s*-->\s*)?<footer\s+class=["'](?:handout-footer|site-footer)["']/i;
    const bottomMatch = html.match(bottomActionsRegex) || html.match(footerRegex);
    if (bottomMatch) {
      const idx = bottomMatch.index;
      html = html.slice(0, idx) + relatedLinksBlock + '\n\n' + html.slice(idx);
    }
  }

  // Collapse excessive consecutive blank lines
  html = html.replace(/\n([ \t]*\n){2,}/g, '\n\n');

  // 7. Update all section headings accurately
  html = updateAllSectionHeadings(html, {
    questionsNum,
    imagesNum,
    readingNum,
    vocabNum,
    quickQuizNum,
    quizNum,
    grammarQuizNum,
    discussNum,
    relatedLinksNum,
    discussHeadingHtml: SECTION_DISCUSS_HEADING_I18N[activity.lang] || SECTION_DISCUSS_HEADING_I18N.es
  });

  // Ensure dismissActiveVocabModal and Escape listener are in every activity script
  if (!html.includes('dismissActiveVocabModal')) {
    const dismissVocabJs = `
    function dismissActiveVocabModal() {
      const detailArea = document.getElementById('vocab-completed-detail');
      if (detailArea && detailArea.getAttribute('data-active-word')) {
        detailArea.innerHTML = '';
        detailArea.removeAttribute('data-active-word');
        return true;
      }
      if (typeof activeModalCard !== 'undefined' && activeModalCard) {
        if (activeModalCard.id === 'active-hint-modal') {
          hideModal();
          return true;
        } else if (activeModalCard.classList.contains('state-wrong')) {
          if (typeof dismissWrongState === 'function') dismissWrongState(activeModalCard);
          else hideModal();
          return true;
        } else if (activeModalCard.classList.contains('state-correct')) {
          const targetKey = activeModalCard.getAttribute('data-target-key');
          if (typeof dismissCorrectState === 'function') dismissCorrectState(targetKey);
          else hideModal();
          return true;
        } else {
          hideModal();
          return true;
        }
      }
      const existingHint = document.getElementById('active-hint-modal');
      if (existingHint) {
        hideModal();
        return true;
      }
      return false;
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        const overlay = document.getElementById('image-lightbox');
        if (overlay && overlay.classList.contains('active')) {
          if (typeof closeImageLightbox === 'function') closeImageLightbox();
          return;
        }
        if (typeof dismissActiveVocabModal === 'function') {
          dismissActiveVocabModal();
        }
      }
    });
`;
    const lastScriptIdx = html.lastIndexOf('</script>');
    if (lastScriptIdx !== -1) {
      html = html.slice(0, lastScriptIdx) + `${dismissVocabJs}\n  ` + html.slice(lastScriptIdx);
    }
  }

  // Sync getGoogleSearchUrl(word) to ask Google for 3 example sentences in both target & user's source language
  const ACTIVITY_LANG_NAMES = {
    en: 'English',
    de: 'German',
    fr: 'French',
    es: 'Spanish',
    it: 'Italian',
    pt: 'Portuguese',
    nl: 'Dutch',
    pl: 'Polish',
    ru: 'Russian',
    el: 'Greek',
    is: 'Icelandic',
    da: 'Danish',
    sv: 'Swedish',
    no: 'Norwegian',
    fi: 'Finnish',
    cs: 'Czech',
    ro: 'Romanian',
    hu: 'Hungarian',
    uk: 'Ukrainian',
    tr: 'Turkish',
    ja: 'Japanese',
    zh: 'Chinese',
    ko: 'Korean',
    ar: 'Arabic'
  };
  const targetLangCode = String(activity.lang || 'es').trim().toLowerCase();
  const userLangCfg = (activity.assignedUser && userConfigMap) ? userConfigMap.get(activity.assignedUser) : null;
  const effectiveTargetCode = (userLangCfg && userLangCfg.targetLang) ? userLangCfg.targetLang : targetLangCode;
  const targetLangName = ACTIVITY_LANG_NAMES[effectiveTargetCode] || ACTIVITY_LANG_NAMES[targetLangCode] || 'Spanish';
  const linkedSourceCode = (userLangCfg && userLangCfg.nativeLang) ? userLangCfg.nativeLang : '';
  const linkedSourceName = linkedSourceCode ? (ACTIVITY_LANG_NAMES[linkedSourceCode] || '') : '';
  const syncedGoogleFn = `// BEGIN GOOGLE_SEARCH_URL
    function getGoogleSearchUrl(word) {
      const langNames = ${JSON.stringify(ACTIVITY_LANG_NAMES)};
      const targetLang = ${JSON.stringify(targetLangName)};
      const linkedSourceLang = ${JSON.stringify(linkedSourceName)};
      let sourceLang = linkedSourceLang;
      if (!sourceLang) {
        let sourceCode = '';
        try { sourceCode = (localStorage.getItem('site_native_lang') || '').trim().toLowerCase(); } catch (e) {}
        if (!sourceCode && typeof navigator !== 'undefined') {
          const navLang = (navigator.language || (Array.isArray(navigator.languages) && navigator.languages[0]) || '').trim().toLowerCase();
          sourceCode = navLang.split('-')[0];
        }
        sourceLang = langNames[sourceCode] || 'English';
      }
      const query = (sourceLang && sourceLang !== targetLang)
        ? \`give me 3 example sentences with "\${word}", for each example, once in \${targetLang} and once in \${sourceLang}\`
        : \`give me 3 example sentences with "\${word}" in \${targetLang}\`;
      return \`https://www.google.com/search?q=\${encodeURIComponent(query)}\`;
    }
    // END GOOGLE_SEARCH_URL`;
  if (/\/\/ BEGIN GOOGLE_SEARCH_URL[\s\S]*?\/\/ END GOOGLE_SEARCH_URL/.test(html)) {
    html = html.replace(
      /\/\/ BEGIN GOOGLE_SEARCH_URL[\s\S]*?\/\/ END GOOGLE_SEARCH_URL/,
      syncedGoogleFn
    );
  } else {
    html = html.replace(
      /function getGoogleSearchUrl\s*\(\s*word\s*\)\s*\{[\s\S]*?return\s+`https:\/\/www\.google\.com\/search\?q=\$\{encodeURIComponent\([^)]+\)\}`;\r?\n[ \t]*\}(?:\s*catch\s*\(e\)\s*\{\}[\s\S]*?return\s+`https:\/\/www\.google\.com\/search\?q=\$\{encodeURIComponent\([^)]+\)\}`;\r?\n[ \t]*\})*/,
      syncedGoogleFn
    );
  }

  // Sync reliable ESC + click-outside dismissal and near-word positioning for all vocabulary modals
  const vocabDismissBlock = `    // BEGIN VOCAB_MODAL_DISMISS
    (function setupVocabModalDismiss() {
      if (window.__vocabModalDismissSetup) return;
      window.__vocabModalDismissSetup = true;

      let lastVocabTriggerEl = null;
      let lastVocabTriggerTime = 0;

      function recordVocabTrigger(e) {
        const target = e && e.target;
        if (!target || !target.closest) return;
        const trigger = target.closest('.vocab-in-text, .grammar-in-text, .vocab-chip');
        if (trigger) {
          lastVocabTriggerEl = trigger;
          lastVocabTriggerTime = Date.now();
        }
      }

      document.addEventListener('pointerdown', recordVocabTrigger, true);
      document.addEventListener('click', recordVocabTrigger, true);

      function positionModalNearTrigger(modal) {
        if (!modal || !modal.isConnected) return;
        if (!lastVocabTriggerEl || !lastVocabTriggerEl.isConnected) return;
        if (Date.now() - lastVocabTriggerTime > 1200) return;

        const anchorRect = lastVocabTriggerEl.getBoundingClientRect();
        if (!anchorRect || (anchorRect.width === 0 && anchorRect.height === 0)) return;

        const vw = window.innerWidth || document.documentElement.clientWidth || 0;
        const vh = window.innerHeight || document.documentElement.clientHeight || 0;
        if (vw <= 0 || vh <= 0) return;

        const pad = 12;
        const gap = 10;

        modal.style.transform = 'none';
        modal.style.margin = '0';
        modal.style.right = 'auto';
        modal.style.bottom = 'auto';

        const modalRect = modal.getBoundingClientRect();
        const modalW = modalRect.width || Math.min(520, vw - pad * 2);
        const modalH = modalRect.height || 140;

        let left = anchorRect.left + (anchorRect.width / 2) - (modalW / 2);
        left = Math.max(pad, Math.min(left, Math.max(pad, vw - modalW - pad)));

        const spaceBelow = vh - anchorRect.bottom - gap - pad;
        const spaceAbove = anchorRect.top - gap - pad;
        let top;
        if (spaceBelow >= modalH) {
          top = anchorRect.bottom + gap;
        } else if (spaceAbove >= modalH) {
          top = anchorRect.top - modalH - gap;
        } else if (spaceBelow >= spaceAbove) {
          top = Math.min(anchorRect.bottom + gap, Math.max(pad, vh - modalH - pad));
        } else {
          top = Math.max(pad, anchorRect.top - modalH - gap);
        }

        modal.style.left = Math.round(left) + 'px';
        modal.style.top = Math.round(top) + 'px';
      }

      if (typeof MutationObserver === 'function' && document.body) {
        const modalPosObserver = new MutationObserver((mutations) => {
          for (const m of mutations) {
            for (const node of m.addedNodes) {
              if (node && node.nodeType === 1 && (node.id === 'active-hint-modal' || (node.classList && node.classList.contains('vocab-hint-modal')))) {
                positionModalNearTrigger(node);
                requestAnimationFrame(() => positionModalNearTrigger(node));
              }
            }
          }
        });
        modalPosObserver.observe(document.body, { childList: true });
      }

      function dismissAllVocabModals() {
        let dismissed = false;
        const overlayModal = document.querySelector('.vocab-modal-overlay');
        if (overlayModal) {
          overlayModal.remove();
          dismissed = true;
        }
        if (typeof dismissActiveVocabModal === 'function' && dismissActiveVocabModal()) {
          dismissed = true;
        }
        const existingHint = document.getElementById('active-hint-modal');
        if (existingHint) {
          if (typeof hideModal === 'function') hideModal();
          else existingHint.remove();
          dismissed = true;
        }
        const detailArea = document.getElementById('vocab-completed-detail');
        if (detailArea && (detailArea.getAttribute('data-active-word') || detailArea.innerHTML.trim())) {
          detailArea.innerHTML = '';
          detailArea.removeAttribute('data-active-word');
          dismissed = true;
        }
        const vocabOverlay = document.getElementById('vocab-overlay');
        if (vocabOverlay && vocabOverlay.classList.contains('active')) {
          if (typeof hideOverlay === 'function') hideOverlay();
          else vocabOverlay.classList.remove('active');
          dismissed = true;
        }
        return dismissed;
      }

      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' && e.key !== 'Esc') return;
        const lightbox = document.getElementById('image-lightbox');
        if (lightbox && lightbox.classList.contains('active')) return;
        if (dismissAllVocabModals()) {
          e.preventDefault();
        }
      }, true);

      document.addEventListener('click', (e) => {
        if (e.defaultPrevented) return;
        const target = e.target;
        if (!target || !target.closest) return;

        // 1. Floating hint modal (#active-hint-modal)
        const hintModal = document.getElementById('active-hint-modal');
        if (hintModal && !hintModal.contains(target) && !target.closest('.vocab-in-text') && !target.closest('.grammar-in-text') && !target.closest('.vocab-chip')) {
          if (typeof hideModal === 'function') hideModal();
          else hintModal.remove();
          return;
        }

        // 2. Completed word detail card (#vocab-completed-detail)
        const detailArea = document.getElementById('vocab-completed-detail');
        if (detailArea && detailArea.getAttribute('data-active-word')) {
          if (!detailArea.contains(target) && !target.closest('.vocab-completed-pill')) {
            detailArea.innerHTML = '';
            detailArea.removeAttribute('data-active-word');
            return;
          }
        }

        // 3. Wrong/correct drop modal card (activeModalCard)
        if (typeof activeModalCard !== 'undefined' && activeModalCard && activeModalCard.isConnected) {
          if (!activeModalCard.contains(target) && !target.closest('.vocab-in-text') && !target.closest('.grammar-in-text') && !target.closest('.vocab-chip')) {
            if (typeof dismissActiveVocabModal === 'function') dismissActiveVocabModal();
            else if (typeof hideModal === 'function') hideModal();
            return;
          }
        }

        // 4. Generic .vocab-modal-overlay
        const overlayModal = document.querySelector('.vocab-modal-overlay');
        if (overlayModal && target === overlayModal) {
          overlayModal.remove();
        }
      });
    })();
    // END VOCAB_MODAL_DISMISS`;

  if (/\/\/ BEGIN VOCAB_MODAL_DISMISS[\s\S]*?\/\/ END VOCAB_MODAL_DISMISS/.test(html)) {
    html = html.replace(
      /[ \t]*\/\/ BEGIN VOCAB_MODAL_DISMISS[\s\S]*?\/\/ END VOCAB_MODAL_DISMISS/,
      vocabDismissBlock
    );
  } else {
    const lastScriptIdx2 = html.lastIndexOf('</script>');
    if (lastScriptIdx2 !== -1) {
      html = html.slice(0, lastScriptIdx2) + `\n${vocabDismissBlock}\n  ` + html.slice(lastScriptIdx2);
    }
  }

  // 8. Update sticky jump nav logic for dynamic last section href
  html = html.replace(
    /stickyLinks\.some\([^)]*=== ['"]#seccion-\d+['"]\)/g,
    `stickyLinks.some(l => l.getAttribute('href') === stickyLinks[stickyLinks.length - 1]?.getAttribute('href'))`
  );
  html = html.replace(
    /activeHref = ['"]#seccion-\d+['"];/g,
    `activeHref = stickyLinks[stickyLinks.length - 1]?.getAttribute('href');`
  );
  html = html.replace(
    /if \(href === '#seccion-1' \|\| href === '#seccion-\d+'\)/g,
    `const lastHref = stickyLinks[stickyLinks.length - 1]?.getAttribute('href');\n        if (href === '#seccion-1' || (lastHref && href === lastHref))`
  );

  // 9. Ensure captureOutgoingActivity resolves relative <img> URLs, handleBackNavigation uses clean slashless URLs on http(s), and copyActivityPermalink strips trailing slashes
  html = html.replace(
    /function captureOutgoingActivity\(direction\)\s*\{[\s\S]*?\r?\n    \}/,
    `function captureOutgoingActivity(direction) {
      try {
        const styles = getPageStyles();
        const util = document.querySelector('.utility-bar');
        const sheet = document.querySelector('.handout-sheet');
        if (sheet) {
          let html = (util ? util.outerHTML : '') + sheet.outerHTML;
          if (window.location.protocol.startsWith('http')) {
            html = html.replace(/(<img\\b[^>]*?\\bsrc=["'])([^"']+)(["'])/gi, (m, pre, src, post) => {
              try { return pre + new URL(src, document.baseURI).href + post; } catch (err) { return m; }
            });
          }
          sessionStorage.setItem('nav-direction', direction);
          sessionStorage.setItem('nav-outgoing-styles', styles);
          sessionStorage.setItem('nav-outgoing-html', html);
          sessionStorage.setItem('nav-outgoing-scroll', String(window.scrollY || 0));
          sessionStorage.setItem('nav-outgoing-padding', '0 8px 12px 8px');
          sessionStorage.setItem('nav-outgoing-theme', document.documentElement.getAttribute('data-theme') || 'light');
          return true;
        }
      } catch (e) {}
      return false;
    }`
  );

  html = html.replace(/(?:function resolveBackTargetUrl\(url\)\s*\{[\s\S]*?\r?\n    \}\s*)+/g, '');
  html = html.replace(
    /function handleBackNavigation\(e,\s*url\)\s*\{[\s\S]*?\r?\n    \}/,
    `function resolveBackTargetUrl(url) {
      const raw = url || '../../index.html';
      if (window.location.protocol.startsWith('http')) {
        try {
          const resolved = new URL(raw, document.baseURI);
          const cleanPath = resolved.pathname.replace(/\\/index\\.html$/i, '').replace(/\\/+$/, '') || '/';
          return resolved.origin + cleanPath + resolved.search + resolved.hash;
        } catch (err) {}
      }
      return raw;
    }

    function handleBackNavigation(e, url) {
      if (window.getSelection && window.getSelection().toString().trim().length > 0) return true;
      if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1)) return true;
      if (e) e.preventDefault();
      const targetUrl = resolveBackTargetUrl(url);
      if (window.innerWidth <= 680) {
        captureOutgoingActivity('backward');
        window.location.href = targetUrl;
        return false;
      }
      window.location.href = targetUrl;
      return false;
    }`
  );

  html = html.replace(
    /document\.querySelectorAll\('\.back-link'\)\.forEach\(link => \{[\s\S]*?\r?\n      \}\);/,
    `document.querySelectorAll('.back-link').forEach(link => {
        const rawUrl = link.getAttribute('href') || '../../index.html';
        const getTarget = () => (typeof resolveBackTargetUrl === 'function' ? resolveBackTargetUrl(rawUrl) : rawUrl);
        link.addEventListener('pointerdown', () => prefetchUrl(getTarget()), { passive: true });
        link.addEventListener('touchstart', () => prefetchUrl(getTarget()), { passive: true });
      });`
  );

  html = html.replace(
    /function copyActivityPermalink\(\)\s*\{\s*const cleanUrl = [\s\S]*?(?=\s*if \(navigator\.clipboard)/,
    `function copyActivityPermalink() {
      const cleanUrl = (function(rawHref) {
        try {
          const u = new URL(rawHref);
          if (u.protocol.startsWith('http')) {
            const cp = u.pathname.replace(/\\/index\\.html$/i, '').replace(/\\/+$/, '');
            return u.origin + cp + u.search + u.hash;
          }
        } catch (e) {}
        return rawHref.replace(/\\/index\\.html(?=[?#]|$)/i, '').replace(/\\/+(?=[?#]|$)/, '');
      })(window.location.href);`
  );

  // 10. Remove all top instructions boxes and per-section instruction boxes
  function stripDivByClass(source, className) {
    const openRegex = new RegExp(`<div\\s+class="[^"]*\\b${className}\\b[^"]*"[^>]*>`, 'i');
    let result = source;
    let match;
    while ((match = openRegex.exec(result)) !== null) {
      const startIdx = match.index;
      let depth = 1;
      let cursor = startIdx + match[0].length;
      const tagRegex = /<\/?div\b[^>]*>/gi;
      tagRegex.lastIndex = cursor;
      let tagMatch;
      let endIdx = -1;
      while ((tagMatch = tagRegex.exec(result)) !== null) {
        if (tagMatch[0].startsWith('</')) {
          depth--;
        } else {
          depth++;
        }
        if (depth === 0) {
          endIdx = tagMatch.index + tagMatch[0].length;
          break;
        }
      }
      if (endIdx === -1) break;
      // Consume trailing whitespace/newlines up to next tag
      while (endIdx < result.length && (result[endIdx] === ' ' || result[endIdx] === '\t' || result[endIdx] === '\r' || result[endIdx] === '\n')) {
        endIdx++;
      }
      result = result.slice(0, startIdx) + result.slice(endIdx);
    }
    return result;
  }

  html = html.replace(/<!--\s*Instructions\s*\(Roll-out\s*\/\s*Roll-up\)\s*-->\s*/gi, '');
  html = stripDivByClass(html, 'instructions-box');
  html = stripDivByClass(html, 'section-instructions-box');
  html = html.replace(/<button type="button" class="section-instructions-tab[^>]*>[\s\S]*?<\/button>\s*/gi, '');

  // 11. Make toggleSectionInstructions / toggleInstructions a no-op
  html = html.replace(
    /function toggleSectionInstructions\(el\)\s*\{[\s\S]*?\n    \}/,
    `function toggleSectionInstructions() {}`
  );

  // 12. Clean up any legacy section-instructions reset lines
  html = html.replace(
    /(?:document\.querySelectorAll\('\.section-instructions-box[\s\S]*?\}\);\s*)*(?:document\.querySelectorAll\('\.section-instructions-tab[\s\S]*?\}\);\s*)*(?:tab\.setAttribute\('aria-expanded',\s*'true'\);\s*\}\);\s*)+/,
    ''
  );

  // 13. Clean up any legacy image drag-and-drop state hooks from saveState / loadSavedState / init
  html = html.replace(/,\s*\r?\n[ \t]*images:\s*\(typeof solvedImageIds !== 'undefined' \? solvedImageIds : \[\]\)/g, '');
  html = html.replace(/[ \t]*if\s*\(Array\.isArray\(state\.images\)\)\s*\{\s*solvedImageIds\s*=\s*state\.images;\s*\}\r?\n?/g, '');
  html = html.replace(/[ \t]*solvedImageIds\s*=\s*Array\.isArray\(parsed\.images\)\s*\?\s*parsed\.images\s*:\s*\[\];\r?\n?/g, '');
  html = html.replace(/[ \t]*solvedImageIds\s*=\s*\[\];\r?\n?/g, '');
  html = html.replace(/[ \t]*if\s*\(typeof initImageLabelsGame === 'function'\)\s*initImageLabelsGame\(\);\r?\n?/g, '');
  html = html.replace(/[ \t]*initImageLabelsGame\(\);\r?\n?/g, '');

  html = syncActivityCreatedDate(html, activity);
  html = syncActivityUser(html, activity, notesUsersSet);
  html = syncActivityNotesLink(html);
  html = syncActivityReadingEnhancements(html);
  html = syncActivitySeoAndFavicon(html, activity);
  html = normalizePunctuationSpacesInHtml(html);

  if (html !== originalHtml) {
    fs.writeFileSync(activity.indexPath, html, 'utf8');
    console.log(
      `Updated topics/${activity.folderName}/index.html (Sections: ${totalSections}, Questions: ${hasQuestions ? questions.length : 0}, Images: ${hasImages ? imageFiles.length : 0}, Links: ${hasRelatedLinks ? relatedLinks.length : 0}, Icon: ${activity.iconFile ? 'yes' : 'no'}).`
    );
  }
}

function updateCatalogHtmlForIcons(activities) {
  const rootIndexPath = path.join(ROOT_DIR, 'index.html');
  if (!fs.existsSync(rootIndexPath)) return;

  const originalHtml = fs.readFileSync(rootIndexPath, 'utf8');
  let html = originalHtml;

  // Sync root index.html canonical, og:url, and versioned og-main.jpg
  html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${SITE_ORIGIN}">`);
  html = html.replace(/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${SITE_ORIGIN}">`);
  const ogMainPath = path.join(ROOT_DIR, 'images', 'og-main.jpg');
  if (fs.existsSync(ogMainPath)) {
    const dims = getImageDimensions(ogMainPath);
    const hash = getFileShortHash(ogMainPath);
    const ver = hash ? `?v=${hash}` : '';
    const ogMainUrl = `${SITE_ORIGIN}/images/og-main.jpg${ver}`;
    html = html.replace(/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${ogMainUrl}">`);
    html = html.replace(/<meta\s+property=["']og:image:secure_url["'][^>]*>/i, `<meta property="og:image:secure_url" content="${ogMainUrl}">`);
    html = html.replace(/<meta\s+property=["']og:image:width["'][^>]*>/i, `<meta property="og:image:width" content="${dims.width}">`);
    html = html.replace(/<meta\s+property=["']og:image:height["'][^>]*>/i, `<meta property="og:image:height" content="${dims.height}">`);
    html = html.replace(/<meta\s+name=["']twitter:image["'][^>]*>/i, `<meta name="twitter:image" content="${ogMainUrl}">`);
  }

  let cardIdx = 0;
  for (const activity of activities) {
    const cardRegex = new RegExp(
      `(<article class="activity-card(?:\\s+has-icon)?"[^>]*onclick="openCard\\('topics\\/${activity.folderName}(?:\\/index\\.html|\\/)?'[^>]*>)([\\s\\S]*?)(<\\/article>)`,
      'i'
    );
    const cardMatch = html.match(cardRegex);
    if (!cardMatch) continue;
    cardIdx++;

    let openingTag = cardMatch[1];
    let innerContent = cardMatch[2];

    // Strip any existing .activity-card-icon-wrap
    openingTag = openingTag.replace(
      new RegExp(`openCard\\('topics\\/${activity.folderName}(?:\\/index\\.html|\\/)?'`, 'i'),
      `openCard('topics/${activity.folderName}'`
    );

    if (activity.createdDate) {
      if (/\bdata-created=["'][^"']*["']/i.test(openingTag)) {
        openingTag = openingTag.replace(/\bdata-created=["'][^"']*["']/i, `data-created="${activity.createdDate}"`);
      } else {
        openingTag = openingTag.replace(/\s+onclick=/i, ` data-created="${activity.createdDate}" onclick=`);
      }
    }

    let cleanBody = innerContent.replace(/\s*<div class="activity-card-icon-wrap"[^>]*>[\s\S]*?<\/div>/g, '').trim();

    // If wrapped in <div class="activity-card-body"> ... </div>, unwrap it cleanly
    if (cleanBody.startsWith('<div class="activity-card-body">') && cleanBody.endsWith('</div>')) {
      cleanBody = cleanBody.slice('<div class="activity-card-body">'.length, -'</div>'.length).trim();
    }

    // Strip any existing subtle date line before re-appending
    cleanBody = cleanBody.replace(/\s*<div class=["']activity-card-date["'][^>]*>[\s\S]*?<\/div>/gi, '').trim();

    cleanBody = cleanBody.replace(
      new RegExp(`href="topics\\/${activity.folderName}(?:\\/index\\.html|\\/)?"`, 'gi'),
      `href="topics/${activity.folderName}"`
    );

    if (activity.createdDate) {
      cleanBody = `${cleanBody}\n          <div class="activity-card-date">${activity.createdDate}</div>`;
    }

    if (activity.iconFile) {
      if (!openingTag.includes('has-icon')) {
        openingTag = openingTag.replace('class="activity-card', 'class="activity-card has-icon');
      }
      const safeTitle = activity.title.replace(/"/g, '&quot;');
      const safeTitleJs = activity.title.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
      const iconPath = `topics/${activity.folderName}/${activity.iconFile}`;
      const iconDims = getImageDimensions(path.join(activity.folderPath, activity.iconFile));
      const loadingAttr = cardIdx <= 6 ? 'decoding="async"' : 'loading="lazy" decoding="async"';
      const zoomBtn = `<button type="button" class="profile-zoom-btn" onclick="event.stopPropagation(); openImageLightbox('${iconPath}', '${safeTitleJs}');" title="Enlarge image" aria-label="Enlarge image">\n            ${PROFILE_ZOOM_BTN_SVG}\n          </button>`;
      const iconWrap = `<div class="activity-card-icon-wrap">\n          <img src="${iconPath}" alt="${safeTitle}" width="${iconDims.width}" height="${iconDims.height}" class="activity-card-icon" ${loadingAttr} onload="window.__markImgLoaded&&window.__markImgLoaded(this,false)" onerror="window.__markImgError&&window.__markImgError(this)">\n          ${zoomBtn}\n        </div>`;

      innerContent = `\n        ${iconWrap}\n        <div class="activity-card-body">\n          ${cleanBody}\n        </div>\n      `;
    } else {
      openingTag = openingTag.replace(' has-icon', '');
      innerContent = `\n        ${cleanBody}\n      `;
    }

    html = html.replace(cardRegex, `${openingTag}${innerContent}$3`);
  }

  if (html !== originalHtml) {
    fs.writeFileSync(rootIndexPath, html, 'utf8');
    console.log('Updated topic icons in root index.html.');
  }
}

function isMapImage(file, activity) {
  const ext = path.extname(file);
  const base = file.slice(0, file.length - ext.length);
  const prefix = `${activity.lang}-${activity.folderName}-`;
  const rawSlug = base.startsWith(prefix) ? base.slice(prefix.length) : base;
  const title = (activity.recordedTitles && activity.recordedTitles[file]) || formatImageTitle(rawSlug);

  const normTitle = normalize(title);
  const normSlug = normalize(rawSlug);

  const titleMapRegex = /\b(mapa|mapas|mappa|mappe|map|maps|topomap|carte|cartes|karte|karten|kaart|kaarten|cartina|mappamondo|mapamundi|atlas|karta|kort)\b/i;
  if (titleMapRegex.test(normTitle)) return true;

  if (/(mapa|mappa|topomap|mapwith|cartina|mappamondo|mapamundi|carte|karte|kaart)/i.test(normSlug)) {
    return true;
  }
  if (/(^|[-_])map($|[-_])/i.test(normSlug)) {
    return true;
  }
  return false;
}

function getTopicImageFiles(activity) {
  const imagesDir = path.join(activity.folderPath, 'images');
  if (!fs.existsSync(imagesDir)) return [];

  const rawFiles = fs
    .readdirSync(imagesDir)
    .filter(f => SUPPORTED_EXTS.has(path.extname(f).toLowerCase()));

  const prefix = `${activity.lang}-${activity.folderName}-`;
  const imageFiles = [];

  for (const file of rawFiles) {
    const ext = path.extname(file);
    const base = file.slice(0, file.length - ext.length);
    if (base.startsWith(prefix)) {
      const rawSlug = base.slice(prefix.length).normalize('NFC');
      const cleanedSlug = cleanImageSlug(rawSlug);
      if (cleanedSlug && (cleanedSlug !== rawSlug || file !== `${prefix}${cleanedSlug}${ext.toLowerCase()}`)) {
        const newFile = `${prefix}${cleanedSlug}${ext}`.toLowerCase();
        const oldPath = path.join(imagesDir, file);
        const newPath = path.join(imagesDir, newFile);
        if (oldPath.toLowerCase() === newPath.toLowerCase() || !fs.existsSync(newPath)) {
          fs.renameSync(oldPath, newPath);
        } else {
          fs.unlinkSync(oldPath);
        }
        if (!activity.recordedTitles[newFile] || (/[^\u0000-\u007F]/.test(rawSlug) && !/[^\u0000-\u007F]/.test(activity.recordedTitles[newFile]))) {
          activity.recordedTitles[newFile] = activity.recordedTitles[file] || formatImageTitle(rawSlug);
        }
        imageFiles.push(newFile);
        continue;
      }
    }
    imageFiles.push(file);
  }

  imageFiles.sort((a, b) => {
    if (activity.hasCustomImageOrder && activity.recordedImageOrder && activity.recordedImageOrder.length > 0) {
      const idxA = activity.recordedImageOrder.indexOf(a);
      const idxB = activity.recordedImageOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
    }
    const aIsMap = isMapImage(a, activity) ? 0 : 1;
    const bIsMap = isMapImage(b, activity) ? 0 : 1;
    if (aIsMap !== bIsMap) return aIsMap - bIsMap;
    return a.localeCompare(b);
  });
  return imageFiles;
}

const ACTIVITY_SITE_MENU_CSS = `    /* Top-left Site Menu */
    html {
      scrollbar-gutter: stable;
    }
    .site-nav-menu {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      min-width: 0;
    }
    .site-nav-item {
      color: var(--ink-muted);
      text-decoration: none;
      font-family: var(--font-typewriter);
      font-size: 12px;
      font-weight: 400;
      display: inline-flex;
      align-items: center;
      line-height: 1;
      padding: 5px 8px 4px 8px;
      border-radius: 4px;
      opacity: 0.85;
      transition: color 0.14s ease, background-color 0.14s ease, opacity 0.14s ease;
      -webkit-tap-highlight-color: transparent;
      touch-action: manipulation;
      white-space: nowrap;
    }
    .site-nav-item:hover {
      color: var(--ink-main);
      background-color: rgba(120, 112, 100, 0.1);
      opacity: 1;
      text-decoration: none;
    }
    .site-nav-item:focus-visible {
      outline: 2px solid var(--stamp-blue);
      outline-offset: 2px;
    }
    .site-nav-item.is-active {
      color: var(--ink-main);
      font-weight: 700;
      background-color: #e6e0d2;
      opacity: 1;
    }
    html[data-theme="dark"] .site-nav-item.is-active,
    :host([data-theme="dark"]) .site-nav-item.is-active {
      background-color: #3b3630;
      color: var(--ink-main);
    }
    @media (max-width: 680px) {
      .utility-bar {
        justify-content: space-between !important;
        align-items: center !important;
        padding: 14px 2px 10px 2px !important;
      }
      .site-nav-item {
        font-size: 11.5px;
        padding: 5px 7px 4px 7px;
      }
      .activity-permalink-btn {
        position: static !important;
        top: auto !important;
        right: auto !important;
        margin-top: 0 !important;
        transform: none !important;
      }
    }
    @media print {
      .site-nav-menu {
        display: none !important;
      }
    }`;

const ACTIVITY_SITE_MENU_HTML = `<div class="site-nav-menu" role="list"><a href="../../index.html" class="site-nav-item is-active" aria-current="page" role="listitem" onclick="handleBackNavigation(event, '../../index.html')" title="Language Learning Activities" aria-label="Language Learning Activities">activities</a><a href="../../notes" class="site-nav-item" role="listitem" title="Language Improvement Notes" aria-label="Language Improvement Notes" onclick="if(window.location.protocol==='file:'){this.href='../../notes/index.html';}">notes</a></div>`;

function syncActivityNotesLink(html) {
  let out = html;

  // 1. Sync CSS block idempotently (replaces legacy Subtle Notes Cross-Link or existing Top-left Site Menu)
  const legacyCssRegex = /[ \t]*\/\* Subtle Notes Cross-Link \*\/[\s\S]*?\.activity-notes-link\s*\{\s*display:\s*none\s*!important;\s*\}\s*\}/;
  const menuCssRegex = /[ \t]*\/\* Top-left Site Menu \*\/[\s\S]*?\.site-nav-menu\s*\{\s*display:\s*none\s*!important;\s*\}\s*\}/;
  if (menuCssRegex.test(out)) {
    out = out.replace(menuCssRegex, ACTIVITY_SITE_MENU_CSS);
  } else if (legacyCssRegex.test(out)) {
    out = out.replace(legacyCssRegex, ACTIVITY_SITE_MENU_CSS);
  } else {
    out = out.replace('</style>', `\n${ACTIVITY_SITE_MENU_CSS}\n  </style>`);
  }

  // 2. Sync unified site menu inside .utility-bar (replacing legacy .back-link and .activity-notes-link inside .utility-bar)
  out = out.replace(
    /(<(?:div|nav)[^>]*class="utility-bar"[^>]*>)([\s\S]*?)(<button[^>]*class="activity-permalink-btn")/,
    (match, openTag, between, permalinkBtn) => {
      return `${openTag}\n    ${ACTIVITY_SITE_MENU_HTML}\n    ${permalinkBtn}`;
    }
  );

  return out;
}


const ACTIVITY_READING_ENHANCEMENTS_CSS = `    /* BEGIN READING_LINK_ENHANCEMENTS */
    .vocab-in-text.is-visited,
    .grammar-in-text.is-visited {
      background-color: rgba(34, 197, 94, 0.25) !important;
      color: inherit;
    }

    html[data-theme="dark"] .vocab-in-text.is-visited,
    html[data-theme="dark"] .grammar-in-text.is-visited,
    :host([data-theme="dark"]) .vocab-in-text.is-visited,
    :host([data-theme="dark"]) .grammar-in-text.is-visited {
      background-color: rgba(74, 222, 128, 0.28) !important;
    }

    .option-item,
    .option-item span,
    .option-item .option-text,
    .option-item .option-letter {
      user-select: text;
      -webkit-user-select: text;
    }

    .option-item {
      cursor: pointer;
    }

    .option-item .option-text {
      cursor: text;
    }
    /* END READING_LINK_ENHANCEMENTS */`;

const ACTIVITY_READING_ENHANCEMENTS_JS = `    // BEGIN READING_LINK_ENHANCEMENTS
    (function() {
      if (window.__readingLinkEnhancementsSetup) return;
      window.__readingLinkEnhancementsSetup = true;

      const BASE_KEY = (typeof STORAGE_KEY !== 'undefined' && STORAGE_KEY)
        ? String(STORAGE_KEY)
        : ('activity_' + (window.location.pathname || 'page'));
      const LEGACY_VISITED_KEY = BASE_KEY + '_visited_links';

      // Clear legacy separate visited-links key so resetting STORAGE_KEY always resets completely
      try {
        localStorage.removeItem(LEGACY_VISITED_KEY);
      } catch (e) {}

      function readBaseState() {
        try {
          const raw = localStorage.getItem(BASE_KEY);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed;
          }
        } catch (e) {}
        return null;
      }

      function getVisitedSet() {
        const parsed = readBaseState();
        if (parsed && Array.isArray(parsed.visitedLinks)) {
          return new Set(parsed.visitedLinks.map(String));
        }
        return new Set();
      }

      function saveVisitedSet(set) {
        try {
          const arr = set ? Array.from(set) : [];
          const existing = readBaseState();
          if (arr.length === 0) {
            if (existing && 'visitedLinks' in existing) {
              delete existing.visitedLinks;
              localStorage.setItem(BASE_KEY, JSON.stringify(existing));
            }
            localStorage.removeItem(LEGACY_VISITED_KEY);
            return;
          }
          const next = existing ? Object.assign({}, existing) : {};
          if (!next.mc && !next.quickMc && !next.grammarMc && !next.vocab && !next.bookmarks) {
            next.mc = {};
          }
          next.visitedLinks = arr;
          localStorage.setItem(BASE_KEY, JSON.stringify(next));
          localStorage.removeItem(LEGACY_VISITED_KEY);
        } catch (e) {}
      }

      function getLinkId(el) {
        const key = el.getAttribute('data-key') || el.getAttribute('data-grammar') || el.textContent || '';
        const norm = key.trim().toLowerCase().replace(/\\s+/g, ' ');
        const all = Array.prototype.slice.call(document.querySelectorAll('.vocab-in-text, .grammar-in-text'));
        const idx = all.indexOf(el);
        return (el.classList.contains('grammar-in-text') ? 'g:' : 'v:') + norm + ':' + idx;
      }

      // Apply persisted visited tint on load
      const visitedSet = getVisitedSet();
      if (visitedSet.size > 0) {
        document.querySelectorAll('.vocab-in-text, .grammar-in-text').forEach((el) => {
          if (visitedSet.has(getLinkId(el))) {
            el.classList.add('is-visited');
          }
        });
      }

      function clearVisitedLinks() {
        visitedSet.clear();
        try {
          localStorage.removeItem(LEGACY_VISITED_KEY);
          const existing = readBaseState();
          if (existing && 'visitedLinks' in existing) {
            delete existing.visitedLinks;
            const remainingKeys = Object.keys(existing);
            if (remainingKeys.length === 0) {
              localStorage.removeItem(BASE_KEY);
            } else {
              localStorage.setItem(BASE_KEY, JSON.stringify(existing));
            }
          }
        } catch (e) {}
        document.querySelectorAll('.vocab-in-text.is-visited, .grammar-in-text.is-visited').forEach((el) => {
          el.classList.remove('is-visited');
        });
      }

      // Preserve visitedLinks whenever saveState() writes STORAGE_KEY
      if (typeof window.saveState === 'function' && !window.saveState.__preservesVisitedLinks) {
        const origSaveState = window.saveState;
        const wrappedSaveState = function() {
          const result = origSaveState.apply(this, arguments);
          if (visitedSet.size > 0) {
            saveVisitedSet(visitedSet);
          }
          return result;
        };
        wrappedSaveState.__preservesVisitedLinks = true;
        window.saveState = wrappedSaveState;
      }

      // Clear visited links whenever the activity's reset runs
      if (typeof window.executeReset === 'function' && !window.executeReset.__clearsVisitedLinks) {
        const origExecuteReset = window.executeReset;
        const wrappedExecuteReset = function() {
          clearVisitedLinks();
          return origExecuteReset.apply(this, arguments);
        };
        wrappedExecuteReset.__clearsVisitedLinks = true;
        window.executeReset = wrappedExecuteReset;
      }
      if (typeof window.confirmReset === 'function' && !window.confirmReset.__clearsVisitedLinks) {
        const origConfirmReset = window.confirmReset;
        const wrappedConfirmReset = function() {
          clearVisitedLinks();
          return origConfirmReset.apply(this, arguments);
        };
        wrappedConfirmReset.__clearsVisitedLinks = true;
        window.confirmReset = wrappedConfirmReset;
      }

      // Track open vocab/grammar modal trigger for click-to-toggle
      let currentOpenTrigger = null;

      function isAnyVocabModalOpen() {
        const hintModal = document.getElementById('active-hint-modal');
        if (hintModal && hintModal.isConnected) return true;
        if (typeof activeModalCard !== 'undefined' && activeModalCard && activeModalCard.isConnected) return true;
        const overlayModal = document.querySelector('.vocab-modal-overlay');
        if (overlayModal && overlayModal.isConnected) return true;
        const vocabOverlay = document.getElementById('vocab-overlay');
        if (vocabOverlay && vocabOverlay.classList.contains('active')) return true;
        return false;
      }

      function closeOpenVocabModal() {
        const hintModal = document.getElementById('active-hint-modal');
        if (hintModal) {
          if (typeof hideModal === 'function') hideModal();
          else hintModal.remove();
        }
        if (typeof activeModalCard !== 'undefined' && activeModalCard && activeModalCard.isConnected) {
          if (typeof dismissActiveVocabModal === 'function') dismissActiveVocabModal();
          else if (typeof hideModal === 'function') hideModal();
        }
        const overlayModal = document.querySelector('.vocab-modal-overlay');
        if (overlayModal) overlayModal.remove();
        const vocabOverlay = document.getElementById('vocab-overlay');
        if (vocabOverlay && vocabOverlay.classList.contains('active')) {
          if (typeof hideOverlay === 'function') hideOverlay();
          else vocabOverlay.classList.remove('active');
        }
      }

      document.addEventListener('click', (e) => {
        const target = e.target;
        if (!target || !target.closest) return;
        const link = target.closest('.vocab-in-text, .grammar-in-text');
        if (!link) {
          if (!target.closest('#active-hint-modal, .vocab-modal-overlay, #vocab-overlay')) {
            currentOpenTrigger = null;
          }
          return;
        }
        if (e.shiftKey) return;

        // If this exact link's modal is currently open, toggle it closed
        if (currentOpenTrigger === link && isAnyVocabModalOpen()) {
          e.preventDefault();
          e.stopPropagation();
          closeOpenVocabModal();
          currentOpenTrigger = null;
          return;
        }

        // Otherwise mark visited and remember as active trigger
        link.classList.add('is-visited');
        const id = getLinkId(link);
        if (!visitedSet.has(id)) {
          visitedSet.add(id);
          saveVisitedSet(visitedSet);
        }
        currentOpenTrigger = link;
      }, true);

      // Clear toggle tracker when modal is dismissed via Escape or close button
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
          currentOpenTrigger = null;
        }
      }, true);

      // Allow selecting and copying text inside quiz options without triggering selection
      let quizPointerDown = null;
      document.addEventListener('pointerdown', (e) => {
        const target = e.target;
        if (!target || !target.closest || !target.closest('.option-item')) {
          quizPointerDown = null;
          return;
        }
        quizPointerDown = { x: e.clientX, y: e.clientY };
      }, true);

      document.addEventListener('click', (e) => {
        const target = e.target;
        if (!target || !target.closest) return;
        const opt = target.closest('.option-item');
        if (!opt) return;

        const sel = window.getSelection && window.getSelection().toString();
        if (sel && sel.trim().length > 0) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (quizPointerDown) {
          const dx = e.clientX - quizPointerDown.x;
          const dy = e.clientY - quizPointerDown.y;
          quizPointerDown = null;
          if ((dx * dx + dy * dy) > 25) {
            e.preventDefault();
            e.stopPropagation();
          }
        }
      }, true);
    })();
    // END READING_LINK_ENHANCEMENTS`;

function syncActivityReadingEnhancements(html) {
  let out = html;

  // 1. Sync CSS idempotently
  const cssRegex = /[ \t]*\/\* BEGIN READING_LINK_ENHANCEMENTS \*\/[\s\S]*?\/\* END READING_LINK_ENHANCEMENTS \*\//;
  if (cssRegex.test(out)) {
    out = out.replace(cssRegex, ACTIVITY_READING_ENHANCEMENTS_CSS);
  } else {
    out = out.replace('</style>', `\n${ACTIVITY_READING_ENHANCEMENTS_CSS}\n  </style>`);
  }

  // 2. Sync JS idempotently
  const jsRegex = /[ \t]*\/\/ BEGIN READING_LINK_ENHANCEMENTS[\s\S]*?\/\/ END READING_LINK_ENHANCEMENTS/;
  if (jsRegex.test(out)) {
    out = out.replace(jsRegex, ACTIVITY_READING_ENHANCEMENTS_JS);
  } else if (out.includes('// END VOCAB_MODAL_DISMISS')) {
    out = out.replace(
      '// END VOCAB_MODAL_DISMISS',
      `// END VOCAB_MODAL_DISMISS\n${ACTIVITY_READING_ENHANCEMENTS_JS}`
    );
  } else {
    const lastScriptClose = out.lastIndexOf('</script>');
    if (lastScriptClose !== -1) {
      out = out.slice(0, lastScriptClose) + `\n${ACTIVITY_READING_ENHANCEMENTS_JS}\n  ` + out.slice(lastScriptClose);
    }
  }

  return out;
}

const NOTES_LANG_NAMES = {
  en: 'English',
  de: 'German',
  fr: 'French',
  es: 'Spanish',
  it: 'Italian',
  nl: 'Dutch',
  pl: 'Polish',
  ru: 'Russian',
  el: 'Greek',
  is: 'Icelandic',
  da: 'Danish'
};

function parseNotesFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = raw.split('\n');
  const sections = {
    corrections: [],
    vocabulary: [],
    pronunciation: []
  };

  let currentSection = null;
  let currentBlock = [];

  const flushBlock = () => {
    if (!currentSection || currentBlock.length === 0) {
      currentBlock = [];
      return;
    }
    const front = currentBlock[0];
    const back = currentBlock.slice(1).join('\n');
    sections[currentSection].push({ front, back });
    currentBlock = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\u00A0/g, ' ').trim();
    const capsSectionMatch = line.match(/\b(CORRECTIONS|VOCABULARY|PRONUNCIATION)\b/);
    if (capsSectionMatch) {
      flushBlock();
      currentSection = capsSectionMatch[1].toLowerCase();
      continue;
    }

    const headerMatch = line.match(/^==\s*(.+?)\s*$/);
    if (headerMatch) {
      flushBlock();
      const key = headerMatch[1].replace(/\s*==\s*$/, '').toLowerCase();
      if (key === 'corrections' || key === 'vocabulary' || key === 'pronunciation') {
        currentSection = key;
      } else {
        currentSection = null;
      }
      continue;
    }

    if (!currentSection) continue;

    if (!line) {
      flushBlock();
    } else {
      currentBlock.push(line);
    }
  }
  flushBlock();

  return {
    rawText: raw,
    ...sections
  };
}

function parseNotesConfig() {
  const configPath = path.join(NOTES_DATA_DIR, '_config.txt');
  const configMap = new Map();
  if (!fs.existsSync(configPath)) return configMap;

  const raw = fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = raw.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([^:]+):\s*([a-z]{2})\s*->\s*([a-z]{2})\s*$/i);
    if (!match) continue;
    const user = match[1].trim().toLowerCase();
    const nativeLang = match[2].trim().toLowerCase();
    const targetLang = match[3].trim().toLowerCase();
    configMap.set(user, { nativeLang, targetLang });
  }

  return configMap;
}

function parseNotesData() {
  if (!fs.existsSync(NOTES_DATA_DIR)) return [];

  const userConfigMap = parseNotesConfig();
  const files = fs.readdirSync(NOTES_DATA_DIR)
    .filter(f => /\.dpod\.spc\.txt$/i.test(f));

  const usersMap = new Map();

  for (const file of files) {
    const match = file.match(/^(.+)-(\d{4}-\d{2}-\d{2})\.dpod\.spc\.txt$/i);
    if (!match) {
      console.warn(`Skipping unrecognized notes filename: ${file}`);
      continue;
    }
    const user = match[1].trim().toLowerCase();
    const date = match[2];
    const parsed = parseNotesFile(path.join(NOTES_DATA_DIR, file));

    if (!usersMap.has(user)) {
      usersMap.set(user, new Map());
    }
    const datesMap = usersMap.get(user);
    if (!datesMap.has(date)) {
      datesMap.set(date, {
        date,
        rawText: '',
        corrections: [],
        vocabulary: [],
        pronunciation: []
      });
    }
    const dateEntry = datesMap.get(date);
    dateEntry.rawText = dateEntry.rawText
      ? `${dateEntry.rawText}\n\n${parsed.rawText}`
      : parsed.rawText;
    dateEntry.corrections.push(...parsed.corrections);
    dateEntry.vocabulary.push(...parsed.vocabulary);
    dateEntry.pronunciation.push(...parsed.pronunciation);
  }

  return Array.from(usersMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([user, datesMap]) => {
      const langCfg = userConfigMap.get(user) || { nativeLang: null, targetLang: null };
      return {
        user,
        nativeLang: langCfg.nativeLang,
        targetLang: langCfg.targetLang,
        dates: Array.from(datesMap.values()).sort((a, b) => b.date.localeCompare(a.date))
      };
    });
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildNotesSeoMetaBlock({ title, ogTitle, description, canonicalUrl, ogImageUrl, rootRel }) {
  const safeTitle = escapeHtmlAttr(title);
  const safeOgTitle = escapeHtmlAttr(ogTitle || title);
  const safeDesc = escapeHtmlAttr(description);
  const safeUrl = escapeHtmlAttr(canonicalUrl);
  const safeImg = escapeHtmlAttr(ogImageUrl);
  const safeFavicon = escapeHtmlAttr(`${rootRel}images/og-notes.svg`);

  return [
    '  <!-- BEGIN NOTES_SEO_META -->',
    `  <title>${safeTitle}</title>`,
    `  <meta name="description" content="${safeDesc}">`,
    '  <meta name="robots" content="noindex, nofollow">',
    `  <link rel="canonical" href="${safeUrl}">`,
    `  <link rel="icon" type="image/svg+xml" href="${safeFavicon}">`,
    '  <meta property="og:type" content="website">',
    '  <meta property="og:site_name" content="Language Learning Activities">',
    `  <meta property="og:title" content="${safeOgTitle}">`,
    `  <meta property="og:description" content="${safeDesc}">`,
    `  <meta property="og:url" content="${safeUrl}">`,
    `  <meta property="og:image" content="${safeImg}">`,
    `  <meta property="og:image:secure_url" content="${safeImg}">`,
    '  <meta property="og:image:type" content="image/jpeg">',
    '  <meta property="og:image:width" content="256">',
    '  <meta property="og:image:height" content="256">',
    `  <meta property="og:image:alt" content="${safeOgTitle}">`,
    '  <meta name="twitter:card" content="summary">',
    `  <meta name="twitter:title" content="${safeOgTitle}">`,
    `  <meta name="twitter:description" content="${safeDesc}">`,
    `  <meta name="twitter:image" content="${safeImg}">`,
    '  <!-- END NOTES_SEO_META -->'
  ].join('\n');
}

function renderNotesHtmlVariant(masterHtml, seoOpts) {
  const seoRegex = /[ \t]*<!-- BEGIN NOTES_SEO_META -->[\s\S]*?<!-- END NOTES_SEO_META -->/;
  let out = masterHtml.replace(seoRegex, buildNotesSeoMetaBlock(seoOpts));
  out = out.replace(
    /(<a\s+href=")[^"]*("\s+id="back-link")/,
    `$1${seoOpts.rootRel}$2`
  );
  out = out.replace(
    /(<a\s+href=")[^"]*("\s+id="notes-nav-link")/,
    `$1${seoOpts.rootRel}notes$2`
  );
  return out;
}

function buildDateDescription(userObj, dateObj) {
  const parts = [];
  const c = (dateObj.corrections || []).length;
  const v = (dateObj.vocabulary || []).length;
  const p = (dateObj.pronunciation || []).length;
  if (c > 0) parts.push(`${c} ${c === 1 ? 'correction' : 'corrections'}`);
  if (v > 0) parts.push(`${v} vocabulary ${v === 1 ? 'item' : 'items'}`);
  if (p > 0) parts.push(`${p} pronunciation ${p === 1 ? 'note' : 'notes'}`);
  const langName = userObj.targetLang && NOTES_LANG_NAMES[userObj.targetLang] ? ` (${NOTES_LANG_NAMES[userObj.targetLang]})` : '';
  if (parts.length === 0) {
    return `Language improvement notes for ${userObj.user}${langName} on ${dateObj.date}.`;
  }
  return `${parts.join(', ')} — review and practice notes for ${userObj.user}${langName} on ${dateObj.date}.`;
}

function syncNotesPages(activities = []) {
  if (!fs.existsSync(NOTES_HTML_PATH)) return;

  const data = parseNotesData();

  // Attach linked activities (sorted newest-first by createdDate) to each notes user
  const userActivitiesMap = new Map();
  for (const act of activities) {
    if (!act.assignedUser) continue;
    const u = String(act.assignedUser).trim().toLowerCase();
    if (!u || u === 'none') continue;
    if (!userActivitiesMap.has(u)) {
      userActivitiesMap.set(u, []);
    }
    userActivitiesMap.get(u).push({
      folderName: act.folderName,
      title: act.title,
      createdDate: act.createdDate || '',
      lang: act.lang || ''
    });
  }
  for (const list of userActivitiesMap.values()) {
    list.sort((a, b) => {
      if (b.createdDate !== a.createdDate) return b.createdDate.localeCompare(a.createdDate);
      return a.title.localeCompare(b.title);
    });
  }
  for (const userObj of data) {
    userObj.activities = userActivitiesMap.get(userObj.user) || [];
  }
  const originalHtml = fs.readFileSync(NOTES_HTML_PATH, 'utf8');
  const markerRegex = /(\/\/\s*BEGIN NOTES_DATA[^\r\n]*\r?\n)([\s\S]*?)(\r?\n[ \t]*\/\/\s*END NOTES_DATA)/;

  if (!markerRegex.test(originalHtml)) {
    console.warn('Could not find NOTES_DATA markers in notes/index.html.');
    return;
  }

  const ogNotesPath = path.join(ROOT_DIR, 'images', 'og-notes.jpg');
  const ogHash = fs.existsSync(ogNotesPath) ? getFileShortHash(ogNotesPath) : '';
  const ogVer = ogHash ? `?v=${ogHash}` : '';
  const ogNotesUrl = `${SITE_ORIGIN}/images/og-notes.jpg${ogVer}`;

  const serialized = JSON.stringify(data, null, 2).replace(/<\/script>/gi, '<\\/script>');
  const replacement = `$1    const NOTES_DATA = ${serialized};$3`;
  const withDataHtml = originalHtml.replace(markerRegex, replacement);

  const rootHtml = renderNotesHtmlVariant(withDataHtml, {
    title: 'Language Improvement Notes',
    ogTitle: 'Language Improvement Notes',
    description: 'Notes taken during language tandems and classes to capture corrections, vocabulary, and pronunciation mistakes so you can review and learn from them here.',
    canonicalUrl: `${SITE_ORIGIN}/notes`,
    ogImageUrl: ogNotesUrl,
    rootRel: '../'
  });

  if (rootHtml !== originalHtml) {
    fs.writeFileSync(NOTES_HTML_PATH, rootHtml, 'utf8');
  }

  // Generate static sub-pages at notes/<user>/index.html and notes/<user>/<date>/index.html
  const expectedUsers = new Set();
  let generatedPages = 1;

  for (const userObj of data) {
    expectedUsers.add(userObj.user);
    const userDir = path.join(NOTES_DIR, userObj.user);
    fs.mkdirSync(userDir, { recursive: true });

    const langName = userObj.targetLang && NOTES_LANG_NAMES[userObj.targetLang] ? ` (${NOTES_LANG_NAMES[userObj.targetLang]})` : '';
    const sessionCount = userObj.dates.length;
    const userHtml = renderNotesHtmlVariant(rootHtml, {
      title: `${userObj.user} — Language Improvement Notes`,
      ogTitle: `Language improvement notes for ${userObj.user}`,
      description: `Review ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'} of language improvement notes for ${userObj.user}${langName}.`,
      canonicalUrl: `${SITE_ORIGIN}/notes/${encodeURIComponent(userObj.user)}`,
      ogImageUrl: ogNotesUrl,
      rootRel: '../../'
    });
    const userIndexPath = path.join(userDir, 'index.html');
    if (!fs.existsSync(userIndexPath) || fs.readFileSync(userIndexPath, 'utf8') !== userHtml) {
      fs.writeFileSync(userIndexPath, userHtml, 'utf8');
    }
    generatedPages++;

    const expectedDates = new Set();
    for (const dateObj of userObj.dates) {
      expectedDates.add(dateObj.date);
      const dateDir = path.join(userDir, dateObj.date);
      fs.mkdirSync(dateDir, { recursive: true });

      const dateHtml = renderNotesHtmlVariant(rootHtml, {
        title: `${dateObj.date} · ${userObj.user} — Language Improvement Notes`,
        ogTitle: `Language improvement notes for ${userObj.user} on ${dateObj.date}`,
        description: buildDateDescription(userObj, dateObj),
        canonicalUrl: `${SITE_ORIGIN}/notes/${encodeURIComponent(userObj.user)}/${encodeURIComponent(dateObj.date)}`,
        ogImageUrl: ogNotesUrl,
        rootRel: '../../../'
      });
      const dateIndexPath = path.join(dateDir, 'index.html');
      if (!fs.existsSync(dateIndexPath) || fs.readFileSync(dateIndexPath, 'utf8') !== dateHtml) {
        fs.writeFileSync(dateIndexPath, dateHtml, 'utf8');
      }
      generatedPages++;
    }

    // Remove stale date subdirs under userDir
    for (const entry of fs.readdirSync(userDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !expectedDates.has(entry.name)) {
        fs.rmSync(path.join(userDir, entry.name), { recursive: true, force: true });
      }
    }
  }

  // Remove stale user subdirs under NOTES_DIR
  for (const entry of fs.readdirSync(NOTES_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && !expectedUsers.has(entry.name)) {
      fs.rmSync(path.join(NOTES_DIR, entry.name), { recursive: true, force: true });
    }
  }

  const sessionCount = data.reduce((sum, u) => sum + u.dates.length, 0);
  console.log(`Synced notes pages (${generatedPages} HTML files) for ${data.length} user(s) and ${sessionCount} session(s).`);
}

async function main() {
  ensureNoHyphenTopicDirs();
  ensureImportImagesDir();

  const cliUserOpts = parseUserCliArgs(process.argv.slice(2));
  const userConfigMap = parseNotesConfig();
  const notesUsersSet = new Set(parseNotesData().map(u => u.user));

  const activities = loadActivities();
  assignMissingActivityDates(activities);
  await assignMissingActivityUsers(activities, userConfigMap, cliUserOpts);
  processImportImagesFolder(activities);

  const topicQuestions = parseAndSyncImportTextDpod(activities);

  for (const activity of activities) {
    const imageFiles = getTopicImageFiles(activity);
    const questions = topicQuestions[activity.folderName] || [];
    updateActivityHtml(activity, questions, imageFiles, { userConfigMap, notesUsersSet });
  }

  updateCatalogHtmlForIcons(activities);
  syncNotesPages(activities);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
