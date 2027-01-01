/* ==========================================================================
   SHARED ACTIVITY ENGINE — assets/activity.js
   Classic browser script (compatible with both HTTPS and file:/// URLs).
   Renders any activity from window.ACTIVITY_DATA + window.ACTIVITY_I18N.
   Exposes: window.initActivityPage(data), window.renderActivityError(reason)
   ========================================================================== */

(function () {
  'use strict';

  var SITE_ORIGIN = 'https://language-learning-activities.vercel.app';
  var THEME_KEY = 'site_theme';
  var MOBILE_BP = 680;
  var currentActivityUser = '';

  var LANG_NAMES = {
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

  // =========================================================================
  // 1. CENTRALIZED EXTERNAL LINK BUILDERS (SINGLE SOURCE OF TRUTH)
  // =========================================================================
  function getUserNativeLangCode(activityUser) {
    var user = String(activityUser || currentActivityUser || '').trim().toLowerCase();
    if (!user || user === 'none') return '';
    try {
      var cfgMap = window.NOTES_USER_CONFIG;
      if (cfgMap && Object.prototype.hasOwnProperty.call(cfgMap, user) && cfgMap[user] && cfgMap[user].nativeLang) {
        var cfgCode = String(cfgMap[user].nativeLang).trim().toLowerCase();
        if (/^[a-z]{2,3}$/.test(cfgCode)) return cfgCode;
      }
      var catalog = window.NOTES_CATALOG;
      if (Array.isArray(catalog)) {
        for (var i = 0; i < catalog.length; i++) {
          var entry = catalog[i];
          if (entry && String(entry.user || '').trim().toLowerCase() === user && entry.nativeLang) {
            var catCode = String(entry.nativeLang).trim().toLowerCase();
            if (/^[a-z]{2,3}$/.test(catCode)) return catCode;
          }
        }
      }
    } catch (e) {}
    return '';
  }

  function getNativeLangCode(activityUser) {
    var userCode = getUserNativeLangCode(activityUser);
    if (userCode) return userCode;
    try {
      var code = (localStorage.getItem('site_native_lang') || '').trim().toLowerCase();
      if (!code && typeof navigator !== 'undefined') {
        code = (navigator.language || (Array.isArray(navigator.languages) && navigator.languages[0]) || '').trim().toLowerCase().split('-')[0];
      }
      if (/^[a-z]{2,3}$/.test(code)) return code;
    } catch (e) {}
    return 'en';
  }

  function getLangDisplayName(code) {
    var norm = String(code || '').trim().toLowerCase();
    if (!norm) return '';
    if (Object.prototype.hasOwnProperty.call(LANG_NAMES, norm)) return LANG_NAMES[norm];
    try {
      var i18nMap = window.ACTIVITY_I18N || {};
      if (i18nMap[norm] && i18nMap[norm].name) return i18nMap[norm].name;
    } catch (e) {}
    return '';
  }

  function buildVocabLookupUrl(word, langName, activityUser) {
    var targetLang = langName || 'English';
    var code = getNativeLangCode(activityUser);
    var sourceLang = getLangDisplayName(code) || 'English';

    var query = (sourceLang && sourceLang !== targetLang)
      ? 'give me 3 example sentences with "' + word + '", for each example, once in ' + targetLang + ' and once in ' + sourceLang
      : 'give me 3 example sentences with "' + word + '" in ' + targetLang;
    return 'https://www.google.com/search?q=' + encodeURIComponent(query);
  }

  function buildVocabTranslateUrl(word, targetLangCode, activityUser) {
    var sl = (targetLangCode || 'auto').trim().toLowerCase();
    var tl = getNativeLangCode(activityUser);
    return 'https://translate.google.com/?sl=' + encodeURIComponent(sl) +
      '&tl=' + encodeURIComponent(tl) +
      '&text=' + encodeURIComponent(word || '') +
      '&op=translate';
  }

  function buildOpenQuestionLookupUrl(questionText, langName) {
    var targetLang = langName || 'English';
    var query = 'answer this question in three sentences in ' + targetLang + ', assume you are from Germany: "' + questionText + '"';
    return 'https://www.google.com/search?q=' + encodeURIComponent(query);
  }

  // Expose helpers for debugging/testing if needed
  window.buildVocabLookupUrl = buildVocabLookupUrl;
  window.buildVocabTranslateUrl = buildVocabTranslateUrl;
  window.buildOpenQuestionLookupUrl = buildOpenQuestionLookupUrl;

  // =========================================================================
  // 2. SMALL UTILITIES
  // =========================================================================
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveMediaPath(slug, relPath) {
    if (!relPath) return '';
    if (/^(https?:)?\/\//i.test(relPath) || /^data:/i.test(relPath)) return relPath;
    var clean = String(relPath).replace(/^\/+/, '');
    return 'activities/' + slug + '/' + clean;
  }

  function formatWrongDef(def) {
    var text = String(def || '').trim().replace(/[.!?;:,]+$/, '');
    if (!text) return '';
    return text.charAt(0).toLowerCase() + text.slice(1);
  }

  function abbreviatePos(pos) {
    var p = String(pos || '').trim().toLowerCase();
    if (!p) return '';
    if (/(^|[\s,(/])(adv|adverb|adverbio|avverbio|adverbe|bijwoord)/.test(p)) return 'adv.';
    if (/(^|[\s,(/])(adj|adjetivo|aggettivo|adjectif|bijvoeglijk)/.test(p)) return 'adj.';
    if (/(^|[\s,(/])(v\.|verb|verbo|verbe|werkwoord)/.test(p)) return 'v.';
    if (/(^|[\s,(/])(n\.|noun|sustantivo|sostantivo|nom|zelfstandig|m\.|f\.)/.test(p)) return 'n.';
    return '';
  }

  function hasActiveSelection() {
    try {
      var sel = window.getSelection();
      return !!(sel && !sel.isCollapsed && sel.toString().trim().length > 0);
    } catch (e) {
      return false;
    }
  }

  function clearSelection() {
    try {
      var sel = window.getSelection();
      if (sel && sel.removeAllRanges) sel.removeAllRanges();
    } catch (e) {}
  }

  function formatTime(secs) {
    if (!isFinite(secs) || secs < 0) return '0:00';
    var s = Math.floor(secs);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function isTextEntryFocused() {
    var el = document.activeElement;
    if (!el) return false;
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  function isAnyModalOpen() {
    var lb = document.getElementById('image-lightbox');
    if (lb && lb.classList.contains('active')) return true;
    if (document.getElementById('active-hint-modal')) return true;
    var vo = document.getElementById('vocab-overlay');
    if (vo && vo.classList.contains('active')) return true;
    if (document.querySelector('.vocab-modal-card, .vocab-modal-overlay')) return true;
    return false;
  }

  function shuffleVocabTargets(items) {
    var list = (items || []).slice();
    if (list.length <= 1) return list;
    for (var attempt = 0; attempt < 30; attempt++) {
      list = items.slice();
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
      var hasFixedPoint = false;
      for (var k = 0; k < list.length; k++) {
        if (list[k].key === items[k].key) {
          hasFixedPoint = true;
          break;
        }
      }
      if (!hasFixedPoint) return list;
    }
    var shift = 1 + Math.floor(Math.random() * (items.length - 1));
    return items.slice(shift).concat(items.slice(0, shift));
  }

  // SVG icons used across UI
  var SVG = {
    backArrow: '<svg class="back-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>',
    moon: '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
    sun: '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"></circle><line x1="12" y1="2.5" x2="12" y2="5"></line><line x1="12" y1="19" x2="12" y2="21.5"></line><line x1="4.93" y1="4.93" x2="6.7" y2="6.7"></line><line x1="17.3" y1="17.3" x2="19.07" y2="19.07"></line><line x1="2.5" y1="12" x2="5" y2="12"></line><line x1="19" y1="12" x2="21.5" y2="12"></line><line x1="4.93" y1="19.07" x2="6.7" y2="17.3"></line><line x1="17.3" y1="6.7" x2="19.07" y2="4.93"></line></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    cross: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    bulb: '<svg viewBox="0 0 24 24" width="16" height="16" fill="#fef3c7" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"></path></svg>',
    lookup: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="20" y2="18"></line></svg>',
    translate: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8l6 6"></path><path d="M4 14l6-6 2-3"></path><path d="M2 5h12"></path><path d="M7 2h1"></path><path d="M22 22l-5-10-5 10"></path><path d="M14 18h6"></path></svg>',
    zoom: '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"></circle><line x1="13" y1="13" x2="18" y2="18"></line><line x1="8.5" y1="6" x2="8.5" y2="11"></line><line x1="6" y1="8.5" x2="11" y2="8.5"></line></svg>',
    bookmark: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"></path></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><polygon points="5,2 14,8 5,14"></polygon></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.8" height="12" rx="1"></rect><rect x="9.2" y="2" width="3.8" height="12" rx="1"></rect></svg>',
    rewind: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7.5 3.5 3 8 7.5 12.5"></polyline><polyline points="13 3.5 8.5 8 13 12.5"></polyline></svg>',
    forward: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 3.5 7.5 8 3 12.5"></polyline><polyline points="8.5 3.5 13 8 8.5 12.5"></polyline></svg>',
    reset: '<svg class="reset-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>'
  };

  // =========================================================================
  // 3. FALLBACK ERROR RENDERER
  // =========================================================================
  window.renderActivityError = function (reason, langCode) {
    var i18n = (window.ACTIVITY_I18N && window.ACTIVITY_I18N[langCode]) || (window.ACTIVITY_I18N && window.ACTIVITY_I18N.en);
    var ui = (i18n && i18n.ui) || {};
    var sheet = document.getElementById('handout-sheet');
    if (!sheet) return;
    var title = ui.errorTitle || 'Could not load activity';
    var msg = reason === 'missing'
      ? (ui.errorMissing || 'No activity was specified. Return to the index to choose one.')
      : (ui.errorLoadFailed || 'The data for this activity could not be found.');
    var backText = ui.errorBackLink || 'Return to activity index';

    sheet.innerHTML =
      '<div class="activity-load-error">' +
        '<h2>' + escapeHtml(title) + '</h2>' +
        '<p>' + escapeHtml(msg) + '</p>' +
        '<a href="index.html">' + escapeHtml(backText) + '</a>' +
      '</div>';
    document.title = title;
  };

  // =========================================================================
  // 4. MOBILE PAGE WHOOSH TRANSITIONS
  // =========================================================================
  function runIncomingWhoosh() {
    if (window.innerWidth > MOBILE_BP) return;
    try {
      var dir = sessionStorage.getItem('nav-direction');
      var snapHtml = sessionStorage.getItem('nav-outgoing-html');
      if (dir !== 'forward' || !snapHtml) return;
      sessionStorage.removeItem('nav-direction');
      sessionStorage.removeItem('nav-outgoing-html');

      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;';
      var shadow = host.attachShadow({ mode: 'open' });
      var theme = document.documentElement.getAttribute('data-theme') || '';
      if (theme) host.setAttribute('data-theme', theme);
      shadow.innerHTML = '<div style="width:100%;height:100%;background:var(--paper-bg,#ebe5d9);">' + snapHtml + '</div>';
      document.body.appendChild(host);

      var sheet = document.getElementById('handout-sheet');
      if (sheet) {
        sheet.style.transform = 'translateX(105vw)';
        sheet.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
      }
      host.style.transform = 'translateX(0)';
      host.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (sheet) sheet.style.transform = 'translateX(0)';
          host.style.transform = 'translateX(-105vw)';
        });
      });

      setTimeout(function () {
        if (sheet) {
          sheet.style.transform = '';
          sheet.style.transition = '';
        }
        host.remove();
      }, 260);
    } catch (e) {}
  }

  function handleBackNavigation(event, href) {
    if (event) event.preventDefault();
    var target = href || 'index.html';
    if (window.innerWidth <= MOBILE_BP) {
      try {
        sessionStorage.setItem('nav-direction', 'backward');
        var sheet = document.getElementById('handout-sheet');
        if (sheet) {
          sheet.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
          sheet.style.transform = 'translateX(105vw)';
        }
        setTimeout(function () {
          window.location.href = target;
        }, 180);
        return;
      } catch (e) {}
    }
    window.location.href = target;
  }

  // =========================================================================
  // 5. MAIN BOOTSTRAP — window.initActivityPage(data)
  // =========================================================================
  window.initActivityPage = function (data) {
    if (!data || !data.slug || !window.ACTIVITY_I18N) {
      window.renderActivityError('failed');
      return;
    }

    var slug = String(data.slug).toLowerCase();
    var lang = String(data.lang || 'en').toLowerCase();
    currentActivityUser = String(data.user || '').trim().toLowerCase();
    var i18n = window.ACTIVITY_I18N[lang] || window.ACTIVITY_I18N.en;
    var secI18n = i18n.sections;
    var ui = i18n.ui;
    var STORAGE_KEY = data.storageKey || ('activity_' + slug);

    // --- Document metadata ---
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('data-lang', lang);
    document.title = (data.title || slug) + ' — ' + i18n.nativeName + ' ' + (data.level || '');

    if (data.icon && data.icon.file) {
      var iconHref = resolveMediaPath(slug, data.icon.file) + (data.icon.hash ? '?v=' + encodeURIComponent(data.icon.hash) : '');
      var iconLink = document.querySelector('link[rel="icon"]');
      if (iconLink) iconLink.setAttribute('href', iconHref);
    }

    // --- Persistent State ---
    var vocabData = {};
    (data.vocab || []).forEach(function (item) {
      if (item && item.key) vocabData[item.key] = item;
    });

    var grammarExamples = data.grammarExamples || {};
    var userAnswers = {};
    var quickAnswers = {};
    var grammarAnswers = {};
    var completedVocab = [];
    var readingBookmarks = [];
    var visitedGrammar = {};
    var visitedVocab = {};
    var extraStateFields = {};

    function loadSavedState() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;
        if (parsed.mc || parsed.quickMc || parsed.grammarMc || parsed.vocab || parsed.bookmarks || parsed.visitedGrammar || parsed.visitedVocab || parsed.visitedLinks) {
          userAnswers = parsed.mc || {};
          quickAnswers = parsed.quickMc || {};
          grammarAnswers = parsed.grammarMc || {};
          completedVocab = Array.isArray(parsed.vocab)
            ? parsed.vocab.filter(function (k) { return !!vocabData[k]; })
            : [];
          readingBookmarks = Array.isArray(parsed.bookmarks)
            ? parsed.bookmarks.filter(function (idx) { return Number.isInteger(idx) && idx >= 0; })
            : [];
          visitedGrammar = parsed.visitedGrammar || {};
          visitedVocab = parsed.visitedVocab || {};
          Object.keys(parsed).forEach(function (k) {
            if (['mc', 'quickMc', 'grammarMc', 'vocab', 'bookmarks', 'visitedGrammar', 'visitedVocab'].indexOf(k) === -1) {
              extraStateFields[k] = parsed[k];
            }
          });
        } else {
          userAnswers = parsed;
        }
      } catch (e) {}
    }

    function saveState() {
      try {
        var nextState = Object.assign({}, extraStateFields, {
          mc: userAnswers,
          quickMc: quickAnswers,
          grammarMc: grammarAnswers,
          vocab: completedVocab,
          bookmarks: readingBookmarks,
          visitedGrammar: visitedGrammar,
          visitedVocab: visitedVocab
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      } catch (e) {}
    }

    loadSavedState();

    // --- Build Section List (Canonical Order, Auto-numbered 1..N) ---
    var sectionDefs = [];
    sectionDefs.push({ key: 'images', meta: secI18n.images });
    if (Array.isArray(data.teacherQuestions) && data.teacherQuestions.length > 0) {
      sectionDefs.push({ key: 'teacherQuestions', meta: secI18n.teacherQuestions });
    }
    if (Array.isArray(data.vocab) && data.vocab.length > 0) {
      sectionDefs.push({ key: 'vocab', meta: secI18n.vocab });
    }
    sectionDefs.push({ key: 'reading', meta: secI18n.reading });
    if (Array.isArray(data.quickQuiz) && data.quickQuiz.length > 0) {
      sectionDefs.push({ key: 'quickQuiz', meta: secI18n.quickQuiz });
    }
    if (Array.isArray(data.deepQuiz) && data.deepQuiz.length > 0) {
      sectionDefs.push({ key: 'deepQuiz', meta: secI18n.deepQuiz });
    }
    if (Array.isArray(data.grammarQuiz) && data.grammarQuiz.length > 0) {
      var grammarMeta = data.grammarSectionTitle
        ? Object.assign({}, secI18n.grammarQuiz, {
            title: data.grammarSectionTitle,
            jump: (secI18n.grammarQuiz.jump || '').replace(secI18n.grammarQuiz.title, data.grammarSectionTitle)
          })
        : secI18n.grammarQuiz;
      sectionDefs.push({ key: 'grammarQuiz', meta: grammarMeta });
    }
    if (Array.isArray(data.openQuestions) && data.openQuestions.length > 0) {
      sectionDefs.push({ key: 'openQuestions', meta: secI18n.openQuestions });
    }
    if (Array.isArray(data.terms) && data.terms.length > 0) {
      sectionDefs.push({ key: 'terms', meta: secI18n.terms });
    }
    if (Array.isArray(data.relatedLinks) && data.relatedLinks.length > 0) {
      sectionDefs.push({ key: 'relatedLinks', meta: secI18n.relatedLinks });
    }

    function renderJumpButtonsHtml() {
      var html = sectionDefs.map(function (s, idx) {
        var num = idx + 1;
        var title = (s.meta.jump || '').replace('{N}', String(num));
        return '<a href="#seccion-' + num + '" class="jump-num" data-sec-num="' + num + '" title="' + escapeHtml(title) + '">' + num + '</a>';
      }).join('');
      html += '<button type="button" class="jump-bookmark-btn" title="' + escapeHtml(ui.bookmarkJumpTitle) + '" aria-label="' + escapeHtml(ui.bookmarkJumpTitle) + '">' + SVG.bookmark + '</button>';
      return html;
    }

    function sectionHeaderHtml(num, key, meta) {
      var titleInner = key === 'openQuestions' && meta.mobileSuffix
        ? escapeHtml(meta.shortTitle) + '<span class="hide-mobile">' + escapeHtml(meta.mobileSuffix) + '</span>'
        : escapeHtml(meta.title);
      return '<h2 class="section-title" id="seccion-' + num + '" data-section-type="' + escapeHtml(key) + '">' +
        '<a href="#top" class="section-title-link" data-scroll-top="true" title="' + escapeHtml(ui.topTitle) + '">' +
          '<span class="section-num">' + num + '</span> ' + titleInner +
        '</a>' +
        '<span class="section-action-hint">' + escapeHtml(meta.hint) + '</span>' +
      '</h2>';
    }

    // --- Render Utility Bar ---
    var utilityBar = document.getElementById('utility-bar');
    var notesHref = window.location.protocol === 'file:' ? 'notes/index.html' : 'notes';
    utilityBar.innerHTML =
      '<div class="site-nav-menu" role="list">' +
        '<a href="index.html" class="site-nav-item is-active" aria-current="page" role="listitem" id="nav-activities-link">' + escapeHtml(ui.navActivities) + '</a>' +
        '<a href="' + escapeHtml(notesHref) + '" class="site-nav-item" role="listitem">' + escapeHtml(ui.navNotes) + '</a>' +
      '</div>' +
      '<button type="button" class="activity-permalink-btn" id="activity-permalink-btn" title="' + escapeHtml(ui.permalinkTitle) + '" aria-label="' + escapeHtml(ui.permalinkTitle) + '" aria-live="polite">' +
        '<span class="activity-permalink-content" id="activity-permalink-content">' +
          '<span class="activity-permalink-text">' + escapeHtml(ui.permalinkTitle) + '</span>' +
          SVG.link +
        '</span>' +
      '</button>';

    // --- Render Sticky Jump Nav ---
    var stickyNav = document.getElementById('sticky-jump-nav');
    stickyNav.setAttribute('aria-label', ui.sectionNavAria);
    stickyNav.innerHTML = renderJumpButtonsHtml();

    // --- Render Main Handout Sheet ---
    var sheet = document.getElementById('handout-sheet');
    var iconBlock = '';
    if (data.icon && data.icon.file) {
      var iconSrc = resolveMediaPath(slug, data.icon.file);
      iconBlock =
        '<div class="topic-header-icon-wrap" id="topic-header-icon-wrap">' +
          '<a href="index.html" class="topic-header-icon-link" id="topic-header-icon-link" title="' + escapeHtml(ui.backLink) + '" aria-label="' + escapeHtml(ui.backLink) + '">' +
            '<img src="' + escapeHtml(iconSrc) + '" alt="' + escapeHtml(data.title) + '"' +
            (data.icon.width ? ' width="' + data.icon.width + '"' : '') +
            (data.icon.height ? ' height="' + data.icon.height + '"' : '') +
            ' class="topic-header-icon" decoding="async"' +
            ' onload="window.__markImgLoaded&&window.__markImgLoaded(this,false)"' +
            ' onerror="window.__markImgError&&window.__markImgError(this)">' +
          '</a>' +
          '<button type="button" class="profile-zoom-btn" id="topic-header-zoom-btn" title="' + escapeHtml(ui.lightboxZoomIn) + '" aria-label="' + escapeHtml(ui.lightboxZoomIn) + '">' +
            SVG.zoom +
          '</button>' +
        '</div>';
    }

    var createdForHtml = '';
    if (data.user) {
      var host = (window.location.hostname || '').toLowerCase();
      var isLocal = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]' || host === '::1' || /\.local$/.test(host);
      var userHref = window.location.protocol === 'file:'
        ? 'notes/index.html?user=' + encodeURIComponent(data.user)
        : (isLocal ? 'notes/?user=' + encodeURIComponent(data.user) : 'notes/' + encodeURIComponent(data.user));
      createdForHtml = '<div class="activity-created-for">' + escapeHtml(ui.createdForPrefix) + ' <a href="' + escapeHtml(userHref) + '">' + escapeHtml(data.user) + '</a></div>';
    }

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var themeTitle = isDark ? ui.themeToggleToLight : ui.themeToggleToDark;

    var bodyParts = [];

    // Theme toggle + Header
    bodyParts.push(
      '<button type="button" class="theme-toggle-btn" id="theme-toggle-btn" title="' + escapeHtml(themeTitle) + '" aria-label="' + escapeHtml(themeTitle) + '">' +
        SVG.moon + SVG.sun +
      '</button>' +
      '<header class="handout-header">' +
        '<div class="header-top">' +
          iconBlock +
          '<div class="handout-title-group">' +
            '<h1><a href="index.html" class="handout-title-link" id="handout-title-link" title="' + escapeHtml(ui.backLink) + '">' + escapeHtml(data.title) + '</a></h1>' +
          '</div>' +
          '<div class="stamp-badge">' + escapeHtml(data.stamp || (i18n.nativeName.toUpperCase() + ' · ' + (data.level || ''))) + '</div>' +
        '</div>' +
        (data.subtitle ? '<p class="handout-subtitle">' + escapeHtml(data.subtitle) + '</p>' : '') +
        createdForHtml +
        '<nav class="jump-nav" id="header-jump-nav" aria-label="' + escapeHtml(ui.sectionNavAria) + '">' +
          renderJumpButtonsHtml() +
        '</nav>' +
      '</header>'
    );

    // Render each section in order
    sectionDefs.forEach(function (sec, idx) {
      var num = idx + 1;
      bodyParts.push(sectionHeaderHtml(num, sec.key, sec.meta));

      if (sec.key === 'images') {
        var imgs = Array.isArray(data.images) ? data.images : [];
        if (imgs.length === 0) {
          bodyParts.push('<section class="images-section" id="images-section"><p class="images-empty-note">' + escapeHtml(sec.meta.empty) + '</p></section>');
        } else {
          var cardsHtml = imgs.map(function (im, i) {
            var src = resolveMediaPath(slug, im.file);
            var ratio = (im.width && im.height) ? (im.width / im.height).toFixed(4) : '';
            return '<div class="image-thumb-wrap" data-image-index="' + i + '" data-image-id="' + escapeHtml(im.id || '') + '" data-image-title="' + escapeHtml(im.title || '') + '">' +
              '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(im.title || '') + '"' +
              (im.width ? ' width="' + im.width + '"' : '') +
              (im.height ? ' height="' + im.height + '"' : '') +
              (ratio ? ' style="--img-ratio:' + ratio + ';"' : '') +
              ' class="image-thumb" decoding="async"' +
              ' onload="window.__markImgLoaded&&window.__markImgLoaded(this,false)"' +
              ' onerror="window.__markImgError&&window.__markImgError(this)">' +
              '<div class="image-thumb-title">' + escapeHtml(im.title || '') + '</div>' +
            '</div>';
          }).join('');
          bodyParts.push('<section class="images-section" id="images-section"><div class="images-grid" data-custom-order="true">' + cardsHtml + '</div></section>');
        }
      } else if (sec.key === 'teacherQuestions') {
        var tqItems = data.teacherQuestions.map(function (q) {
          return '<li>' + escapeHtml(q) + '</li>';
        }).join('');
        bodyParts.push('<section class="teacher-questions-section" id="teacher-questions-section"><div class="teacher-questions-card"><ul class="teacher-questions-list">' + tqItems + '</ul></div></section>');
      } else if (sec.key === 'reading') {
        var audioHtml = '';
        if (data.audio) {
          var audioSrc = resolveMediaPath(slug, data.audio);
          audioHtml =
            '<div class="lectura-audio-player" id="lectura-audio-player">' +
              '<audio id="lectura-audio" preload="metadata" src="' + escapeHtml(audioSrc) + '"></audio>' +
              '<button type="button" class="lectura-audio-btn" id="lectura-play-btn" aria-label="' + escapeHtml(ui.audioPlay) + '" title="' + escapeHtml(ui.audioPlay) + '">' + SVG.play + '</button>' +
              '<input type="range" class="lectura-audio-range" id="lectura-audio-range" min="0" max="100" step="0.1" value="0" aria-label="' + escapeHtml(ui.audioProgress) + '">' +
              '<span class="lectura-audio-time" id="lectura-audio-time">0:00 / 0:00</span>' +
              '<button type="button" class="lectura-audio-speed" id="lectura-speed-btn" aria-label="' + escapeHtml(ui.audioSpeed) + '" title="' + escapeHtml(ui.audioSpeed) + '">1&times;</button>' +
              '<div class="lectura-audio-seek-group">' +
                '<button type="button" class="lectura-audio-seek" id="lectura-rewind-btn" aria-label="' + escapeHtml(ui.audioSeekBack) + '" title="' + escapeHtml(ui.audioSeekBack) + ' (Ctrl+←)">' + SVG.rewind + '</button>' +
                '<button type="button" class="lectura-audio-seek" id="lectura-forward-btn" aria-label="' + escapeHtml(ui.audioSeekForward) + '" title="' + escapeHtml(ui.audioSeekForward) + ' (Ctrl+→)">' + SVG.forward + '</button>' +
              '</div>' +
            '</div>';
        }
        bodyParts.push('<div class="lectura-section-body">' + audioHtml + '<article class="reading-content">' + (data.readingHtml || '') + '</article></div>');
      } else if (sec.key === 'quickQuiz') {
        var qqHtml = data.quickQuiz.map(function (q) {
          var opts = ['A', 'B', 'C', 'D'].map(function (letter) {
            return '<button type="button" class="quick-opt-item" data-qq="' + q.num + '" data-opt="' + letter + '">' +
              '<span class="quick-opt-letter">' + letter + '.</span>' +
              '<span class="quick-opt-text">' + escapeHtml(q.options[letter] || '') + '</span>' +
              '<span class="quick-opt-icon" aria-hidden="true"></span>' +
            '</button>';
          }).join('');
          return '<div class="quick-q-card" data-qq="' + q.num + '">' +
            '<div class="quick-q-text"><span class="q-num">' + q.num + '.</span> ' + escapeHtml(q.question) + '</div>' +
            '<div class="quick-options-grid">' + opts + '</div>' +
            '<div class="quick-feedback-box" id="qq-fb-' + q.num + '"></div>' +
          '</div>';
        }).join('');
        bodyParts.push('<div class="quick-quiz-container" id="quick-quiz-container">' + qqHtml + '</div>');
      } else if (sec.key === 'deepQuiz' || sec.key === 'grammarQuiz') {
        var list = sec.key === 'deepQuiz' ? data.deepQuiz : data.grammarQuiz;
        var containerId = sec.key === 'deepQuiz' ? 'quiz-container' : 'grammar-quiz-container';
        var attrPrefix = sec.key === 'deepQuiz' ? 'q' : 'gq';
        var cardExtraClass = sec.key === 'grammarQuiz' ? ' grammar-q-card' : '';
        var dqHtml = list.map(function (q) {
          var opts = ['A', 'B', 'C', 'D'].map(function (letter) {
            return '<div class="option-wrapper" data-' + attrPrefix + '="' + q.num + '" data-opt="' + letter + '">' +
              '<div class="option-item" data-' + attrPrefix + '="' + q.num + '" data-opt="' + letter + '">' +
                '<span class="opt-letter">' + letter + ')</span>' +
                '<span class="opt-text">' + escapeHtml(q.options[letter] || '') + '</span>' +
              '</div>' +
              '<div class="feedback-box" id="' + attrPrefix + '-fb-' + q.num + '-' + letter + '"></div>' +
            '</div>';
          }).join('');
          return '<div class="question-card' + cardExtraClass + '" data-' + attrPrefix + '="' + q.num + '">' +
            '<div class="question-text"><span class="q-num">' + q.num + '.</span> ' + escapeHtml(q.question) + '</div>' +
            '<div class="options-list">' + opts + '</div>' +
          '</div>';
        }).join('');
        bodyParts.push('<div class="quiz-container" id="' + containerId + '">' + dqHtml + '</div>');
      } else if (sec.key === 'vocab') {
        var targetsHtml = shuffleVocabTargets(data.vocab).map(function (item) {
          return '<div class="vocab-target-card" data-target-key="' + escapeHtml(item.key) + '">' +
            '<div class="vocab-target-def">' + escapeHtml(item.def) + '</div>' +
          '</div>';
        }).join('');
        bodyParts.push(
          '<div class="vocab-container" id="vocab-container">' +
            '<div class="vocab-pool" id="vocab-pool"></div>' +
            '<div class="vocab-targets" id="vocab-targets">' + targetsHtml + '</div>' +
            '<div class="vocab-completed-area" id="vocab-completed-area" style="display:none;">' +
              '<div class="vocab-completed-pool" id="vocab-completed-pool"></div>' +
            '</div>' +
          '</div>'
        );
      } else if (sec.key === 'openQuestions') {
        var oqHtml = data.openQuestions.map(function (q) {
          var text = typeof q === 'string' ? q : (q.text || '');
          var url = buildOpenQuestionLookupUrl(text, i18n.name);
          var words = text.trim().split(/\s+/);
          var lastWord = words.pop() || '';
          var lead = words.length ? escapeHtml(words.join(' ')) + ' ' : '';
          return '<li>' + lead + '<span class="question-hint-wrap">' + escapeHtml(lastWord) + '&nbsp;' +
            '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" class="discussion-hint-btn" title="' + escapeHtml(ui.discussionLookupTitle) + '" aria-label="' + escapeHtml(ui.discussionLookupTitle) + '">' +
              SVG.bulb +
            '</a></span></li>';
        }).join('');
        bodyParts.push('<section class="open-questions-section"><ol class="discussion-questions">' + oqHtml + '</ol></section>');
      } else if (sec.key === 'terms') {
        var termsHtml = data.terms.map(function (item) {
          var termLabel = item.url
            ? '<a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer" class="term-link-anchor">' + escapeHtml(item.term) + '</a>'
            : '<strong class="term-label">' + escapeHtml(item.term) + '</strong>';
          var defText = item.definition ? ': ' + escapeHtml(item.definition) : '';
          return '<li>' + termLabel + defText + '</li>';
        }).join('');
        bodyParts.push('<section class="terms-section" id="terms-section"><ul class="terms-list">' + termsHtml + '</ul></section>');
      } else if (sec.key === 'relatedLinks') {
        var rlHtml = data.relatedLinks.map(function (link) {
          var desc = link.description ? ' — ' + escapeHtml(link.description) : '';
          return '<li><a href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer" class="related-link-anchor">' + escapeHtml(link.title) + '</a>' + desc + '</li>';
        }).join('');
        bodyParts.push('<section class="related-links-section" id="related-links-section"><ul class="related-links-list">' + rlHtml + '</ul></section>');
      }
    });

    // Bottom Actions Bar & Footer
    bodyParts.push(
      '<div class="bottom-actions-bar">' +
        '<a href="index.html" class="back-link" id="bottom-back-link">' + SVG.backArrow + ' ' + escapeHtml(ui.backLink) + '</a>' +
        '<div class="reset-container" id="reset-container">' +
          '<button type="button" class="reset-answers-btn" id="reset-btn">' + SVG.reset + ' ' + escapeHtml(ui.resetLabel) + '</button>' +
          '<div class="reset-confirm-box" id="reset-confirm-box" style="display:none;">' +
            '<span class="reset-confirm-text">' + escapeHtml(ui.confirmPrompt) + '</span>' +
            '<button type="button" class="reset-cancel-btn" id="reset-cancel-btn">' + escapeHtml(ui.cancel) + '</button>' +
            '<button type="button" class="reset-confirm-btn" id="reset-confirm-btn">' + escapeHtml(ui.confirmYes) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<footer class="handout-footer">' +
        '<a href="https://github.com/edwardtanguay/language-learning-activities" target="_blank" rel="noopener noreferrer">Create your own activities</a> ' +
        '<span class="footer-dot">&bull;</span> ' +
        '<span>See more projects by <a href="https://tanguay.info" target="_blank" rel="noopener noreferrer">Edward</a></span>' +
        (data.created ? '<div class="activity-created-date">' + escapeHtml(data.created) + '</div>' : '') +
      '</footer>'
    );

    sheet.innerHTML = bodyParts.join('');

    // Mark already-cached images immediately
    sheet.querySelectorAll('.topic-header-icon, .image-thumb').forEach(function (img) {
      if (img.complete) {
        if (img.naturalWidth > 0) window.__markImgLoaded && window.__markImgLoaded(img, true);
        else if (img.getAttribute('src')) window.__markImgError && window.__markImgError(img);
      }
    });

    // =========================================================================
    // 6. THEME TOGGLE & PERMALINK
    // =========================================================================
    var themeBtn = document.getElementById('theme-toggle-btn');
    function updateThemeBtnLabel() {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      var label = dark ? ui.themeToggleToLight : ui.themeToggleToDark;
      themeBtn.setAttribute('title', label);
      themeBtn.setAttribute('aria-label', label);
    }
    themeBtn.addEventListener('click', function () {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (dark) {
        document.documentElement.removeAttribute('data-theme');
        try { localStorage.setItem(THEME_KEY, 'light'); } catch (e) {}
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        try { localStorage.setItem(THEME_KEY, 'dark'); } catch (e) {}
      }
      updateThemeBtnLabel();
    });

    var navActLink = document.getElementById('nav-activities-link');
    var bottomBackLink = document.getElementById('bottom-back-link');
    if (navActLink) navActLink.addEventListener('click', function (e) { handleBackNavigation(e, 'index.html'); });
    if (bottomBackLink) bottomBackLink.addEventListener('click', function (e) { handleBackNavigation(e, 'index.html'); });

    var permalinkBtn = document.getElementById('activity-permalink-btn');
    var permalinkTimer = null;
    if (permalinkBtn) {
      permalinkBtn.addEventListener('click', function () {
        var url = SITE_ORIGIN + '/activity.html?activity=' + encodeURIComponent(slug);
        var textEl = permalinkBtn.querySelector('.activity-permalink-text');
        var done = function () {
          permalinkBtn.classList.add('is-copied');
          if (textEl) textEl.textContent = ui.permalinkCopied;
          clearTimeout(permalinkTimer);
          permalinkTimer = setTimeout(function () {
            permalinkBtn.classList.remove('is-copied');
            if (textEl) textEl.textContent = ui.permalinkTitle;
          }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, done);
        } else {
          done();
        }
      });
    }

    // =========================================================================
    // 7. JUMP NAVIGATION & SNAPPY SCROLL
    // =========================================================================
    var headerJumpNav = document.getElementById('header-jump-nav');
    var scrollLockUntil = 0;
    var scrollAnimFrame = null;

    function snappyScrollTo(targetY, duration) {
      duration = duration || 280;
      if (scrollAnimFrame) cancelAnimationFrame(scrollAnimFrame);
      var startY = window.pageYOffset || document.documentElement.scrollTop || 0;
      var maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      var clampedY = Math.max(0, Math.min(targetY, maxY));
      var diff = clampedY - startY;
      var startTime = performance.now();
      scrollLockUntil = startTime + duration + 80;

      function step(now) {
        var t = Math.min(1, (now - startTime) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        window.scrollTo(0, startY + diff * eased);
        if (t < 1) {
          scrollAnimFrame = requestAnimationFrame(step);
        } else {
          scrollAnimFrame = null;
        }
      }
      scrollAnimFrame = requestAnimationFrame(step);
    }

    function setActiveSection(secNum) {
      document.querySelectorAll('.jump-num').forEach(function (btn) {
        btn.classList.toggle('active', Number(btn.getAttribute('data-sec-num')) === secNum);
      });
    }

    function getActiveSectionNum() {
      var active = document.querySelector('.jump-num.active');
      return active ? Number(active.getAttribute('data-sec-num')) : 1;
    }

    function jumpToSection(secNum) {
      setActiveSection(secNum);
      if (secNum <= 1) {
        snappyScrollTo(0);
        return;
      }
      var el = document.getElementById('seccion-' + secNum);
      if (!el) return;
      var offset = window.innerWidth <= MOBILE_BP ? 66 : 62;
      var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
      snappyScrollTo(y);
    }

    document.querySelectorAll('.jump-num').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        jumpToSection(Number(btn.getAttribute('data-sec-num')));
      });
    });

    sheet.querySelectorAll('[data-scroll-top="true"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        setActiveSection(1);
        snappyScrollTo(0);
      });
    });

    function updateStickyAndActiveSection() {
      if (headerJumpNav) {
        var showSticky = headerJumpNav.getBoundingClientRect().bottom <= 0;
        stickyNav.classList.toggle('visible', showSticky);
        stickyNav.classList.toggle('show', showSticky);
      }
      if (performance.now() < scrollLockUntil) return;
      var offset = (window.innerWidth <= MOBILE_BP ? 66 : 62) + 24;
      var current = 1;
      for (var i = 0; i < sectionDefs.length; i++) {
        var el = document.getElementById('seccion-' + (i + 1));
        if (el && el.getBoundingClientRect().top <= offset) {
          current = i + 1;
        }
      }
      setActiveSection(current);
    }

    window.addEventListener('scroll', updateStickyAndActiveSection, { passive: true });
    updateStickyAndActiveSection();

    // Desktop Left/Right Arrow Key Section Navigation
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        if (!isTextEntryFocused() && !isAnyModalOpen()) {
          var audioEl = document.getElementById('lectura-audio');
          if (audioEl) {
            e.preventDefault();
            var delta = e.key === 'ArrowLeft' ? -5 : 5;
            var dur = isFinite(audioEl.duration) ? audioEl.duration : 0;
            audioEl.currentTime = Math.max(0, Math.min(dur || (audioEl.currentTime + delta), audioEl.currentTime + delta));
            audioEl.play().catch(function () {});
          }
        }
        return;
      }

      if (window.innerWidth <= MOBILE_BP) return;
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (isTextEntryFocused() || isAnyModalOpen()) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var cur = getActiveSectionNum();
        var next = e.key === 'ArrowLeft' ? Math.max(1, cur - 1) : Math.min(sectionDefs.length, cur + 1);
        if (next !== cur) {
          e.preventDefault();
          jumpToSection(next);
        }
      }
    });

    // =========================================================================
    // 8. FULLSCREEN IMAGE LIGHTBOX (Zoom/Pan/Pinch + Keyboard)
    // =========================================================================
    var lightbox = document.getElementById('image-lightbox');
    var lbImg = document.getElementById('image-lightbox-img');
    var lbImgWrap = document.getElementById('image-lightbox-img-wrap');
    var lbCaption = document.getElementById('image-lightbox-caption');
    var lbQuestions = document.getElementById('image-lightbox-questions');
    var galleryImages = Array.isArray(data.images) ? data.images : [];
    var LB_MAX_SCALE = 10;
    var LB_DOUBLE_TAP_SCALE = 2.2;
    var LB_DOUBLE_TAP_MS = 250;
    var lbIndex = -1;
    var lbScale = 1;
    var lbTx = 0;
    var lbTy = 0;
    var lbDragging = false;
    var lbMoved = false;
    var lbStartX = 0;
    var lbStartY = 0;
    var lbPinchStartDist = 0;
    var lbPinchStartScale = 1;
    var lbPinchStartTx = 0;
    var lbPinchStartTy = 0;
    var lbPinchStartMidX = 0;
    var lbPinchStartMidY = 0;
    var lbTouchStartX = 0;
    var lbTouchStartY = 0;
    var lbLastTouchX = 0;
    var lbLastTouchY = 0;
    var lbGestureMoved = false;
    var lbIgnoreNextClick = false;
    var lbIgnoreClickTimer = null;
    var lbLastTapTime = 0;
    var lbLastTapX = 0;
    var lbLastTapY = 0;
    var lbPendingCloseTimer = null;

    function applyLbTransform() {
      lbImg.style.transform = lbScale === 1 && lbTx === 0 && lbTy === 0
        ? ''
        : 'translate3d(' + lbTx + 'px,' + lbTy + 'px,0) scale(' + lbScale + ')';
      lightbox.classList.toggle('is-zoomed', lbScale > 1.01);
    }

    function getLbOriginCenter() {
      var rect = lbImgWrap.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    function clearLbPendingClose() {
      if (lbPendingCloseTimer) {
        clearTimeout(lbPendingCloseTimer);
        lbPendingCloseTimer = null;
      }
    }

    function suppressLbClick() {
      lbIgnoreNextClick = true;
      if (lbIgnoreClickTimer) clearTimeout(lbIgnoreClickTimer);
      lbIgnoreClickTimer = setTimeout(function () {
        lbIgnoreNextClick = false;
        lbIgnoreClickTimer = null;
      }, 350);
    }

    function resetLbView() {
      lbScale = 1;
      lbTx = 0;
      lbTy = 0;
      applyLbTransform();
    }

    function toggleLbZoomAt(clientX, clientY) {
      clearLbPendingClose();
      if (lbScale > 1.05) {
        resetLbView();
        return;
      }
      var center = getLbOriginCenter();
      var ox = clientX - center.x;
      var oy = clientY - center.y;
      var ratio = LB_DOUBLE_TAP_SCALE / lbScale;
      lbTx = ox - (ox - lbTx) * ratio;
      lbTy = oy - (oy - lbTy) * ratio;
      lbScale = LB_DOUBLE_TAP_SCALE;
      applyLbTransform();
    }

    function openLightbox(src, title, questions, idx) {
      clearLbPendingClose();
      lbIndex = typeof idx === 'number' ? idx : -1;
      lbPinchStartDist = 0;
      lbGestureMoved = false;
      lbDragging = false;
      lbMoved = false;
      lbLastTapTime = 0;
      lightbox.classList.remove('is-panning');
      resetLbView();
      lbImgWrap.classList.remove('is-loaded', 'is-error', 'is-cached');
      lbImg.onload = function () { window.__markImgLoaded && window.__markImgLoaded(lbImg, false); };
      lbImg.onerror = function () { window.__markImgError && window.__markImgError(lbImg); };
      lbImg.src = src;
      lbImg.alt = title || '';
      if (lbImg.complete && lbImg.naturalWidth > 0) window.__markImgLoaded && window.__markImgLoaded(lbImg, true);
      lbCaption.textContent = title || '';

      if (Array.isArray(questions) && questions.length > 0) {
        lbQuestions.innerHTML = '<h4>' + escapeHtml(ui.lightboxQuestionsHeading) + '</h4><ul>' +
          questions.map(function (q) { return '<li>' + escapeHtml(q) + '</li>'; }).join('') + '</ul>';
        lbQuestions.style.display = '';
      } else {
        lbQuestions.innerHTML = '';
        lbQuestions.style.display = 'none';
      }

      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      clearLbPendingClose();
      lbPinchStartDist = 0;
      lbDragging = false;
      lightbox.classList.remove('active', 'is-zoomed', 'is-panning');
      document.body.style.overflow = '';
    }

    lightbox.addEventListener('click', function (e) {
      if (lbIgnoreNextClick) {
        lbIgnoreNextClick = false;
        return;
      }
      if (e.target === lightbox || e.target.id === 'image-lightbox-stage') {
        closeLightbox();
        return;
      }
      if (lbMoved) {
        lbMoved = false;
        return;
      }
      if (e.target.closest && e.target.closest('#image-lightbox-questions, #image-lightbox-caption')) {
        return;
      }
      if (hasActiveSelection()) {
        return;
      }
      if (lbScale <= 1.01) {
        if (e.target === lbImg || e.target === lbImgWrap) {
          clearLbPendingClose();
          lbPendingCloseTimer = setTimeout(function () {
            lbPendingCloseTimer = null;
            if (lbScale <= 1.01) closeLightbox();
          }, LB_DOUBLE_TAP_MS);
        }
      }
    });

    lightbox.addEventListener('wheel', function (e) {
      if (!lightbox.classList.contains('active')) return;
      e.preventDefault();
      var zoomFactor = Math.exp(-e.deltaY * 0.0022);
      var newScale = Math.min(Math.max(1, lbScale * zoomFactor), LB_MAX_SCALE);
      if (newScale > 1.005) {
        var center = getLbOriginCenter();
        var ox = e.clientX - center.x;
        var oy = e.clientY - center.y;
        var ratio = newScale / lbScale;
        lbTx = ox - (ox - lbTx) * ratio;
        lbTy = oy - (oy - lbTy) * ratio;
        lbScale = newScale;
        applyLbTransform();
      } else {
        resetLbView();
      }
    }, { passive: false });

    lbImg.addEventListener('dblclick', function (e) {
      if (!lightbox.classList.contains('active')) return;
      e.preventDefault();
      e.stopPropagation();
      toggleLbZoomAt(e.clientX, e.clientY);
      suppressLbClick();
    });

    lightbox.addEventListener('touchstart', function (e) {
      if (!lightbox.classList.contains('active')) return;
      if (e.target.closest && e.target.closest('#image-lightbox-questions, #image-lightbox-caption')) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        clearLbPendingClose();
        lbGestureMoved = true;
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        lbPinchStartDist = Math.hypot(dx, dy);
        lbPinchStartScale = lbScale;
        lbPinchStartTx = lbTx;
        lbPinchStartTy = lbTy;
        lbPinchStartMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        lbPinchStartMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        lbLastTouchX = lbPinchStartMidX;
        lbLastTouchY = lbPinchStartMidY;
      } else if (e.touches.length === 1) {
        lbTouchStartX = lbLastTouchX = e.touches[0].clientX;
        lbTouchStartY = lbLastTouchY = e.touches[0].clientY;
        lbGestureMoved = false;
      }
    }, { passive: false });

    lightbox.addEventListener('touchmove', function (e) {
      if (!lightbox.classList.contains('active')) return;
      if (e.target.closest && e.target.closest('#image-lightbox-questions, #image-lightbox-caption')) return;
      if (e.touches.length === 2 && lbPinchStartDist > 0) {
        e.preventDefault();
        lbGestureMoved = true;
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        var dist = Math.hypot(dx, dy);
        var nextScale = Math.min(Math.max(1, lbPinchStartScale * (dist / lbPinchStartDist)), LB_MAX_SCALE);
        var curMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        var curMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        if (nextScale > 1.005) {
          var center = getLbOriginCenter();
          var startOx = lbPinchStartMidX - center.x;
          var startOy = lbPinchStartMidY - center.y;
          var curOx = curMidX - center.x;
          var curOy = curMidY - center.y;
          var ratio = nextScale / lbPinchStartScale;
          lbTx = curOx - (startOx - lbPinchStartTx) * ratio;
          lbTy = curOy - (startOy - lbPinchStartTy) * ratio;
          lbScale = nextScale;
          applyLbTransform();
        } else {
          resetLbView();
        }
        lbLastTouchX = curMidX;
        lbLastTouchY = curMidY;
      } else if (e.touches.length === 1) {
        var curX = e.touches[0].clientX;
        var curY = e.touches[0].clientY;
        if (Math.hypot(curX - lbTouchStartX, curY - lbTouchStartY) > 8) {
          lbGestureMoved = true;
        }
        if (lbScale > 1.01 && lbGestureMoved) {
          e.preventDefault();
          lbTx += (curX - lbLastTouchX);
          lbTy += (curY - lbLastTouchY);
          lbLastTouchX = curX;
          lbLastTouchY = curY;
          applyLbTransform();
        }
      }
    }, { passive: false });

    lightbox.addEventListener('touchend', function (e) {
      if (!lightbox.classList.contains('active')) return;
      if (e.touches.length < 2) {
        lbPinchStartDist = 0;
      }
      if (e.touches.length === 1) {
        lbTouchStartX = lbLastTouchX = e.touches[0].clientX;
        lbTouchStartY = lbLastTouchY = e.touches[0].clientY;
        return;
      }
      if (e.touches.length === 0) {
        if (lbScale <= 1.02) {
          resetLbView();
        }
        if (lbGestureMoved) {
          suppressLbClick();
          return;
        }
        if (e.target.closest && e.target.closest('#image-lightbox-questions, #image-lightbox-caption')) {
          return;
        }
        suppressLbClick();
        var touch = e.changedTouches && e.changedTouches[0];
        if (!touch) return;
        if (e.target === lbImg || e.target === lbImgWrap) {
          var now = Date.now();
          if (now - lbLastTapTime <= LB_DOUBLE_TAP_MS &&
              Math.hypot(touch.clientX - lbLastTapX, touch.clientY - lbLastTapY) < 40) {
            lbLastTapTime = 0;
            toggleLbZoomAt(touch.clientX, touch.clientY);
          } else {
            lbLastTapTime = now;
            lbLastTapX = touch.clientX;
            lbLastTapY = touch.clientY;
            if (lbScale <= 1.01) {
              clearLbPendingClose();
              lbPendingCloseTimer = setTimeout(function () {
                lbPendingCloseTimer = null;
                if (lbScale <= 1.01) closeLightbox();
              }, LB_DOUBLE_TAP_MS);
            }
          }
        } else if (lbScale <= 1.01 || e.target === lightbox || e.target.id === 'image-lightbox-stage') {
          closeLightbox();
        }
      }
    });

    lightbox.addEventListener('touchcancel', function () {
      lbPinchStartDist = 0;
      lbGestureMoved = false;
      if (lbScale <= 1.02) resetLbView();
    });

    lbImg.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      lbMoved = false;
      if (lbScale <= 1.01) return;
      lbDragging = true;
      lbStartX = e.clientX - lbTx;
      lbStartY = e.clientY - lbTy;
      lightbox.classList.add('is-panning');
    });
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !lbDragging) return;
      var nx = e.clientX - lbStartX;
      var ny = e.clientY - lbStartY;
      if (Math.abs(nx - lbTx) > 3 || Math.abs(ny - lbTy) > 3) lbMoved = true;
      lbTx = nx;
      lbTy = ny;
      applyLbTransform();
    });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') return;
      if (lbDragging) {
        lbDragging = false;
        lightbox.classList.remove('is-panning');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight' && lbIndex >= 0 && galleryImages.length > 1) {
        var next = (lbIndex + 1) % galleryImages.length;
        var im = galleryImages[next];
        openLightbox(resolveMediaPath(slug, im.file), im.title, im.questions, next);
      } else if (e.key === 'ArrowLeft' && lbIndex >= 0 && galleryImages.length > 1) {
        var prev = (lbIndex - 1 + galleryImages.length) % galleryImages.length;
        var pim = galleryImages[prev];
        openLightbox(resolveMediaPath(slug, pim.file), pim.title, pim.questions, prev);
      }
    });

    sheet.querySelectorAll('.image-thumb-wrap').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('.image-thumb-title')) return;
        if (hasActiveSelection()) return;
        var idx = Number(card.getAttribute('data-image-index'));
        var im = galleryImages[idx];
        if (im) openLightbox(resolveMediaPath(slug, im.file), im.title, im.questions, idx);
      });
    });

    function bindMenuLink(el) {
      if (!el) return;
      el.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        handleBackNavigation(e, 'index.html');
      });
    }

    var headerIconLink = document.getElementById('topic-header-icon-link');
    var headerTitleLink = document.getElementById('handout-title-link');
    bindMenuLink(headerIconLink);
    bindMenuLink(headerTitleLink);

    var headerZoomBtn = document.getElementById('topic-header-zoom-btn');
    if (headerZoomBtn && data.icon && data.icon.file) {
      headerZoomBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openLightbox(resolveMediaPath(slug, data.icon.file), data.title, [], -1);
      });
    }

    // =========================================================================
    // 9. LECTURA AUDIO PLAYER
    // =========================================================================
    var audioPlayer = document.getElementById('lectura-audio-player');
    var audioEl = document.getElementById('lectura-audio');
    if (audioPlayer && audioEl) {
      var playBtn = document.getElementById('lectura-play-btn');
      var rangeEl = document.getElementById('lectura-audio-range');
      var timeEl = document.getElementById('lectura-audio-time');
      var speedBtn = document.getElementById('lectura-speed-btn');
      var rewindBtn = document.getElementById('lectura-rewind-btn');
      var forwardBtn = document.getElementById('lectura-forward-btn');
      var speeds = [1, 0.85, 0.75, 1.15];
      var speedIdx = 0;

      function updateAudioUI() {
        var dur = isFinite(audioEl.duration) ? audioEl.duration : 0;
        var cur = audioEl.currentTime || 0;
        timeEl.textContent = formatTime(cur) + ' / ' + formatTime(dur);
        rangeEl.value = dur > 0 ? String((cur / dur) * 100) : '0';
      }

      playBtn.addEventListener('click', function () {
        if (audioEl.paused) {
          audioEl.play().catch(function () {});
        } else {
          audioEl.pause();
        }
      });

      audioEl.addEventListener('play', function () {
        playBtn.innerHTML = SVG.pause;
        playBtn.setAttribute('aria-label', ui.audioPause);
        playBtn.setAttribute('title', ui.audioPause);
        audioPlayer.classList.add('is-active-sticky');
      });

      audioEl.addEventListener('pause', function () {
        playBtn.innerHTML = SVG.play;
        playBtn.setAttribute('aria-label', ui.audioPlay);
        playBtn.setAttribute('title', ui.audioPlay);
      });

      audioEl.addEventListener('ended', function () {
        audioPlayer.classList.remove('is-active-sticky', 'is-stuck');
      });

      audioEl.addEventListener('loadedmetadata', updateAudioUI);
      audioEl.addEventListener('timeupdate', updateAudioUI);

      rangeEl.addEventListener('input', function () {
        var dur = isFinite(audioEl.duration) ? audioEl.duration : 0;
        if (dur > 0) audioEl.currentTime = (Number(rangeEl.value) / 100) * dur;
      });

      speedBtn.addEventListener('click', function () {
        speedIdx = (speedIdx + 1) % speeds.length;
        var spd = speeds[speedIdx];
        audioEl.playbackRate = spd;
        speedBtn.innerHTML = spd + '&times;';
      });

      rewindBtn.addEventListener('click', function () {
        audioEl.currentTime = Math.max(0, audioEl.currentTime - 5);
        audioEl.play().catch(function () {});
      });

      forwardBtn.addEventListener('click', function () {
        var dur = isFinite(audioEl.duration) ? audioEl.duration : audioEl.currentTime + 5;
        audioEl.currentTime = Math.min(dur, audioEl.currentTime + 5);
        audioEl.play().catch(function () {});
      });

      window.addEventListener('scroll', function () {
        if (!audioPlayer.classList.contains('is-active-sticky')) return;
        var rect = audioPlayer.getBoundingClientRect();
        var topTarget = window.innerWidth <= MOBILE_BP ? 62 : 58;
        audioPlayer.classList.toggle('is-stuck', rect.top <= topTarget + 2);
      }, { passive: true });
    }

    // =========================================================================
    // 10. QUICK COMPREHENSION QUIZ
    // =========================================================================
    var quickMap = {};
    (data.quickQuiz || []).forEach(function (q) { quickMap[q.num] = q; });

    function renderQuickFeedback(qNum, chosenOpt) {
      var q = quickMap[qNum];
      if (!q) return;
      var card = sheet.querySelector('.quick-q-card[data-qq="' + qNum + '"]');
      var fb = document.getElementById('qq-fb-' + qNum);
      if (!card || !fb) return;

      card.querySelectorAll('.quick-opt-item').forEach(function (btn) {
        var opt = btn.getAttribute('data-opt');
        var icon = btn.querySelector('.quick-opt-icon');
        btn.classList.remove('selected', 'is-correct', 'is-wrong');
        if (icon) icon.innerHTML = '';
        if (opt === chosenOpt) {
          var isRight = opt === q.correct;
          btn.classList.add('selected', isRight ? 'is-correct' : 'is-wrong');
          if (icon) icon.innerHTML = isRight ? SVG.check : SVG.cross;
        }
      });

      if (!chosenOpt) {
        fb.classList.remove('show', 'visible', 'is-correct', 'is-wrong');
        fb.innerHTML = '';
        return;
      }
      var right = chosenOpt === q.correct;
      fb.className = 'quick-feedback-box show visible ' + (right ? 'is-correct' : 'is-wrong');
      fb.innerHTML = '<span class="quick-feedback-icon">' + (right ? SVG.check : SVG.cross) + '</span><span>' + escapeHtml(q.quote || '') + '</span>';
    }

    sheet.querySelectorAll('.quick-opt-item').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        if (e.shiftKey || hasActiveSelection()) return;
        var qNum = Number(btn.getAttribute('data-qq'));
        var opt = btn.getAttribute('data-opt');
        if (quickAnswers[qNum] === opt) {
          delete quickAnswers[qNum];
          renderQuickFeedback(qNum, null);
        } else {
          quickAnswers[qNum] = opt;
          renderQuickFeedback(qNum, opt);
        }
        saveState();
      });
    });

    Object.keys(quickAnswers).forEach(function (k) {
      renderQuickFeedback(Number(k), quickAnswers[k]);
    });

    // =========================================================================
    // 11. DEEP COMPREHENSION & GRAMMAR QUIZ
    // =========================================================================
    function bindMcQuiz(items, attrPrefix, stateObj) {
      var map = {};
      (items || []).forEach(function (q) { map[q.num] = q; });

      function applyFeedback(qNum, chosenOpt) {
        var q = map[qNum];
        if (!q) return;
        var card = sheet.querySelector('.question-card[data-' + attrPrefix + '="' + qNum + '"]');
        if (!card) return;

        card.querySelectorAll('.option-wrapper').forEach(function (wrap) {
          wrap.classList.remove('has-feedback', 'is-correct-wrap', 'is-wrong-wrap');
        });

        card.querySelectorAll('.feedback-box').forEach(function (fb) {
          fb.className = 'feedback-box';
          fb.innerHTML = '';
        });

        card.querySelectorAll('.option-item').forEach(function (optEl) {
          var opt = optEl.getAttribute('data-opt');
          optEl.classList.remove('selected', 'correct-option', 'wrong-option');
          if (opt === chosenOpt) {
            var isOptCorrect = opt === q.correct;
            optEl.classList.add('selected', isOptCorrect ? 'correct-option' : 'wrong-option');
            var wrap = optEl.closest('.option-wrapper');
            var fb = document.getElementById(attrPrefix + '-fb-' + qNum + '-' + opt);
            var text = (q.explanations && q.explanations[chosenOpt]) || '';
            if (wrap && fb && text) {
              wrap.classList.add('has-feedback', isOptCorrect ? 'is-correct-wrap' : 'is-wrong-wrap');
              fb.className = 'feedback-box show ' + (isOptCorrect ? 'correct-text' : 'wrong-text');
              fb.innerHTML = '<div class="feedback-content">' + escapeHtml(text) + '</div>';
            }
          }
        });
      }

      sheet.querySelectorAll('.option-item[data-' + attrPrefix + ']').forEach(function (optEl) {
        optEl.addEventListener('click', function (e) {
          if (e.shiftKey || hasActiveSelection()) return;
          var qNum = Number(optEl.getAttribute('data-' + attrPrefix));
          var opt = optEl.getAttribute('data-opt');
          if (stateObj[qNum] === opt) {
            delete stateObj[qNum];
            applyFeedback(qNum, null);
          } else {
            stateObj[qNum] = opt;
            applyFeedback(qNum, opt);
          }
          saveState();
        });
      });

      Object.keys(stateObj).forEach(function (k) {
        applyFeedback(Number(k), stateObj[k]);
      });
    }

    bindMcQuiz(data.deepQuiz, 'q', userAnswers);
    bindMcQuiz(data.grammarQuiz, 'gq', grammarAnswers);

    // =========================================================================
    // 12. VOCABULARY DRAG-AND-DROP & MODALS
    // =========================================================================
    var vocabOverlay = document.getElementById('vocab-overlay');
    var vocabContainer = document.getElementById('vocab-container');
    var vocabPool = document.getElementById('vocab-pool');
    var vocabTargets = document.getElementById('vocab-targets');
    var vocabCompletedArea = document.getElementById('vocab-completed-area');
    var vocabCompletedPool = document.getElementById('vocab-completed-pool');
    var activeModal = null;

    function closeActiveModal(force) {
      if (!force && hasActiveSelection()) return;
      if (activeModal) {
        activeModal.remove();
        activeModal = null;
      }
      vocabOverlay.classList.remove('active', 'show');
    }

    vocabOverlay.addEventListener('click', function () { closeActiveModal(); });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      if (!activeModal && !vocabOverlay.classList.contains('active')) return;
      e.preventDefault();
      closeActiveModal(true);
    });

    function buildVocabActionButtonsHtml(item) {
      var translateUrl = buildVocabTranslateUrl(item.word, lang);
      var translateLabel = ui.vocabTranslateWord || 'Google Translate';
      var examplesUrl = buildVocabLookupUrl(item.word, i18n.name);
      var examplesLabel = ui.vocabExamplesWord || ui.vocabLookupWord;
      return '<span class="vocab-completed-actions">' +
        '<a href="' + escapeHtml(examplesUrl) + '" target="_blank" rel="noopener noreferrer" class="vocab-completed-btn" title="' + escapeHtml(examplesLabel) + '" aria-label="' + escapeHtml(examplesLabel) + '">' + SVG.lookup + '</a>' +
        '<a href="' + escapeHtml(translateUrl) + '" target="_blank" rel="noopener noreferrer" class="vocab-completed-btn" title="' + escapeHtml(translateLabel) + '" aria-label="' + escapeHtml(translateLabel) + '">' + SVG.translate + '</a>' +
      '</span>';
    }

    function openHintModal(item) {
      if (!item) return;
      if (activeModal) { activeModal.remove(); activeModal = null; }
      var posAbbr = abbreviatePos(item.pos);
      var hintText = String(item.hint || '').trim();
      if (posAbbr && hintText) {
        hintText = hintText.charAt(0).toLowerCase() + hintText.slice(1);
      }
      var hintHtml = (posAbbr ? '<em class="vocab-hint-pos">' + escapeHtml(posAbbr) + '</em> ' : '') + escapeHtml(hintText);
      var modal = document.createElement('div');
      modal.id = 'active-hint-modal';
      modal.className = 'vocab-hint-modal';
      modal.innerHTML =
        '<div class="dict-header" style="border-bottom:1px solid var(--ink-rule);margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
          '<span class="dict-word" style="color:var(--ink-main);font-size:19px;font-weight:700;">' + escapeHtml(item.word) + '</span>' +
          buildVocabActionButtonsHtml(item) +
        '</div>' +
        '<div class="vocab-hint-row" style="color:var(--ink-main);font-size:14.5px;line-height:1.48;"><span>' + hintHtml + '</span></div>';
      modal.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        closeActiveModal();
      });
      document.body.appendChild(modal);
      vocabOverlay.classList.add('active', 'show');
      activeModal = modal;
    }

    function openDictModal(item, isCorrectFeedback) {
      if (!item) return;
      if (activeModal) { activeModal.remove(); activeModal = null; }
      var posAbbr = abbreviatePos(item.pos);
      var defText = String(item.def || '').trim();
      if (posAbbr && defText) {
        defText = defText.charAt(0).toLowerCase() + defText.slice(1);
      }
      var defHtml = (posAbbr ? '<em class="vocab-hint-pos">' + escapeHtml(posAbbr) + '</em> ' : '') + escapeHtml(defText);
      var modal = document.createElement('div');
      modal.className = 'vocab-dict-card vocab-modal-card ' + (isCorrectFeedback ? 'state-correct' : '');
      modal.innerHTML =
        '<div class="dict-header" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
          '<span style="display:inline-flex;align-items:baseline;gap:8px;min-width:0;">' +
            '<span class="dict-word" style="color:var(--ink-main);font-size:19px;font-weight:700;">' + escapeHtml(item.word) + '</span>' +
            (item.pos ? '<span class="dict-pos" style="color:var(--ink-main);">' + escapeHtml(item.pos) + '</span>' : '') +
          '</span>' +
          buildVocabActionButtonsHtml(item) +
        '</div>' +
        '<div class="dict-def" style="color:var(--ink-main);">' + defHtml + '</div>' +
        (item.sentence ? '<div class="dict-sentence" style="color:var(--ink-main);">&ldquo;' + escapeHtml(item.sentence) + '&rdquo;</div>' : '');
      modal.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        closeActiveModal();
      });
      document.body.appendChild(modal);
      vocabOverlay.classList.add('active', 'show');
      activeModal = modal;
    }

    function openWrongModal(item, wrongTargetItem) {
      if (activeModal) { activeModal.remove(); activeModal = null; }
      var modal = document.createElement('div');
      modal.className = 'vocab-dict-card vocab-modal-card state-wrong';
      modal.innerHTML =
        '<div class="dict-header"><span class="feedback-icon">' + SVG.cross + '</span> <strong>' + escapeHtml(ui.vocabWrongFeedback) + '</strong></div>' +
        '<div class="dict-def">' + escapeHtml(item.word) + ' &ne; ' + escapeHtml(formatWrongDef(wrongTargetItem.def)) + '</div>' +
        '<div class="vocab-hint-row" style="font-size:14.5px;line-height:1.48;"><span>' + escapeHtml(item.hint || '') + '</span></div>';
      modal.addEventListener('click', function () { closeActiveModal(); });
      document.body.appendChild(modal);
      vocabOverlay.classList.add('active', 'show');
      activeModal = modal;
    }

    function renderVocabPools() {
      if (!vocabPool || !vocabTargets) return;
      var items = data.vocab || [];
      var waiting = items.filter(function (it) { return completedVocab.indexOf(it.key) === -1; });
      var done = items.filter(function (it) { return completedVocab.indexOf(it.key) !== -1; });
      var allCompleted = waiting.length === 0 && done.length > 0;
      if (vocabContainer) {
        vocabContainer.classList.toggle('is-all-completed', allCompleted);
      }

      // Balance waiting chips into clean row(s)
      vocabPool.innerHTML = '';
      if (waiting.length > 0) {
        var row = document.createElement('div');
        row.className = 'vocab-pool-row';
        waiting.forEach(function (item) {
          var chip = document.createElement('div');
          chip.className = 'vocab-chip';
          chip.setAttribute('draggable', 'true');
          chip.setAttribute('data-key', item.key);
          chip.textContent = item.word;
          bindChipEvents(chip, item);
          row.appendChild(chip);
        });
        vocabPool.appendChild(row);
      }

      // Show/hide targets that are still waiting
      vocabTargets.querySelectorAll('.vocab-target-card').forEach(function (card) {
        var key = card.getAttribute('data-target-key');
        card.style.display = completedVocab.indexOf(key) === -1 ? '' : 'none';
      });

      // Completed vocabulary list ("word, n. definition..." | Google Translate + 3 examples)
      if (done.length > 0) {
        vocabCompletedArea.style.display = '';
        vocabCompletedPool.innerHTML = '';
        var completedList = document.createElement('div');
        completedList.className = 'vocab-completed-list';
        done.forEach(function (item) {
          var itemRow = document.createElement('div');
          itemRow.className = 'vocab-completed-item';

          var checkEl = document.createElement('span');
          checkEl.className = 'vocab-completed-check';
          checkEl.setAttribute('aria-hidden', 'true');
          checkEl.innerHTML = SVG.check;

          var textEl = document.createElement('div');
          textEl.className = 'vocab-completed-text';

          var wordEl = document.createElement('strong');
          wordEl.className = 'vocab-completed-word';
          wordEl.textContent = item.word;
          textEl.appendChild(wordEl);

          var posAbbr = abbreviatePos(item.pos);
          if (posAbbr) {
            textEl.appendChild(document.createTextNode(', '));
            var posEl = document.createElement('em');
            posEl.className = 'vocab-completed-pos';
            posEl.textContent = posAbbr;
            textEl.appendChild(posEl);
            if (item.def) textEl.appendChild(document.createTextNode(' '));
          } else if (item.def) {
            textEl.appendChild(document.createTextNode(' — '));
          }

          if (item.def) {
            var defText = String(item.def).trim().replace(/\.+$/, '');
            if (defText) {
              defText = defText.charAt(0).toLowerCase() + defText.slice(1);
            }
            var defEl = document.createElement('span');
            defEl.className = 'vocab-completed-def';
            defEl.textContent = defText;
            textEl.appendChild(defEl);
          }

          var actionsEl = document.createElement('span');
          actionsEl.className = 'vocab-completed-actions';

          var translateLabel = ui.vocabTranslateWord || 'Google Translate';
          var translateLink = document.createElement('a');
          translateLink.className = 'vocab-completed-btn';
          translateLink.href = buildVocabTranslateUrl(item.word, lang);
          translateLink.target = '_blank';
          translateLink.rel = 'noopener noreferrer';
          translateLink.title = translateLabel;
          translateLink.setAttribute('aria-label', translateLabel);
          translateLink.innerHTML = SVG.translate;

          var examplesLabel = ui.vocabExamplesWord || ui.vocabLookupWord;
          var examplesLink = document.createElement('a');
          examplesLink.className = 'vocab-completed-btn';
          examplesLink.href = buildVocabLookupUrl(item.word, i18n.name);
          examplesLink.target = '_blank';
          examplesLink.rel = 'noopener noreferrer';
          examplesLink.title = examplesLabel;
          examplesLink.setAttribute('aria-label', examplesLabel);
          examplesLink.innerHTML = SVG.lookup;

          actionsEl.appendChild(translateLink);
          actionsEl.appendChild(examplesLink);
          itemRow.appendChild(checkEl);
          itemRow.appendChild(textEl);
          itemRow.appendChild(actionsEl);
          completedList.appendChild(itemRow);
        });
        vocabCompletedPool.appendChild(completedList);
      } else {
        vocabCompletedArea.style.display = 'none';
        vocabCompletedPool.innerHTML = '';
      }
    }

    var draggedKey = null;
    function handleVocabDrop(chipKey, targetKey) {
      if (!chipKey || !targetKey) return;
      var chipItem = vocabData[chipKey];
      var targetItem = vocabData[targetKey];
      if (!chipItem || !targetItem) return;

      if (chipKey === targetKey) {
        if (completedVocab.indexOf(chipKey) === -1) {
          completedVocab.push(chipKey);
          saveState();
        }
        renderVocabPools();
        openDictModal(chipItem, true);
      } else {
        openWrongModal(chipItem, targetItem);
      }
    }

    function bindChipEvents(chip, item) {
      var didDrag = false;
      chip.addEventListener('click', function (e) {
        if (didDrag || e.shiftKey) { didDrag = false; return; }
        openHintModal(item);
      });

      // Desktop HTML5 drag-and-drop
      chip.addEventListener('dragstart', function (e) {
        didDrag = true;
        draggedKey = item.key;
        if (vocabTargets) vocabTargets.classList.add('vocab-dragging-active');
        try { e.dataTransfer.setData('text/plain', item.key); } catch (err) {}
        requestAnimationFrame(function () {
          if (draggedKey === item.key) chip.classList.add('dragging');
        });
      });
      chip.addEventListener('dragend', function () {
        chip.classList.remove('dragging');
        if (vocabTargets) vocabTargets.classList.remove('vocab-dragging-active');
        draggedKey = null;
        setTimeout(function () { didDrag = false; }, 50);
      });

      // Mobile touch drag with 8px threshold & 25ms haptic
      var touchActive = false;
      var touchDragging = false;
      var startX = 0;
      var startY = 0;
      var avatar = null;
      var lastOverCard = null;

      chip.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) return;
        touchActive = true;
        touchDragging = false;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }, { passive: true });

      chip.addEventListener('touchmove', function (e) {
        if (!touchActive || e.touches.length !== 1) return;
        var t = e.touches[0];
        var dx = t.clientX - startX;
        var dy = t.clientY - startY;
        if (!touchDragging && Math.hypot(dx, dy) > 8) {
          touchDragging = true;
          didDrag = true;
          try { if (navigator.vibrate) navigator.vibrate(25); } catch (err) {}
          avatar = chip.cloneNode(true);
          avatar.classList.add('vocab-touch-avatar');
          avatar.style.position = 'fixed';
          avatar.style.zIndex = '9999';
          avatar.style.pointerEvents = 'none';
          document.body.appendChild(avatar);
          chip.classList.add('dragging');
          if (vocabTargets) vocabTargets.classList.add('vocab-dragging-active');
        }
        if (touchDragging) {
          e.preventDefault();
          avatar.style.left = (t.clientX - 40) + 'px';
          avatar.style.top = (t.clientY - 18) + 'px';
          var el = document.elementFromPoint(t.clientX, t.clientY);
          var card = el && el.closest ? el.closest('.vocab-target-card') : null;
          if (lastOverCard && lastOverCard !== card) lastOverCard.classList.remove('drag-over');
          if (card) card.classList.add('drag-over');
          lastOverCard = card;
        }
      }, { passive: false });

      chip.addEventListener('touchend', function () {
        if (!touchActive) return;
        touchActive = false;
        if (touchDragging) {
          if (avatar) { avatar.remove(); avatar = null; }
          chip.classList.remove('dragging');
          if (vocabTargets) vocabTargets.classList.remove('vocab-dragging-active');
          if (lastOverCard) {
            var targetKey = lastOverCard.getAttribute('data-target-key');
            lastOverCard.classList.remove('drag-over');
            lastOverCard = null;
            handleVocabDrop(item.key, targetKey);
          }
        }
        touchDragging = false;
      });
    }

    if (vocabTargets) {
      vocabTargets.querySelectorAll('.vocab-target-card').forEach(function (card) {
        card.addEventListener('dragover', function (e) {
          e.preventDefault();
          card.classList.add('drag-over');
        });
        card.addEventListener('dragleave', function () {
          card.classList.remove('drag-over');
        });
        card.addEventListener('drop', function (e) {
          e.preventDefault();
          card.classList.remove('drag-over');
          var key = draggedKey;
          try { key = key || e.dataTransfer.getData('text/plain'); } catch (err) {}
          handleVocabDrop(key, card.getAttribute('data-target-key'));
        });
      });
    }

    renderVocabPools();

    // Clickable inline .vocab-in-text spans
    var vocabSpans = sheet.querySelectorAll('.vocab-in-text');
    var vocabKeyCounts = {};
    vocabSpans.forEach(function (span) {
      var k = span.getAttribute('data-key');
      if (k) vocabKeyCounts[k] = (vocabKeyCounts[k] || 0) + 1;
    });
    vocabSpans.forEach(function (span, idx) {
      var key = span.getAttribute('data-key');
      var visitId = key ? (key + '#' + idx) : '';
      if (key && (visitedVocab[visitId] || (vocabKeyCounts[key] === 1 && visitedVocab[key]) || completedVocab.indexOf(key) !== -1)) {
        span.classList.add('is-visited');
      }
      span.addEventListener('click', function (e) {
        if (e.shiftKey || hasActiveSelection()) return;
        var item = vocabData[key];
        if (!item) return;
        visitedVocab[visitId] = true;
        span.classList.add('is-visited');
        saveState();
        if (completedVocab.indexOf(key) !== -1) openDictModal(item, false);
        else openHintModal(item);
      });
    });

    // Clickable inline .grammar-in-text spans
    sheet.querySelectorAll('.grammar-in-text').forEach(function (span, idx) {
      var gkey = span.getAttribute('data-gkey');
      var visitId = gkey ? (gkey + '#' + idx) : '';
      if (gkey && visitedGrammar[visitId]) span.classList.add('is-visited');
      span.addEventListener('click', function (e) {
        if (e.shiftKey || hasActiveSelection()) return;
        var ex = grammarExamples[gkey];
        if (!ex) return;
        visitedGrammar[visitId] = true;
        span.classList.add('is-visited');
        saveState();
        if (activeModal) { activeModal.remove(); activeModal = null; }
        var heading = ex.word || ex.title || span.textContent;
        var gloss = ex.gloss || ex.rule || '';
        var examplesHtml = '';
        if (Array.isArray(ex.examples) && ex.examples.length > 0) {
          examplesHtml = '<ul class="grammar-examples-list" style="margin:10px 0 0 18px;padding:0;line-height:1.55;">' +
            ex.examples.map(function (line) { return '<li style="margin-bottom:6px;">' + line + '</li>'; }).join('') +
            '</ul>';
        } else if (ex.note) {
          examplesHtml = '<div class="dict-sentence">' + escapeHtml(ex.note) + '</div>';
        }
        var lookupUrl = buildVocabLookupUrl(heading, i18n.name);
        var modal = document.createElement('div');
        modal.id = 'active-hint-modal';
        modal.className = 'vocab-hint-modal';
        modal.innerHTML =
          '<div class="dict-header" style="border-bottom:1px solid var(--ink-rule);margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;">' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<span class="dict-word" style="color:var(--lang-color);font-size:19px;font-weight:700;">' + escapeHtml(heading) + '</span>' +
              '<a href="' + escapeHtml(lookupUrl) + '" target="_blank" rel="noopener noreferrer" class="lookup-btn" title="' + escapeHtml(ui.vocabLookupWord) + '" aria-label="' + escapeHtml(ui.vocabLookupWord) + '">' + SVG.lookup + '</a>' +
            '</div>' +
          '</div>' +
          (gloss ? '<div class="dict-def">' + escapeHtml(gloss) + '</div>' : '') +
          examplesHtml;
        modal.addEventListener('click', function (ev) {
          if (ev.target.closest('a')) return;
          closeActiveModal();
        });
        document.body.appendChild(modal);
        vocabOverlay.classList.add('active', 'show');
        activeModal = modal;
      });
    });

    // =========================================================================
    // 13. WORD BOOKMARKS (Shift + Double-Click)
    // =========================================================================
    var bookmarkWords = [];
    function indexBookmarkableWords() {
      var containers = sheet.querySelectorAll('.reading-content, .question-text, .discussion-questions li, .terms-list li');
      var idx = 0;
      containers.forEach(function (container) {
        var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
        var nodes = [];
        var n;
        while ((n = walker.nextNode())) {
          if (!n.nodeValue || !n.nodeValue.trim()) continue;
          if (n.parentElement && n.parentElement.closest('button, a, .vocab-chip, .reading-bookmark, .reading-word')) continue;
          nodes.push(n);
        }
        nodes.forEach(function (textNode) {
          var frag = document.createDocumentFragment();
          var parts = textNode.nodeValue.split(/(\s+)/);
          parts.forEach(function (part) {
            if (!part || /^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              var span = document.createElement('span');
              span.className = 'reading-word';
              span.setAttribute('data-word-idx', String(idx++));
              span.textContent = part;
              bookmarkWords.push(span);
              frag.appendChild(span);
            }
          });
          textNode.parentNode.replaceChild(frag, textNode);
        });
      });
    }

    function updateBookmarkJumpButtons() {
      var has = readingBookmarks.length > 0;
      document.querySelectorAll('.jump-bookmark-btn').forEach(function (btn) {
        btn.classList.toggle('show', has);
      });
    }

    function renderBookmarks() {
      bookmarkWords.forEach(function (span) {
        var existing = span.querySelector('.reading-bookmark');
        if (existing) existing.remove();
        span.classList.remove('has-bookmark');
      });
      readingBookmarks.forEach(function (idx) {
        var span = bookmarkWords[idx];
        if (!span) return;
        span.classList.add('has-bookmark');
        var mark = document.createElement('span');
        mark.className = 'reading-bookmark';
        mark.innerHTML = SVG.bookmark;
        mark.addEventListener('click', function (e) {
          e.stopPropagation();
          readingBookmarks = readingBookmarks.filter(function (b) { return b !== idx; });
          saveState();
          renderBookmarks();
        });
        span.insertBefore(mark, span.firstChild);
      });
      updateBookmarkJumpButtons();
    }

    indexBookmarkableWords();
    renderBookmarks();

    sheet.addEventListener('dblclick', function (e) {
      if (!e.shiftKey) return;
      var wordSpan = e.target.closest ? e.target.closest('.reading-word') : null;
      if (!wordSpan) return;
      var idx = Number(wordSpan.getAttribute('data-word-idx'));
      if (!Number.isInteger(idx)) return;
      if (readingBookmarks.indexOf(idx) === -1) {
        readingBookmarks.push(idx);
        readingBookmarks.sort(function (a, b) { return a - b; });
        saveState();
        renderBookmarks();
      }
      clearSelection();
    });

    document.querySelectorAll('.jump-bookmark-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!readingBookmarks.length) return;
        var offset = window.innerWidth <= MOBILE_BP ? 80 : 72;
        var curY = window.pageYOffset + offset;
        var targets = readingBookmarks
          .map(function (idx) { return bookmarkWords[idx]; })
          .filter(Boolean)
          .map(function (el) { return el.getBoundingClientRect().top + window.pageYOffset; })
          .sort(function (a, b) { return a - b; });
        if (!targets.length) return;
        var nextY = targets.find(function (y) { return y > curY + 8; });
        if (nextY === undefined) nextY = targets[0];
        snappyScrollTo(nextY - offset);
      });
    });

    // =========================================================================
    // 14. RESET ANSWERS (IN-PLACE CONFIRMATION, 8s AUTO-REVERT)
    // =========================================================================
    var resetBtn = document.getElementById('reset-btn');
    var resetConfirmBox = document.getElementById('reset-confirm-box');
    var resetCancelBtn = document.getElementById('reset-cancel-btn');
    var resetConfirmBtn = document.getElementById('reset-confirm-btn');
    var resetTimer = null;

    function cancelReset() {
      clearTimeout(resetTimer);
      resetConfirmBox.style.display = 'none';
      resetBtn.style.display = '';
    }

    if (resetBtn && resetConfirmBox) {
      resetBtn.addEventListener('click', function () {
        resetBtn.style.display = 'none';
        resetConfirmBox.style.display = 'inline-flex';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(cancelReset, 8000);
      });
      if (resetCancelBtn) resetCancelBtn.addEventListener('click', cancelReset);
      if (resetConfirmBtn) {
        resetConfirmBtn.addEventListener('click', function () {
          try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
          window.scrollTo(0, 0);
          window.location.reload();
        });
      }
    }

    // Trigger mobile incoming whoosh if navigated from catalog
    runIncomingWhoosh();
  };
})();
