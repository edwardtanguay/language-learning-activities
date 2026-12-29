#!/usr/bin/env node
/* ==========================================================================
   ACTIVITY & NOTES DATA PIPELINE: scripts/parse-data.js (npm run pd)
   - Operates directly on activities/<slug>/data.js via Node vm sandbox
   - Imports images & icons from import-images/ (or legacy imageparse/)
   - Syncs import-text/import.dpod.txt (teacher questions, image questions,
     and deduplicated related links)
   - Enforces unique advancing created dates & user assignments
   - Generates data/catalog.js (window.CATALOG_DATA = [ ... ];)
   - Syncs notes/ pages from data/notes/ (100% preserved)
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const readline = require('readline');

const SITE_ORIGIN = 'https://language-learning-activities.vercel.app';
const ROOT_DIR = path.resolve(__dirname, '..');
const ACTIVITIES_DIR = path.join(ROOT_DIR, 'activities');
const CATALOG_DATA_DIR = path.join(ROOT_DIR, 'data');
const CATALOG_DATA_PATH = path.join(CATALOG_DATA_DIR, 'catalog.js');
const TERMS_DPOD_PATH = path.join(CATALOG_DATA_DIR, 'terms.dpod.txt');
const IMPORT_IMAGES_DIR = path.join(ROOT_DIR, 'import-images');
const LEGACY_IMAGEPARSE_DIR = path.join(ROOT_DIR, 'imageparse');
const IMPORT_TEXT_DIR = path.join(ROOT_DIR, 'import-text');
const IMPORT_DPOD_PATH = path.join(IMPORT_TEXT_DIR, 'import.dpod.txt');
const NOTES_DATA_DIR = path.join(ROOT_DIR, 'data', 'notes');
const NOTES_DIR = path.join(ROOT_DIR, 'notes');
const NOTES_HTML_PATH = path.join(NOTES_DIR, 'index.html');
const SUPPORTED_EXTS = new Set(['.jpg', '.png', '.gif']);

const RELATED_LINK_LINE_REGEX = /^\[([^\]]+)\]\((https?:\/\/\S+)\)\s+-\s+(.+)$/;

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

// ============================================================================
// GENERAL HELPERS
// ============================================================================
function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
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
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function capitalizeFirstWord(title) {
  const trimmed = String(title || '').trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function formatImageTitle(rawName) {
  const spaced = String(rawName || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return capitalizeFirstWord(spaced);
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
        if (buf[offset] !== 0xFF) { offset++; continue; }
        while (offset < buf.length && buf[offset] === 0xFF) offset++;
        if (offset >= buf.length) break;
        const marker = buf[offset++];

        if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) continue;
        if (marker === 0xD9 || marker === 0xDA) break;
        if (offset + 1 >= buf.length) break;
        const segLen = buf.readUInt16BE(offset);
        if (segLen < 2 || offset + segLen > buf.length) break;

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

function writeFileIfChanged(filePath, content) {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) {
    return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function normalizePunctuationSpacesInFragment(htmlFragment) {
  if (!htmlFragment) return htmlFragment;
  return String(htmlFragment)
    .split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/gi)
    .map(part => {
      if (!part || part.startsWith('<')) return part;
      return part
        .replace(/(^|[^\r\n\t \u00a0])[ \t]+(?=[;:!?%»]|&raquo;)/g, '$1&nbsp;')
        .replace(/(«|&laquo;)[ \t]+/g, '$1&nbsp;');
    })
    .join('');
}

function normalizePunctuationSpacesInText(text) {
  if (!text) return text;
  return String(text)
    .replace(/(^|[^\r\n\t \u00a0])[ \t]+(?=[;:!?%»])/g, '$1\u00a0')
    .replace(/«[ \t]+/g, '«\u00a0');
}

// ============================================================================
// DATA.JS READER / WRITER
// ============================================================================
function readActivityData(slug) {
  const dataPath = path.join(ACTIVITIES_DIR, slug, 'data.js');
  if (!fs.existsSync(dataPath)) return null;
  const code = fs.readFileSync(dataPath, 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(code, ctx, { filename: dataPath });
  if (!ctx.window.ACTIVITY_DATA || typeof ctx.window.ACTIVITY_DATA !== 'object') {
    throw new Error(`activities/${slug}/data.js did not assign window.ACTIVITY_DATA`);
  }
  return ctx.window.ACTIVITY_DATA;
}

function writeActivityData(slug, data) {
  const dataPath = path.join(ACTIVITIES_DIR, slug, 'data.js');
  const content = 'window.ACTIVITY_DATA = ' + JSON.stringify(data, null, 2) + ';\n';
  return writeFileIfChanged(dataPath, content);
}

// ============================================================================
// DIRECTORY GUARDS & ACTIVITY LOADING
// ============================================================================
function ensureNoHyphenActivityDirs() {
  if (!fs.existsSync(ACTIVITIES_DIR)) return;
  const bad = fs.readdirSync(ACTIVITIES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.includes('-'))
    .map(d => d.name);
  if (bad.length > 0) {
    console.error(`Error: activity directory names must not contain hyphens: ${bad.join(', ')}`);
    process.exit(1);
  }
}

function ensureImportImagesDir() {
  if (!fs.existsSync(IMPORT_IMAGES_DIR)) {
    fs.mkdirSync(IMPORT_IMAGES_DIR, { recursive: true });
  }
  if (fs.existsSync(LEGACY_IMAGEPARSE_DIR)) {
    const legacyFiles = fs.readdirSync(LEGACY_IMAGEPARSE_DIR, { withFileTypes: true });
    for (const entry of legacyFiles) {
      if (!entry.isFile()) continue;
      const src = path.join(LEGACY_IMAGEPARSE_DIR, entry.name);
      const dest = path.join(IMPORT_IMAGES_DIR, entry.name);
      if (!fs.existsSync(dest)) {
        fs.copyFileSync(src, dest);
        fs.unlinkSync(src);
        console.log(`Moved legacy image from imageparse/ to import-images/: ${entry.name}`);
      }
    }
  }
}

function loadActivities() {
  if (!fs.existsSync(ACTIVITIES_DIR)) return [];
  const dirs = fs.readdirSync(ACTIVITIES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(ACTIVITIES_DIR, d.name, 'data.js')))
    .map(d => d.name)
    .sort();

  const activities = [];
  for (const folderName of dirs) {
    const data = readActivityData(folderName);
    if (!data) continue;
    const folderPath = path.join(ACTIVITIES_DIR, folderName);
    const recordedTitles = {};
    const imageQuestionsByFile = {};
    const recordedImageOrder = [];
    for (const im of data.images || []) {
      const baseFile = path.basename(im.file || '');
      if (!baseFile) continue;
      recordedImageOrder.push(baseFile);
      if (im.title) recordedTitles[baseFile] = im.title;
      if (Array.isArray(im.questions) && im.questions.length > 0) {
        imageQuestionsByFile[baseFile] = im.questions;
      }
    }
    activities.push({
      folderName,
      folderPath,
      normFolder: normalize(folderName),
      data,
      lang: String(data.lang || 'es').toLowerCase(),
      title: data.title || folderName,
      createdDate: data.created || '',
      assignedUser: data.user || null,
      iconFile: data.icon && data.icon.file ? path.basename(data.icon.file) : null,
      recordedTitles,
      imageQuestionsByFile,
      recordedImageOrder
    });
  }

  // Sort newest-first by createdDate, then folderName ascending for stability
  activities.sort((a, b) => {
    if (a.createdDate && b.createdDate && a.createdDate !== b.createdDate) {
      return b.createdDate.localeCompare(a.createdDate);
    }
    if (a.createdDate && !b.createdDate) return -1;
    if (!a.createdDate && b.createdDate) return 1;
    return a.folderName.localeCompare(b.folderName);
  });

  return activities;
}

// ============================================================================
// DATES & USER ASSIGNMENT
// ============================================================================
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

function assignMissingActivityDates(activities) {
  let latestDate = null;
  for (const act of activities) {
    if (act.createdDate && (!latestDate || act.createdDate > latestDate)) {
      latestDate = act.createdDate;
    }
  }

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
    act.data.created = assigned;
    if (!latestDate || assigned > latestDate) latestDate = assigned;
    seenDates.add(assigned);
    if (prevDate) {
      console.log(`Reassigned duplicate creation date ${prevDate} -> ${assigned} for activities/${act.folderName}.`);
    } else {
      console.log(`Assigned creation date ${assigned} to activities/${act.folderName}.`);
    }
  }

  // Re-sort newest-first after assigning missing/duplicate dates so catalog.js stays in descending date order
  activities.sort((a, b) => {
    if (a.createdDate && b.createdDate && a.createdDate !== b.createdDate) {
      return b.createdDate.localeCompare(a.createdDate);
    }
    if (a.createdDate && !b.createdDate) return -1;
    if (!a.createdDate && b.createdDate) return 1;
    return a.folderName.localeCompare(b.folderName);
  });
}

async function assignMissingActivityUsers(activities, userConfigMap, cliUserOpts = { byFolder: new Map(), defaultUser: null }) {
  const usersByTargetLang = new Map();
  const allUsers = [];
  for (const [user, cfg] of userConfigMap.entries()) {
    allUsers.push(user);
    if (!cfg || !cfg.targetLang) continue;
    if (!usersByTargetLang.has(cfg.targetLang)) usersByTargetLang.set(cfg.targetLang, []);
    usersByTargetLang.get(cfg.targetLang).push(user);
  }

  for (const act of activities) {
    const override = cliUserOpts.byFolder.get(act.folderName.toLowerCase());
    if (override) {
      act.assignedUser = override === 'none' ? null : override;
      act.data.user = act.assignedUser;
      console.log(`Assigned user ${override} to activities/${act.folderName} (from --user).`);
    }
  }

  const needsPrompt = [];
  for (const act of activities) {
    if (act.assignedUser) continue;
    if (cliUserOpts.defaultUser) {
      act.assignedUser = cliUserOpts.defaultUser === 'none' ? null : cliUserOpts.defaultUser;
      act.data.user = act.assignedUser;
      console.log(`Assigned user ${cliUserOpts.defaultUser} to activities/${act.folderName} (from --user).`);
      continue;
    }
    const candidates = usersByTargetLang.get(act.lang) || [];
    if (candidates.length === 1) {
      // Only auto-assign when TTY or explicit; otherwise preserve existing null on legacy topics without mutating
      if (process.stdin.isTTY && process.stdout.isTTY) {
        act.assignedUser = candidates[0];
        act.data.user = candidates[0];
        console.log(`Assigned user ${candidates[0]} to activities/${act.folderName}.`);
      }
    } else if (process.stdin.isTTY && process.stdout.isTTY) {
      needsPrompt.push({ act, targetLang: act.lang, candidates });
    }
  }

  if (needsPrompt.length === 0) return;

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (const { act, targetLang, candidates } of needsPrompt) {
      const options = candidates.length > 0 ? candidates : allUsers;
      console.log(`\nActivity "activities/${act.folderName}" ("${act.title}", lang: ${targetLang || 'unknown'}) needs a user:`);
      options.forEach((u, idx) => console.log(`  ${idx + 1}) ${u}`));
      console.log('  0) none');
      console.log('  Enter) skip');

      let resolved = false;
      while (!resolved) {
        const rawAnswer = (await askQuestion(rl, 'Choose user number, username, "none", or Enter to skip: ')).trim().toLowerCase();
        if (!rawAnswer || rawAnswer === 'skip') {
          resolved = true;
        } else if (rawAnswer === '0' || rawAnswer === 'none' || rawAnswer === 'null') {
          act.assignedUser = null;
          act.data.user = null;
          resolved = true;
        } else if (/^\d+$/.test(rawAnswer)) {
          const idx = parseInt(rawAnswer, 10) - 1;
          if (idx >= 0 && idx < options.length) {
            act.assignedUser = options[idx];
            act.data.user = options[idx];
            resolved = true;
          }
        } else if (userConfigMap.has(rawAnswer)) {
          act.assignedUser = rawAnswer;
          act.data.user = rawAnswer;
          resolved = true;
        }
      }
    }
  } finally {
    rl.close();
  }
}

// ============================================================================
// IMAGE MATCHING, IMPORT & SYNC
// ============================================================================
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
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

  const exact = activities.find(a => a.normFolder === normId);
  if (exact) return exact;

  const prefix = activities.find(a => a.normFolder.startsWith(normId) || normId.startsWith(a.normFolder));
  if (prefix) return prefix;

  const scored = activities
    .map(a => ({ act: a, dist: levenshtein(normId, a.normFolder) }))
    .sort((a, b) => a.dist - b.dist);

  if (scored.length > 0 && scored[0].dist <= 2) return scored[0].act;
  return null;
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
      console.warn(`Skipping "${fileName}": unsupported extension "${ext}".`);
      continue;
    }

    const baseName = fileName.slice(0, fileName.length - ext.length);
    const srcPath = path.join(IMPORT_IMAGES_DIR, fileName);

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
      console.log(`Parsed activity icon: ${fileName} -> activities/${matchedIconActivity.folderName}/${destIconName}`);
      continue;
    }

    const matchSep = baseName.match(/^([a-zA-Z0-9]+)[-_\s](.+)$/);
    let identifier = '';
    let imageNameWithoutId = '';
    if (matchSep) {
      identifier = matchSep[1];
      imageNameWithoutId = matchSep[2].normalize('NFC');
    } else {
      const dashIndex = baseName.indexOf('-');
      if (dashIndex <= 0 || dashIndex === baseName.length - 1) {
        console.warn(`Skipping "${fileName}": unrecognized filename format.`);
        continue;
      }
      identifier = baseName.slice(0, dashIndex);
      imageNameWithoutId = baseName.slice(dashIndex + 1).normalize('NFC');
    }

    const matchedActivity = findMatchingActivity(identifier, activities);
    if (!matchedActivity) {
      console.warn(`Skipping "${fileName}": no activity matching "${identifier}".`);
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
    console.log(`Parsed image: ${fileName} -> activities/${matchedActivity.folderName}/images/${newFileName}`);
  }

  if (processedCount === 0) {
    console.log('No new matching images to process in /import-images.');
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

  if (/\b(mapa|mapas|mappa|mappe|map|maps|topomap|carte|cartes|karte|karten|kaart|kaarten|cartina|mappamondo|mapamundi|atlas|karta|kort)\b/i.test(normTitle)) return true;
  if (/(mapa|mappa|topomap|mapwith|cartina|mappamondo|mapamundi|carte|karte|kaart)/i.test(normSlug)) return true;
  if (/(^|[-_])map($|[-_])/i.test(normSlug)) return true;
  return false;
}

function getActivityImageFiles(activity) {
  const imagesDir = path.join(activity.folderPath, 'images');
  if (!fs.existsSync(imagesDir)) return [];

  const imageFiles = fs.readdirSync(imagesDir)
    .filter(f => SUPPORTED_EXTS.has(path.extname(f).toLowerCase()));

  imageFiles.sort((a, b) => {
    const idxA = activity.recordedImageOrder.indexOf(a);
    const idxB = activity.recordedImageOrder.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    const mapA = isMapImage(a, activity) ? 0 : 1;
    const mapB = isMapImage(b, activity) ? 0 : 1;
    if (mapA !== mapB) return mapA - mapB;
    return a.localeCompare(b);
  });

  return imageFiles;
}

function findActivityIconFile(activity) {
  if (activity.iconFile && fs.existsSync(path.join(activity.folderPath, activity.iconFile))) {
    return activity.iconFile;
  }
  for (const ext of SUPPORTED_EXTS) {
    const candidate = `icon-${activity.folderName}${ext}`;
    if (fs.existsSync(path.join(activity.folderPath, candidate))) return candidate;
  }
  return null;
}

// ============================================================================
// IMPORT.DPOD.TXT PARSER (TEACHER QUESTIONS, IMAGE QUESTIONS, RELATED LINKS)
// ============================================================================
function parseAndSyncImportTextDpod(activities) {
  if (!fs.existsSync(IMPORT_TEXT_DIR)) fs.mkdirSync(IMPORT_TEXT_DIR, { recursive: true });

  const rawTopicLines = {};
  if (fs.existsSync(IMPORT_DPOD_PATH)) {
    const content = fs.readFileSync(IMPORT_DPOD_PATH, 'utf8');
    let currentTopic = null;
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      const topicMatch = line.match(/^##\s+([a-zA-Z0-9_\-]+)/);
      if (topicMatch) {
        currentTopic = topicMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!rawTopicLines[currentTopic]) rawTopicLines[currentTopic] = [];
      } else if (currentTopic && line.length > 5) {
        rawTopicLines[currentTopic].push(line);
      }
    }
  }

  const blocks = [];
  for (const activity of activities) {
    const folder = activity.folderName;
    const lines = rawTopicLines[folder] || [];
    blocks.push(lines.length > 0 ? `## ${folder}\n\n${lines.join('\n')}` : `## ${folder}\n`);
  }
  const newDpodContent = blocks.join('\n\n') + '\n';
  if (writeFileIfChanged(IMPORT_DPOD_PATH, newDpodContent)) {
    console.log('Synced import-text/import.dpod.txt with all current activities.');
  }

  return rawTopicLines;
}

function extractRelatedLinks(rawLines) {
  const seenUrls = new Set();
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
        const normUrl = url.toLowerCase();
        if (!seenUrls.has(normUrl)) {
          seenUrls.add(normUrl);
          relatedLinks.push({ title, url, description });
        }
        continue;
      }
    }
    remainingLines.push(rawLine);
  }

  return { relatedLinks, remainingLines };
}

function matchQuestionsToImages(rawQuestions, imageFiles, activity) {
  const teacherQuestions = [];
  const imageQuestions = {};
  for (const file of imageFiles) imageQuestions[file] = [];

  for (const rawLine of rawQuestions || []) {
    const colonIdx = rawLine.indexOf(':');
    if (colonIdx > 0) {
      const prefix = rawLine.slice(0, colonIdx).trim();
      const questionText = rawLine.slice(colonIdx + 1).trim();
      const normPrefix = normalize(prefix);

      let exactMatchFile = null;
      let partialMatchFile = null;
      for (const file of imageFiles) {
        const ext = path.extname(file);
        const base = file.slice(0, file.length - ext.length);
        const actPrefix = `${activity.lang}-${activity.folderName}-`;
        const rawSlug = base.startsWith(actPrefix) ? base.slice(actPrefix.length) : base;
        const title = activity.recordedTitles[file] || formatImageTitle(rawSlug);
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
      if (matchedFile && questionText) {
        imageQuestions[matchedFile].push(questionText);
        continue;
      }
    }
    teacherQuestions.push(rawLine);
  }

  return { teacherQuestions, imageQuestions };
}

// ============================================================================
// TERMS.DPOD.TXT PARSER
// ============================================================================
function parseTermsDpod(activities) {
  const termsBySlug = new Map();
  if (!fs.existsSync(TERMS_DPOD_PATH)) {
    return termsBySlug;
  }

  const validSlugs = new Set(activities.map(a => a.folderName.toLowerCase()));
  const content = fs.readFileSync(TERMS_DPOD_PATH, 'utf8');
  let currentSlug = null;

  for (const rawLine of content.split(/\r?\n/)) {
    if (!rawLine || !rawLine.trim()) continue;

    // Top-level bullet at column 0 selects activity slug
    const topMatch = rawLine.match(/^-\s+(\S.*)$/);
    if (topMatch) {
      currentSlug = topMatch[1].trim().toLowerCase();
      if (!validSlugs.has(currentSlug)) {
        console.warn(`Warning: terms.dpod.txt references unknown activity slug "${currentSlug}".`);
      }
      if (!termsBySlug.has(currentSlug)) {
        termsBySlug.set(currentSlug, []);
      }
      continue;
    }

    // Indented child bullet defines a term entry: - <term>;<definition>[;<url>]
    const childMatch = rawLine.match(/^[ \t]+-\s+(.+)$/);
    if (childMatch && currentSlug) {
      const payload = childMatch[1].trim();
      const firstSemi = payload.indexOf(';');
      if (firstSemi === -1) {
        console.warn(`Warning: skipping malformed term line under "${currentSlug}": ${payload}`);
        continue;
      }

      const term = payload.slice(0, firstSemi).trim();
      const rest = payload.slice(firstSemi + 1);

      let definition = rest.trim();
      let url = '';
      const urlMatch = rest.match(/;\s*(https?:\/\/\S+)\s*$/i);
      if (urlMatch) {
        url = urlMatch[1].trim();
        definition = rest.slice(0, urlMatch.index).trim();
      }

      if (term && definition) {
        termsBySlug.get(currentSlug).push({ term, definition, url });
      }
    }
  }

  return termsBySlug;
}

// ============================================================================
// SYNC SINGLE ACTIVITY DATA.JS
// ============================================================================
function syncActivityData(activity, rawLines, imageFiles, parsedTerms = []) {
  const data = activity.data;
  data.slug = activity.folderName;
  data.created = activity.createdDate || data.created;
  if (activity.assignedUser !== undefined) {
    data.user = activity.assignedUser || null;
  }

  // Sync icon metadata
  const iconFile = findActivityIconFile(activity);
  if (iconFile) {
    const iconPath = path.join(activity.folderPath, iconFile);
    const dims = getImageDimensions(iconPath);
    const hash = getFileShortHash(iconPath);
    data.icon = { file: iconFile, width: dims.width, height: dims.height, hash };
  } else {
    data.icon = null;
  }

  // Parse related links + image questions + teacher questions from import.dpod.txt
  const { relatedLinks: dpodLinks, remainingLines } = extractRelatedLinks(rawLines);
  const { teacherQuestions: dpodTeacherQs, imageQuestions } = matchQuestionsToImages(remainingLines, imageFiles, activity);

  // Sync images preserving existing IDs, titles, and questions when dpod has none
  const existingImgMap = new Map();
  for (const im of data.images || []) {
    existingImgMap.set(path.basename(im.file || ''), im);
  }
  data.images = imageFiles.map(file => {
    const relPath = `images/${file}`;
    const fullPath = path.join(activity.folderPath, relPath);
    const dims = getImageDimensions(fullPath);
    const existing = existingImgMap.get(file);
    const ext = path.extname(file);
    const base = file.slice(0, file.length - ext.length);
    const actPrefix = `${activity.lang}-${activity.folderName}-`;
    const fallbackSlug = base.startsWith(actPrefix) ? base.slice(actPrefix.length) : base;

    const dpodQs = imageQuestions[file] || [];
    const questions = dpodQs.length > 0 ? dpodQs : ((existing && Array.isArray(existing.questions)) ? existing.questions : []);

    return {
      id: (existing && existing.id) || cleanImageSlug(fallbackSlug),
      file: relPath,
      title: activity.recordedTitles[file] || (existing && existing.title) || formatImageTitle(fallbackSlug),
      width: dims.width,
      height: dims.height,
      questions
    };
  });

  // Preserve teacherQuestions if present in dpod or existing data
  if (dpodTeacherQs.length > 0) {
    data.teacherQuestions = dpodTeacherQs;
  } else if (Array.isArray(data.teacherQuestions) && data.teacherQuestions.length === 0) {
    delete data.teacherQuestions;
  }

  // Merge/deduplicate relatedLinks (dpod entries take precedence if present for this topic)
  if (dpodLinks.length > 0) {
    const seen = new Set();
    const deduped = [];
    for (const link of dpodLinks) {
      const key = String(link.url || '').toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        deduped.push(link);
      }
    }
    data.relatedLinks = deduped;
  } else if (Array.isArray(data.relatedLinks) && data.relatedLinks.length > 0) {
    const seen = new Set();
    const deduped = [];
    for (const link of data.relatedLinks) {
      const key = String(link.url || '').toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        deduped.push(link);
      }
    }
    data.relatedLinks = deduped;
  } else {
    delete data.relatedLinks;
  }

  // Sync terms from data/terms.dpod.txt (empty array when not listed)
  data.terms = Array.isArray(parsedTerms) ? parsedTerms : [];

  // Normalize spaced punctuation cleanly (safe for French & already-spaced text)
  if (typeof data.readingHtml === 'string') {
    data.readingHtml = normalizePunctuationSpacesInFragment(data.readingHtml);
  }
  if (typeof data.title === 'string') {
    data.title = normalizePunctuationSpacesInText(data.title);
  }
  if (typeof data.subtitle === 'string') {
    data.subtitle = normalizePunctuationSpacesInText(data.subtitle);
  }

  return writeActivityData(activity.folderName, data);
}

// ============================================================================
// CATALOG MANIFEST GENERATION (data/catalog.js)
// ============================================================================
function writeCatalogData(activities) {
  const sorted = [...activities].sort((a, b) => {
    const da = String((a.data && a.data.created) || a.createdDate || '').trim();
    const db = String((b.data && b.data.created) || b.createdDate || '').trim();
    if (da && db && da !== db) return db.localeCompare(da);
    if (da && !db) return -1;
    if (!da && db) return 1;
    return a.folderName.localeCompare(b.folderName);
  });
  const catalog = sorted.map(act => {
    const d = act.data;
    return {
      slug: act.folderName,
      lang: d.lang || '',
      level: d.level || '',
      stamp: d.stamp || '',
      title: d.title || '',
      subtitle: d.subtitle || '',
      created: d.created || '',
      user: d.user || null,
      icon: d.icon || null,
      searchKeywords: Array.isArray(d.searchKeywords) ? d.searchKeywords : [],
      vocab: Array.isArray(d.vocab)
        ? d.vocab
            .filter(v => v && (v.word || v.def))
            .map(v => ({ word: String(v.word || '').trim(), def: String(v.def || '').trim() }))
        : [],
      terms: Array.isArray(d.terms)
        ? d.terms
            .filter(t => t && (t.term || t.definition))
            .map(t => ({ term: String(t.term || '').trim(), definition: String(t.definition || '').trim() }))
        : [],
      images: Array.isArray(d.images)
        ? d.images
            .map(img => String((img && img.title) || '').trim())
            .filter(Boolean)
        : []
    };
  });

  const content = 'window.CATALOG_DATA = ' + JSON.stringify(catalog, null, 2) + ';\n';
  const changed = writeFileIfChanged(CATALOG_DATA_PATH, content);
  console.log(`${changed ? 'Generated' : 'Unchanged'} data/catalog.js (${catalog.length} activities).`);
}

// ============================================================================
// NOTES SYNCING (PRESERVED 100% UNCHANGED)
// ============================================================================
function parseNotesFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = raw.split('\n');
  const sections = { corrections: [], vocabulary: [], pronunciation: [] };
  let currentSection = null;
  let currentBlock = [];

  const flushBlock = () => {
    if (!currentSection || currentBlock.length === 0) {
      currentBlock = [];
      return;
    }
    sections[currentSection].push({ front: currentBlock[0], back: currentBlock.slice(1).join('\n') });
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
      currentSection = (key === 'corrections' || key === 'vocabulary' || key === 'pronunciation') ? key : null;
      continue;
    }
    if (!currentSection) continue;
    if (!line) flushBlock();
    else currentBlock.push(line);
  }
  flushBlock();

  return { rawText: raw, ...sections };
}

function parseNotesConfig() {
  const configPath = path.join(NOTES_DATA_DIR, '_config.txt');
  const configMap = new Map();
  if (!fs.existsSync(configPath)) return configMap;

  const raw = fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (const rawLine of raw.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([^:]+):\s*([a-z]{2})\s*->\s*([a-z]{2})\s*$/i);
    if (!match) continue;
    configMap.set(match[1].trim().toLowerCase(), {
      nativeLang: match[2].trim().toLowerCase(),
      targetLang: match[3].trim().toLowerCase()
    });
  }
  return configMap;
}

function parseNotesData() {
  if (!fs.existsSync(NOTES_DATA_DIR)) return [];
  const userConfigMap = parseNotesConfig();
  const files = fs.readdirSync(NOTES_DATA_DIR).filter(f => /\.dpod\.spc\.txt$/i.test(f));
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

    if (!usersMap.has(user)) usersMap.set(user, new Map());
    const datesMap = usersMap.get(user);
    if (!datesMap.has(date)) {
      datesMap.set(date, { date, rawText: '', corrections: [], vocabulary: [], pronunciation: [] });
    }
    const dateEntry = datesMap.get(date);
    dateEntry.rawText = dateEntry.rawText ? `${dateEntry.rawText}\n\n${parsed.rawText}` : parsed.rawText;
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

function renderNotesHtmlVariant(masterHtml, seoOpts, scopedData, scopeMeta) {
  const seoRegex = /[ \t]*<!-- BEGIN NOTES_SEO_META -->[\s\S]*?<!-- END NOTES_SEO_META -->/;
  let out = masterHtml.replace(seoRegex, buildNotesSeoMetaBlock(seoOpts));
  out = out.replace(/(<a\s+href=")[^"]*("\s+id="back-link")/, `$1${seoOpts.rootRel}$2`);
  out = out.replace(/(<a\s+href=")[^"]*("\s+id="notes-nav-link")/, `$1${seoOpts.rootRel}notes$2`);
  if (scopedData !== undefined && scopeMeta !== undefined) {
    const markerRegex = /(\/\/\s*BEGIN NOTES_DATA[^\r\n]*\r?\n)([\s\S]*?)(\r?\n[ \t]*\/\/\s*END NOTES_DATA)/;
    const serializedData = JSON.stringify(scopedData, null, 2).replace(/<\/script>/gi, '<\\/script>');
    const serializedScope = JSON.stringify(scopeMeta).replace(/<\/script>/gi, '<\\/script>');
    out = out.replace(
      markerRegex,
      `$1    const NOTES_DATA = ${serializedData};\n    const NOTES_SCOPE = ${serializedScope};$3`
    );
  }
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
  if (parts.length === 0) return `Language improvement notes for ${userObj.user}${langName} on ${dateObj.date}.`;
  return `${parts.join(', ')} — review and practice notes for ${userObj.user}${langName} on ${dateObj.date}.`;
}

function syncNotesPages(activities = []) {
  if (!fs.existsSync(NOTES_HTML_PATH)) return;

  const data = parseNotesData();
  const userActivitiesMap = new Map();
  for (const act of activities) {
    if (!act.assignedUser) continue;
    const u = String(act.assignedUser).trim().toLowerCase();
    if (!u || u === 'none') continue;
    if (!userActivitiesMap.has(u)) userActivitiesMap.set(u, []);
    userActivitiesMap.get(u).push({
      folderName: act.folderName,
      title: act.title,
      createdDate: act.createdDate || '',
      lang: act.lang || ''
    });
  }
  for (const list of userActivitiesMap.values()) {
    list.sort((a, b) => (b.createdDate !== a.createdDate ? b.createdDate.localeCompare(a.createdDate) : a.title.localeCompare(b.title)));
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
  const ogNotesUrl = `${SITE_ORIGIN}/images/og-notes.jpg${ogHash ? `?v=${ogHash}` : ''}`;

  const rootData = data.map(userObj => ({
    user: userObj.user,
    nativeLang: userObj.nativeLang,
    targetLang: userObj.targetLang,
    activities: [],
    dates: []
  }));
  const rootHtml = renderNotesHtmlVariant(originalHtml, {
    title: 'Language Improvement Notes',
    ogTitle: 'Language Improvement Notes',
    description: 'Notes taken during language tandems and classes to capture corrections, vocabulary, and pronunciation mistakes so you can review and learn from them here.',
    canonicalUrl: `${SITE_ORIGIN}/notes`,
    ogImageUrl: ogNotesUrl,
    rootRel: '../'
  }, rootData, { rootRel: '../', level: 'root', user: null, date: null });

  let generatedPages = 1;
  let updatedPages = writeFileIfChanged(NOTES_HTML_PATH, rootHtml) ? 1 : 0;

  const expectedUsers = new Set();

  for (const userObj of data) {
    expectedUsers.add(userObj.user);
    const userDir = path.join(NOTES_DIR, userObj.user);
    fs.mkdirSync(userDir, { recursive: true });
    const langName = userObj.targetLang && NOTES_LANG_NAMES[userObj.targetLang] ? ` (${NOTES_LANG_NAMES[userObj.targetLang]})` : '';
    const sessionCount = userObj.dates.length;

    const userHtml = renderNotesHtmlVariant(originalHtml, {
      title: `${userObj.user} — Language Improvement Notes`,
      ogTitle: `Language improvement notes for ${userObj.user}`,
      description: `Review ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'} of language improvement notes for ${userObj.user}${langName}.`,
      canonicalUrl: `${SITE_ORIGIN}/notes/${encodeURIComponent(userObj.user)}`,
      ogImageUrl: ogNotesUrl,
      rootRel: '../../'
    }, [userObj], { rootRel: '../../', level: 'user', user: userObj.user, date: null });
    if (writeFileIfChanged(path.join(userDir, 'index.html'), userHtml)) updatedPages++;
    generatedPages++;

    const expectedDates = new Set();
    for (const dateObj of userObj.dates) {
      expectedDates.add(dateObj.date);
      const dateDir = path.join(userDir, dateObj.date);
      fs.mkdirSync(dateDir, { recursive: true });
      const dateScopedUser = {
        user: userObj.user,
        nativeLang: userObj.nativeLang,
        targetLang: userObj.targetLang,
        activities: [],
        dates: [dateObj]
      };
      const dateHtml = renderNotesHtmlVariant(originalHtml, {
        title: `${dateObj.date} · ${userObj.user} — Language Improvement Notes`,
        ogTitle: `Language improvement notes for ${userObj.user} on ${dateObj.date}`,
        description: buildDateDescription(userObj, dateObj),
        canonicalUrl: `${SITE_ORIGIN}/notes/${encodeURIComponent(userObj.user)}/${encodeURIComponent(dateObj.date)}`,
        ogImageUrl: ogNotesUrl,
        rootRel: '../../../'
      }, [dateScopedUser], { rootRel: '../../../', level: 'date', user: userObj.user, date: dateObj.date });
      if (writeFileIfChanged(path.join(dateDir, 'index.html'), dateHtml)) updatedPages++;
      generatedPages++;
    }

    for (const entry of fs.readdirSync(userDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !expectedDates.has(entry.name)) {
        fs.rmSync(path.join(userDir, entry.name), { recursive: true, force: true });
      }
    }
  }

  for (const entry of fs.readdirSync(NOTES_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && !expectedUsers.has(entry.name)) {
      fs.rmSync(path.join(NOTES_DIR, entry.name), { recursive: true, force: true });
    }
  }

  const sessionCount = data.reduce((sum, u) => sum + u.dates.length, 0);
  console.log(`Synced notes pages (${generatedPages} HTML files, ${updatedPages} updated) for ${data.length} user(s) and ${sessionCount} session(s).`);
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  ensureNoHyphenActivityDirs();
  ensureImportImagesDir();

  const cliUserOpts = parseUserCliArgs(process.argv.slice(2));
  const userConfigMap = parseNotesConfig();

  const activities = loadActivities();
  assignMissingActivityDates(activities);
  await assignMissingActivityUsers(activities, userConfigMap, cliUserOpts);
  processImportImagesFolder(activities);

  const topicLines = parseAndSyncImportTextDpod(activities);
  const termsBySlug = parseTermsDpod(activities);

  let updatedDataCount = 0;
  for (const activity of activities) {
    const imageFiles = getActivityImageFiles(activity);
    const lines = topicLines[activity.folderName] || [];
    const terms = termsBySlug.get(activity.folderName.toLowerCase()) || [];
    if (syncActivityData(activity, lines, imageFiles, terms)) updatedDataCount++;
  }
  console.log(`Synced ${activities.length} activities (${updatedDataCount} updated).`);

  writeCatalogData(activities);
  syncNotesPages(activities);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
