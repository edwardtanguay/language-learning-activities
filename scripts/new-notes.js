'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const NOTES_DATA_DIR = path.join(ROOT_DIR, 'data', 'notes');
const CONFIG_PATH = path.join(NOTES_DATA_DIR, '_config.txt');
const DEFAULT_USER = 'edwardit';

function getTodayLocalDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDateString(str) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}

function loadValidUsers() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Config file not found: ${path.relative(ROOT_DIR, CONFIG_PATH)}`);
  }
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8').replace(/^\uFEFF/, '');
  const users = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = /^([^:\s]+)\s*:/.exec(trimmed);
    if (match) {
      users.push(match[1].toLowerCase());
    }
  }
  return users;
}

function printUsage() {
  console.error('Usage: npm run nn [user] [YYYY-MM-DD]');
  console.error('Examples:');
  console.error('  npm run nn');
  console.error('  npm run nn kathrin');
  console.error('  npm run nn 2026-12-31');
  console.error('  npm run nn kathrin 2026-12-31');
}

function parseArgs(argv) {
  const args = argv.slice(2);
  if (args.length === 0) {
    return { user: DEFAULT_USER, date: getTodayLocalDate() };
  }
  if (args.length === 1) {
    const arg = args[0].trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(arg)) {
      return { user: DEFAULT_USER, date: arg };
    }
    return { user: arg.toLowerCase(), date: getTodayLocalDate() };
  }
  if (args.length === 2) {
    return { user: args[0].trim().toLowerCase(), date: args[1].trim() };
  }
  console.error(`Too many arguments: ${args.join(' ')}`);
  printUsage();
  process.exit(1);
}

function main() {
  const { user, date } = parseArgs(process.argv);
  const validUsers = loadValidUsers();

  if (!validUsers.includes(user)) {
    console.error(`Unknown user "${user}". Valid users in data/notes/_config.txt:`);
    console.error(`  ${validUsers.join(', ')}`);
    process.exit(1);
  }

  if (!isValidDateString(date)) {
    console.error(`Invalid date "${date}". Expected a valid calendar date in YYYY-MM-DD format.`);
    process.exit(1);
  }

  fs.mkdirSync(NOTES_DATA_DIR, { recursive: true });

  const fileName = `${user}-${date}.dpod.spc.txt`;
  const filePath = path.join(NOTES_DATA_DIR, fileName);
  const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');

  if (fs.existsSync(filePath)) {
    console.error(`Notes file already exists (not overwritten): ${relPath}`);
    process.exit(1);
  }

  const template = [
    '==CORRECTIONS',
    '',
    '',
    '',
    '',
    '',
    '==VOCABULARY',
    '',
    '',
    '',
    '',
    '',
    '==PRONUNCIATION',
    '',
    '',
    '',
    '',
    '',
    ''
  ].join('\n');

  fs.writeFileSync(filePath, template, 'utf8');
  console.log(`Created ${relPath}`);
}

main();
