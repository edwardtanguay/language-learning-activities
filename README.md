# Language Learning Activities

Worksheets created with AI for self-study, tandem meetups, and online language classes — [use the live activities](https://language-learning-activities.vercel.app) or clone this repository to create your own.

## How It Works
- **`index.html`** renders the activity catalog dynamically from **`data/catalog.js`**.
- **`activity.html?activity=<slug>`** loads the shared engine (`assets/activity.css`, `assets/activity-i18n.js`, `assets/activity.js`) and renders any activity from **`activities/<slug>/data.js`**.
- **`notes/index.html`** loads the shared Notes engine (`assets/notes.css`, `assets/notes.js`) and renders Language Improvement Notes from **`data/notes-catalog.js`** and per-session **`notes/<user>/<date>.js`** files. Online, `vercel.json` rewrites clean URLs (`/notes/<user>`, `/notes/<user>/<date>`) to `notes/index.html` without intercepting `.js` files; offline via `file:///`, links use `notes/index.html?user=<user>` and `notes/index.html?user=<user>&date=<date>`.
- **`npm run pd`** (`scripts/parse-data.js`) imports images/icons from `import-images/`, syncs `import-text/import.dpod.txt`, assigns unique creation dates, updates each `activities/<slug>/data.js`, regenerates `data/catalog.js`, and parses `.dpod.spc.txt` session files into **`notes/<user>/<date>.js`** plus **`data/notes-catalog.js`** (adding a new `.dpod.spc.txt` file produces one new `notes/<user>/<date>.js` file and updates `data/notes-catalog.js`).

## How to Use
1. Use an AI coding tool with your own AI account (e.g., Claude Code, Cursor, GitHub Copilot, or Google Antigravity — I use Google Antigravity with the **"Google AI Pro"** account for 22 euros per month).
2. Clone this repo, open the folder in your AI tool, and run `/generate-activity-prompt` with a CEFR level and target language (plus any extra preferences):
   - **Italian:** `/generate-activity-prompt B1 Italian`
   - **French:** `/generate-activity-prompt A2 French`
   - **With custom details:** `/generate-activity-prompt B1 Italian; the difference between cui, qui, ciò, chi, qua; topic about recent Italian sports news`
3. Review the draft prompt it produces (story route, grammar focus, image ideas, and audio direction), ask for any changes you want, and then tell it to go ahead and create the activity (`activities/<slug>/data.js`, audio MP3, and `npm run pd`).
4. Open `index.html` locally in your browser (works offline via `file:///`) or push your repo to GitHub/Vercel to publish online for free.

## Editing an Activity
To edit reading text, quizzes, vocabulary, or links, edit only **`activities/<slug>/data.js`**. To add images, icons, teacher questions, or related links, drop assets into `import-images/` or `import-text/import.dpod.txt` and run `npm run pd`.

## Creating a New Notes File (`npm run nn`)
Use `npm run nn` to scaffold a new Language Improvement Notes file in `data/notes/<user>-<YYYY-MM-DD>.dpod.spc.txt` with the three category headers (`==CORRECTIONS`, `==VOCABULARY`, `==PRONUNCIATION`) and space between them:

- `npm run nn` — creates today's notes file for the default user (`edwardit`).
- `npm run nn kathrin` — creates today's notes file for `kathrin` (any user listed in `data/notes/_config.txt`, matched case-insensitively).
- `npm run nn 2026-12-31` — creates a notes file for `edwardit` on a specific date.
- `npm run nn kathrin 2026-12-31` — creates a notes file for `kathrin` on a specific date.

Existing files are never overwritten. After filling in your notes, run `npm run pd` to generate `notes/<user>/<date>.js` and update `data/notes-catalog.js`.

## Made by
The project was created by Edward Tanguay. See more projects by [Edward](https://tanguay.info).

## License
Open-source educational material. Feel free to fork, adapt, and build activities for your own language learning journey!
