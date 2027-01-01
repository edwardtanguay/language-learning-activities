---
name: create-activity
description: Create a language learning activity as a clean activities/<slug>/data.js file + audio MP3 rendered by the shared activity.html engine (1970s school handout style).
---

# Create Language Learning Activity

This skill creates a new language learning activity by generating **only**:
1. `activities/<slug>/data.js` (`window.ACTIVITY_DATA = { ... };`)
2. `activities/<slug>/audio/lectura-<slug>.mp3` (via `edge-tts`)
3. Running `npm run pd` to assign its unique `created` date, `user`, icon/image dimensions, and rebuild `data/catalog.js` automatically (do **not** edit root `index.html` or create a standalone `activities/<slug>/index.html`!).

All HTML, CSS, i18n strings, dark/light theme, audio player, lightbox, quiz UI, vocab drag-and-drop, bookmarks, and mobile whoosh transitions are handled automatically by the shared engine (`activity.html`, `assets/activity.css`, `assets/activity-i18n.js`, `assets/activity.js`).

---

## 1. Use `/grill-me` by Default to Gather & Refine Information

Whenever this skill runs, **always start with a `/grill-me` style interactive interview** before generating the activity:
- Ask questions using `ask_question` with your recommended answer first, prefixed with `(Recommended)`.
- Resolve any missing parameters:
  1. **Topic & Specific Subtopics/Focus**: By default, base the story on **real events found online in recent news** (using real places, real people, real books/works, and verifiable facts researched via `search_web`), unless the user explicitly asks for fiction.
  2. **Target Language**: `es`, `it`, `en`, `fr`, `nl`, `de`, `pl`, `ru`, `el`, `is`, `da`.
  3. **Regional Dialect / Style**: e.g., Latin American Spanish, Peninsular Spanish, Standard German, Swiss German.
  4. **Proficiency Level**:
     - **Beginner (A1–A2)**: Simple sentences, core daily vocabulary, present tense, high-frequency structures.
     - **Intermediate (B1–B2)**: Connected paragraphs, past/future/subjunctive tenses, real-world scenarios, nuanced opinions.
     - **Advanced (C1–C2)**: Complex idiomatic expressions, cultural nuances, professional or literary phrasing.
  5. **Assumed Reader / Persona** (for Discussion Questions Google Lookup): Default is from **Germany**.

---

## 2. Directory & File Conventions

- Choose a URL-friendly, lowercase alphanumeric directory name **without hyphens** under `topics/` (e.g., `activities/regionsofecuador/`, `activities/colombia/`).
- Create **only** `activities/<slug>/data.js` and `activities/<slug>/audio/lectura-<slug>.mp3`.
- **No Unsolicited Images**: Do **not** generate images unless explicitly requested. Leave `images: []` so the shared engine shows the localized empty-state note (`Todavía no hay imágenes.`, `Non ci sono ancora immagini.`, `Pas encore d'images.`, `No images yet.`). When the user explicitly requests images (icon, maps, infographics), generate them via `image-generator` and save:
  - Icon: `activities/<slug>/icon-<slug>.<ext>`
  - Gallery images: `activities/<slug>/images/<lang>-<slug>-<imagename>.<ext>`
  - **Contextual Cities on Maps**: When creating a map, include numerous major cities that do not have to do with the story to give the map geographic context so the reader knows where they are. Make these context cities noticeably less prominent than the main story locations (small subtle muted dots and smaller, lighter, unnumbered labels without bold crimson pins, route lines, or legend entries).
  Then run `npm run pd` to populate `data.icon` and `data.images` with EXIF-aware `width`, `height`, and hashes.
- **Always Link to an Obvious User**: Before writing `activities/<slug>/data.js`, check `data/notes/_config.txt` (format: `<user>: <native>-><target>`). If there is a single obvious user whose target language matches the activity's `lang` (for example, `edwardnl` is the only user with target language `nl`, `edwardit` for `it`, `edwardes` for `es`, `edwardfr` for `fr`), automatically set `"user"` to that user. Only leave `"user": null` when multiple users share that target language (e.g., `en`) and none was specified, or when no user exists for that language.
- **Never Hardcode `created`**: Omit `created` (or leave it empty) so `npm run pd` assigns `latestExistingDate + 1 day`, guaranteeing uniqueness across all activities.
- **Never Edit `index.html` Manually**: `npm run pd` regenerates `data/catalog.js`, which `index.html` renders dynamically.

---

## 3. Canonical `activities/<slug>/data.js` Template

Follow the schema documented at the top of `assets/activity-i18n.js`:

```js
window.ACTIVITY_DATA = {
  slug: "<slug>",                  // lowercase alphanumeric, no hyphens
  lang: "es",                      // ISO 639-1 code
  level: "B1",                     // A1 | A2 | B1 | B2 | C1 | C2
  stamp: "Español B1",             // badge text
  title: "...",                    // concise activity title (use \u00a0 for French spaced punctuation)
  subtitle: "...",                 // 1–2 sentence overview in the target language
  user: "edwardes",                // auto-link if a single user in data/notes/_config.txt matches `lang`, else null (or set via `npm run pd -- --user <slug>=<user>`)
  icon: null,                      // populated automatically by `npm run pd`
  audio: "audio/lectura-<slug>.mp3",
  searchKeywords: ["..."],         // lowercase search keywords (no accents preferred)
  images: [],                      // populated automatically by `npm run pd`
  // teacherQuestions: ["..."],    // optional pre-reading questions (or add under ## <slug> in import-text/import.dpod.txt)
  readingHtml: "<h3>...</h3>\n<p>... <span class=\"vocab-in-text\" data-key=\"...\">...</span> ...</p>",
  // grammarExamples: {            // optional map for .grammar-in-text data-gkey popups
  //   key: { word: "...", gloss: "...", examples: ["<strong>...</strong> ..."] }
  // },
  // grammarSectionTitle: "...",   // optional custom heading (e.g., "Gramática: por y para")
  quickQuiz: [                     // 20 rapid-fire fact questions
    {
      num: 1,
      question: "...",
      options: { A: "...", B: "...", C: "...", D: "..." },
      correct: "A",
      quote: "..."                 // concise 1-line confirmation shown on click
    }
  ],
  deepQuiz: [                      // 4–6 analytical comprehension questions
    {
      num: 1,
      question: "...",
      options: { A: "...", B: "...", C: "...", D: "..." },
      correct: "B",
      explanations: { A: "...", B: "...", C: "...", D: "..." }
    }
  ],
  // grammarQuiz: [ ... ],         // optional 10 grammar MCQs (same item shape as deepQuiz)
  vocab: [                         // exactly 10 unique, non-cognate words/phrases
    {
      key: "...",                  // matches data-key on .vocab-in-text in readingHtml
      word: "...",
      pos: "...",                  // part of speech in target language
      def: "...",                  // definition in target language
      hint: "...",                 // concise hint (no trailing punctuation)
      sentence: "..."              // exact sentence from readingHtml
    }
  ],
  openQuestions: [                 // 5 discussion questions (plain text; NO Google lookup <a> tags!)
    { text: "..." }
  ],
  relatedLinks: [                  // REQUIRED: 3–6 verified target-language links for the Further Links section
    { title: "...", url: "https://...", description: "..." }
  ]
};
```

---

## 4. Content & Pedagogical Quality Rules

- **Target Language Exclusivity**: Every title, subtitle, reading paragraph, quiz question, explanation, vocab definition/hint, and discussion question must be in the target language.
- **Reading Passage (`readingHtml`)**:
  - **Real Events & Verified Details by Default**: Unless the user explicitly requests a fictional story, always research recent online news (`search_web`) and base the passage on **real, recent events** using **real places, real people, real books/films/works, real organizations, and verifiable facts** (never invent fictional protagonists, made-up books, or fabricated events). Include verified source URLs in `relatedLinks` when appropriate.
  - ~400 words, engaging and level-appropriate, divided into logical paragraphs/subsections (`<h3>`, `<p>`, optional `<table class="lecture-table">`).
  - Do **not** include word count badges/labels anywhere.
  - Wrap each of the 10 target vocabulary words in `<span class="vocab-in-text" data-key="<key>">...</span>`.
  - If the activity has a dedicated grammar focus, wrap target grammar occurrences in `<span class="grammar-in-text" data-gkey="<gkey>">...</span>` and supply matching entries in `grammarExamples`.
  - For French/spaced punctuation, use `&nbsp;` before `:`, `;`, `!`, `?`, `%`, `»` and after `«` in HTML text nodes (and `\u00a0` in plain text strings like `title` / `subtitle`).
- **Vocabulary (`vocab`) — 10 Unique Non-Cognate Words**:
  - Check uniqueness across existing `activities/*/data.js` files so words aren't unnecessarily repeated.
  - Prefer rich, non-obvious, non-cognate words or idioms useful at the target CEFR level.
  - Every `key` must match its `.vocab-in-text` `data-key` in `readingHtml`.
  - Keep `hint` concise without trailing punctuation.
  - **Randomized Meaning Order**: The vocabulary definition target cards (`.vocab-targets`) must always be presented in randomized order (never 1-to-1 with the word chips in `.vocab-pool`) so matching is a genuine test. The shared engine (`assets/activity.js` via `shuffleVocabTargets`) automatically shuffles the meanings as a random derangement on every page load for all activities; never bypass or disable this randomization.
- **Quizzes**:
  - `quickQuiz`: **20** crisp factual questions, each with all 4 options (`A`–`D`), valid `correct`, and a concise 1-line `quote`.
  - `deepQuiz`: **4–6** analytical comprehension questions, each with all 4 options (`A`–`D`), valid `correct`, and informative `explanations` for **every** option (`A`–`D`).
  - `grammarQuiz` (optional): **10** targeted grammar questions using the same item shape as `deepQuiz`.
- **Discussion Questions (`openQuestions`)**:
  - Provide plain text only (`{ text: "..." }`). Do **not** hardcode Google lookup `<a>` tags — `assets/activity.js` generates them automatically (assuming reader persona from Germany).
- **Further Links (`relatedLinks`) — Always Required**:
  - **Always** include a non-empty `relatedLinks` array (**3–6** curated, verified external links) in every activity so the "Further Links" section (`Enlaces relacionados` / `Collegamenti utili` / `Liens utiles` / `Weiterführende Links` / `Further Links`, etc.) is always rendered.
  - Link to real, verified target-language pages relevant to the reading (e.g., target-language Wikipedia articles for the key places, people, works, or historical/cultural topics mentioned, plus verified news or official source URLs when based on recent news). Never invent or guess unverified URLs.
  - Write every `title` and concise `description` exclusively in the target language.

---

## 5. Generate Reading Audio (`edge-tts`)

Generate `activities/<slug>/audio/lectura-<slug>.mp3` from the plain text of `readingHtml` (strip HTML tags, preserve paragraph pauses) using `edge-tts` at `--rate=-5%` with a natural voice matching the target language/region:
- Spanish (Spain): `es-ES-AlvaroNeural` / `es-ES-ElviraNeural`
- Spanish (Latin America): `es-EC-LuisNeural` / `es-MX-DaliaNeural` / `es-CO-GonzaloNeural`
- Italian: `it-IT-DiegoNeural` / `it-IT-ElsaNeural`
- French: `fr-FR-HenriNeural` / `fr-FR-DeniseNeural`
- English: `en-US-AndrewNeural` / `en-GB-RyanNeural`
- Dutch: `nl-NL-MaartenNeural` / `nl-NL-FennaNeural`
- German: `de-DE-ConradNeural` / `de-DE-KatjaNeural`

---

## 6. Finalize & Verify Checklist

1. Confirm `activities/<slug>/data.js` includes a non-empty `relatedLinks` array (3–6 verified target-language links) and run `node check-syntax.js` (confirms zero syntax errors).
2. Run `npm run pd` (assigns unique `created` date, syncs `user` / icon / images / `import.dpod.txt`, and rebuilds `data/catalog.js`).
3. **Confirm descending date order on the menu page**: Verify that `data/catalog.js` is sorted newest-first (`created` date descending, so your new activity appears at the top of `index.html`). Never leave newly assigned activities appended at the bottom.
4. **Keep `git status` clean**: On Windows, `npm run pd` may rewrite untouched `activities/*/data.js` and `notes/` files with LF line endings instead of CRLF. Check `git diff --ignore-space-at-eol --stat` and restore any line-ending-only diffs on untouched files (e.g., `git checkout -- <unchanged-files>` or `activities/*/data.js notes/` when only your new activity changed).
5. Confirm `activities/<slug>/audio/lectura-<slug>.mp3` exists and plays.
6. Open `activity.html?activity=<slug>` (and `index.html`) to verify layout, audio, quizzes, vocab drag-and-drop, and zero console errors.
