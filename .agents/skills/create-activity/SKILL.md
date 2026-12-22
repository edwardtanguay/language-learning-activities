---
name: create-activity
description: Create a self-contained language learning activity with a reading text, vocabulary notes, interactive multiple-choice questions, and tutor/tandem prompts in the 1970s school handout style.
---

# Create Language Learning Activity

This skill creates a self-contained language learning activity page inside `topics/<topic-slug>/index.html` and registers it in the main catalog (`index.html`).

## 1. Use `/grill-me` by Default to Gather & Refine Information

Whenever this skill runs, **always start with a `/grill-me` style interactive interview** before generating the activity:
- Ask questions **one at a time** using the `ask_question` tool.
- For each question, put your recommended answer first, prefixed with `(Recommended)`.
- Walk through any missing parameters or design choices one-by-one until you and the user have a shared understanding:
  1. **Topic & Specific Subtopics/Focus**: The theme or subject matter (e.g., "Regions of Ecuador", "Ordering Tapas in Madrid", "Job Interview in Berlin") and which specific aspects or sections to highlight.
  2. **Target Language**: The language being learned (e.g., Spanish, German, French, Italian).
  3. **Regional Dialect / Style**: e.g., Latin American Spanish, Peninsular Spanish, Standard German, Swiss German.
  4. **Proficiency Level**: Explain levels clearly with everyday terms alongside CEFR codes:
     - **Beginner (A1–A2)**: Simple sentences, core daily vocabulary, present tense, high-frequency structures.
     - **Intermediate (B1–B2)**: Connected paragraphs, past/future/subjunctive tenses, real-world scenarios, nuanced opinions.
     - **Advanced (C1–C2)**: Complex idiomatic expressions, cultural nuances, professional or literary phrasing.
  5. **Assumed Reader / Persona (for Discussion Questions Google Lookup)**: Always assume the reader is from **Germany** (`assume you are from Germany`).

---

## 2. Directory and File Conventions

- Determine a URL-friendly, SEO-friendly lowercase directory name **without hyphens** under `topics/` (e.g., `topics/regionsofecuador/`, `topics/colombia/`).
- Inside that directory, create a single **self-contained** `index.html`.
- **CRITICAL**: The activity must be **100% self-contained**:
  - All HTML, CSS, and JavaScript must reside within `index.html`.
  - No relative imports of local external CSS or JS files (so the file can be emailed or shared directly and opened offline).
  - Web fonts from Google Fonts or standard system fonts are permitted.
  - Activity images processed via `npm run pd` live in `topics/<foldername>/images/` and are referenced with local relative paths (`images/<lang>-<foldername>-<imagename>.<ext>`) so they work both locally and online.
- **No Unsolicited Images (Generate When Explicitly Requested)**: Do **not** generate any images unless the user explicitly asks for them. By default, leave Section 1 (`Imágenes` / `Immagini` / `Images`) with the localized empty-state note (`Todavía no hay imágenes.`, `Non ci sono ancora immagini.`, `Pas encore d'images.`, `No images yet.`) so the user can drop images into `import-images/` and run `npm run pd` later. When the user **does** explicitly request images (for example, an activity icon, a geography map of places in the story, or a grammar infographic), generate them using `image-generator`, save the activity icon as `topics/<foldername>/icon-<foldername>.<ext>`, and save Section 1 gallery images (such as maps and infographics) inside `topics/<foldername>/images/<lang>-<foldername>-<slug>.<ext>` so `npm run pd` indexes them automatically into Section 1 and the fullscreen lightbox.
- **Slashless Permalinks, Relative Asset Resolution & Activity Icon SEO**:
  - All live URLs, copied permalinks (`https://language-learning-activities.vercel.app`, `https://language-learning-activities.vercel.app?lang=it`, `https://language-learning-activities.vercel.app/topics/<foldername>`), `<link rel="canonical">`, and `<meta property="og:url">` must **not** end with a trailing slash.
  - To keep relative activity assets (`icon-<foldername>.<ext>`, `images/<file>`, `audio/<file>`) working seamlessly on slashless URLs while preserving offline `file:///` viewing:
    1. Root `vercel.json` defines `{ "trailingSlash": false }`.
    2. Every activity `<head>` includes an early inline script that injects `<base href="/topics/<foldername>/">` on `http(s)` and strips any `/index.html` or trailing `/` via `history.replaceState`:
       ```html
       <script>
         if (window.location.protocol.startsWith('http')) {
           var __p = window.location.pathname;
           var __cleanP = __p.replace(/\/index\.html$/i, '').replace(/\/+$/, '') || '/';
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
       </script>
       ```
    3. `npm run pd` (`scripts/parse-data.js`) automatically syncs each activity's `<link rel="icon">`, `og:image`, `og:image:secure_url`, `og:image:type`, `og:image:width`, `og:image:height`, and `twitter:image` (`twitter:card="summary"`) to `icon-<foldername>.<ext>?v=<hash>` (falling back to `og-main.jpg?v=<hash>` / `og-main.svg` until an icon is added), and automatically assigns/syncs `<meta name="activity-created" content="YYYY-MM-DD">` to both the activity footer (`.activity-created-date`) and the root catalog card (`data-created` + `.activity-card-date`).
    4. **Unique Creation Dates (Never Hardcode Today's Date)**: No two activities may **ever** share the same `activity-created` date. When creating a new activity, **omit** `<meta name="activity-created">` from the HTML and let `npm run pd` automatically assign it to **one day after the latest date of any existing activity** (`latestExistingDate + 1 day`, falling back to today's local date only if no dated activities exist). If an activity is created on a day that already has an activity (or if a duplicate date is ever present), `npm run pd` guarantees uniqueness by bumping the newer activity to `latestExistingDate + 1 day`.

---

## 3. Visual Aesthetic: 1970s School Handout

Follow the project design philosophy defined in `AGENTS.md`:
- **Concept**: A clean, nostalgic, mimeograph / typewriter school handout.
- **Tone**: Focused on language learning, clean, authentic, and calm. Not flashy or neon.
- **Palette**:
  - Paper background: warm off-white / parchment (e.g., `#fbf8f1` or `#f7f4ea`).
  - Text & rules: deep ink charcoal / soft black (e.g., `#1f1e1d` or `#2a2825`).
  - Borders & accents: typewriter rules, mimeograph blue/sepia tones (e.g., `#2c4a6f` for mimeograph ink or `#5c4d3c` for warm ink).
  - **Site-Wide Dark / Light Mode Toggle (`site_theme`)**: Place the `.theme-toggle-btn` moon/sun button as the first child inside `<main class="handout-sheet">` (localized `title`/`aria-label` in the target language). On desktop (`min-width: 681px`, with `.utility-bar, .handout-sheet { position: static; }`), it anchors in the outer upper-right corner of `body` (`position: absolute; top: 31px; right: 16px;`); on mobile (`max-width: 680px`), it anchors inside the top-right corner of `.handout-sheet` (`top: 17px; right: 8px; width: 30px; height: 30px;`), aligned with the first line of `<h1>` (with `.handout-title-group { padding: 0 28px; }` and `.topic-header-icon-wrap + .handout-title-group { padding: 0 28px 0 0; }` so titles never overlap it, while `.activity-permalink-btn` sits at `right: 0` in `.utility-bar`). Include `html[data-theme="dark"]` warm charcoal & soft cream ink overrides (`--paper-bg: #161514`, `--paper-sheet: #211f1d`, `--ink-main: #eae4d9`, brightened `--lang-color`, and dark-adapted quiz/vocab feedback states), and `toggleSiteTheme()` persisting `site_theme` in `localStorage`.
- **Standardized Language Color System**:
  Every activity defines `--lang-color` in `:root` matching its target language:
  - English (`en`): `#9333ea`
  - German (`de`): `#7e4402`
  - French (`fr`): `#333388`
  - Spanish (`es`): `#be185d`
  - Italian (`it`): `#194d19`
  - Dutch (`nl`): `#d97706`
  - Polish (`pl`): `#b8b8b8`
  - Russian (`ru`): `#3f3f46`
  - Greek (`el`): `#0d9488`
  - Icelandic (`is`): `#06b6d4`
  - Danish (`da`): `#ff1493`
  The header stamp badge (`.stamp-badge`) displaying `[Language] [Level]` (e.g. `Español B1`) uses `border: 3px solid var(--lang-color); color: var(--lang-color); padding: 7px 14px 5px 14px; font-size: 18px; font-weight: 800; transform: rotate(-2deg);` to look like a prominent colored ink stamp. On mobile (`max-width: 680px`), when a topic icon is present, `[profile]` (`56px × 56px`, top-aligned with the first line of the title via `.header-top { align-items: flex-start; }`, never vertically centered) and `[title]` (`flex: 1 1 calc(100% - 68px); text-align: left;`) sit side-by-side on the top row, and the stamp badge wraps to the second row centered horizontally with its natural text padding rather than full width (`width: auto; max-width: max-content; margin: 6px auto 0 auto; order: 3; text-align: center;`), with the subtitle (`.handout-subtitle`) and instructions heading (`.instructions-heading`) centered below.
- **Paper on Desk Aesthetic**:
  - The main container (`.handout-sheet`) has a soft blurred drop-shadow (`box-shadow: 0 12px 38px rgba(45, 40, 35, 0.08), 0 3px 10px rgba(45, 40, 35, 0.04)`) and a delicate warm border (`1px solid #e8e2d5`), giving the look of a sheet of paper on a desk.
- **No Harsh Black Outlines & Borderless Cards**:
  - Do not use dark or black solid borders (which evoke death notices in certain cultures).
  - Glossary boxes, question cards, and clickable option choices must have no borders (`border: none;`), relying on soft parchment background fills (`--paper-bg`), subtle shadows, and tinted feedback states.
- **Typography & Mobile Optimization**:
  - Unified modern, readable sans-serif font stack across the entire site: `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` (loaded via Google Fonts `Inter:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600`) assigned to `--font-typewriter`, `--font-body`, and `--font-ui` (no serif or slab-serif fonts).
  - Subsection titles under reading passages use `var(--font-body)` with standard capitalization (`text-transform: none; font-weight: 700;`) so learners can distinguish uppercase from lowercase letters.
  - On mobile (`max-width: 680px`), use tight line-heights (`1.15`–`1.25`), reduced letter-spacing (`0` to `-0.2px`), and scaled heading sizes (`21px` for title, `15px` for section titles) so multi-line titles read cohesively and headings fit on one line.
- **Title Area & Content Overview**:
  - Unboxed title header (`border: none;`).
  - Contains the activity title (`<h1>`), the prominent tilted stamp badge, and directly beneath them a concise 1–2 sentence description of the content in the target language (italicized body text, `font-size: 16px; color: var(--ink-muted); margin: 18px 0; line-height: 1.5;` with balanced vertical spacing having as much padding/margin below as above) before the instructions box.
  - Do NOT include generic subtitle slogans, student name/date fill-in lines, or metadata tag lists.
- **Circular Section Numbers, Jump Links & Right-Side Action Hints**:
  - **Centered Jump Links (1, 2, 3, 4 [and 5/6 when images exist]) & Sticky Floating Section Nav**:
    - Positioned directly under the subtitle and before the Instructions toggle, a centered navigation bar (`.jump-nav`) displays round numbers `1`, `2`, `3`, `4` (and `5`/`6` depending on sections) inside circular badges (~32px diameter, background `#e6e0d2`, dark charcoal number centered) that smoothly scroll to `#seccion-1`, `#seccion-2`, `#seccion-3`, etc.
    - **Full 1:1 Button Parity between Stationary & Sticky Menus**: Both the stationary menu (`.jump-nav`) and sticky floating pill (`.sticky-jump-nav`) contain the exact same set of buttons in the exact same order: `[1] [2] [3] [4] [5] [6] [Bookmark (if active)]` (no separate Go-to-Top button popping in and out):
      1. **Section Badges (`1 2 3 4 5 6`)**: Unselected circles use a lighter warm cream (`#f3efe6`, `var(--ink-muted)` text) and **only** the active section circle uses `#e6e0d2` with `var(--ink-main)` text across **both** stationary and sticky menus so it matches `.section-title .section-num` 1-to-1. Clicking a section number immediately moves the active menu marker first (locking it during the scroll animation so intermediate sections don't flicker) and then smoothly scrolls: clicking **`1`** scrolls all the way to pixel `0` (very top of the page, showing the header and Section 1), and clicking any other section (`2`–`6`) scrolls to `#seccion-N` with a 62px top offset (`scroll-margin-top: 62px;`) so the section title and badge are never hidden behind the floating pill.
      2. **Bookmark Jump Button (`.jump-bookmark-btn`)**: When one or more bookmarks exist, a circular bookmark jump button (`.jump-bookmark-btn`, 32px diameter in stationary nav, 27px in sticky nav, `#e6e0d2`, bookmark ribbon SVG colored in `var(--lang-color)`) appears at the right end of both menus. Each click smoothly scrolls down to the next bookmark relative to current scroll position (wrapping around to the top bookmark if already past the last one).
    - **Sticky Pill Visibility Trigger**: The sticky floating pill (`.sticky-jump-nav`) appears strictly when the stationary menu is no longer visible on screen (`headerJumpNav.getBoundingClientRect().bottom <= 0`), remaining completely hidden while the stationary menu is on screen.
    - **Desktop Left/Right Arrow Key Navigation**: On desktop (`window.innerWidth > 680`), pressing `ArrowLeft` or `ArrowRight` triggers the previous or next numbered section jump button (`1`–`6`/`7`), stopping at the first and last sections without wrapping. Ignored when modifier keys (`Ctrl`/`Alt`/`Meta`/`Shift`) are held, an input/textarea/select/range slider/contentEditable element is focused, or a modal/lightbox is open.
    - **Mobile Full-Width Section Nav (`max-width: 680px`)**: On mobile, both `.jump-nav` and `.sticky-jump-nav` spread their buttons across the full width as borderless equal-width `44px`-tall rectangular tap-pads (`flex: 1 1 0; height: 44px; border-radius: 6px; gap: 6px; border: none; box-shadow: none; background-color: #f8f5ee;`), each displaying a centered `28px × 28px` circle (`::before` with `isolation: isolate`) behind the `16px` numeral (or `15px` bookmark SVG on `.jump-bookmark-btn`). Unselected buttons use a whisper-light `#f8f5ee` pad with a lighter `#efeae0` circle and `var(--ink-muted)` text, while active buttons step up subtly to a light `#f1ede3` pad with **only** the active circle optically deepened to `#dcd4c2` (compensating for the `#f1ede3` surround so it perceptually matches `#e6e0d2` on `#fffdf9`) and `var(--ink-main)` text — preserving crisp circle-to-circle recognition with `.section-title .section-num`. `.sticky-jump-nav` docks flush across the top edge (`top: 0; left: 0; right: 0; width: 100%; border-radius: 0; padding: 6px 8px; border-bottom: 1px solid var(--ink-border);`, total height ~57px), with mobile scroll offset (`scroll-margin-top: 66px;` / JS offset `66px`) and `.lectura-audio-player.is-active-sticky { top: 62px; }` adjusted so nothing overlaps.
  - **Canonical Section Ordering & Numbering Scheme** (every title exclusively in the target language):
    - **Canonical Section Order**:
      1. **Images** (`Imágenes` / `Immagini` / `Images`, `clic para ampliar` / `clicca per ingrandire` / `cliquer pour agrandir` / `click to enlarge`) — **always displayed**; if no images exist yet, displays a localized `"no images yet"` message (`Todavía no hay imágenes.`, `Non ci sono ancora immagini.`, `Pas encore d'images.`, `No images yet.`).
      2. *(Optional, only if teacher questions exist)* **Questions for the Teacher** (`Preguntas para el profesor`, `revisar en clase`).
      3. **Reading** (`Lectura` / `Lettura` / `Lecture`, `leer en voz alta`).
      4. **Rapid Comprehension** (`Comprensión rápida` / `Comprensione rapida` / `Compréhension rapide`, `opción múltiple` — 20 rapid-fire fact questions in a compact 2×2 grid).
      5. **Deep Comprehension** (`Comprensión profunda` / `Comprensione approfondita` / `Compréhension approfondie`, `opción múltiple` — 4–6 analytical comprehension questions).
      6. *(Optional, when a dedicated grammar exercise is requested)* **Grammar Quiz** (`Gramática` / `Grammatica` / `Grammaire` / `Grammar`, `opción múltiple` — 10 multiple-choice questions, marked with `data-section-type="grammar-quiz"` on the `<h2 class="section-title">` and `id="grammar-quiz-container"` on its container so `npm run pd` numbers it cleanly right after Deep Comprehension).
      7. **Vocabulary** (`Vocabulario` / `Vocabolario` / `Vocabulaire`, `arrastrar y soltar`).
      8. **Discussion Questions** (`Preguntas de debate` / `Domande di discussione` / `Questions de discussion`, `responder y debatir`).
    - **Standard 6-section order (when neither teacher questions nor grammar quiz exist)**: `1` Images, `2` Reading, `3` Rapid Comprehension, `4` Deep Comprehension, `5` Vocabulary, `6` Discussion Questions.
    - **With optional Grammar Quiz (or Teacher Questions)**: `npm run pd` automatically renumbers all sections and jump links in this canonical order.
  - Main sections across the worksheet are designated with clean numbers without periods, placed inside a light gray/warm-parchment circle (`<span class="section-num">1</span>`, `2`, `3`, `4`, `5`). Circular badge is styled cleanly (~32px diameter, background `#e6e0d2`, dark charcoal number centered). Questions nested inside Comprensión are clearly numbered 1, 2, 3... without ambiguity.
  - **Title Link Back to Top**: The section title and number are wrapped in `<a href="#top" class="section-title-link" onclick="scrollToTop(event)" title="Volver al inicio">`, allowing learners to click any section header to smoothly scroll all the way back to the very top (pixel 0) of the page so the top utility bar and "Índice de Actividades" link remain fully visible, without adding `#top` to the URL bar (`text-decoration: none; color: inherit; cursor: pointer;`).
  - **No Instruction Boxes**: Do not include a top roll-out `INSTRUCCIONES` box (`.instructions-box`) or per-section instruction boxes (`.section-instructions-box`).
  - **Images Section & Fullscreen Lightbox**:
    - **Immediate Skeletons & Smooth Fade-In**: Image wrappers (`.topic-header-icon-wrap`, `.image-thumb-wrap`, `.activity-card-icon-wrap`, `#image-lightbox-img-wrap`) display a warm-parchment / dark-charcoal skeleton (`::before` subtle sheen sweep) sized to exact intrinsic image dimensions (`width`, `height`, `--img-ratio` stamped by `npm run pd`), fading images and card overlays in over `0.36s` once decoded (`window.__markImgLoaded`), showing cached images instantly (`is-cached`), and falling back to a quiet matte frame on network error (`is-error`).
    - Every image card (`.image-thumb-wrap`) displays its image and always-visible title badge (`.image-thumb-title`) across desktop and mobile (no drag-and-drop label pool). Clicking or tapping any card opens the fullscreen lightbox (`openImageLightbox`) with zoom/pan, caption, and any per-image discussion questions.
  - On mobile (`max-width: 680px`), `.section-title` uses `flex-wrap: nowrap;` and Open Questions hides the word "abiertas" (`<span class="hide-mobile"> abiertas</span>`) so it displays just "Preguntas" and keeps the instructions tab on the same line.
- **No Word Count Indicators**:
  - Do NOT include `~400 palabras` or word count badges anywhere on the worksheet.
- **Top-Alignment for Checkboxes, Radios, and Icons**:
  - When an icon, radio button, or checkbox on the left is paired with text on the right that may wrap into multiple lines, always top-align both (`align-items: flex-start;`). Never center vertically (`align-items: center;`), ensuring the control or icon stays cleanly aligned with the first line of text.
- **Universal Text Selection & Copy/Paste Support**:
  - All text across the worksheet must be freely selectable and copyable by the learner (reading passage, word chips, definition cards, completed word pills, popup dictionary entries, quiz questions, options, and feedback explanations).
  - Never apply `user-select: none;` to text elements.
  - Interactive popup/modal cards (dictionary definitions, wrong-drop hint banners) must never accidentally dismiss or close when a learner clicks or highlights text to copy. Dismissing via click must ignore clicks where text is currently selected (`window.getSelection().toString().trim().length > 0`) or clicks on lookup buttons. Single-click dismissals on dictionary cards are immediate without delay (0ms debounce), matching the hint modal.
- **Mobile Page Whoosh Transitions (`max-width: 680px`)**:
  - When tapping an activity card in the catalog (`index.html`), the catalog sheet smoothly whooshes out to the left (`0 -> -105vw`) **simultaneously** as the activity page whooshes in from the right (`105vw -> 0`) at 100% full opacity (never fading to `opacity: 0`), while the dotted desk background stays stationary underneath.
  - When tapping "Índice de Actividades" (back link) on an activity page, the **main menu smoothly slides in from the left (`-105vw -> 0`) simultaneously as the outgoing activity page slides out to the right (`0 -> 105vw`)** at 100% full opacity, mirroring the forward transition.
  - Coordinated via `sessionStorage` (`nav-direction: forward/backward`, plus outgoing page snapshot rendered in a fixed Shadow DOM overlay on the destination page) with a 0.3s cubic-bezier curve, cleaning up animation classes on completion (`pageshow` cleanup guarded by `e.persisted` so initial page loads never cancel the incoming slide).
  - Desktop retains standard instant navigation without sliding transitions.
- **Dual Navigation, Mobile Vertical Centering & Embedded In-Place Reset Confirmation**:
  - Include the back link (`← Índice de Actividades` / `← Indice delle attività` / `← Catalogue des activités` in the target language) both at the top utility bar and on the **left** side of the bottom actions bar, with `.back-link { line-height: 1; display: inline-flex; align-items: center; gap: 8px; }`.
  - The top utility bar has comfortable top padding (desktop: `padding-top: 14px;`, mobile: `padding: 24px 0 14px 0;`).
  - On mobile (`max-width: 680px`), `body` uses `padding: 0 8px 12px 8px;` and `.utility-bar` uses `justify-content: center; align-items: center; margin: 0 auto; padding: 24px 0 14px 0;` so the back link is centered both horizontally and vertically in the space above the handout sheet.
  - Do NOT include bulky score counters (e.g. remove "Score: X / Y"). Place `.reset-container` (`display: flex; align-items: center;`) on the **right** side of `.bottom-actions-bar`, containing `.reset-answers-btn` styled as a solid-bordered button (`background: transparent; border: 1px solid var(--ink-border); color: var(--ink-muted); padding: 6px 12px; font-family: var(--font-typewriter); font-size: 13.5px; display: inline-flex; align-items: center; gap: 6px; border-radius: 2px;`, with `:hover` `background-color: var(--highlight); color: var(--ink-main); border-color: var(--ink-rule);`), featuring the circular-arrow `.reset-icon` SVG (`15px × 15px`) and localized reset label (e.g., `Reiniciar respuestas`, `Azzera le risposte`, `Réinitialiser les réponses`).
  - **Embedded In-Place Reset Confirmation UX**: Never use a native browser `confirm()` popup. Clicking `.reset-answers-btn` hides `#reset-btn` and displays `#reset-confirm-box` (`display: inline-flex; align-items: center; gap: 8px; background-color: var(--highlight); border: 1px solid var(--ink-rule); padding: 4px 8px; border-radius: 2px; font-size: 13px;`) in-place with Cancel first (`<span class="reset-confirm-text">¿Confirmar reinicio?</span> <button class="reset-cancel-btn">Cancelar</button> <button class="reset-confirm-btn">Sí, reiniciar</button>` in the target language, where `.reset-confirm-text` uses `font-weight: 700; color: var(--ink-main);`, `.reset-cancel-btn` uses `background: var(--paper-sheet); border: 1px solid var(--ink-border); color: var(--ink-main); padding: 6px 10px 4px 10px;`, and `.reset-confirm-btn` uses `background: var(--wrong-red); border: 1px solid var(--wrong-red); color: #fff; padding: 6px 10px 4px 10px; font-weight: 700;`), auto-reverting after 8 seconds or upon clicking Cancel.
  - **Bottom actions bar layout (matching `topics/seryestar/index.html` 1:1)**: `.bottom-actions-bar` uses `margin-top: 36px; padding: 20px 0; border-top: 1px solid var(--ink-rule); border-bottom: 1px solid var(--ink-rule); display: flex; justify-content: space-between; align-items: center; gap: 16px; font-family: var(--font-typewriter); font-size: 14px;`, placing `.back-link` on the **left** and `.reset-container` on the **right**.
  - **Mobile (`max-width: 680px`)**: `.bottom-actions-bar` stacks vertically centered (`flex-direction: column; align-items: center; gap: 14px;`), keeping `.back-link` on **top** and the bordered `.reset-answers-btn` **below** with its full `6px 12px` button padding intact (do NOT strip button padding to `0 10px`).
- **Standardized Footers**:
  - Both individual activity worksheets and the main catalog (`index.html`) footer display: `<a href="https://github.com/edwardtanguay/language-learning-activities" target="_blank" rel="noopener noreferrer">Crea tus propias actividades</a> <span class="footer-dot">•</span> <span>See more projects by <a href="https://tanguay.info" target="_blank" rel="noopener noreferrer">Edward</a></span>` (with "Edward" in plain text, never italics; on mobile screens `max-width: 680px`, footer items stack vertically centered with `.footer-dot { display: none; }`).
- **Responsive Layout**:
  - Desktop & Tablet (Landscape): Generous margins, clean side-by-side or balanced layout.
  - Mobile (Portrait): Single-column stack with comfortable padding, tight line spacing, and touch-friendly controls.

---

## 4. Activity Content Structure

Each activity file should include the following sections:

1. **Top Navigation**:
   - Compact icon-free upper-left site menu (`.site-nav-menu`) with `activities` (highlighted bold with tinted pill background, clickable back to `../../index.html` via `handleBackNavigation`) and `notes` (linking to `../../notes`), alongside the permalink button on the right. (`npm run pd` also syncs this menu across all activity pages automatically.)
   - Keep the localized `.back-link` in the bottom actions bar (`.bottom-actions-bar`).
   - Do NOT include a print button.
2. **Worksheet Header**:
   - Title (`<h1>`) and language/level stamp badge (`[Language] [Level]`) in `.header-top`. Regardless of title length, always anchor the stamp badge on the right (`.header-top { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: nowrap; gap: 20px; }`, `.stamp-badge { flex-shrink: 0; }`). If the title is long, break the title onto multiple lines (`.handout-title-group { flex: 1; min-width: 0; }`) with tight line spacing (`line-height: 1.1;`) so it holds together cohesively as one title without ever pushing the stamp badge down. Beneath them, concise 1–2 sentence content overview in the target language with balanced top and bottom spacing.
3. **Section Structure & Canonical Ordering**:
   - **Canonical Section Order**:
     1. **Imágenes** (`clic para ampliar`, if present)
     2. **Vocabulario** (`arrastrar y soltar`)
     3. **Preguntas para el profesor** (`revisar en clase`, if present)
     4. **Lectura** (`leer en voz alta`)
     5. **Comprensión** (`opción múltiple`)
     6. **Preguntas abiertas** (`responder y debatir`)
   - **When images exist (without teacher questions)**:
     - **Section 1: Images (Imágenes)**: Titled `<span class="section-num">1</span> Imágenes` with right-aligned hint `clic para ampliar`. Grid of responsive image cards with always-visible title badges and fullscreen lightbox modal on click (`openImageLightbox`).
     - **Section 2: Vocabulary (Vocabulario)**: Titled `<span class="section-num">2</span> Vocabulario` with right-aligned hint `arrastrar y soltar`.
     - **Section 3: Reading Passage (Lectura)**: Titled `<span class="section-num">3</span> Lectura` with right-aligned hint `leer en voz alta`.
     - **Section 4: Comprehension Questions (Comprensión)**: Titled `<span class="section-num">4</span> Comprensión` with right-aligned hint `opción múltiple`.
     - **Section 5: Open Questions (Preguntas abiertas)**: Titled `<span class="section-num">5</span> <span>Preguntas<span class="hide-mobile"> abiertas</span></span>` with right-aligned hint `responder y debatir`.
   - **When neither images nor teacher questions exist**:
     - **Section 1: Vocabulary (Vocabulario)**: Titled `<span class="section-num">1</span> Vocabulario` with right-aligned hint `arrastrar y soltar`.
     - **Section 2: Reading Passage (Lectura)**: Titled `<span class="section-num">2</span> Lectura` with right-aligned hint `leer en voz alta`.
     - **Section 3: Comprehension Questions (Comprensión)**: Titled `<span class="section-num">3</span> Comprensión` with right-aligned hint `opción múltiple`.
     - **Section 4: Open Questions (Preguntas abiertas)**: Titled `<span class="section-num">4</span> <span>Preguntas<span class="hide-mobile"> abiertas</span></span>` with right-aligned hint `responder y debatir`.
5. **Reading Passage (Lectura)**:
   - Authentic, engaging reading passage written at the designated proficiency level in the target language.
   - Text length must always be approximately 400 words (do NOT display the word count anywhere).
   - Natural left alignment (`text-align: left;`) with automatic hyphenation disabled (`hyphens: none;`) to prevent words from splitting across line ends (e.g., no "plane-" and "ta.").
   - **Non-Breaking Punctuation Spaces (French & Spaced Punctuation)**: Whenever a space precedes `:`, `;`, `!`, `?`, `%`, or `»` (or follows `«`) in visible text across any section (Lecture, Compréhension, Questions, etc.), use `&nbsp;` so the punctuation mark never wraps onto a new line without the preceding word. (`npm run pd` also normalizes this automatically.)
   - Subtle In-Text Vocabulary Highlighting: The 10 vocabulary words featured in the Vocabulary section are subtly styled when they appear in the reading passage (`.vocab-in-text`, e.g. `background-color: rgba(242, 233, 203, 0.55); padding: 0 2px; border-radius: 2px; cursor: pointer;`) just enough to notice them as special without disrupting reading flow. Do NOT use underlines or dotted borders on `.vocab-in-text`. Clicking any highlighted vocabulary word in the text opens the hint modal (showing the word, Google lookup icon, and hint text), matching the popup that opens when clicking a waiting word chip.
   - **Optional In-Text Grammar Highlighting (Light Dotted Underline)**: When the activity includes a dedicated grammar focus (such as articulated prepositions or subjunctive forms), mark occurrences of the target grammar concept in the reading passage with a subtle **light dotted underline** (`.grammar-in-text`, e.g., `border-bottom: 1.5px dotted rgba(94, 89, 83, 0.55); padding-bottom: 1px;`, adapted gently in dark mode) so grammar forms stand out cleanly without clashing with `.vocab-in-text` background highlights.
   - **Word Bookmarks (`Shift` + Double-Click)**:
     - `Shift`-double-clicking any word across worksheet text content (instructions, reading, questions; excluding interactive chips/buttons) places a small inline ribbon bookmark SVG icon (`.reading-bookmark`, `14px`, colored in `var(--lang-color)`) immediately to the **left** of that word and immediately deselects the word (`window.getSelection().removeAllRanges()`). Using `Shift` ensures bookmarking never conflicts with `Ctrl`+`C` copying.
     - Saved in `localStorage` (`bookmarks` array under `STORAGE_KEY`) and remains until the bookmark icon is clicked (which deletes it) or "Reiniciar respuestas" is confirmed.
     - When one or more bookmarks exist, a circular bookmark jump button (`.jump-bookmark-btn`, with bookmark ribbon SVG colored in `var(--lang-color)`) appears at the right end of `.sticky-jump-nav` to jump to the next bookmark down (wrapping to the top), disappearing when a single bookmark is scrolled into view.
   - Paragraphs and subsection cards must NOT have vertical lines on the left (clean unbordered text).
   - Divided into logical paragraphs or subsections. Subsection titles use `var(--font-body)` with standard capitalization (`text-transform: none; font-weight: 700;`) without numbers (e.g., `<h3>La Costa (Región Litoral)</h3>`).
   - **Lectura Audio Recording & Player**:
     - Generate `topics/<foldername>/audio/lectura-<foldername>.mp3` from the plain text of `<article class="reading-content">` (subsection titles + paragraphs, stripping HTML tags and preserving paragraph breaks) using `edge-tts` (`rate='-5%'`, with a natural voice for the target language/region such as `es-ES-AlvaroNeural` for Spanish).
     - **Voice Tone & Multi-Speaker Rule**: Always use a **dark, serious, intellectual voice** (either a woman or a man — e.g., deeper, composed, documentary/literary delivery, adjusting `pitch` slightly downward when helpful). If the reading features **two voices/speakers**, usually pair a **man and a woman** so they are clearly distinguishable; if the story calls for two women or two men, differentiate their voices clearly (e.g., distinct voice models, pitch, cadence, or timbre) so the listener can tell them apart effortlessly.
     - Wrap `<div class="lectura-audio-player" id="lectura-audio-player">` and `<article class="reading-content">` inside `<div class="lectura-section-body">`, with `<audio id="lectura-audio" preload="metadata" src="audio/lectura-<foldername>.mp3"></audio>`.
     - Style the player with softly rounded corners (`border-radius: 10px` bar, `50%` circular play/pause button and slider thumb, `999px` track, `6px` speed button cycling `1×`, `0.85×`, `0.75×`, `1.15×`, plus a matching side-by-side pair of `<<` / `>>` SVG double-chevron seek buttons `.lectura-audio-seek` inside `.lectura-audio-seek-group` on the far right that jump `-5s` clamped to `0` and `+5s` clamped to `audio.duration` and call `audio.play()`, also triggered silently via `Ctrl+ArrowLeft` / `Ctrl+ArrowRight` from anywhere on the page when no text input or modal is active) and neutral professional grays (`--ink-main`, `--ink-muted`, `--ink-rule`, `--paper-sheet`, `--highlight`), with all `aria-label` and `title` text in the target language.
     - Keep the player inline at `0:00`; once started (`.is-active-sticky`), pin it via `position: sticky; top: 58px; z-index: 870;` inside `.lectura-section-body` so it sits cleanly below `.sticky-jump-nav` (`top: 10px`, `z-index: 880`) without overlapping, adding a subtle shadow (`.is-stuck`) while pinned and clearing sticky state when playback ends.
     - **Mobile Equal Left/Right Margins (`max-width: 680px`)**: Use `flex: 1 1 0; min-width: 0; margin: 0;` on `.lectura-audio-range` (never a fixed `min-width` like `80px`), and tighten mobile player sizing (`padding: 8px 10px; gap: 6px;`, `28px` play button, `11px` time/speed text, compact seek buttons with `gap: 3px`) so the controls never overflow into the right padding and the right inner margin always matches the left inner margin identically across all mobile widths (down to `320px`, even with `10:51 / 10:51` and `0.85×`).
6. **Vocabulary (Vocabulario) Drag & Drop & Hint Exercise**:
   - **No Repeated Words Across Activities**: The 10 vocabulary words chosen for an activity must be completely unique and MUST NOT repeat words already featured in any other activity in the codebase for that target language. Before finalizing the vocabulary selection, check existing activities to ensure every selected word is completely novel.
   - Positioned immediately following Section 1 (the reading text).
   - Title standardized to "Vocabulary" translated into the target language without period (e.g., `<span class="section-num">2</span> Vocabulario`), with right-aligned action hint "drag and drop" in the target language.
   - Features the 10 hardest words from the text.
   - **No English Cognates**: Each of the 10 vocabulary words must be strictly ONE standard single word in the target language and MUST NOT be an obvious cognate or look obviously similar to an English word. For example, do NOT pick words like `esmeraldas` (obviously "emeralds"), `ritmos` (too close to "rhythm"), `coloridos` ("colorful"), `emblemático` ("emblematic"), `imponente` ("imposing"), `islotes` ("islets"), or `biodiversidad` ("biodiversity"). Instead, pick genuine non-cognate words whose meaning is not obvious to an English speaker, such as `laderas` ("slopes"), `cosecha` ("harvest"), `llanuras` ("plains"), `faldas` ("foothills"), `mariscos` ("seafood"), `caudalosos` ("high-volume/mighty"), `maduros` ("ripe"), `dorada` ("golden"), `acogedora` ("welcoming"), or `decenas` ("dozens").
   - Top area: flex pool of waiting word chips (`.vocab-pool`). Styled identical to completed word pills below (same typewriter font, 13px font size, ink-main color, parchment sheet background, 3px 8px padding, square corners, without green checkmark).
   - Waiting & Completed Pool Row Balancing: Both `.vocab-pool` and `.vocab-completed-pool` distribute buttons into centered non-wrapping rows (`flex-wrap: nowrap;`) with as equal a number of buttons per row as possible (`Math.floor(total / numRows)` and `total % numRows`, so row counts differ by at most 1). Dynamically increment `numRows` whenever any row's `scrollWidth` exceeds the container's `clientWidth` so buttons never wrap into uneven orphan lines (such as `4, 1, 4, 1` on mobile, instead rendering balanced rows like `4, 3, 3` or `3, 3, 2, 2`). Re-evaluate on font load and window resize.
   - Middle area: active target definition cards in shuffled order (`.vocab-targets`). Cards show definition only with NO placeholder prompt ("Toca o arrastra aquí...").
   - Square Corners & Narrow Padding: All pills (waiting chips `.vocab-chip` and completed pills `.vocab-completed-pill`) and definition cards have square corners (`border-radius: 0;`).
   - Compact Mobile View: Ultra-compact single column layout on mobile screens (~6px 10px padding, 12.5px font size, 6px gap) so all 10 definitions fit on screen without extensive scrolling.
   - Fully responsive layout with strict drag-and-drop matching and single-click definition lookup:
   - **Click to View Definition / ONLY Drag-and-Drop to Match**: Clicking or tapping any waiting word chip in `.vocab-pool` immediately opens its definition/hint modal popup (`showWordHintModal`). Matching words to definition cards is strictly drag-and-drop on all devices; click-and-click / tap-to-select is not supported.
   - **Mobile Touch Handling (`max-width: 680px`)**: Word chips use `touch-action: none;` so touching a chip never triggers native page scrolling (swiping outside chips scrolls the page freely). A quick tap (<8px displacement) immediately opens the definition/hint modal. A drag gesture (>8px displacement) immediately picks up the chip into drag mode without a press-and-hold delay: a brief 25ms haptic tap fires (`navigator.vibrate(25)`), the original chip is hidden, and a 1x-sized chip avatar (`.vocab-touch-avatar`, standard 13px typewriter font, never enlarged) appears offset slightly above the finger (`transform: translate(-50%, -120%);`) so the thumb never covers the word. Non-passive touchmove (`{ passive: false }`) calls `e.preventDefault()` to lock page scroll during drag. When dragging within ~70px of the top or bottom viewport edge, the page automatically auto-scrolls smoothly via `requestAnimationFrame` with target card hover highlight continuously updating, allowing learners to easily reach off-screen cards. Upon release (`touchend`), the chip drops onto the target definition card or cancels cleanly.
   - Word Dragging & Active Drop Targets:
     - While a word is being dragged (desktop or mobile), the word chip is visually hidden from the waiting pool (`opacity: 0; visibility: hidden;`) without collapsing the layout of other chips.
     - When a dragged word is dropped onto a definition card and the modal opens (correct or wrong), the word MUST remain hidden in its slot in the top waiting pool (`opacity: 0; visibility: hidden;`)—it must NEVER pop back into the top group upon drop. If the match was **correct**, the word never returns to the top pool (when the green modal is clicked away, the remaining words at the top smoothly animate via FLIP `transform` over `0.45s cubic-bezier(0.22, 1, 0.36, 1)`, measured after all 3 vocabulary sections are rendered in the DOM and scroll position is preserved, to slide closed and fill the gap left by the word just used, while in the bottom completed pool existing pills smoothly slide apart into their new balanced positions and the newly accepted word pill gently fades/scales in (`0.45s`) into the opened space). Only if the match was **wrong** and **after** clicking the red modal away does the word return to the top waiting pool (or immediately if dropped outside any definition card).
     - On desktop mouse drag, a custom floating word avatar (`.vocab-drag-avatar`) smoothly follows the cursor so the dragged word is always visible.
     - No "marching ants" animation on target cards. While hovering a dragged word over an answer (`.drag-over`), disable pointer-events on child elements inside target cards during drag to prevent `dragleave` flicker, and apply a darkened neutral shade of `--paper-bg` (`background-color: #e4dfd5 !important; box-shadow: none !important;`) as if a shadow of the dragged word is cast over the card without changing hue.
        - Equal Popup Padding: In all popups and modals (hint popup modal, wrong-drop state card, and correct-drop dictionary card), padding is uniform on all four sides (top, bottom, left, and right: 18px).
   - Word chip click on top: clicking a waiting chip opens a hint popup displaying the word title with a lookup icon next to it, followed by a warm amber lightbulb SVG icon (`#d97706`) and the hint text in the target language (hint helps without making the answer obvious, no trailing punctuation, no repeating word prefix).
   - **Instant Hint Modal Dismissal**: Clicking anywhere on the hint modal or its overlay immediately closes it without delay (no 250ms debounce pause).
   - Lookup icon: next to the word at the top, a magnifying glass lookup button opens a new tab and searches Google: `give me the definition of the word "<word>" in <language>, and the translation of the word in English, and then three example sentences with that word, for each example, once in <language> and once in English`.
   - Wrong drop panel:
     - Richer pastel red background (`#fbe4e4` with border `#eba8a8`).
     - Red X SVG icon placed next to the wrong definition (starts with lowercase and ends with no punctuation).
     - Below that: a warm amber lightbulb SVG icon (`#d97706`) next to the hint text (no trailing punctuation, without repeating the word twice).
     - To the right of the word title at the top, a lookup icon.
     - No X close button in the upper right. Text is fully selectable to copy, but clicking the box anywhere (without text selected) closes it and returns the chip to the waiting pool.
   - Correct drop: creates a complete boxed dictionary entry with a richer pastel green background (`#e3f5e5` with border `#a3d9a8`), green checkmark SVG next to the definition, word, part of speech, lookup icon, and full complete sentence from the reading text without ellipsis (`...`). Elevated in-place on the definition card with page dimmed. Clicking anywhere on the card or outside dismisses it (no X button), removing the card and moving the chip to completed words.
   - Completed words section: no title; displays completed words in square-cornered pills, each with a green check SVG icon to its left.
   - Completed Pool Balancing & Centering: The completed words area is always centered horizontally. Completed word pills are distributed equally across balanced rows with at most 3 words per row (e.g., when 10 words are completed, they are distributed across 4 rows as 3, 3, 2, 2; when 6 words, 3 and 3; when 5 words, 3 and 2). Each row uses flexbox with no wrapping, preventing awkward orphan singletons.
   - Clicking any completed word pill pops open its complete dictionary definition card in a designated view area above the pills. Clicking the card again or clicking outside closes it (no X button).
   - **Instant Popup Dismissal**: On dictionary, correct-drop, and wrong-drop pop-up cards, single-click dismissal is immediate (0ms delay, no 250ms debounce pause), matching the hint modal. If the learner has highlighted/selected text to copy, clicking that selection does not dismiss the card.
   - Persists completed vocabulary in `localStorage` and resets on "Reiniciar respuestas".
7. **Quick Comprehension (Comprensión rápida — 20 Rapid-Fire Fact Questions)**:
   - Positioned immediately after the Reading Passage (`Lectura`) and directly before Deep Comprehension (`Comprensión profunda`).
   - Heading translated into the target language without period (e.g., `Comprensión rápida` in Spanish, `Comprensione rapida` in Italian, `Compréhension rapide` in French, `Quick Comprehension` in English), paired with right-aligned action hint "multiple choice" in the target language.
   - Contains **20 very simple, direct factual multiple-choice questions** strictly grounded in concrete facts from the reading passage, with crisp **1–3 word answer choices** (`A.`, `B.`, `C.`, `D.`).
   - **Randomized and Balanced Correct Answers**: Exactly 5×`A`, 5×`B`, 5×`C`, 5×`D` across the 20 questions, with no two consecutive questions sharing the same correct letter.
   - **Compact 2×2 Grid & Instant Quote Feedback**: Render inside `<div class="quick-quiz-container" id="quick-quiz-container">` with borderless `.quick-q-card` containers and a 2-column `.quick-options-grid` of square-cornered clickable `<button type="button" class="quick-opt-item">` pills (`display: flex; align-items: baseline;`, with `.quick-opt-icon { align-self: center; }` so the typewriter option letter `A.`–`D.` aligns cleanly with the serif answer text; left-aligned text, zero tap flash). Clicking an option (whether right or wrong) immediately highlights it in rich pastel green (`#e3f5e5`, border `#a3d9a8`) with a check SVG if correct, or pastel red (`#fbe4e4`, border `#eba8a8`) with an X SVG if wrong, and reveals a feedback banner (`.quick-feedback-box`, no `"¡Correcto!"` / `"Incorrecto."` prefixes) directly beneath the 2×2 grid displaying the **exact verbatim quote from the reading text that contains the answer** (in localized quotation marks, e.g., `«…»` or `“…”` — never a paraphrase or summary) whenever the user clicks an option (whether right or wrong). Clicking the selected option again deselects it; clicking any other choice switches immediately.
   - Persist answers in `localStorage` under the activity's `STORAGE_KEY` (`quickMc` object) and clear on reset.
8. **Interactive Deep Comprehension Questions (Comprensión profunda)**:
   - Heading translated into the target language without period (e.g., `Comprensión profunda` in Spanish, `Comprensione approfondita` in Italian, `Compréhension approfondie` in French, `Deep Comprehension` in English), with right-aligned action hint "multiple choice" in the target language.
   - 4–6 questions (numbered 1, 2, 3...) testing reading comprehension, grammar in context, and vocabulary.
   - **Randomized and Balanced Correct Answers**: The correct answer position must NEVER always be `A` or follow a predictable pattern. Across the 4–6 questions, distribute correct answer letters evenly across choices (`A`, `B`, `C`, `D`) so each letter is represented at least once, no single letter dominates, and no consecutive questions share the same correct letter (e.g., a mix like `B`, `D`, `A`, `C`, `B` or `C`, `A`, `D`, `B`, `C`).
   - Large plain question numbers (no background boxes).
   - Borderless question cards.
   - Do NOT include generic instructions like "Elige la respuesta correcta para cada pregunta...".
   - NO radio buttons (`<input type="radio">` removed completely).
   - Indented Option Alignment: The options list (`.options-list`) is indented (`padding-left: 28px;`, on mobile: `24px;`) so that option letters (`A.`, `B.`, `C.`, `D.`) and feedback align directly under the start of the question prompt text above.
   - Options have NO background fill and NO hover background (`background: transparent;`), with tight vertical spacing between options. On mobile, options have `-webkit-tap-highlight-color: transparent;` and `touch-action: manipulation;` to prevent any blue tap flash.
   - Option letters are followed by a period (`A.`, `B.`, `C.`, `D.`) with option text positioned close to the period. When an option is selected, its option letter highlights in bold/accent color (`--stamp-blue`). Clicking an already-selected option again deselects it and closes its feedback box.
   - **Left-Aligned Answer Text (Never Centered)**: Use semantic `<button type="button" class="option-item">` for options. Both `.option-item` and `.opt-text` must explicitly specify `text-align: left;` (along with `width: 100%; display: flex; align-items: baseline; gap: 6px; font-family: inherit; color: inherit;`) to override browser default button centering (`text-align: center;`). Answer text must always left-align immediately against the letter and period (`A.`, `B.`, etc.) rather than drifting away into the center of the card. In multi-line options, subsequent lines must maintain a clean hanging indent aligned flush under the start of the answer text rather than centering under the card.
   - Contextual Inline Feedback:
     - Selecting an option immediately displays its feedback box directly beneath that selected option (inside the option wrapper), rather than at the bottom of the question card, styled with the same rich pastel colors and subtle borders as Section 2 vocabulary modals: correct feedback uses pastel green (`background-color: #e3f5e5; border: 1px solid #a3d9a8;`) and wrong feedback uses pastel red (`background-color: #fbe4e4; border: 1px solid #eba8a8;`).
     - Only show feedback beneath the actively selected option (switching to another option moves the feedback).
     - Display a thick green check SVG icon (✓) for correct answers or a thick red X SVG icon (✗) for incorrect answers alongside the explanation text.
     - Do NOT include status text words like "¡Correcto!" or "Incorrecto.", and do NOT prefix explanations with option letters.
     - Provide a distinct explanation text for each answer choice (both right and wrong), explaining specifically why that option is correct or incorrect.
     - Allow the user to keep selecting other options even after answering, so they can explore all options and learn why alternatives were incorrect.
     - Keep question cards clean and neutral; do NOT color the entire question card green or red.
   - Progress Persistence:
     - User selections are saved in `localStorage` with a unique key (e.g., `activity_<topic-slug>`).
8b. **Optional Grammar Quiz Section (`Gramática` / `Grammatica` / `Grammaire` / `Grammar`)**:
   - Included immediately after Deep Comprehension (and before Vocabulary) whenever the activity targets a specific grammar concept.
   - Heading uses `<h2 class="section-title" id="seccion-N" data-section-type="grammar-quiz">` in the target language with right-aligned action hint ("multiple choice" in the target language), and renders inside `<div class="quiz-container" id="grammar-quiz-container">`.
   - Contains **10 multiple-choice questions** (4 options `A.`–`D.`, randomized and balanced across `A`/`B`/`C`/`D` with no consecutive repeats) specifically testing the target grammar concept in context, using the same borderless `.question-card`, left-aligned `.option-item` buttons, and contextual inline `.feedback-box` explanations (for every option) as Deep Comprehension, persisted under the activity's `STORAGE_KEY` (`grammarMc`) and cleared on reset.
   - **Mandatory Green Correct / Red Wrong Feedback Styling**: In `applyGrammarFeedback`, always set `feedbackBox.className = 'feedback-box show correct-text'` (pastel green background/border + green check `.feedback-icon`) for correct answers and `feedbackBox.className = 'feedback-box show wrong-text'` (pastel red background/border + red X `.feedback-icon`) for wrong answers, with the explanation wrapped in `<div class="feedback-content">...</div>` (matching `applyQuestionFeedback` 1:1 in both light and dark modes). Do **not** use `is-correct` or `is-wrong` on `.feedback-box` (those classes only style Quick Comprehension's `.quick-opt-item` and `.quick-feedback-box`).
9. **Discussion Questions Section (Preguntas de debate)**:
   - Section heading standardized to "Discussion Questions" translated into the target language without period on desktop, and shortened to a single word on mobile via `<span class="hide-mobile">` (e.g., `<span>Preguntas<span class="hide-mobile"> de debate</span></span>` in Spanish, `<span>Domande<span class="hide-mobile"> di discussione</span></span>` in Italian, `<span>Questions<span class="hide-mobile"> de discussion</span></span>` in French, `<span>Discussion<span class="hide-mobile"> Questions</span></span>` in English), with right-aligned action hint "answer and discuss" in the target language (e.g. `responder y debatir`) so the heading and action hint stay on a single line on mobile.
   - Borderless and transparent container (no dashed or solid outline boxes).
   - Do NOT include boilerplate introductory instructions.
   - **"How" and "Why" Questions (Never Yes/No)**: 4–5 open-ended conversation questions in the target language designed for practice with tutors, exchange partners, or self-reflection. Formulate them strictly as "how" and "why" questions (avoid yes/no questions, binary choices, or prompts answerable with a short phrase) so that both tutor and student are required to give longer, more elaborate answers explaining underlying reasons, perspectives, or personal experiences.
   - Next to each discussion question, include a warm amber lightbulb SVG icon (`#d97706` stroke, `#fef3c7` fill) linking to Google search in a new tab, **always assuming the reader is from Germany**: `answer this question in three sentences in <Language>, assume you are from Germany: "<question>"`.
   - **Non-Breaking Icon Attachment**: The lightbulb icon must NEVER dangle alone on its own line. Always wrap the preceding word, a non-breaking space (`&nbsp;`), and the icon link inside `<span class="question-hint-wrap">word?&nbsp;<a ...>...</a></span>` with `white-space: nowrap;` so that if line-breaking occurs, the word and lightbulb wrap together to the new line.
9. **Bottom Actions & Navigation Bar**:
   - **Left side (Desktop) / Top (Mobile)**: Back link to catalog (`<a href="../../index.html" class="back-link">`) with `.back-arrow` SVG and localized text (`Índice de Actividades`, `Indice delle attività`, `Catalogue des activités`, etc.).
   - **Right side (Desktop) / Bottom (Mobile)**: `.reset-container` containing the solid-bordered `.reset-answers-btn` (`border: 1px solid var(--ink-border); padding: 6px 12px;`) with `.reset-icon` SVG (`15px × 15px`) and localized reset label (`Reiniciar respuestas`, `Azzera le risposte`, `Réinitialiser les réponses`, etc.), matching `topics/seryestar/index.html` 1:1.
   - **Embedded In-Place Reset Confirmation UX**: Clicking the reset button hides `#reset-btn` and shows `#reset-confirm-box` (`background-color: var(--highlight); border: 1px solid var(--ink-rule); padding: 4px 8px;`) in-place with Cancel first (`¿Confirmar reinicio? [Cancelar] [Sí, reiniciar]` in the target language, `.reset-confirm-text` in bold `var(--ink-main)`, `.reset-cancel-btn` and red `.reset-confirm-btn` with `padding: 6px 10px 4px 10px;`) that auto-reverts after 8 seconds or on cancel.
   - Clears all activity `localStorage` state (keeping `site_theme`) and reloads scrolled to the top.
   - Equal upper and lower padding (`padding: 20px 0; border-top: 1px solid var(--ink-rule); border-bottom: 1px solid var(--ink-rule);`); on mobile (`max-width: 680px`), `.bottom-actions-bar` stacks vertically centered (`flex-direction: column; align-items: center; gap: 14px;`) with the back link on top and the full-padded (`6px 12px`) bordered reset button below.
10. **Standardized Footer**:
   - Both individual activity worksheets and the catalog display: `<a href="https://github.com/edwardtanguay/language-learning-activities" target="_blank" rel="noopener noreferrer">Crea tus propias actividades</a> <span class="footer-dot">•</span> <span>See more projects by <a href="https://tanguay.info" target="_blank" rel="noopener noreferrer">Edward</a></span>`.
   - On mobile screens (`max-width: 680px`), footer items stack vertically centered with `.footer-dot { display: none; }`.

---

## 5. Register in Main Catalog (`index.html`)

After creating `topics/<topic-slug>/index.html`:
1. Read the root `index.html`.
2. Add the new activity to the catalog list with:
   - `<article class="activity-card" data-lang="<code> <language>" data-level="<level>" data-topic="..." onclick="openCard('topics/<topic-slug>/index.html', event)">`
   - **Desktop**: Language and level displayed as a boxed stamp badge on the right side of the activity title row (`display: flex; justify-content: space-between; align-items: flex-start;`): `<span class="badge-lang lang-<code>">Language Level</span>` (e.g., `<span class="badge-lang lang-es">Español B1</span>`).
   - **Mobile view (`max-width: 680px`)**: Language and level displayed as an unbordered supertitle directly above the activity title with tight vertical spacing (`gap: 1px; margin-bottom: 8px; line-height: 1.1;`).
   - Card has `cursor: pointer;` and intense hover shadow without border outline changes.
   - Title link has `pointer-events: none;` and no hover underline or color change so learners intuitively feel the entire card panel is clickable.
   - The "Abrir actividad →" button is omitted from the card.
   - Mobile view (`max-width: 680px`): reduced card padding, slightly smaller description font.
   - Catalog dropdown filter controls use the modern sans-serif UI font (`var(--font-ui)`). On mobile (`max-width: 680px`), "Idioma:" and "Nivel:" labels are removed, dropdowns sit centered together on one line (50%/50%) with smaller font (`font-size: 12.5px; padding: 5px 4px;`) so full labels like "Todos los idiomas" fit completely, and the search bar extends across full width with a clear ("X") button on the far right when text is present.
   - Catalog footer displays: `<a href="https://github.com/edwardtanguay/language-learning-activities">Crea tus propias actividades</a> • See more projects by <a href="https://tanguay.info" target="_blank" rel="noopener noreferrer">Edward</a>` (without arrows).
3. **Always place the new activity card at the very TOP of `#activities-list`** (newest first, immediately after `<section class="activities-list" id="activities-list">`, without `loading="lazy"` on its icon since it appears above the fold).

---

## 6. Add 3 Related Links to `import-text/import.dpod.txt` & Run `npm run pd`

Immediately after creating the activity directory and updating the catalog:
1. **Add 3 Related Links to `import-text/import.dpod.txt`**:
   - Add a `## <foldername>` section (at the top of `import-text/import.dpod.txt` or under the existing `## <foldername>` heading if present) with **3 relevant links** in the exact format parsed by `npm run pd`:
     ```markdown
     ## <foldername>

     [Title](https://example.org/...) - short description in the target language
     [Title](https://example.org/...) - short description in the target language
     [Title](https://example.org/...) - short description in the target language
     ```
   - **Target Language Exclusivity**: All 3 linked pages, titles, and short descriptions must be in the **target language** of the activity.
   - **Low- or No-Advertising Sources Only**: Choose clean, trustworthy, low- or no-ad sites (such as Wikipedia, Treccani, RAE, official cultural/institutional/academic sites, or clean grammar references) where the learner can read further about topics mentioned in the activity text. Best of all, include the actual sources used to research or generate the reading text.
   - **Topic & Grammar Balance**: When the activity practices a specific grammar topic alongside a cultural/subject theme, aim for **2 topic/cultural links + 1 grammar link**; when there is no dedicated grammar focus, provide **3 topic links**.
   - **Verify Every URL**: Always verify each URL via web search before writing it into `import-text/import.dpod.txt` — never invent or guess URLs.
2. **Run `npm run pd`** in your terminal:
   - This parses any matching images or icons in `import-images/`, injects the localized Related Links section (e.g., *Link correlati* / *Enlaces relacionados* / *Liens associés* / *Related Links*) from `import-text/import.dpod.txt`, updates section numbering and jump nav, assigns/syncs the creation date, and syncs all current topics in `import-text/import.dpod.txt`.

---

## 7. Mandatory Runtime & In-Text Link Verification (Do NOT Skip)

**Never declare an activity finished without ACTUALLY EXECUTING the final `topics/<foldername>/index.html` scripts (after `npm run pd`).**

A syntax-only check (`new vm.Script(code)`) is **NOT** sufficient — it will NOT catch missing top-level globals or mismatched card attributes that silently break the entire page on `DOMContentLoaded`.

When copying CSS/JS from an existing activity template, it is easy to accidentally omit a top-level variable or helper (especially `completedVocab`, `draggedWordKey`, `activePlacedWordKey`, `activeModalCard`, `vocabOrder`, `getGoogleSearchUrl`, `formatWrongDef`, `renderQuickQuestion`, `explanations`, or `grammarExamplesData`), or mismatch HTML card selectors (`data-opt` vs `data-val`, `.grammar-q-card[data-gq="N"]` vs `.question-card[data-q="N"]`), which throws inside `loadSavedState()` / `DOMContentLoaded` and silently prevents `#sticky-jump-nav`, `.vocab-in-text`, `.grammar-in-text`, and quiz options from working.

Before reporting completion, you **MUST** actually execute the page (in Chrome via the browser tool if available, **AND/OR** via a Node `vm` + mock DOM harness that fires `DOMContentLoaded` and invokes the click handlers — **never** syntax-only) and verify ALL of the following:
1. **Zero syntax errors AND zero top-level runtime errors** across every `<script>` block in the final `index.html`.
2. **Template declaration parity check**: diff all top-level `let`/`const`/`var`/`function` declarations in the source template's main `<script>` against the new activity's main `<script>` and confirm **0 accidentally dropped declarations** (especially `completedVocab`, `draggedWordKey`, `activePlacedWordKey`, `activeModalCard`).
3. **Every `DOMContentLoaded` handler EXECUTES to completion with zero thrown errors** (both on a clean `localStorage` and when saved answers exist).
4. **Every `.vocab-in-text` link opens `#active-hint-modal` on click** (verify every `data-key` exists in `vocabData`, all 10 vocab words appear in the reading text, and invoking `showWordHintModal(key)` / clicking actually displays the word, hint, and Google lookup link).
5. **Every `.grammar-in-text` link (when present) opens `#active-hint-modal` on click** (verify every `data-gkey` exists in `grammarExamplesData`, and clicking actually displays the title, gloss, and examples).
6. **Every inline `onclick="..."` handler in the HTML resolves to a defined function** on `window`.
7. **Sticky jump navigation (`#sticky-jump-nav`) exists AND is populated at runtime**: verify `<nav class="sticky-jump-nav" id="sticky-jump-nav" ...></nav>` is present in `<body>`, `.jump-nav` is present in `<header>`, and after `DOMContentLoaded` runs, `setupStickyJumpNav()` actually populates `#sticky-jump-nav` with a **1:1 match** of every numbered section button (`1`–`N`) and adds `.visible` once the stationary `.jump-nav` scrolls out of view.
8. **Quick Comprehension, Deep Comprehension, and Grammar Quiz options MUST ALL BE INVOKED AND VERIFIED to render feedback**:
   - **Quick Comprehension**: cards use `.quick-q-card[data-qq="N"]`, buttons use `data-opt="A|B|C|D"` (matching `renderQuickQuestion`'s selector!), feedback uses `#quick-feedback-N`, and calling `selectQuickOption(1, correctLetter)` sets `quick-feedback-box show is-correct` with non-empty verbatim quote text.
   - **Deep Comprehension**: cards use `.question-card[data-q="N"]`, feedback uses `#feedback-N-A|B|C|D`, and calling `selectOption(1, correctLetter)` sets `feedback-box show correct-text` with non-empty explanation text.
   - **Grammar Quiz (when present)**: cards use `.question-card.grammar-q-card[data-gq="N"]` (matching `applyGrammarFeedback`'s selector `.grammar-q-card[data-gq="${qNum}"]`!), feedback uses `#g-feedback-N-A|B|C|D`, and calling `selectGrammarOption(1, correctLetter)` sets `feedback-box show correct-text` with non-empty explanation text.
9. **Zero leftover template text** (e.g., names, cities, `STORAGE_KEY`, or wrong-language `title` attributes from the source template).

If **any** check fails, fix it, re-run `npm run pd` if HTML structure/links changed, and **re-run the real runtime verification** until every check passes with zero errors.

