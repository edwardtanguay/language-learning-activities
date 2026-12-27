const fs = require('fs');
const path = require('path');
const vm = require('vm');

const targets = [];

for (const dir of ['assets', 'scripts']) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith('.js')) targets.push(path.join(dir, f));
  }
}

if (fs.existsSync('data/catalog.js')) targets.push('data/catalog.js');

if (fs.existsSync('activities')) {
  for (const slug of fs.readdirSync('activities').sort()) {
    const dp = path.join('activities', slug, 'data.js');
    if (fs.existsSync(dp)) targets.push(dp);
  }
}

let errors = 0;
for (const file of targets) {
  try {
    new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
  } catch (err) {
    console.error(`[FAIL] ${file}: ${err.message}`);
    errors++;
  }
}

for (const htmlFile of ['index.html', 'activity.html']) {
  if (!fs.existsSync(htmlFile)) continue;
  const html = fs.readFileSync(htmlFile, 'utf8');
  const matches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  matches.forEach((m, idx) => {
    const src = m[1].trim();
    if (!src) return;
    try {
      new vm.Script(src, { filename: `${htmlFile}#script-${idx + 1}` });
    } catch (err) {
      console.error(`[FAIL] ${htmlFile}#script-${idx + 1}: ${err.message}`);
      errors++;
    }
  });
}

console.log(`Checked ${targets.length} JS files + index.html/activity.html inline scripts: ${errors} error(s).`);
if (errors > 0) process.exit(1);
