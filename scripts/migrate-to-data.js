#!/usr/bin/env node
/* ==========================================================================
   ONE-TIME MIGRATION SCRIPT: scripts/migrate-to-data.js
   Extracts every topics/<slug>/index.html into topics/<slug>/data.js
   (window.ACTIVITY_DATA = { ... };) without deleting index.html.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const TOPICS_DIR = path.join(ROOT, 'topics');
const INDEX_HTML_PATH = path.join(ROOT, 'index.html');

function decodeEntities(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&ldquo;/g, '\u201c')
    .replace(/&rdquo;/g, '\u201d')
    .replace(/&lsquo;/g, '\u2018')
    .replace(/&rsquo;/g, '\u2019')
    .replace(/&laquo;/g, '\u00ab')
    .replace(/&raquo;/g, '\u00bb')
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&hellip;/g, '\u2026')
    .replace(/&bull;/g, '\u2022')
    .replace(/&times;/g, '\u00d7')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ''))
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();
}

function extractJsLiteral(src, varNames, openChar, closeChar) {
  const names = Array.isArray(varNames) ? varNames : [varNames];
  for (const varName of names) {
    const re = new RegExp('(?:const|let|var)\\s+' + varName + '\\s*=\\s*\\' + openChar);
    const m = src.match(re);
    if (!m) continue;
    const startIdx = m.index + m[0].length - 1;
    let depth = 0;
    let inStr = null;
    let escaped = false;
    let inLineComment = false;
    let inBlockComment = false;

    for (let i = startIdx; i < src.length; i++) {
      const ch = src[i];
      const next = src[i + 1];

      if (inLineComment) {
        if (ch === '\n') inLineComment = false;
        continue;
      }
      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false;
          i++;
        }
        continue;
      }
      if (inStr) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === inStr) {
          inStr = null;
        }
        continue;
      }
      if (ch === '/' && next === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        inStr = ch;
        continue;
      }
      if (ch === openChar) {
        depth++;
      } else if (ch === closeChar) {
        depth--;
        if (depth === 0) {
          const literal = src.slice(startIdx, i + 1);
          try {
            return { name: varName, value: vm.runInNewContext('(' + literal + ')') };
          } catch (err) {
            return { name: varName, error: err.message, value: null };
          }
        }
      }
    }
  }
  return null;
}

function parseIndexKeywords() {
  const map = {};
  if (!fs.existsSync(INDEX_HTML_PATH)) return map;
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  const articleRe = /<article[^>]*class="[^"]*activity-card[^"]*"([^>]*)>([\s\S]*?)<\/article>/gi;
  let m;
  while ((m = articleRe.exec(html)) !== null) {
    const attrs = m[1];
    const body = m[2];
    const slugM = body.match(/href="topics\/([a-z0-9]+)"/i) || attrs.match(/openCard\(['"]topics\/([a-z0-9]+)['"]/i);
    if (!slugM) continue;
    const slug = slugM[1].toLowerCase();
    const topicM = attrs.match(/data-topic="([^"]*)"/i);
    const keywords = topicM
      ? decodeEntities(topicM[1]).toLowerCase().split(/\s+/).filter(Boolean)
      : [];
    const unique = [...new Set(keywords)];
    map[slug] = unique;
  }
  return map;
}

function findSectionAfterHeading(html, titleRegex) {
  const re = /<h2[^>]*class="section-title"[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[1]);
    if (titleRegex.test(text)) {
      const start = m.index + m[0].length;
      const nextRel = html.slice(start).search(/<h2[^>]*class="section-title"|<footer|<div[^>]*class="bottom-actions-bar"/i);
      return {
        headingHtml: m[0],
        headingText: text,
        body: nextRel === -1 ? html.slice(start) : html.slice(start, start + nextRel)
      };
    }
  }
  return null;
}

function getAllScriptText(html) {
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
  return scripts.map(m => m[1]).join('\n\n');
}

function parseQuickQuiz(html, scriptsText, fallbacks) {
  const expObj = extractJsLiteral(scriptsText, ['quickExplanations', 'quickFacts', 'quickQuizExplanations', 'quickQuizFacts'], '{', '}');
  const explanations = (expObj && expObj.value) || {};

  const sec = findSectionAfterHeading(
    html,
    /Comprensión rápida|Comprensione rapida|Compréhension rapide|Quick Comprehension|Rapid Comprehension|Snel begrip|Schnellverständnis/i
  );
  if (!sec) return [];
  const block = sec.body;

  const openTags = [...block.matchAll(/<(?:div|article)[^>]*class="[^"]*quick-q-card[^"]*"[^>]*>/gi)];
  if (!openTags.length) {
    fallbacks.push('quickQuiz: section heading found but no .quick-q-card elements');
    return [];
  }

  const results = [];
  for (let i = 0; i < openTags.length; i++) {
    const start = openTags[i].index;
    const end = i + 1 < openTags.length ? openTags[i + 1].index : block.length;
    const openTag = openTags[i][0];
    const body = block.slice(start + openTag.length, end);

    const qKeyM = openTag.match(/data-(?:qq|q|question)="([^"]+)"/i) || openTag.match(/id="quick-q-([^"]+)"/i);
    const qKey = qKeyM ? qKeyM[1] : String(i + 1);
    const qNum = Number((qKey.match(/(\d+)/) || [])[1]) || (i + 1);

    const qtMatch = body.match(/class="[^"]*(?:quick-q-text|quick-q-prompt)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|p)>/i) ||
                    body.match(/class="[^"]*q-text[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    let question = qtMatch ? stripTags(qtMatch[1]) : '';
    question = question.replace(/^\d+[.)]?\s*/, '').trim();

    const options = {};
    const optRe = /<(?:button|div)[^>]*class="[^"]*quick-opt(?:-item|-btn)?[^"]*"[^>]*>([\s\S]*?)<\/(?:button|div)>/gi;
    for (const om of body.matchAll(optRe)) {
      const fullTag = om[0];
      const letterM = fullTag.match(/data-opt="([A-D])"/i) ||
                      fullTag.match(/onclick="[^"]*['"]([A-D])['"]\s*\)/i) ||
                      om[1].match(/class="[^"]*quick-opt-letter[^"]*"[^>]*>\s*([A-D])/i);
      if (!letterM) continue;
      const letter = letterM[1];
      const inner = om[1];
      const textM = inner.match(/class="[^"]*quick-opt-text[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
      options[letter] = textM ? stripTags(textM[1]) : stripTags(inner).replace(/^[A-D][.)]\s*/, '');
    }

    const corrM = openTag.match(/data-correct="([A-D])"/i) || body.match(/data-correct="([A-D])"/i);
    const exp = explanations[qKey] || explanations[String(qNum)] || explanations['q' + qNum] || explanations['qq' + qNum] || {};
    const correct = corrM ? corrM[1] : (exp.correct || '');
    const quote = typeof exp === 'string'
      ? decodeEntities(exp)
      : decodeEntities(exp.fact || exp.quote || exp.explanation || '');

    results.push({ num: qNum, question, options, correct, quote });
  }
  return results;
}

function parseMcQuiz(html, headingRegex, attrPrefix, expVarNames, scriptsText) {
  const expObj = extractJsLiteral(scriptsText, expVarNames, '{', '}');
  const explanations = (expObj && expObj.value) || {};

  const sec = findSectionAfterHeading(html, headingRegex);
  if (!sec) return { items: [], headingHtml: '' };
  const block = sec.body;

  const openTags = [...block.matchAll(/<(?:div|article)[^>]*class="[^"]*question-card[^"]*"[^>]*>/gi)];
  const results = [];
  for (let i = 0; i < openTags.length; i++) {
    const start = openTags[i].index;
    const end = i + 1 < openTags.length ? openTags[i + 1].index : block.length;
    const openTag = openTags[i][0];
    const body = block.slice(start + openTag.length, end);

    const qKeyM = openTag.match(new RegExp('data-' + attrPrefix + '="([^"]+)"', 'i')) || openTag.match(/data-[a-z]+="([^"]+)"/i);
    const qKey = qKeyM ? qKeyM[1] : String(i + 1);
    const qNum = Number((qKey.match(/(\d+)/) || [])[1]) || (i + 1);

    const qtMatch = body.match(/class="[^"]*(?:question-text|question-prompt|q-prompt)[^"]*"[^>]*>([\s\S]*?)<\/div>/i) ||
                    body.match(/class="[^"]*q-text[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    let question = qtMatch ? stripTags(qtMatch[1]) : '';
    question = question.replace(/^\d+[.)]?\s*/, '').trim();

    const options = {};
    for (const om of body.matchAll(/<(?:div|button)[^>]*class="[^"]*option-item[^"]*"[^>]*>([\s\S]*?)<\/(?:div|button)>/gi)) {
      const fullTag = om[0];
      const letterM = om[1].match(/class="[^"]*opt-letter[^"]*"[^>]*>\s*([A-D])/i) ||
                      fullTag.match(/data-opt="([A-D])"/i) ||
                      fullTag.match(/onclick="[^"]*['"]([A-D])['"]\s*\)/i);
      if (!letterM) continue;
      const letter = letterM[1];
      const inner = om[1];
      const textM = inner.match(/class="[^"]*opt-text[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
      options[letter] = textM ? stripTags(textM[1]) : stripTags(inner).replace(/^[A-D][.)]\s*/, '');
    }

    const exp = explanations[qKey] || explanations[String(qNum)] || explanations['q' + qNum] || explanations['g' + qNum] || explanations['gq' + qNum] || {};
    let correct = exp.correct || (openTag.match(/data-correct="([A-D])"/i) || body.match(/data-correct="([A-D])"/i) || [])[1] || '';
    const explMap = {};
    for (const letter of ['A', 'B', 'C', 'D']) {
      if (exp.options && exp.options[letter] != null) explMap[letter] = decodeEntities(String(exp.options[letter]));
      else if (exp[letter] != null) explMap[letter] = decodeEntities(String(exp[letter]));
      else explMap[letter] = '';
    }
    if (!correct) {
      const hit = ['A', 'B', 'C', 'D'].find(l =>
        /^(esatto|corretto|giusto|perfetto|bravo|ottimo|ben colto|proprio così|correcto|exacto|correct|exact|exactement|precies|juist|klopt|richtig)(?::|\s|$)/i.test(explMap[l] || '')
      );
      if (hit) correct = hit;
    }

    results.push({ num: qNum, question, options, correct, explanations: explMap });
  }
  return { items: results, headingHtml: sec.headingHtml };
}

function parseImages(html) {
  const secM = html.match(/id="images-section"[^>]*>([\s\S]*?)<\/section>/i);
  if (!secM) return [];
  const block = secM[1];
  const result = [];
  const wrapRe = /<div[^>]*class="[^"]*image-thumb-wrap[^"]*"([^>]*)>([\s\S]*?)<div[^>]*class="[^"]*image-thumb-title"/gi;
  for (const m of block.matchAll(wrapRe)) {
    const attrs = m[1];
    const inner = m[2];
    const id = decodeEntities((attrs.match(/data-image-id="([^"]*)"/i) || [])[1] || '');
    const title = decodeEntities((attrs.match(/data-image-title="([^"]*)"/i) || [])[1] || '');
    const imgM = inner.match(/<img[^>]*>/i);
    const imgTag = imgM ? imgM[0] : '';
    const file = decodeEntities((imgTag.match(/src="([^"]+)"/i) || [])[1] || '');
    const width = Number((imgTag.match(/width="(\d+)"/i) || [])[1]) || 0;
    const height = Number((imgTag.match(/height="(\d+)"/i) || [])[1]) || 0;
    let questions = [];
    const ocM = attrs.match(/onclick="([^"]*)"/i);
    if (ocM) {
      const oc = decodeEntities(ocM[1]);
      const qJsonM = oc.match(/,\s*'(\[[\s\S]*?\])'\s*\)\s*$/);
      if (qJsonM) {
        try { questions = JSON.parse(qJsonM[1].replace(/\\'/g, "'")); } catch (e) {}
      }
    }
    if (file) result.push({ id, file, title, width, height, questions });
  }
  return result;
}

function parseVocab(scriptsText) {
  const vRes = extractJsLiteral(scriptsText, ['vocabData', 'VOCAB_DATA'], '{', '}');
  const vocabObj = (vRes && vRes.value) || {};
  const oRes = extractJsLiteral(scriptsText, ['vocabOrder', 'VOCAB_ORDER'], '[', ']');
  const vocabOrder = (oRes && oRes.value) || Object.keys(vocabObj);

  return vocabOrder.filter(k => vocabObj[k]).map(key => {
    const item = vocabObj[key];
    return {
      key,
      word: decodeEntities(item.word || item.term || ''),
      pos: decodeEntities(item.pos || ''),
      def: decodeEntities(item.def || item.definition || ''),
      hint: decodeEntities(item.hint || ''),
      sentence: decodeEntities(item.sentence || item.example || '')
    };
  });
}

function parseTeacherQuestions(html) {
  const m = html.match(/class="teacher-questions-list"[^>]*>([\s\S]*?)<\/ul>/i);
  if (!m) return [];
  return [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(li => stripTags(li[1])).filter(Boolean);
}

function parseOpenQuestions(html) {
  const m = html.match(/class="(?:discussion-questions|open-questions|discussion-list)"[^>]*>([\s\S]*?)<\/(?:ol|ul)>/i);
  if (!m) return [];
  return [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(li => {
    const cleaned = li[1]
      .replace(/<a[^>]*class="[^"]*discussion-hint-btn[^"]*"[^>]*>[\s\S]*?<\/a>/gi, '')
      .replace(/<a[^>]*href="https?:\/\/www\.google\.com\/search[^"]*"[^>]*>[\s\S]*?<\/a>/gi, '')
      .replace(/<span[^>]*class="question-hint-wrap"[^>]*>([\s\S]*?)<\/span>/gi, '$1');
    return { text: stripTags(cleaned) };
  }).filter(q => q.text);
}

function parseRelatedLinks(html) {
  const m = html.match(/class="related-links-list"[^>]*>([\s\S]*?)<\/ul>/i);
  if (!m) return [];
  return [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(li => {
    const aM = li[1].match(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aM) return null;
    const url = decodeEntities(aM[1]);
    const title = stripTags(aM[2]);
    const rest = stripTags(li[1].replace(aM[0], '')).replace(/^[—–\-:\s]+/, '').trim();
    return rest ? { title, url, description: rest } : { title, url };
  }).filter(Boolean);
}

function parseReadingHtml(html) {
  const m = html.match(/<article[^>]*class="reading-content"[^>]*>([\s\S]*?)<\/article>/i);
  if (!m) return '';
  let content = m[1].trim();
  // Preserve any trailing reference guide/table placed right after </article> before the next section heading
  const afterStart = m.index + m[0].length;
  const nextSecRel = html.slice(afterStart).search(/<h2[^>]*class="section-title"/i);
  const trailing = nextSecRel === -1 ? '' : html.slice(afterStart, afterStart + nextSecRel).trim();
  if (/<table\b/i.test(trailing)) {
    const cleaned = trailing.replace(/<\/section>\s*$/i, '').replace(/<\/div>\s*$/i, '').trim();
    if (cleaned) content += '\n' + cleaned;
  }
  return content;
}

function extractGrammarSectionTitle(headingHtml) {
  if (!headingHtml) return null;
  const aM = headingHtml.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
  if (!aM) return null;
  const cleaned = stripTags(aM[1].replace(/<span[^>]*class="section-num"[^>]*>[\s\S]*?<\/span>/i, ''));
  const defaults = new Set(['Gramática', 'Grammatica', 'Grammaire', 'Grammar', 'Grammatik']);
  return (cleaned && !defaults.has(cleaned)) ? cleaned : null;
}

function migrateTopic(slug, indexKeywordsMap) {
  const topicDir = path.join(TOPICS_DIR, slug);
  const htmlPath = path.join(topicDir, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptsText = getAllScriptText(html);
  const fallbacks = [];

  const lang = (html.match(/<html[^>]+lang="([^"]+)"/i) || [])[1] || 'en';
  const stamp = stripTags((html.match(/class="stamp-badge"[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '');
  const levelMatch = stamp.match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
  const level = levelMatch ? levelMatch[1].toUpperCase() : '';
  const title = stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const subtitle = stripTags((html.match(/class="handout-subtitle"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
  const created = (html.match(/<meta\s+name="activity-created"\s+content="([^"]+)"/i) || [])[1] || '';
  const storageKey = (scriptsText.match(/(?:const|let|var)\s+STORAGE_KEY\s*=\s*['"]([^'"]+)['"]/) || [])[1] || ('activity_' + slug);

  let user = null;
  const userBlock = (html.match(/class="activity-created-for"[^>]*>([\s\S]*?)<\/div>/i) || [])[1];
  if (userBlock) {
    const um = userBlock.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
    if (um) user = stripTags(um[1]);
  }

  let icon = null;
  const iconM = html.match(/<img[^>]*class="[^"]*topic-header-icon[^"]*"[^>]*>/i);
  if (iconM) {
    const tag = iconM[0];
    const file = decodeEntities((tag.match(/src="([^"]+)"/i) || [])[1] || '');
    const width = Number((tag.match(/width="(\d+)"/i) || [])[1]) || 0;
    const height = Number((tag.match(/height="(\d+)"/i) || [])[1]) || 0;
    const favM = html.match(/<link[^>]*rel="icon"[^>]*\?v=([^"&]+)/i);
    const hash = favM ? favM[1] : '';
    if (file) icon = { file, width, height, hash };
  }

  const audio = decodeEntities((html.match(/<audio[^>]+src="([^"]+)"/i) || [])[1] || '') || null;

  const images = parseImages(html);
  const teacherQuestions = parseTeacherQuestions(html);
  const readingHtml = parseReadingHtml(html);

  const gExRes = extractJsLiteral(scriptsText, ['grammarExamplesData', 'grammarData', 'GRAMMAR_EXAMPLES'], '{', '}');
  const grammarExamples = (gExRes && gExRes.value && Object.keys(gExRes.value).length > 0) ? gExRes.value : undefined;

  const quickQuiz = parseQuickQuiz(html, scriptsText, fallbacks);
  const deepRes = parseMcQuiz(
    html,
    /Comprensión profunda|Comprensione approfondita|Compréhension approfondie|Deep Comprehension|Diepgaand begrip/i,
    'q',
    ['explanations', 'quizExplanations', 'deepExplanations', 'mcExplanations'],
    scriptsText
  );
  const grammarRes = parseMcQuiz(
    html,
    /Gramática|Grammatica|Grammaire|Grammar|Grammatik|Phrases/i,
    'gq',
    ['grammarExplanations', 'grammarQuizExplanations'],
    scriptsText
  );

  const grammarSectionTitle = extractGrammarSectionTitle(grammarRes.headingHtml);
  const vocab = parseVocab(scriptsText);
  const openQuestions = parseOpenQuestions(html);
  const relatedLinks = parseRelatedLinks(html);
  const searchKeywords = indexKeywordsMap[slug] || [];

  const data = {
    slug,
    lang,
    level,
    stamp,
    title,
    subtitle,
    created,
    user,
    ...(storageKey !== 'activity_' + slug ? { storageKey } : {}),
    icon,
    audio,
    searchKeywords,
    images,
    ...(teacherQuestions.length ? { teacherQuestions } : {}),
    readingHtml,
    ...(grammarExamples ? { grammarExamples } : {}),
    ...(grammarSectionTitle ? { grammarSectionTitle } : {}),
    quickQuiz,
    deepQuiz: deepRes.items,
    ...(grammarRes.items.length ? { grammarQuiz: grammarRes.items } : {}),
    vocab,
    openQuestions,
    ...(relatedLinks.length ? { relatedLinks } : {})
  };

  const outPath = path.join(topicDir, 'data.js');
  fs.writeFileSync(outPath, 'window.ACTIVITY_DATA = ' + JSON.stringify(data, null, 2) + ';\n', 'utf8');

  if (fallbacks.length) {
    console.warn(`[FALLBACK] ${slug}: ${fallbacks.join('; ')}`);
  }
  return { slug, lang, level, hasTable: /<table/i.test(readingHtml), tq: teacherQuestions.length, qq: quickQuiz.length, dq: deepRes.items.length, gq: grammarRes.items.length, vocab: vocab.length, oq: openQuestions.length, rl: relatedLinks.length, imgs: images.length };
}

function main() {
  const indexKeywordsMap = parseIndexKeywords();
  const dirs = fs.readdirSync(TOPICS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(TOPICS_DIR, d.name, 'index.html')))
    .map(d => d.name)
    .sort();

  console.log(`Migrating ${dirs.length} topics...`);
  const summary = dirs.map(slug => migrateTopic(slug, indexKeywordsMap));
  const withKeywords = dirs.filter(s => (indexKeywordsMap[s] || []).length > 0).length;
  console.log(`Done! Migrated ${summary.length} topics (${withKeywords} with catalog searchKeywords).`);
  console.log(`  with tables: ${summary.filter(s => s.hasTable).length}`);
  console.log(`  with teacherQuestions: ${summary.filter(s => s.tq > 0).length}`);
  console.log(`  with grammarQuiz: ${summary.filter(s => s.gq > 0).length}`);
  console.log(`  with relatedLinks: ${summary.filter(s => s.rl > 0).length}`);
}

main();
