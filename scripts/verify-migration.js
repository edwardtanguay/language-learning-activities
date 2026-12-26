#!/usr/bin/env node
/* ==========================================================================
   MIGRATION VERIFICATION SCRIPT: scripts/verify-migration.js
   Loads every topics/<slug>/data.js in a Node vm sandbox and compares it
   against its source topics/<slug>/index.html. Exits non-zero on any error.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const TOPICS_DIR = path.join(ROOT, 'topics');

const TABLE_TOPICS = ['diariobiologomarino', 'palermonapoli', 'passatoremoto', 'passeggiataancona', 'scatoladilatta'];

function countMatches(str, re) {
  const m = str.match(re);
  return m ? m.length : 0;
}

function verifyTopic(slug) {
  const dir = path.join(TOPICS_DIR, slug);
  const htmlPath = path.join(dir, 'index.html');
  const dataPath = path.join(dir, 'data.js');
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(dataPath)) {
    return { slug, errors: ['missing data.js'], warnings };
  }

  const code = fs.readFileSync(dataPath, 'utf8');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const ctx = { window: {} };

  try {
    vm.runInNewContext(code, ctx, { filename: dataPath });
  } catch (err) {
    return { slug, errors: ['syntax/runtime error: ' + err.message], warnings };
  }

  const d = ctx.window.ACTIVITY_DATA;
  if (!d || typeof d !== 'object') {
    return { slug, errors: ['window.ACTIVITY_DATA is not an object'], warnings };
  }

  if (d.slug !== slug) errors.push(`slug mismatch: ${d.slug} !== ${slug}`);
  for (const field of ['lang', 'level', 'stamp', 'title', 'subtitle', 'created']) {
    if (!d[field] || !String(d[field]).trim()) errors.push(`empty required field: ${field}`);
  }
  if (d.user == null || !String(d.user).trim()) {
    warnings.push('user is null/empty');
  }

  // Media file existence
  if (d.icon && d.icon.file) {
    if (!fs.existsSync(path.join(dir, d.icon.file))) errors.push(`missing icon file: ${d.icon.file}`);
  }
  if (d.audio) {
    if (!fs.existsSync(path.join(dir, d.audio))) errors.push(`missing audio file: ${d.audio}`);
  }

  // Images count & disk existence
  const srcImgCount = countMatches(html, /class="[^"]*image-thumb-wrap[^"]*"/gi);
  if ((d.images || []).length !== srcImgCount) {
    errors.push(`images count mismatch: data.js=${(d.images || []).length} vs html=${srcImgCount}`);
  }
  for (const im of d.images || []) {
    if (!fs.existsSync(path.join(dir, im.file))) errors.push(`missing image file: ${im.file}`);
    if (!im.width || !im.height) warnings.push(`missing image dims: ${im.file}`);
  }

  // Teacher questions
  const srcTqMatch = html.match(/class="teacher-questions-list"[^>]*>([\s\S]*?)<\/ul>/i);
  const srcTqCount = srcTqMatch ? countMatches(srcTqMatch[1], /<li\b/gi) : 0;
  if ((d.teacherQuestions || []).length !== srcTqCount) {
    errors.push(`teacherQuestions count mismatch: data.js=${(d.teacherQuestions || []).length} vs html=${srcTqCount}`);
  }

  // Reading tables
  if (TABLE_TOPICS.includes(slug) && !/<table/i.test(d.readingHtml || '')) {
    errors.push('expected <table> preserved in readingHtml');
  }

  // Grammar examples coverage
  const hasSourceGrammarExamples = /(?:const|let|var)\s+(?:grammarExamplesData|grammarData|GRAMMAR_EXAMPLES)\s*=\s*\{/.test(html);
  if (hasSourceGrammarExamples) {
    const gkeys = [...(d.readingHtml || '').matchAll(/data-gkey="([^"]+)"/g)].map(m => m[1]);
    for (const gk of [...new Set(gkeys)]) {
      if (!d.grammarExamples || !d.grammarExamples[gk]) {
        errors.push(`missing grammarExample for data-gkey="${gk}"`);
      }
    }
  }

  // Quick quiz
  const srcQqCount = countMatches(html, /<(?:div|article)[^>]*class="[^"]*quick-q-card[^"]*"/gi);
  const qq = d.quickQuiz || [];
  if (qq.length !== srcQqCount) {
    errors.push(`quickQuiz count mismatch: data.js=${qq.length} vs html=${srcQqCount}`);
  }
  for (const q of qq) {
    if (!q.question || !q.question.trim()) errors.push(`quickQuiz #${q.num} empty question`);
    if (!['A', 'B', 'C', 'D'].includes(q.correct)) errors.push(`quickQuiz #${q.num} invalid correct: ${q.correct}`);
    if (!q.quote || !q.quote.trim()) errors.push(`quickQuiz #${q.num} empty quote`);
    for (const l of ['A', 'B', 'C', 'D']) {
      if (!q.options || !q.options[l] || !q.options[l].trim()) errors.push(`quickQuiz #${q.num} empty opt ${l}`);
    }
  }

  // Deep quiz & Grammar quiz counts from HTML
  const srcTotalQCards = countMatches(html, /<(?:div|article)[^>]*class="[^"]*question-card[^"]*"/gi);
  const dq = d.deepQuiz || [];
  const gq = d.grammarQuiz || [];
  if (dq.length + gq.length !== srcTotalQCards) {
    errors.push(`deepQuiz(${dq.length})+grammarQuiz(${gq.length})=${dq.length + gq.length} !== html question-cards=${srcTotalQCards}`);
  }
  for (const [label, list] of [['deepQuiz', dq], ['grammarQuiz', gq]]) {
    for (const q of list) {
      if (!q.question || !q.question.trim()) errors.push(`${label} #${q.num} empty question`);
      if (!['A', 'B', 'C', 'D'].includes(q.correct)) errors.push(`${label} #${q.num} invalid correct: ${q.correct}`);
      for (const l of ['A', 'B', 'C', 'D']) {
        if (!q.options || !q.options[l] || !q.options[l].trim()) errors.push(`${label} #${q.num} empty opt ${l}`);
        if (!q.explanations || !q.explanations[l] || !q.explanations[l].trim()) errors.push(`${label} #${q.num} empty expl ${l}`);
      }
    }
  }

  // Vocab
  const vocab = d.vocab || [];
  if (vocab.length !== 10) errors.push(`vocab count=${vocab.length} (expected 10)`);
  for (const v of vocab) {
    for (const f of ['key', 'word', 'pos', 'def', 'hint', 'sentence']) {
      if (!v[f] || !String(v[f]).trim()) errors.push(`vocab "${v.key || '?'}" empty field: ${f}`);
    }
  }

  // Open questions
  const srcOqMatch = html.match(/class="(?:discussion-questions|open-questions|discussion-list)"[^>]*>([\s\S]*?)<\/(?:ol|ul)>/i);
  const srcOqCount = srcOqMatch ? countMatches(srcOqMatch[1], /<li\b/gi) : 0;
  const oq = d.openQuestions || [];
  if (oq.length !== srcOqCount) {
    errors.push(`openQuestions count mismatch: data.js=${oq.length} vs html=${srcOqCount}`);
  }
  for (const q of oq) {
    if (!q.text || !q.text.trim()) errors.push('empty openQuestion text');
    if (/<a\b|google\.com\/search/i.test(q.text || '')) errors.push(`lingering Google link in openQuestion: ${q.text}`);
  }

  // Related links
  const srcRlMatch = html.match(/class="related-links-list"[^>]*>([\s\S]*?)<\/ul>/i);
  const srcRlCount = srcRlMatch ? countMatches(srcRlMatch[1], /<li\b/gi) : 0;
  if ((d.relatedLinks || []).length !== srcRlCount) {
    errors.push(`relatedLinks count mismatch: data.js=${(d.relatedLinks || []).length} vs html=${srcRlCount}`);
  }

  return { slug, errors, warnings };
}

function main() {
  const dirs = fs.readdirSync(TOPICS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(TOPICS_DIR, d.name, 'index.html')))
    .map(d => d.name)
    .sort();

  let failed = 0;
  let totalErrors = 0;
  let totalWarnings = 0;

  for (const slug of dirs) {
    const res = verifyTopic(slug);
    if (res.errors.length > 0) {
      failed++;
      totalErrors += res.errors.length;
      console.error(`[FAIL] ${slug} (${res.errors.length} error(s)):`);
      for (const e of res.errors) console.error('   - ' + e);
    }
    if (res.warnings.length > 0) {
      totalWarnings += res.warnings.length;
    }
  }

  console.log(`\nVerification summary: ${dirs.length - failed}/${dirs.length} passed, ${failed} failed, ${totalErrors} error(s), ${totalWarnings} warning(s).`);
  if (failed > 0) process.exit(1);
}

main();
