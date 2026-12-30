(function() {
  const SITE_NOTES_BASE = 'https://language-learning-activities.vercel.app/notes';
  window.NOTES_SESSION_DATA = window.NOTES_SESSION_DATA || {};
  const pendingSessionLoads = new Map();
  let activeRouteToken = 0;
  const PAGE_BASE_TITLE = 'Language Improvement Notes';
  const CATEGORIES = [
    { key: 'corrections', label: 'Corrections' },
    { key: 'vocabulary', label: 'Vocabulary' },
    { key: 'pronunciation', label: 'Pronunciation' }
  ];

  const CHAIN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
  const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  const CLOSE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  const WRONG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  const RIGHT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  const EXAMPLES_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="20" y2="18"></line></svg>';
  const RELOAD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"></path><polyline points="21 3 21 9 15 9"></polyline></svg>';
  const GOOGLE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"></path><path d="m4 14 6-6 2-3"></path><path d="M2 5h12"></path><path d="M7 2h1"></path><path d="m22 22-5-10-5 10"></path><path d="M14 18h6"></path></svg>';
  const THINKING_ICON_SRC = (window.location.protocol === 'file:') ? '../images/icon-thinking.png' : '/images/icon-thinking.png';
  const THINKING_SVG = '<img class="status-icon-thinking" src="' + THINKING_ICON_SRC + '" alt="" aria-hidden="true">';
  const MORE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="20" y2="18"></line></svg>';
  const STAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
  const TRASH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
  const CLOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15.5 14"></polyline></svg>';
  const CLOCK_WAIT_SVG = '<svg class="status-icon-clock-wait" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="#facc15" stroke="#a16207" stroke-width="1.5"></circle><circle cx="12" cy="12" r="7.2" fill="#fef08a" opacity="0.55"></circle><polyline points="12 7 12 12.2 15.8 14.3" stroke="#713f12" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></polyline><circle cx="12" cy="12.2" r="1.2" fill="#713f12"></circle></svg>';
  const SEARCH_SVG = '<svg class="user-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
  const WAIT_DURATION_MS = 5 * 60 * 1000;
  const DEFAULT_USEFUL_RANK = 2.5;
  const MEDAL_SVG = '<svg class="status-icon-medal" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.5 1.5h4.2l2.9 7.8h-3.1L5.5 1.5z" fill="#2563eb" stroke="#1e3a8a" stroke-width="0.9" stroke-linejoin="round"></path><path d="M18.5 1.5h-4.2l-2.9 7.8h3.1l4-7.8z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="0.9" stroke-linejoin="round"></path><rect x="9.6" y="8.4" width="4.8" height="2" rx="0.9" fill="#d97706" stroke="#92400e" stroke-width="0.8"></rect><circle cx="12" cy="15.9" r="6.7" fill="#f59e0b" stroke="#b45309" stroke-width="1.2"></circle><circle cx="12" cy="15.9" r="5" fill="#fbbf24" stroke="#fde68a" stroke-width="0.8"></circle><path d="M12 12.2l1.08 2.19 2.42.35-1.75 1.71.41 2.41L12 17.72l-2.16 1.14.41-2.41-1.75-1.71 2.42-.35L12 12.2z" fill="#fffbeb" stroke="#b45309" stroke-width="0.6" stroke-linejoin="round"></path></svg>';
  const HAMMER_SVG = '<svg class="status-icon-hammer" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g transform="rotate(45 12 12)"><rect x="10.7" y="10.0" width="2.6" height="16.2" rx="1.25" fill="#d97706" stroke="#78350f" stroke-width="1.05"></rect><line x1="11.6" y1="11.6" x2="11.6" y2="24.8" stroke="#fbbf24" stroke-width="0.8" stroke-linecap="round" opacity="0.65"></line><path d="M6.0 3.8H18.0L19.4 5.2V9.4L18.0 10.8H6.0L4.6 9.4V5.2L6.0 3.8Z" fill="#7c8ea4" stroke="#1e293b" stroke-width="1.15" stroke-linejoin="round"></path><path d="M6.0 3.8H7.2V10.8H6.0L4.6 9.4V5.2L6.0 3.8Z" fill="#475569" stroke="#1e293b" stroke-width="0.9" stroke-linejoin="round"></path><path d="M18.0 3.8H16.8V10.8H18.0L19.4 9.4V5.2L18.0 3.8Z" fill="#475569" stroke="#1e293b" stroke-width="0.9" stroke-linejoin="round"></path><line x1="8.4" y1="5.6" x2="15.6" y2="5.6" stroke="#e2e8f0" stroke-width="1.2" stroke-linecap="round"></line></g></svg>';
  const PAGE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line></svg>';
  const COPY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  const USERS_SVG = '<svg class="breadcrumb-users-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';

  function buildExampleLangSuffix(targetLangName, nativeLangName) {
    if (targetLangName && nativeLangName && nativeLangName !== targetLangName) {
      return ', for each example, once in ' + targetLangName + ' and once in ' + nativeLangName;
    }
    if (targetLangName) return ' in ' + targetLangName;
    return '';
  }

  const EXAMPLE_PROMPT_BUILDERS = [
    function(phrase, targetLangName, nativeLangName) { return 'give me 3 example sentences with "' + phrase + '"' + buildExampleLangSuffix(targetLangName, nativeLangName); },
    function(phrase, targetLangName, nativeLangName) { return 'produce 3 natural example sentences using "' + phrase + '"' + buildExampleLangSuffix(targetLangName, nativeLangName); },
    function(phrase, targetLangName, nativeLangName) { return 'create 3 clear example sentences using "' + phrase + '"' + buildExampleLangSuffix(targetLangName, nativeLangName); },
    function(phrase, targetLangName, nativeLangName) { return 'write 3 everyday example sentences with "' + phrase + '"' + buildExampleLangSuffix(targetLangName, nativeLangName); },
    function(phrase, targetLangName, nativeLangName) { return 'show me 3 practical example sentences with "' + phrase + '"' + buildExampleLangSuffix(targetLangName, nativeLangName); }
  ];

  function isLocalHost() {
    const host = (window.location.hostname || '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]' || host === '::1' || host.endsWith('.local');
  }

  function isHttpProtocol() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function useCleanPaths() {
    return isHttpProtocol() && !isLocalHost();
  }

  // Fix site nav links: root-relative on http(s) so SPA depth changes never break them, relative index.html on file:///
  const backLink = document.getElementById('back-link');
  const notesNavLink = document.getElementById('notes-nav-link');
  if (window.location.protocol === 'file:') {
    if (backLink) backLink.setAttribute('href', '../index.html');
    if (notesNavLink) notesNavLink.setAttribute('href', 'index.html');
  } else {
    if (backLink) backLink.setAttribute('href', '/');
    if (notesNavLink) notesNavLink.setAttribute('href', useCleanPaths() ? '/notes' : '/notes/');
  }

  // Theme toggle (persisted in site_theme)
  const themeBtn = document.getElementById('theme-toggle-btn');
  function updateThemeBtnLabel() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    themeBtn.setAttribute('title', label);
    themeBtn.setAttribute('aria-label', label);
  }
  updateThemeBtnLabel();
  themeBtn.addEventListener('click', function() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.setItem('site_theme', 'light'); } catch (e) {}
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      try { localStorage.setItem('site_theme', 'dark'); } catch (e) {}
    }
    updateThemeBtnLabel();
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatPronunciationText(text) {
    const raw = String(text || '');
    const wrapped = /[\[\]]/.test(raw) ? raw : '[' + raw + ']';
    return escapeHtml(wrapped)
      .replace(/\((in|en|an|on)\)/gi, '<em class="pronun-nasal">$1</em>')
      .replace(/([\[\]])/g, '<span class="pronun-bracket">$1</span>');
  }

  function formatTaggedLine(line, isPronunciation) {
    const prefixMatch = line.match(/^(NOTE|BETTER|HIGHER REGISTER):\s*(.*)$/i);
    if (prefixMatch) {
      const bodyHtml = isPronunciation ? formatPronunciationText(prefixMatch[2]) : escapeHtml(prefixMatch[2]);
      return (
        '<span class="note-tagged-row">' +
          '<span class="note-tag">' + escapeHtml(prefixMatch[1].toUpperCase()) + ':</span>' +
          '<span class="note-tagged-text">' + bodyHtml + '</span>' +
        '</span>'
      );
    }
    return isPronunciation ? formatPronunciationText(line) : escapeHtml(line);
  }

  function formatBackHtml(backText, isCorrection, isPronunciation) {
    const lines = String(backText || '').split('\n').map(function(l) { return l.trim(); }).filter(Boolean);
    if (lines.length === 0) return '';
    let html = '';
    html += '<div class="note-back-main"><span class="correction-mark correction-mark-right" aria-label="Correct" title="Correct">' + RIGHT_SVG + '</span><span class="correction-text">' + formatTaggedLine(lines[0], isPronunciation) + '</span></div>';
    for (let i = 1; i < lines.length; i++) {
      html += '<div class="note-back-extra">' + formatTaggedLine(lines[i], isPronunciation) + '</div>';
    }
    return html;
  }

  const breadcrumbBarEl = document.getElementById('breadcrumb-bar');
  const breadcrumbEl = document.getElementById('breadcrumb');
  const viewContainerEl = document.getElementById('view-container');
  const footerEl = document.getElementById('handout-footer');
  const resetProgressBtn = document.getElementById('reset-progress-btn');
  const setAllLearnedBtn = document.getElementById('set-all-learned-btn');
  const permalinkBtn = document.getElementById('activity-permalink-btn');
  const permalinkContent = document.getElementById('activity-permalink-content');
  const confirmModalOverlay = document.getElementById('confirm-modal-overlay');
  const confirmModalBox = confirmModalOverlay ? confirmModalOverlay.querySelector('.confirm-modal') : null;
  const confirmModalTitle = document.getElementById('confirm-modal-title');
  const confirmModalBody = document.getElementById('confirm-modal-body');
  const confirmModalCancelBtn = document.getElementById('confirm-modal-cancel');
  const confirmModalConfirmBtn = document.getElementById('confirm-modal-confirm');
  const rawNotesModalOverlay = document.getElementById('raw-notes-modal-overlay');
  const rawNotesPaper = document.getElementById('raw-notes-paper');
  const rawNotesContent = document.getElementById('raw-notes-content');
  const rawNotesCopyBtn = document.getElementById('raw-notes-copy-btn');
  const rawNotesCloseBtn = document.getElementById('raw-notes-close-btn');

  let currentRoute = { user: null, date: null };
  let permalinkTimers = [];
  let resetProgressHandler = null;
  let setAllLearnedHandler = null;
  let pendingConfirmAction = null;
  let confirmModalReturnFocusEl = null;
  let confirmModalOpenedAt = 0;
  let currentRawNotesText = '';
  let rawNotesReturnFocusEl = null;
  let rawNotesCopyTimer = null;
  let rawNotesPointerDownInPaper = false;
  let breadcrumbProgressEl = null;
  let breadcrumbTrackEl = null;
  let breadcrumbDateEl = null;
  let breadcrumbUserLinkEl = null;
  let pendingCompletionTimer = null;
  let activeWaitInterval = null;

  function cancelPendingCompletion() {
    if (pendingCompletionTimer !== null) {
      clearTimeout(pendingCompletionTimer);
      pendingCompletionTimer = null;
    }
  }

  function clearActiveWaitInterval() {
    if (activeWaitInterval !== null) {
      clearInterval(activeWaitInterval);
      activeWaitInterval = null;
    }
  }

  function closeConfirmModal(restoreFocus) {
    if (!confirmModalOverlay || !confirmModalOverlay.classList.contains('is-open')) return;
    confirmModalOverlay.classList.remove('is-open');
    confirmModalOverlay.classList.remove('is-anchored');
    confirmModalOverlay.setAttribute('aria-hidden', 'true');
    if (confirmModalBox) {
      confirmModalBox.style.left = '';
      confirmModalBox.style.top = '';
    }
    pendingConfirmAction = null;
    const returnEl = confirmModalReturnFocusEl || resetProgressBtn;
    confirmModalReturnFocusEl = null;
    if (restoreFocus && returnEl && returnEl.isConnected && !returnEl.disabled && returnEl.style.display !== 'none') {
      returnEl.focus();
    }
  }

  function getConfirmModalAnchor(triggerEvent) {
    if (
      triggerEvent &&
      typeof triggerEvent.clientX === 'number' &&
      typeof triggerEvent.clientY === 'number' &&
      (triggerEvent.clientX !== 0 || triggerEvent.clientY !== 0)
    ) {
      return { x: triggerEvent.clientX, y: triggerEvent.clientY };
    }
    const targetEl = (triggerEvent && triggerEvent.currentTarget && triggerEvent.currentTarget.getBoundingClientRect)
      ? triggerEvent.currentTarget
      : (resetProgressBtn && resetProgressBtn.style.display !== 'none' ? resetProgressBtn : null);
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
    }
    return null;
  }

  function openConfirmModal(config, onConfirm, triggerEvent) {
    if (!confirmModalOverlay) return;
    const opts = (typeof config === 'string')
      ? { title: 'Are you sure?', message: config, confirmLabel: 'Confirm', confirmVariant: 'danger' }
      : (config || {});
    if (confirmModalTitle) {
      confirmModalTitle.textContent = opts.title || 'Are you sure?';
    }
    confirmModalBody.textContent = opts.message || '';
    if (confirmModalConfirmBtn) {
      confirmModalConfirmBtn.textContent = opts.confirmLabel || 'Confirm';
      confirmModalConfirmBtn.classList.toggle('is-positive', opts.confirmVariant === 'positive');
    }
    confirmModalReturnFocusEl = (triggerEvent && triggerEvent.currentTarget) ? triggerEvent.currentTarget : null;
    pendingConfirmAction = onConfirm;
    confirmModalOpenedAt = Date.now();
    const anchor = getConfirmModalAnchor(triggerEvent);
    if (anchor && confirmModalBox) {
      confirmModalOverlay.classList.add('is-anchored');
    } else {
      confirmModalOverlay.classList.remove('is-anchored');
      if (confirmModalBox) {
        confirmModalBox.style.left = '';
        confirmModalBox.style.top = '';
      }
    }
    confirmModalOverlay.classList.add('is-open');
    confirmModalOverlay.setAttribute('aria-hidden', 'false');
    if (anchor && confirmModalBox) {
      const margin = 12;
      const gap = 14;
      const modalW = confirmModalBox.offsetWidth || 340;
      const modalH = confirmModalBox.offsetHeight || 160;
      const maxLeft = Math.max(margin, window.innerWidth - modalW - margin);
      const maxTop = Math.max(margin, window.innerHeight - modalH - margin);
      const left = Math.max(margin, Math.min(maxLeft, Math.round(anchor.x - modalW / 2)));
      let top = Math.round(anchor.y - modalH - gap);
      if (top < margin) {
        top = Math.round(anchor.y + gap);
      }
      top = Math.max(margin, Math.min(maxTop, top));
      confirmModalBox.style.left = left + 'px';
      confirmModalBox.style.top = top + 'px';
    }
    if (confirmModalCancelBtn) {
      confirmModalCancelBtn.focus();
    }
  }

  if (confirmModalCancelBtn) {
    confirmModalCancelBtn.addEventListener('click', function() {
      closeConfirmModal(true);
    });
  }

  if (confirmModalConfirmBtn) {
    confirmModalConfirmBtn.addEventListener('click', function() {
      if (Date.now() - confirmModalOpenedAt < 320) return;
      const action = pendingConfirmAction;
      closeConfirmModal(false);
      if (typeof action === 'function') {
        action();
      }
    });
  }

  if (confirmModalOverlay) {
    confirmModalOverlay.addEventListener('click', function(e) {
      if (e.target === confirmModalOverlay) {
        closeConfirmModal(true);
      }
    });
  }

  function resetRawNotesCopyBtn() {
    if (rawNotesCopyTimer !== null) {
      clearTimeout(rawNotesCopyTimer);
      rawNotesCopyTimer = null;
    }
    if (rawNotesCopyBtn) {
      rawNotesCopyBtn.classList.remove('is-copied');
      rawNotesCopyBtn.innerHTML = COPY_SVG + '<span>Copy to clipboard</span>';
    }
  }

  function closeRawNotesModal(restoreFocus) {
    if (!rawNotesModalOverlay || !rawNotesModalOverlay.classList.contains('is-open')) return;
    rawNotesModalOverlay.classList.remove('is-open');
    rawNotesModalOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    resetRawNotesCopyBtn();
    const returnEl = rawNotesReturnFocusEl;
    rawNotesReturnFocusEl = null;
    if (restoreFocus && returnEl && returnEl.isConnected) {
      returnEl.focus();
    }
  }

  function openRawNotesModal(rawText, triggerEl) {
    if (!rawNotesModalOverlay || !rawNotesContent) return;
    currentRawNotesText = String(rawText || '');
    rawNotesReturnFocusEl = triggerEl || null;
    rawNotesContent.textContent = currentRawNotesText;
    resetRawNotesCopyBtn();
    if (rawNotesPaper) {
      rawNotesPaper.scrollTop = 0;
    }
    rawNotesModalOverlay.classList.add('is-open');
    rawNotesModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (rawNotesCloseBtn) {
      rawNotesCloseBtn.focus();
    }
  }

  function copyTextWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function() {
        return legacyCopyText(text);
      });
    }
    return Promise.resolve(legacyCopyText(text));
  }

  function legacyCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  if (rawNotesCopyBtn) {
    rawNotesCopyBtn.addEventListener('click', function() {
      copyTextWithFallback(currentRawNotesText).then(function() {
        if (rawNotesCopyTimer !== null) {
          clearTimeout(rawNotesCopyTimer);
        }
        rawNotesCopyBtn.classList.add('is-copied');
        rawNotesCopyBtn.innerHTML = CHECK_SVG + '<span>Copied!</span>';
        rawNotesCopyTimer = setTimeout(function() {
          rawNotesCopyTimer = null;
          resetRawNotesCopyBtn();
        }, 1800);
      });
    });
  }

  if (rawNotesCloseBtn) {
    rawNotesCloseBtn.addEventListener('click', function() {
      closeRawNotesModal(true);
    });
  }

  if (rawNotesModalOverlay) {
    rawNotesModalOverlay.addEventListener('mousedown', function(e) {
      rawNotesPointerDownInPaper = Boolean(rawNotesPaper && rawNotesPaper.contains(e.target));
    });
    rawNotesModalOverlay.addEventListener('click', function(e) {
      const startedInPaper = rawNotesPointerDownInPaper;
      rawNotesPointerDownInPaper = false;
      if (startedInPaper) return;
      if (!rawNotesPaper || !rawNotesPaper.contains(e.target)) {
        closeRawNotesModal(true);
      }
    });
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      if (rawNotesModalOverlay && rawNotesModalOverlay.classList.contains('is-open')) {
        e.preventDefault();
        closeRawNotesModal(true);
        return;
      }
      if (confirmModalOverlay && confirmModalOverlay.classList.contains('is-open')) {
        e.preventDefault();
        closeConfirmModal(true);
      }
    }
  });

  if (resetProgressBtn) {
    resetProgressBtn.addEventListener('click', function(e) {
      if (typeof resetProgressHandler === 'function') {
        resetProgressHandler(e);
      }
    });
  }

  if (setAllLearnedBtn) {
    setAllLearnedBtn.addEventListener('click', function(e) {
      if (typeof setAllLearnedHandler === 'function') {
        setAllLearnedHandler(e);
      }
    });
  }

  function getCardLookupPhrase(item, categoryKey) {
    if (categoryKey === 'pronunciation') {
      return String(item.front || '').trim();
    }
    const firstLine = String(item.back || '').split('\n').map(function(l) { return l.trim(); }).filter(Boolean)[0] || '';
    return firstLine.replace(/^(NOTE|BETTER|HIGHER REGISTER|[A-Z][A-Z0-9 _-]{1,20}):\s*/i, '').trim() || String(item.front || '').trim();
  }

  function getLearnedStorageKey(user, date) {
    return 'notes_learned_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function getLegacyLearnedStorageKey(user, date) {
    return 'improve_learned_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function loadLearnedSet(user, date) {
    try {
      const key = getLearnedStorageKey(user, date);
      let raw = localStorage.getItem(key);
      if (!raw) {
        const legacyKey = getLegacyLearnedStorageKey(user, date);
        const legacyRaw = localStorage.getItem(legacyKey);
        if (legacyRaw) {
          raw = legacyRaw;
          try {
            localStorage.setItem(key, legacyRaw);
            localStorage.removeItem(legacyKey);
          } catch (e) {}
        }
      }
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch (e) {
      return new Set();
    }
  }

  function saveLearnedSet(user, date, learnedSet) {
    try {
      const key = getLearnedStorageKey(user, date);
      if (learnedSet.size === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(Array.from(learnedSet)));
      }
    } catch (e) {}
  }

  function getTestCountsStorageKey(user, date) {
    return 'notes_counts_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function loadTestCounts(user, date) {
    const counts = Object.create(null);
    try {
      const raw = localStorage.getItem(getTestCountsStorageKey(user, date));
      if (!raw) return counts;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.keys(parsed).forEach(function(k) {
          const n = parseInt(parsed[k], 10);
          if (n > 0) counts[k] = n;
        });
      }
    } catch (e) {}
    return counts;
  }

  function saveTestCounts(user, date, counts) {
    try {
      const key = getTestCountsStorageKey(user, date);
      const clean = {};
      let hasAny = false;
      Object.keys(counts).forEach(function(k) {
        const n = parseInt(counts[k], 10);
        if (n > 0) {
          clean[k] = n;
          hasAny = true;
        }
      });
      if (!hasAny) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(clean));
      }
    } catch (e) {}
  }

  function getWaitStorageKey(user, date) {
    return 'notes_wait_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function loadWaitMap(user, date) {
    const waits = Object.create(null);
    const now = Date.now();
    let pruned = false;
    try {
      const raw = localStorage.getItem(getWaitStorageKey(user, date));
      if (!raw) return waits;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.keys(parsed).forEach(function(k) {
          const expiresAt = Number(parsed[k]);
          if (Number.isFinite(expiresAt) && expiresAt > now) {
            waits[k] = expiresAt;
          } else {
            pruned = true;
          }
        });
      } else {
        pruned = true;
      }
      if (pruned) {
        saveWaitMap(user, date, waits);
      }
    } catch (e) {}
    return waits;
  }

  function saveWaitMap(user, date, waits) {
    try {
      const key = getWaitStorageKey(user, date);
      const now = Date.now();
      const clean = {};
      let hasAny = false;
      Object.keys(waits).forEach(function(k) {
        const expiresAt = Number(waits[k]);
        if (Number.isFinite(expiresAt) && expiresAt > now) {
          clean[k] = expiresAt;
          hasAny = true;
        }
      });
      if (!hasAny) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(clean));
      }
    } catch (e) {}
  }

  function getOpenCardsStorageKey(user, date) {
    return 'notes_open_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function getUsefulRanksStorageKey(user, date) {
    return 'notes_ranks_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function getHiddenCardsStorageKey(user, date) {
    return 'notes_hidden_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function getFavoritesStorageKey(user, date) {
    return 'notes_favorites_' + String(user || '').trim().toLowerCase() + '_' + String(date || '').trim();
  }

  function loadHiddenSet(user, date) {
    try {
      const raw = localStorage.getItem(getHiddenCardsStorageKey(user, date));
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.map(String));
    } catch (e) {}
    return new Set();
  }

  function saveHiddenSet(user, date, hiddenSet) {
    try {
      const key = getHiddenCardsStorageKey(user, date);
      if (!hiddenSet || hiddenSet.size === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(Array.from(hiddenSet)));
      }
    } catch (e) {}
  }

  function loadFavoritesSet(user, date) {
    try {
      const raw = localStorage.getItem(getFavoritesStorageKey(user, date));
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.map(String));
    } catch (e) {}
    return new Set();
  }

  function saveFavoritesSet(user, date, favSet) {
    try {
      const key = getFavoritesStorageKey(user, date);
      if (!favSet || favSet.size === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(Array.from(favSet)));
      }
    } catch (e) {}
  }

  function normalizeUsefulRank(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return DEFAULT_USEFUL_RANK;
    const clamped = Math.max(0, Math.min(5, num));
    return Math.round(clamped * 10) / 10;
  }

  function loadUsefulRanks(user, date) {
    const ranks = Object.create(null);
    try {
      const raw = localStorage.getItem(getUsefulRanksStorageKey(user, date));
      if (!raw) return ranks;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.keys(parsed).forEach(function(k) {
          const num = Number(parsed[k]);
          if (Number.isFinite(num)) {
            ranks[k] = normalizeUsefulRank(num);
          }
        });
      }
    } catch (e) {}
    return ranks;
  }

  function saveUsefulRanks(user, date, ranks) {
    try {
      const key = getUsefulRanksStorageKey(user, date);
      const clean = {};
      let hasAny = false;
      Object.keys(ranks).forEach(function(k) {
        const num = Number(ranks[k]);
        if (Number.isFinite(num)) {
          clean[k] = normalizeUsefulRank(num);
          hasAny = true;
        }
      });
      if (!hasAny) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(clean));
      }
    } catch (e) {}
  }

  function loadOpenCardsSet(user, date) {
    try {
      const raw = localStorage.getItem(getOpenCardsStorageKey(user, date));
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.map(String));
    } catch (e) {}
    return new Set();
  }

  function saveOpenCardsSet(user, date, openSet) {
    try {
      const key = getOpenCardsStorageKey(user, date);
      if (!openSet || openSet.size === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(Array.from(openSet)));
      }
    } catch (e) {}
  }

  function formatWaitCountdown(remainingMs) {
    const totalSecs = Math.max(1, Math.ceil(remainingMs / 1000));
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function getCatalog() {
    return Array.isArray(window.NOTES_CATALOG) ? window.NOTES_CATALOG : [];
  }

  function getSessionKey(user, date) {
    return String(user || '').trim().toLowerCase() + '/' + String(date || '').trim();
  }

  function getCachedSession(user, date) {
    const key = getSessionKey(user, date);
    if (window.NOTES_SESSION_DATA && Object.prototype.hasOwnProperty.call(window.NOTES_SESSION_DATA, key)) {
      return window.NOTES_SESSION_DATA[key] || null;
    }
    return null;
  }

  function loadSession(user, date) {
    const key = getSessionKey(user, date);
    const cached = getCachedSession(user, date);
    if (cached) return Promise.resolve(cached);
    if (pendingSessionLoads.has(key)) return pendingSessionLoads.get(key);

    const promise = new Promise(function(resolve, reject) {
      const script = document.createElement('script');
      script.async = true;
      script.src = encodeURIComponent(user) + '/' + encodeURIComponent(date) + '.js';

      function cleanup() {
        script.onload = null;
        script.onerror = null;
        pendingSessionLoads.delete(key);
      }

      script.onload = function() {
        cleanup();
        const loaded = getCachedSession(user, date);
        if (loaded) {
          resolve(loaded);
        } else {
          if (script.parentNode) script.parentNode.removeChild(script);
          reject(new Error('Session data missing for ' + key));
        }
      };

      script.onerror = function() {
        cleanup();
        if (script.parentNode) script.parentNode.removeChild(script);
        reject(new Error('Failed to load session script for ' + key));
      };

      document.head.appendChild(script);
    });

    pendingSessionLoads.set(key, promise);
    return promise;
  }

  function getUserCatalogData(user) {
    const catalog = getCatalog();
    if (!user || catalog.length === 0) return null;
    const target = String(user).trim().toLowerCase();
    return catalog.find(function(u) {
      return String(u.user || '').trim().toLowerCase() === target;
    }) || null;
  }

  function hasCatalogDate(userCatalogObj, date) {
    if (!userCatalogObj || !date || !Array.isArray(userCatalogObj.dates)) return false;
    const target = String(date).trim();
    return userCatalogObj.dates.indexOf(target) !== -1;
  }

  function buildHydratedUserObj(userCatalogObj, loadedDates) {
    return {
      user: userCatalogObj.user,
      nativeLang: userCatalogObj.nativeLang,
      targetLang: userCatalogObj.targetLang,
      activities: Array.isArray(userCatalogObj.activities) ? userCatalogObj.activities : [],
      dates: loadedDates
    };
  }

  function buildQueryString(user, date) {
    const params = new URLSearchParams();
    if (user) params.set('user', user);
    if (user && date) params.set('date', date);
    const qs = params.toString();
    return qs ? '?' + qs : '';
  }

  function buildPathSuffix(user, date) {
    if (!user) return '';
    let suffix = '/' + encodeURIComponent(user);
    if (date) suffix += '/' + encodeURIComponent(date);
    return suffix;
  }

  function buildHref(user, date) {
    if (useCleanPaths()) {
      return '/notes' + buildPathSuffix(user, date);
    }
    if (isHttpProtocol()) {
      return '/notes/' + buildQueryString(user, date);
    }
    return 'index.html' + buildQueryString(user, date);
  }

  function buildCanonicalPermalink(user, date) {
    return SITE_NOTES_BASE + buildPathSuffix(user, date);
  }

  function getRouteFromLocation() {
    try {
      let rawUser = null;
      let rawDate = null;
      if (isHttpProtocol()) {
        const cleanPath = (window.location.pathname || '').replace(/\/index\.html$/i, '').replace(/\/+$/, '');
        const pathMatch = cleanPath.match(/^\/notes(?:\/([^\/]+)(?:\/([^\/]+))?)?$/i);
        if (pathMatch) {
          rawUser = pathMatch[1] ? decodeURIComponent(pathMatch[1]) : null;
          rawDate = pathMatch[2] ? decodeURIComponent(pathMatch[2]) : null;
        }
      }
      if (!rawUser) {
        const params = new URLSearchParams(window.location.search);
        rawUser = params.get('user');
        rawDate = params.get('date');
      }
      const userCatalogObj = getUserCatalogData(rawUser);
      if (!userCatalogObj) return { user: null, date: null };
      if (rawDate && hasCatalogDate(userCatalogObj, rawDate)) {
        return { user: userCatalogObj.user, date: String(rawDate).trim() };
      }
      return { user: userCatalogObj.user, date: null };
    } catch (e) {
      return { user: null, date: null };
    }
  }

  function shouldHandleSpaClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    return isHttpProtocol();
  }

  function navigateTo(user, date, push) {
    const nextUrl = buildHref(user, date);
    const currentUrl = (window.location.pathname || '') + (window.location.search || '');
    if (push !== false && nextUrl !== currentUrl) {
      try {
        window.history.pushState({ user: user, date: date }, '', nextUrl);
      } catch (e) {}
    }
    renderRoute({ user: user, date: date });
  }

  function copyCurrentPermalink() {
    const url = buildCanonicalPermalink(currentRoute.user, currentRoute.date);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).catch(function() {
        fallbackCopyText(url);
      });
    } else {
      fallbackCopyText(url);
    }

    permalinkTimers.forEach(function(t) { clearTimeout(t); });
    permalinkTimers = [];

    if (!permalinkBtn || !permalinkContent) return;

    permalinkContent.classList.add('is-fading');
    permalinkTimers.push(setTimeout(function() {
      permalinkBtn.classList.add('is-copied');
      permalinkBtn.setAttribute('title', 'Link copied');
      permalinkContent.innerHTML = CHECK_SVG;
      permalinkContent.classList.remove('is-fading');
    }, 220));

    permalinkTimers.push(setTimeout(function() {
      permalinkContent.classList.add('is-fading');
    }, 2400));

    permalinkTimers.push(setTimeout(function() {
      permalinkBtn.classList.remove('is-copied');
      permalinkBtn.setAttribute('title', 'Copy link to this page');
      permalinkContent.innerHTML = CHAIN_SVG;
      requestAnimationFrame(function() {
        permalinkContent.classList.remove('is-fading');
      });
    }, 2640));
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  if (permalinkBtn) {
    permalinkBtn.addEventListener('click', copyCurrentPermalink);
  }

  const LANG_NAMES = {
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
  const VALID_LANG_CODES = new Set(Object.keys(LANG_NAMES));

  function applyLangStyle(el, targetLang, className) {
    const code = targetLang ? String(targetLang).trim().toLowerCase() : '';
    if (!VALID_LANG_CODES.has(code)) return;
    if (className) el.classList.add(className);
    el.style.setProperty('--item-lang-color', 'var(--lang-' + code + ')');
    if (code === 'pl') {
      el.style.setProperty('--item-lang-text', '#22201e');
    }
  }

  function makeBreadcrumbLink(label, user, date, targetLang) {
    const a = document.createElement('a');
    a.className = 'breadcrumb-item breadcrumb-link';
    a.href = buildHref(user, date);
    a.textContent = label;
    applyLangStyle(a, targetLang, 'breadcrumb-lang');
    a.addEventListener('click', function(e) {
      if (!shouldHandleSpaClick(e, user, date)) return;
      e.preventDefault();
      navigateTo(user, date, true);
    });
    return a;
  }

  function makeBreadcrumbCurrent(label, targetLang, extraClass) {
    const span = document.createElement('span');
    span.className = 'breadcrumb-item breadcrumb-current' + (extraClass ? ' ' + extraClass : '');
    span.setAttribute('aria-current', 'page');
    span.textContent = label;
    applyLangStyle(span, targetLang, 'breadcrumb-lang');
    return span;
  }

  function makeBreadcrumbTrack(progress, targetLang, isDateView) {
    const track = document.createElement('span');
    track.className = 'breadcrumb-track';
    applyLangStyle(track, targetLang, 'has-lang');
    breadcrumbTrackEl = track;
    if (progress && typeof progress.total === 'number') {
      const pctEl = document.createElement('span');
      pctEl.className = 'breadcrumb-progress' + (isDateView ? ' is-date-view' : '');
      breadcrumbProgressEl = pctEl;
      updateBreadcrumbProgress(progress.learned, progress.total, {
        isWaiting: Boolean(progress.isWaiting),
        minWaitRemainingMs: Number(progress.minWaitRemainingMs) || 0
      });
      track.appendChild(pctEl);
    } else {
      track.setAttribute('aria-hidden', 'true');
    }
    return track;
  }

  function getGreenRampRatio(pct) {
    if (pct <= 50) return 0;
    if (pct >= 100) return 1;
    return (pct - 50) / 50;
  }

  function updateBreadcrumbProgress(learned, total, options) {
    if (!breadcrumbProgressEl) return;
    const safeTotal = total > 0 ? total : 0;
    const safeLearned = learned > 0 ? Math.min(learned, safeTotal) : 0;
    const remaining = Math.max(0, safeTotal - safeLearned);
    const pct = safeTotal > 0 ? Math.round((safeLearned / safeTotal) * 100) : 0;
    const summary = safeLearned + ' of ' + safeTotal + ' learned';
    const isComplete = safeTotal > 0 && safeLearned === safeTotal;
    const deferCompletion = Boolean(options && options.deferCompletion);
    const celebrateMedal = Boolean(options && options.celebrateMedal);
    const showCompleteUi = isComplete && !deferCompletion;
    const isWaiting = Boolean(!showCompleteUi && options && options.isWaiting);
    const minWaitRemainingMs = Number(options && options.minWaitRemainingMs) || 0;
    const showWaitCountdown = isWaiting && minWaitRemainingMs > 0;
    const greenRatio = showCompleteUi ? 1 : getGreenRampRatio(pct);
    const isRamping = !showCompleteUi && greenRatio > 0;
    const waitText = showWaitCountdown ? formatWaitCountdown(minWaitRemainingMs) : '';
    const renderKey = showCompleteUi
      ? 'complete:' + safeLearned + ':' + (celebrateMedal ? '1' : '0')
      : showWaitCountdown
        ? 'wait:' + remaining + ':' + waitText
        : 'active:' + remaining;
    if (breadcrumbProgressEl.dataset.renderKey !== renderKey) {
      breadcrumbProgressEl.dataset.renderKey = renderKey;
      if (showCompleteUi) {
        const medalClass = celebrateMedal ? 'breadcrumb-medal is-celebrating' : 'breadcrumb-medal';
        breadcrumbProgressEl.innerHTML =
          '<span class="breadcrumb-progress-text">' + safeLearned + ' learned</span>' +
          '<span class="' + medalClass + '" aria-hidden="true">' + MEDAL_SVG + '</span>' +
          '<span class="breadcrumb-progress-compact">' + safeLearned + '</span>';
      } else if (showWaitCountdown) {
        breadcrumbProgressEl.innerHTML =
          '<span class="breadcrumb-progress-text is-dimmed">' + remaining + ' to go</span>' +
          '<span class="breadcrumb-progress-compact is-dimmed">' + remaining + '</span>' +
          '<span class="breadcrumb-wait-group" aria-label="Next testable in ' + waitText + '">' +
            '<span class="breadcrumb-waiting" aria-hidden="true">' + CLOCK_WAIT_SVG + '</span>' +
            '<span class="breadcrumb-wait-countdown">' + waitText + '</span>' +
          '</span>';
      } else {
        breadcrumbProgressEl.innerHTML =
          '<span class="breadcrumb-progress-text">' + remaining + ' to go</span>' +
          '<span class="breadcrumb-working" aria-hidden="true">' + HAMMER_SVG + '</span>' +
          '<span class="breadcrumb-progress-compact">' + remaining + '</span>';
      }
    }
    const statusLabel = showCompleteUi
      ? (safeLearned + ' learned')
      : showWaitCountdown
        ? (remaining + ' to go, wait ' + waitText)
        : (remaining + ' to go');
    breadcrumbProgressEl.title = summary;
    breadcrumbProgressEl.setAttribute('aria-label', statusLabel + ' (' + summary + ')');
    breadcrumbProgressEl.classList.toggle('is-complete', showCompleteUi);
    breadcrumbProgressEl.classList.toggle('is-waiting', showWaitCountdown);
    breadcrumbProgressEl.classList.toggle('is-ramping', isRamping);
    if (isRamping) {
      breadcrumbProgressEl.style.setProperty('--green-text-pct', Math.round(greenRatio * 90) + '%');
    } else {
      breadcrumbProgressEl.style.removeProperty('--green-text-pct');
    }
    if (breadcrumbTrackEl) {
      breadcrumbTrackEl.classList.toggle('is-complete', showCompleteUi);
    }
    if (breadcrumbDateEl) {
      breadcrumbDateEl.classList.toggle('is-complete', showCompleteUi);
    }
    if (breadcrumbUserLinkEl) {
      breadcrumbUserLinkEl.classList.toggle('is-complete', showCompleteUi);
      breadcrumbUserLinkEl.classList.toggle('is-waiting', isWaiting);
    }
  }

  function getUserProgress(userObj) {
    let learned = 0;
    let total = 0;
    let waitingCount = 0;
    let testableCount = 0;
    let minWaitRemainingMs = Infinity;
    if (userObj && Array.isArray(userObj.dates)) {
      userObj.dates.forEach(function(dateObj) {
        const p = getDateProgress(userObj.user, dateObj);
        learned += p.learned;
        total += p.total;
        waitingCount += p.waitingCount;
        testableCount += p.testableCount;
        if (p.waitingCount > 0 && p.minWaitRemainingMs > 0 && p.minWaitRemainingMs < minWaitRemainingMs) {
          minWaitRemainingMs = p.minWaitRemainingMs;
        }
      });
    }
    const isWaiting = total > 0 && learned < total && testableCount === 0 && waitingCount > 0;
    return {
      learned: learned,
      total: total,
      waitingCount: waitingCount,
      testableCount: testableCount,
      isWaiting: isWaiting,
      minWaitRemainingMs: isWaiting && Number.isFinite(minWaitRemainingMs) ? minWaitRemainingMs : 0
    };
  }

  function renderBreadcrumb(userObj, dateObj) {
    breadcrumbEl.innerHTML = '';
    breadcrumbProgressEl = null;
    breadcrumbTrackEl = null;
    breadcrumbDateEl = null;
    breadcrumbUserLinkEl = null;
    breadcrumbBarEl.style.display = '';
    if (!userObj) {
      const usersCurrent = makeBreadcrumbCurrent('', null);
      usersCurrent.classList.add('breadcrumb-users-link');
      usersCurrent.setAttribute('aria-label', 'Users');
      usersCurrent.innerHTML = USERS_SVG;
      breadcrumbEl.appendChild(usersCurrent);
      breadcrumbEl.appendChild(makeBreadcrumbTrack(null));
      return;
    }
    const usersCrumb = makeBreadcrumbLink('', null, null, null);
    usersCrumb.classList.add('breadcrumb-users-link');
    usersCrumb.setAttribute('aria-label', 'Users');
    usersCrumb.innerHTML = USERS_SVG;
    breadcrumbEl.appendChild(usersCrumb);
    if (!dateObj) {
      breadcrumbEl.appendChild(makeBreadcrumbCurrent(userObj.user, userObj.targetLang));
      breadcrumbEl.appendChild(makeBreadcrumbTrack(getUserProgress(userObj), userObj.targetLang, false));
      return;
    }
    const userCrumb = makeBreadcrumbLink(userObj.user, userObj.user, null, userObj.targetLang);
    userCrumb.classList.add('breadcrumb-user-back');
    const backTriangle = document.createElement('span');
    backTriangle.className = 'breadcrumb-back-indicator';
    backTriangle.setAttribute('aria-hidden', 'true');
    userCrumb.appendChild(backTriangle);
    breadcrumbUserLinkEl = userCrumb;
    breadcrumbEl.appendChild(userCrumb);
    const dateCrumb = makeBreadcrumbCurrent(dateObj.date, userObj.targetLang, 'breadcrumb-date');
    breadcrumbDateEl = dateCrumb;
    breadcrumbEl.appendChild(dateCrumb);
    breadcrumbEl.appendChild(makeBreadcrumbTrack(getDateProgress(userObj.user, dateObj), userObj.targetLang, true));
  }

  function renderUsersView() {
    document.title = PAGE_BASE_TITLE;
    footerEl.style.display = 'none';
    resetProgressHandler = null;
    setAllLearnedHandler = null;
    viewContainerEl.innerHTML = '';

    const catalog = getCatalog();
    if (catalog.length === 0) {
      viewContainerEl.innerHTML = '<div class="empty-state">No improvement notes found yet.</div>';
      return;
    }

    const groupsMap = new Map();
    catalog.forEach(function(userObj) {
      const rawCode = userObj.targetLang ? String(userObj.targetLang).trim().toLowerCase() : '';
      const code = Object.prototype.hasOwnProperty.call(LANG_NAMES, rawCode) ? rawCode : '';
      const label = code ? LANG_NAMES[code] : 'Other';
      if (!groupsMap.has(code)) {
        groupsMap.set(code, { code: code, label: label, users: [] });
      }
      groupsMap.get(code).users.push(userObj);
    });

    const groups = Array.from(groupsMap.values()).sort(function(a, b) {
      if (a.code === '' && b.code !== '') return 1;
      if (b.code === '' && a.code !== '') return -1;
      if (b.users.length !== a.users.length) return b.users.length - a.users.length;
      return a.label.localeCompare(b.label);
    });

    const columns = document.createElement('div');
    columns.className = 'user-lang-columns';

    groups.forEach(function(group) {
      const col = document.createElement('div');
      col.className = 'user-lang-column';

      const heading = document.createElement('div');
      heading.className = 'user-lang-heading';
      heading.textContent = group.label;
      col.appendChild(heading);

      group.users.forEach(function(userObj) {
        const link = document.createElement('a');
        link.className = 'nav-pill';
        link.href = buildHref(userObj.user, null);
        link.textContent = userObj.user;
        applyLangStyle(link, userObj.targetLang, 'nav-pill-lang');
        link.addEventListener('click', function(e) {
          if (!shouldHandleSpaClick(e, userObj.user, null)) return;
          e.preventDefault();
          navigateTo(userObj.user, null, true);
        });
        col.appendChild(link);
      });

      columns.appendChild(col);
    });

    viewContainerEl.appendChild(columns);
  }

  function getDateProgress(user, dateObj) {
    const learnedSet = loadLearnedSet(user, dateObj.date);
    const waitMap = loadWaitMap(user, dateObj.date);
    const hiddenSet = loadHiddenSet(user, dateObj.date);
    const now = Date.now();
    let total = 0;
    let learned = 0;
    let waitingCount = 0;
    let minWaitRemainingMs = Infinity;
    CATEGORIES.forEach(function(cat) {
      const items = Array.isArray(dateObj[cat.key]) ? dateObj[cat.key] : [];
      const seenFrontCounts = Object.create(null);
      items.forEach(function(item) {
        const frontKey = String(item.front || '');
        const dupIndex = seenFrontCounts[frontKey] || 0;
        seenFrontCounts[frontKey] = dupIndex + 1;
        const itemId = cat.key + '::' + frontKey + '::' + dupIndex;
        if (hiddenSet.has(itemId)) return;
        total++;
        if (learnedSet.has(itemId)) {
          learned++;
        } else {
          const expiresAt = Number(waitMap[itemId]);
          if (Number.isFinite(expiresAt) && expiresAt > now) {
            waitingCount++;
            const rem = expiresAt - now;
            if (rem < minWaitRemainingMs) {
              minWaitRemainingMs = rem;
            }
          }
        }
      });
    });
    const testableCount = Math.max(0, total - learned - waitingCount);
    const isWaiting = total > 0 && learned < total && testableCount === 0 && waitingCount > 0;
    return {
      learned: learned,
      total: total,
      waitingCount: waitingCount,
      testableCount: testableCount,
      isWaiting: isWaiting,
      minWaitRemainingMs: waitingCount > 0 && Number.isFinite(minWaitRemainingMs) ? minWaitRemainingMs : 0
    };
  }

  function formatFullEnglishDate(isoDate) {
    const m = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  function formatShortEnglishDate(isoDate) {
    const m = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(/,/g, '');
    } catch (e) {
      return '';
    }
  }

  function normalizeSearchText(str) {
    try {
      return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    } catch (e) {
      return String(str || '').toLowerCase();
    }
  }

  function collectUserFlashcards(userObj) {
    const entries = [];
    if (!userObj || !Array.isArray(userObj.dates)) return entries;
    userObj.dates.forEach(function(dateObj) {
      const learnedSet = loadLearnedSet(userObj.user, dateObj.date);
      const usefulRanks = loadUsefulRanks(userObj.user, dateObj.date);
      const hiddenSet = loadHiddenSet(userObj.user, dateObj.date);
      CATEGORIES.forEach(function(cat) {
        const items = Array.isArray(dateObj[cat.key]) ? dateObj[cat.key] : [];
        const seenFrontCounts = Object.create(null);
        items.forEach(function(item) {
          const frontKey = String(item.front || '');
          const dupIndex = seenFrontCounts[frontKey] || 0;
          seenFrontCounts[frontKey] = dupIndex + 1;
          const itemId = cat.key + '::' + frontKey + '::' + dupIndex;
          if (hiddenSet.has(itemId)) return;
          const rank = Object.prototype.hasOwnProperty.call(usefulRanks, itemId)
            ? normalizeUsefulRank(usefulRanks[itemId])
            : DEFAULT_USEFUL_RANK;
          const correctText = getCardLookupPhrase(item, cat.key);
          entries.push({
            date: String(dateObj.date || '').trim(),
            categoryKey: cat.key,
            itemId: itemId,
            front: frontKey,
            back: String(item.back || ''),
            correctText: correctText,
            isLearned: learnedSet.has(itemId),
            rank: rank,
            searchHaystack: normalizeSearchText(correctText)
          });
        });
      });
    });
    return entries;
  }

  function highlightSearchMatchHtml(text, rawQuery) {
    const source = String(text || '');
    const needle = normalizeSearchText(rawQuery);
    if (!needle) return escapeHtml(source);
    const normChars = [];
    const indexMap = [];
    for (let i = 0; i < source.length; i++) {
      const normChar = normalizeSearchText(source[i]);
      for (let j = 0; j < normChar.length; j++) {
        normChars.push(normChar[j]);
        indexMap.push(i);
      }
    }
    const normText = normChars.join('');
    const ranges = [];
    let searchFrom = 0;
    while (searchFrom <= normText.length - needle.length) {
      const foundAt = normText.indexOf(needle, searchFrom);
      if (foundAt === -1) break;
      const origStart = indexMap[foundAt];
      const origEnd = indexMap[foundAt + needle.length - 1] + 1;
      if (ranges.length > 0 && origStart <= ranges[ranges.length - 1][1]) {
        ranges[ranges.length - 1][1] = Math.max(ranges[ranges.length - 1][1], origEnd);
      } else {
        ranges.push([origStart, origEnd]);
      }
      searchFrom = foundAt + needle.length;
    }
    if (ranges.length === 0) return escapeHtml(source);
    let out = '';
    let cursor = 0;
    ranges.forEach(function(r) {
      if (r[0] > cursor) {
        out += escapeHtml(source.slice(cursor, r[0]));
      }
      out += '<mark class="user-search-hl">' + escapeHtml(source.slice(r[0], r[1])) + '</mark>';
      cursor = r[1];
    });
    if (cursor < source.length) {
      out += escapeHtml(source.slice(cursor));
    }
    return out;
  }

  function createTopLearnedPhraseCard(entry, userObj) {
    const phrase = String(entry.correctText || '').trim();
    const targetLang = userObj && userObj.targetLang;
    const card = document.createElement('div');
    card.className = 'top-learned-card';
    applyLangStyle(card, targetLang, 'has-lang');
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-pressed', 'false');

    const textWrap = document.createElement('span');
    textWrap.className = 'top-learned-phrase-text';
    card.appendChild(textWrap);

    const wordMatches = [];
    let wordRegex;
    try {
      wordRegex = new RegExp("[\\p{L}\\p{N}]+(?:['’\\-][\\p{L}\\p{N}]+)*", 'gu');
    } catch (e) {
      wordRegex = /[A-Za-z0-9À-ÖØ-öø-ÿ]+(?:['’\-][A-Za-z0-9À-ÖØ-öø-ÿ]+)*/g;
    }
    let m;
    while ((m = wordRegex.exec(phrase)) !== null) {
      wordMatches.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
    }

    let blankEl = null;
    let currentBlankIdx = -1;

    function renderBlank(excludeCurrent) {
      textWrap.innerHTML = '';
      blankEl = null;
      card.classList.remove('is-revealed');
      card.setAttribute('aria-pressed', 'false');
      if (wordMatches.length > 0) {
        let nextIdx;
        if (excludeCurrent && wordMatches.length > 1 && currentBlankIdx >= 0) {
          nextIdx = (currentBlankIdx + 1 + Math.floor(Math.random() * (wordMatches.length - 1))) % wordMatches.length;
        } else {
          nextIdx = Math.floor(Math.random() * wordMatches.length);
        }
        currentBlankIdx = nextIdx;
        const picked = wordMatches[nextIdx];
        const before = phrase.slice(0, picked.start);
        const after = phrase.slice(picked.end);
        if (before) textWrap.appendChild(document.createTextNode(before));
        blankEl = document.createElement('span');
        blankEl.className = 'top-learned-blank';
        blankEl.textContent = picked.text;
        textWrap.appendChild(blankEl);
        if (after) textWrap.appendChild(document.createTextNode(after));
      } else {
        textWrap.textContent = phrase;
      }
    }

    renderBlank(false);
    card._reblank = function() {
      renderBlank(true);
    };

    const targetLangCode = targetLang ? String(targetLang).trim().toLowerCase() : '';
    const nativeLangCodeRaw = (userObj && userObj.nativeLang) ? String(userObj.nativeLang).trim().toLowerCase() : '';
    const nativeLangCode = nativeLangCodeRaw || 'en';
    const targetLangName = Object.prototype.hasOwnProperty.call(LANG_NAMES, targetLangCode) ? LANG_NAMES[targetLangCode] : '';
    const nativeLangName = Object.prototype.hasOwnProperty.call(LANG_NAMES, nativeLangCodeRaw) ? LANG_NAMES[nativeLangCodeRaw] : '';

    const actionsWrap = document.createElement('span');
    actionsWrap.className = 'top-learned-card-actions';

    const examplesBtn = document.createElement('button');
    examplesBtn.type = 'button';
    examplesBtn.className = 'top-learned-action-btn';
    examplesBtn.title = '3 examples on Google';
    examplesBtn.setAttribute('aria-label', '3 examples on Google');
    examplesBtn.innerHTML = EXAMPLES_SVG;
    let lastPromptIdx = -1;
    examplesBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      let idx = Math.floor(Math.random() * EXAMPLE_PROMPT_BUILDERS.length);
      if (idx === lastPromptIdx && EXAMPLE_PROMPT_BUILDERS.length > 1) {
        idx = (idx + 1 + Math.floor(Math.random() * (EXAMPLE_PROMPT_BUILDERS.length - 1))) % EXAMPLE_PROMPT_BUILDERS.length;
      }
      lastPromptIdx = idx;
      const prompt = EXAMPLE_PROMPT_BUILDERS[idx](phrase, targetLangName, nativeLangName);
      window.open('https://www.google.com/search?q=' + encodeURIComponent(prompt), '_blank', 'noopener,noreferrer');
    });

    const translateBtn = document.createElement('button');
    translateBtn.type = 'button';
    translateBtn.className = 'top-learned-action-btn';
    translateBtn.title = 'Open in Google Translate';
    translateBtn.setAttribute('aria-label', 'Open in Google Translate');
    translateBtn.innerHTML = GOOGLE_SVG;
    translateBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      const sl = targetLangCode || 'auto';
      const tl = nativeLangCode || 'en';
      const translateUrl = 'https://translate.google.com/?sl=' + encodeURIComponent(sl) +
        '&tl=' + encodeURIComponent(tl) +
        '&text=' + encodeURIComponent(phrase) +
        '&op=translate';
      window.open(translateUrl, '_blank', 'noopener,noreferrer');
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'top-learned-action-btn is-delete';
    deleteBtn.title = 'Delete flashcard';
    deleteBtn.setAttribute('aria-label', 'Delete flashcard');
    deleteBtn.innerHTML = TRASH_SVG;
    deleteBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      openConfirmModal({
        title: 'Delete flashcard?',
        message: 'Hide this flashcard from your progress, counts, search, and Reinforce list? Clicking "Clear all" will restore hidden cards.',
        confirmLabel: 'Delete',
        confirmVariant: 'danger'
      }, function() {
        const hiddenSet = loadHiddenSet(userObj.user, entry.date);
        hiddenSet.add(entry.itemId);
        saveHiddenSet(userObj.user, entry.date, hiddenSet);
        const learnedSet = loadLearnedSet(userObj.user, entry.date);
        if (learnedSet.has(entry.itemId)) {
          learnedSet.delete(entry.itemId);
          saveLearnedSet(userObj.user, entry.date, learnedSet);
        }
        const waitMap = loadWaitMap(userObj.user, entry.date);
        if (waitMap[entry.itemId]) {
          delete waitMap[entry.itemId];
          saveWaitMap(userObj.user, entry.date, waitMap);
        }
        renderRoute({ user: userObj.user, date: null });
      }, e);
    });

    actionsWrap.appendChild(examplesBtn);
    actionsWrap.appendChild(translateBtn);
    actionsWrap.appendChild(deleteBtn);
    card.appendChild(actionsWrap);

    function toggleBlank() {
      if (!blankEl) return;
      const revealed = blankEl.classList.toggle('is-revealed');
      card.classList.toggle('is-revealed', revealed);
      card.setAttribute('aria-pressed', revealed ? 'true' : 'false');
    }

    card.addEventListener('click', function(e) {
      if (e.target && e.target.closest && e.target.closest('.top-learned-card-actions')) return;
      const selection = window.getSelection && window.getSelection().toString();
      if (selection && selection.length > 0) return;
      toggleBlank();
    });

    card.addEventListener('keydown', function(e) {
      if (e.target && e.target.closest && e.target.closest('.top-learned-card-actions')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleBlank();
      }
    });

    return card;
  }

  function renderDatesView(userObj, failedDates) {
    document.title = userObj.user + ' — ' + PAGE_BASE_TITLE;
    footerEl.style.display = 'none';
    resetProgressHandler = null;
    setAllLearnedHandler = null;
    viewContainerEl.innerHTML = '';

    if (Array.isArray(failedDates) && failedDates.length > 0) {
      const warn = document.createElement('div');
      warn.className = 'notes-partial-warning';
      warn.setAttribute('role', 'status');
      warn.textContent = 'Some session notes could not be loaded: ' + failedDates.join(', ') + '.';
      viewContainerEl.appendChild(warn);
    }

    if (!Array.isArray(userObj.dates) || userObj.dates.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = (Array.isArray(failedDates) && failedDates.length > 0)
        ? 'Could not load session notes for this user.'
        : 'No dates found for this user yet.';
      viewContainerEl.appendChild(empty);
      return;
    }

    const allEntries = collectUserFlashcards(userObj);

    // Search bar
    const searchWrap = document.createElement('div');
    searchWrap.className = 'user-search-wrap';
    searchWrap.innerHTML =
      '<div class="user-search-bar">' +
        SEARCH_SVG +
        '<input type="search" class="user-search-input" placeholder="Search phrases..." aria-label="Search flashcards">' +
        '<button type="button" class="user-search-clear" aria-label="Clear search">' + CLOSE_SVG + '</button>' +
      '</div>' +
      '<div class="user-search-results" aria-live="polite"></div>';

    const searchInput = searchWrap.querySelector('.user-search-input');
    const searchClearBtn = searchWrap.querySelector('.user-search-clear');
    const searchResultsEl = searchWrap.querySelector('.user-search-results');
    const belowSearchWrap = document.createElement('div');
    belowSearchWrap.className = 'user-below-search';
    let footerDefaultDisplay = 'none';

    function setSearchActiveUi(isSearching) {
      belowSearchWrap.style.display = isSearching ? 'none' : '';
      footerEl.style.display = isSearching ? 'none' : footerDefaultDisplay;
    }

    function renderSearchResults() {
      const rawQuery = searchInput.value.trim();
      const isSearching = rawQuery.length > 0;
      searchClearBtn.classList.toggle('is-visible', isSearching);
      setSearchActiveUi(isSearching);
      if (!isSearching) {
        searchResultsEl.classList.remove('is-visible');
        searchResultsEl.innerHTML = '';
        return;
      }
      const needle = normalizeSearchText(rawQuery);
      const matches = allEntries.filter(function(entry) {
        return entry.searchHaystack.indexOf(needle) !== -1;
      });
      searchResultsEl.innerHTML = '';
      searchResultsEl.classList.add('is-visible');

      if (matches.length === 0) {
        searchResultsEl.innerHTML = '<div class="user-search-empty">No matching flashcards found.</div>';
        return;
      }

      const meta = document.createElement('div');
      meta.className = 'user-search-meta';
      meta.textContent = matches.length + (matches.length === 1 ? ' match' : ' matches');
      searchResultsEl.appendChild(meta);

      const targetLangCode = userObj.targetLang ? String(userObj.targetLang).trim().toLowerCase() : '';
      const nativeLangCodeRaw = userObj.nativeLang ? String(userObj.nativeLang).trim().toLowerCase() : '';
      const nativeLangCode = nativeLangCodeRaw || 'en';
      const targetLangName = Object.prototype.hasOwnProperty.call(LANG_NAMES, targetLangCode) ? LANG_NAMES[targetLangCode] : '';
      const nativeLangName = Object.prototype.hasOwnProperty.call(LANG_NAMES, nativeLangCodeRaw) ? LANG_NAMES[nativeLangCodeRaw] : '';

      const ul = document.createElement('ul');
      ul.className = 'user-search-list';
      matches.forEach(function(entry) {
        const li = document.createElement('li');
        li.className = 'user-search-item';

        const textSpan = document.createElement('span');
        textSpan.className = 'user-search-text';
        textSpan.innerHTML = highlightSearchMatchHtml(entry.correctText, rawQuery);
        li.appendChild(textSpan);

        const phrase = String(entry.correctText || '').trim();
        if (phrase) {
          const actionsSpan = document.createElement('span');
          actionsSpan.className = 'user-search-actions';

          const examplesBtn = document.createElement('button');
          examplesBtn.type = 'button';
          examplesBtn.className = 'user-search-action-btn';
          examplesBtn.title = '3 examples on Google';
          examplesBtn.setAttribute('aria-label', '3 examples on Google');
          examplesBtn.innerHTML = EXAMPLES_SVG;
          let lastPromptIdx = -1;
          examplesBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            let idx = Math.floor(Math.random() * EXAMPLE_PROMPT_BUILDERS.length);
            if (idx === lastPromptIdx && EXAMPLE_PROMPT_BUILDERS.length > 1) {
              idx = (idx + 1 + Math.floor(Math.random() * (EXAMPLE_PROMPT_BUILDERS.length - 1))) % EXAMPLE_PROMPT_BUILDERS.length;
            }
            lastPromptIdx = idx;
            const prompt = EXAMPLE_PROMPT_BUILDERS[idx](phrase, targetLangName, nativeLangName);
            window.open('https://www.google.com/search?q=' + encodeURIComponent(prompt), '_blank', 'noopener,noreferrer');
          });

          const translateBtn = document.createElement('button');
          translateBtn.type = 'button';
          translateBtn.className = 'user-search-action-btn';
          translateBtn.title = 'Open in Google Translate';
          translateBtn.setAttribute('aria-label', 'Open in Google Translate');
          translateBtn.innerHTML = GOOGLE_SVG;
          translateBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const sl = targetLangCode || 'auto';
            const tl = nativeLangCode || 'en';
            const translateUrl = 'https://translate.google.com/?sl=' + encodeURIComponent(sl) +
              '&tl=' + encodeURIComponent(tl) +
              '&text=' + encodeURIComponent(phrase) +
              '&op=translate';
            window.open(translateUrl, '_blank', 'noopener,noreferrer');
          });

          actionsSpan.appendChild(examplesBtn);
          actionsSpan.appendChild(translateBtn);
          li.appendChild(actionsSpan);
        }

        ul.appendChild(li);
      });
      searchResultsEl.appendChild(ul);
    }

    searchInput.addEventListener('input', renderSearchResults);
    searchInput.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && searchInput.value.length > 0) {
        e.preventDefault();
        searchInput.value = '';
        renderSearchResults();
      }
    });
    searchClearBtn.addEventListener('click', function() {
      searchInput.value = '';
      renderSearchResults();
      searchInput.focus();
    });

    const list = document.createElement('div');
    list.className = 'nav-pill-list';

    let mostRecentDate = '';
    userObj.dates.forEach(function(dateObj) {
      const d = String(dateObj.date || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d > mostRecentDate) {
        mostRecentDate = d;
      }
    });

    const waitingPillUpdaters = [];

    userObj.dates.forEach(function(dateObj) {
      const progress = getDateProgress(userObj.user, dateObj);
      const pct = progress.total > 0 ? Math.round((progress.learned / progress.total) * 100) : 0;
      const remaining = Math.max(0, progress.total - progress.learned);
      const isComplete = progress.total > 0 && progress.learned === progress.total;
      const isWaiting = progress.isWaiting;
      const trimmedDate = String(dateObj.date || '').trim();
      const isMostRecent = Boolean(mostRecentDate && trimmedDate === mostRecentDate);

      const link = document.createElement('a');
      link.className = 'nav-pill nav-pill-date' + (isComplete ? ' is-complete' : '') + (isWaiting ? ' is-waiting' : '') + (isMostRecent ? ' is-most-recent' : '');
      applyLangStyle(link, userObj.targetLang, 'has-lang');
      link.href = buildHref(userObj.user, dateObj.date);
      if (progress.total > 0) {
        const summary = progress.learned + ' of ' + progress.total + ' learned';
        link.title = summary;
        link.setAttribute('aria-label', dateObj.date + ' — ' + summary);
      }

      const fill = document.createElement('span');
      fill.className = 'nav-pill-progress-fill';
      fill.setAttribute('aria-hidden', 'true');
      fill.style.width = (pct > 0 && !isComplete)
        ? 'calc(' + pct + '% + var(--pill-fill-feather) / 2)'
        : pct + '%';

      const label = document.createElement('span');
      label.className = 'nav-pill-label';

      const isoSpan = document.createElement('span');
      isoSpan.className = 'nav-pill-date-iso';
      isoSpan.textContent = dateObj.date;
      label.appendChild(isoSpan);

      if (isMostRecent) {
        const fullDateText = formatFullEnglishDate(trimmedDate);
        if (fullDateText) {
          const fullSpan = document.createElement('span');
          fullSpan.className = 'nav-pill-date-full nav-pill-date-full-desktop';
          fullSpan.textContent = fullDateText;
          label.appendChild(fullSpan);
        }
        const shortDateText = formatShortEnglishDate(trimmedDate);
        if (shortDateText) {
          const shortSpan = document.createElement('span');
          shortSpan.className = 'nav-pill-date-full nav-pill-date-full-mobile';
          shortSpan.textContent = shortDateText;
          label.appendChild(shortSpan);
        }
      }

      link.appendChild(fill);
      link.appendChild(label);

      let iconEl = null;
      let waitCountdownEl = null;

      if (isMostRecent) {
        const recentRight = document.createElement('span');
        recentRight.className = 'nav-pill-recent-right';
        recentRight.setAttribute('aria-hidden', 'true');

        const stat = document.createElement('span');
        stat.className = 'nav-pill-progress-stat';
        const recentGreenRatio = isComplete ? 1 : getGreenRampRatio(pct);
        if (!isComplete && recentGreenRatio > 0) {
          stat.classList.add('is-ramping');
          stat.style.setProperty('--green-text-pct', Math.round(recentGreenRatio * 90) + '%');
        }

        const pctSpan = document.createElement('span');
        pctSpan.className = 'nav-pill-progress-pct';
        pctSpan.textContent = isComplete ? String(progress.learned) : String(remaining);

        const captionSpan = document.createElement('span');
        captionSpan.className = 'nav-pill-progress-caption';
        captionSpan.textContent = isComplete ? 'learned' : 'to go';

        stat.appendChild(pctSpan);
        stat.appendChild(captionSpan);
        recentRight.appendChild(stat);

        waitCountdownEl = document.createElement('span');
        waitCountdownEl.className = 'nav-pill-wait-countdown';
        if (isWaiting) {
          waitCountdownEl.textContent = formatWaitCountdown(progress.minWaitRemainingMs);
        } else {
          waitCountdownEl.style.display = 'none';
        }
        recentRight.appendChild(waitCountdownEl);

        const recentIcon = document.createElement('span');
        recentIcon.className = 'nav-pill-recent-icon';
        recentIcon.innerHTML = isComplete ? MEDAL_SVG : HAMMER_SVG;
        iconEl = recentIcon;
        recentRight.appendChild(recentIcon);

        link.appendChild(recentRight);
      } else {
        const dateRight = document.createElement('span');
        dateRight.className = 'nav-pill-date-right';
        dateRight.setAttribute('aria-hidden', 'true');

        waitCountdownEl = document.createElement('span');
        waitCountdownEl.className = 'nav-pill-wait-countdown';
        if (isWaiting) {
          waitCountdownEl.textContent = formatWaitCountdown(progress.minWaitRemainingMs);
        } else {
          waitCountdownEl.style.display = 'none';
        }
        dateRight.appendChild(waitCountdownEl);

        const dateStatus = document.createElement('span');
        dateStatus.className = 'nav-pill-date-status';

        const dateIcon = document.createElement('span');
        dateIcon.className = 'nav-pill-date-icon';
        dateIcon.innerHTML = isComplete ? MEDAL_SVG : HAMMER_SVG;
        iconEl = dateIcon;
        dateStatus.appendChild(dateIcon);

        if (progress.total > 0) {
          const countSpan = document.createElement('span');
          countSpan.className = 'nav-pill-date-count' + (isComplete ? ' is-complete' : '');
          countSpan.textContent = isComplete ? String(progress.learned) : String(remaining);
          dateStatus.appendChild(countSpan);
        }

        dateRight.appendChild(dateStatus);
        link.appendChild(dateRight);
      }

      if (isWaiting) {
        waitingPillUpdaters.push(function() {
          const latest = getDateProgress(userObj.user, dateObj);
          if (latest.isWaiting) {
            waitCountdownEl.style.display = '';
            waitCountdownEl.textContent = formatWaitCountdown(latest.minWaitRemainingMs);
            return true;
          }
          link.classList.remove('is-waiting');
          waitCountdownEl.style.display = 'none';
          iconEl.innerHTML = (latest.total > 0 && latest.learned === latest.total) ? MEDAL_SVG : HAMMER_SVG;
          return false;
        });
      }

      link.addEventListener('click', function(e) {
        if (!shouldHandleSpaClick(e, userObj.user, dateObj.date)) return;
        e.preventDefault();
        navigateTo(userObj.user, dateObj.date, true);
      });
      list.appendChild(link);
    });

    viewContainerEl.appendChild(list);

    // User's linked activities (above search bar)
    function buildActivityHref(folderName) {
      if (isHttpProtocol()) {
        return '/activity.html?activity=' + encodeURIComponent(folderName);
      }
      return '../activity.html?activity=' + encodeURIComponent(folderName);
    }

    const userActivities = Array.isArray(userObj.activities) ? userObj.activities : [];
    if (userActivities.length > 0) {
      const activitiesWrap = document.createElement('div');
      activitiesWrap.className = 'user-activities-wrap';
      applyLangStyle(activitiesWrap, userObj.targetLang, 'has-lang');

      const primaryRow = document.createElement('div');
      primaryRow.className = 'user-activities-primary';

      const labelSpan = document.createElement('span');
      labelSpan.className = 'user-activities-label';
      labelSpan.textContent = userActivities.length === 1 ? 'Activities:' : 'Latest activity:';
      primaryRow.appendChild(labelSpan);

      const firstAct = userActivities[0];
      const firstLink = document.createElement('a');
      firstLink.className = 'user-activity-link';
      firstLink.href = buildActivityHref(firstAct.folderName);
      firstLink.textContent = firstAct.title;
      primaryRow.appendChild(firstLink);

      activitiesWrap.appendChild(primaryRow);

      if (userActivities.length > 1) {
        const moreLabel = 'show ' + (userActivities.length - 1) + ' more';
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'user-activities-toggle';
        toggleBtn.textContent = moreLabel;
        toggleBtn.setAttribute('aria-expanded', 'false');
        primaryRow.appendChild(toggleBtn);

        const extraList = document.createElement('ul');
        extraList.className = 'user-activities-extra';
        for (let i = 1; i < userActivities.length; i++) {
          const act = userActivities[i];
          const li = document.createElement('li');
          const link = document.createElement('a');
          link.className = 'user-activity-link';
          link.href = buildActivityHref(act.folderName);
          link.textContent = act.title;
          li.appendChild(link);
          extraList.appendChild(li);
        }
        activitiesWrap.appendChild(extraList);

        toggleBtn.addEventListener('click', function() {
          const isOpen = extraList.classList.toggle('is-open');
          toggleBtn.textContent = isOpen ? 'hide' : moreLabel;
          toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
      }

      viewContainerEl.appendChild(activitiesWrap);
    }

    viewContainerEl.appendChild(searchWrap);
    viewContainerEl.appendChild(belowSearchWrap);

    if (waitingPillUpdaters.length > 0) {
      activeWaitInterval = setInterval(function() {
        let stillWaiting = false;
        waitingPillUpdaters.forEach(function(fn) {
          if (fn()) stillWaiting = true;
        });
        const userProg = getUserProgress(userObj);
        updateBreadcrumbProgress(userProg.learned, userProg.total, {
          isWaiting: userProg.isWaiting,
          minWaitRemainingMs: userProg.minWaitRemainingMs
        });
        if (!stillWaiting) {
          clearActiveWaitInterval();
        }
      }, 500);
    }

    function countPhraseWords(text) {
      const phrase = String(text || '').trim();
      if (!phrase) return 0;
      let wordRegex;
      try {
        wordRegex = new RegExp("[\\p{L}\\p{N}]+(?:['’\\-][\\p{L}\\p{N}]+)*", 'gu');
      } catch (e) {
        wordRegex = /[A-Za-z0-9À-ÖØ-öø-ÿ]+(?:['’\-][A-Za-z0-9À-ÖØ-öø-ÿ]+)*/g;
      }
      const matches = phrase.match(wordRegex);
      return matches ? matches.length : 0;
    }

    // Reinforce learned phrases (only phrases with 3 or more words)
    function orderLearnedReviewEntries(entries) {
      const arr = entries.slice();
      if (arr.length <= 50) {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
        }
        return arr;
      }
      // Weighted random shuffle without replacement (Efraimidis-Spirakis):
      // favors higher-ranked phrases when there are more than 50 phrases.
      return arr
        .map(function(item) {
          const rank = Number.isFinite(item.rank) ? Math.max(0, item.rank) : DEFAULT_USEFUL_RANK;
          const weight = Math.pow(rank + 0.5, 2);
          const u = Math.max(1e-12, Math.random());
          return { item: item, key: Math.pow(u, 1 / weight) };
        })
        .sort(function(a, b) { return b.key - a.key; })
        .map(function(entry) { return entry.item; });
    }

    const REINFORCE_MODE_KEY = 'notes_reinforce_mode';
    const learnedEntries = allEntries.filter(function(entry) { return entry.isLearned; });
    const topLearnedPool = learnedEntries.filter(function(entry) {
      return countPhraseWords(entry.correctText) >= 3;
    });
    const bestLearnedEntries = allEntries
      .filter(function(entry) {
        return Number.isFinite(entry.rank) && entry.rank > DEFAULT_USEFUL_RANK && countPhraseWords(entry.correctText) >= 3;
      })
      .sort(function(a, b) {
        return b.rank - a.rank;
      });
    if (topLearnedPool.length >= 1 || bestLearnedEntries.length >= 1) {
      let savedMode = 'shuffle';
      try {
        const rawMode = localStorage.getItem(REINFORCE_MODE_KEY);
        if (rawMode === 'best' || rawMode === 'shuffle') savedMode = rawMode;
      } catch (e) {}
      const hasBest = bestLearnedEntries.length > 0;
      const hasShuffle = topLearnedPool.length > 0;
      let isBestMode = (savedMode === 'best' && hasBest) || (!hasShuffle && hasBest);
      let topLearnedEntries = isBestMode ? bestLearnedEntries.slice() : orderLearnedReviewEntries(topLearnedPool);

      const topSection = document.createElement('section');
      topSection.className = 'top-learned-section';

      const headerRow = document.createElement('div');
      headerRow.className = 'top-learned-header';

      const heading = document.createElement('h2');
      heading.className = 'top-learned-heading';
      heading.innerHTML =
        '<span class="top-learned-heading-desktop">Reinforce learned phrases</span>' +
        '<span class="top-learned-heading-mobile">Reinforce</span>';
      headerRow.appendChild(heading);

      let reloadBtn = null;
      if (hasBest || hasShuffle) {
        const controlsWrap = document.createElement('div');
        controlsWrap.className = 'top-learned-controls';

        reloadBtn = document.createElement('button');
        reloadBtn.type = 'button';
        reloadBtn.className = 'top-learned-reload-btn';
        reloadBtn.title = 'Hide different words';
        reloadBtn.setAttribute('aria-label', 'Hide different words');
        reloadBtn.innerHTML = RELOAD_SVG;
        controlsWrap.appendChild(reloadBtn);

        const headerLinks = document.createElement('div');
        headerLinks.className = 'top-learned-header-links';
        headerLinks.setAttribute('role', 'group');
        headerLinks.setAttribute('aria-label', 'Phrase list mode');

        let bestBtn = null;
        let shuffleBtn = null;

        function syncReinforceToggle() {
          if (bestBtn) {
            bestBtn.classList.toggle('is-active', isBestMode);
            bestBtn.setAttribute('aria-pressed', isBestMode ? 'true' : 'false');
          }
          if (shuffleBtn) {
            shuffleBtn.classList.toggle('is-active', !isBestMode);
            shuffleBtn.setAttribute('aria-pressed', !isBestMode ? 'true' : 'false');
          }
        }

        if (hasBest) {
          bestBtn = document.createElement('button');
          bestBtn.type = 'button';
          bestBtn.className = 'top-learned-randomize-btn is-best';
          bestBtn.textContent = 'best';
          headerLinks.appendChild(bestBtn);

          bestBtn.addEventListener('click', function() {
            if (isBestMode) return;
            isBestMode = true;
            try { localStorage.setItem(REINFORCE_MODE_KEY, 'best'); } catch (e) {}
            topLearnedEntries = bestLearnedEntries.slice();
            syncReinforceToggle();
            renderTopLearnedBatch(true);
          });
        }

        if (hasShuffle) {
          shuffleBtn = document.createElement('button');
          shuffleBtn.type = 'button';
          shuffleBtn.className = 'top-learned-randomize-btn is-shuffle';
          shuffleBtn.textContent = 'shuffle';
          headerLinks.appendChild(shuffleBtn);

          shuffleBtn.addEventListener('click', function() {
            isBestMode = false;
            try { localStorage.setItem(REINFORCE_MODE_KEY, 'shuffle'); } catch (e) {}
            topLearnedEntries = orderLearnedReviewEntries(topLearnedPool);
            syncReinforceToggle();
            renderTopLearnedBatch(true);
          });
        }

        syncReinforceToggle();
        controlsWrap.appendChild(headerLinks);
        headerRow.appendChild(controlsWrap);
      }

      topSection.appendChild(headerRow);

      const topList = document.createElement('div');
      topList.className = 'top-learned-list';
      topSection.appendChild(topList);

      const TOP_LEARNED_VISIBLE_COUNT = 5;
      function renderTopLearnedBatch(animate) {
        topList.innerHTML = '';
        const count = isBestMode
          ? topLearnedEntries.length
          : Math.min(topLearnedEntries.length, TOP_LEARNED_VISIBLE_COUNT);
        for (let i = 0; i < count; i++) {
          const card = createTopLearnedPhraseCard(topLearnedEntries[i], userObj);
          if (animate) {
            card.style.setProperty('--shuffle-i', String(i));
            card.style.setProperty('--shuffle-x', i % 2 === 0 ? '-6px' : '6px');
            card.classList.add('is-shuffling');
          }
          topList.appendChild(card);
        }
      }

      if (reloadBtn) {
        reloadBtn.addEventListener('click', function() {
          const cards = topList.querySelectorAll('.top-learned-card');
          cards.forEach(function(card) {
            if (typeof card._reblank === 'function') {
              card._reblank();
            }
          });
          reloadBtn.classList.remove('is-spinning');
          void reloadBtn.offsetWidth;
          reloadBtn.classList.add('is-spinning');
        });
      }

      renderTopLearnedBatch(false);
      belowSearchWrap.appendChild(topSection);
    }

    // Footer Clear all / Set all to learned for this user across all dates
    const totalCardsCount = allEntries.length;
    const learnedCardsCount = learnedEntries.length;
    let hasAnyUserProgress = learnedCardsCount > 0;
    if (!hasAnyUserProgress) {
      for (let i = 0; i < userObj.dates.length; i++) {
        const d = userObj.dates[i].date;
        const counts = loadTestCounts(userObj.user, d);
        const waits = loadWaitMap(userObj.user, d);
        const openSet = loadOpenCardsSet(userObj.user, d);
        const hiddenSetCheck = loadHiddenSet(userObj.user, d);
        if (Object.keys(counts).length > 0 || Object.keys(waits).length > 0 || openSet.size > 0 || hiddenSetCheck.size > 0) {
          hasAnyUserProgress = true;
          break;
        }
      }
    }

    if (totalCardsCount > 0) {
      footerDefaultDisplay = 'flex';
      footerEl.style.display = 'flex';
      if (resetProgressBtn) {
        resetProgressBtn.style.display = '';
        resetProgressBtn.disabled = !hasAnyUserProgress;
      }
      if (setAllLearnedBtn) {
        setAllLearnedBtn.style.display = '';
        setAllLearnedBtn.disabled = learnedCardsCount >= totalCardsCount;
      }

      resetProgressHandler = function(triggerEvent) {
        if (!hasAnyUserProgress) return;
        openConfirmModal({
          title: 'Clear all progress?',
          message: 'This will clear all learned marks, wait timers, test counts, and open cards across all ' + userObj.dates.length + ' days for ' + userObj.user + '. Your useful ranks will be kept. Are you sure?',
          confirmLabel: 'Clear all',
          confirmVariant: 'danger'
        }, function() {
          clearActiveWaitInterval();
          userObj.dates.forEach(function(dateObj) {
            saveLearnedSet(userObj.user, dateObj.date, new Set());
            saveTestCounts(userObj.user, dateObj.date, {});
            saveWaitMap(userObj.user, dateObj.date, {});
            saveOpenCardsSet(userObj.user, dateObj.date, new Set());
            saveHiddenSet(userObj.user, dateObj.date, new Set());
          });
          renderRoute({ user: userObj.user, date: null });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, triggerEvent);
      };

      setAllLearnedHandler = function(triggerEvent) {
        if (learnedCardsCount >= totalCardsCount) return;
        openConfirmModal({
          title: 'Set all to learned?',
          message: 'This will mark all ' + totalCardsCount + ' flashcards across all ' + userObj.dates.length + ' days for ' + userObj.user + ' as learned and clear any active wait timers. Are you sure?',
          confirmLabel: 'Set all to learned',
          confirmVariant: 'positive'
        }, function() {
          clearActiveWaitInterval();
          userObj.dates.forEach(function(dateObj) {
            const allIds = new Set();
            CATEGORIES.forEach(function(cat) {
              const items = Array.isArray(dateObj[cat.key]) ? dateObj[cat.key] : [];
              const seenFrontCounts = Object.create(null);
              items.forEach(function(item) {
                const fk = String(item.front || '');
                const di = seenFrontCounts[fk] || 0;
                seenFrontCounts[fk] = di + 1;
                allIds.add(cat.key + '::' + fk + '::' + di);
              });
            });
            saveLearnedSet(userObj.user, dateObj.date, allIds);
            saveWaitMap(userObj.user, dateObj.date, {});
            saveOpenCardsSet(userObj.user, dateObj.date, new Set());
          });
          renderRoute({ user: userObj.user, date: null });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, triggerEvent);
      };
    }
  }

  function renderDateDetailView(userObj, dateObj) {
    document.title = dateObj.date + ' · ' + userObj.user + ' — ' + PAGE_BASE_TITLE;
    viewContainerEl.innerHTML = '';

    const learnedSet = loadLearnedSet(userObj.user, dateObj.date);
    const testCounts = loadTestCounts(userObj.user, dateObj.date);
    const waitMap = loadWaitMap(userObj.user, dateObj.date);
    const usefulRanks = loadUsefulRanks(userObj.user, dateObj.date);
    const hiddenSet = loadHiddenSet(userObj.user, dateObj.date);
    const favoritesSet = loadFavoritesSet(userObj.user, dateObj.date);
    // Always start with all cards closed on page visit/return; clear any legacy persisted open cards
    saveOpenCardsSet(userObj.user, dateObj.date, new Set());
    function setCardOpenPersisted() {}
    const lockedCardIds = new Set();
    const waitCardSyncers = new Map();
    const categoryUpdaters = [];
    const categoryResetters = [];
    const categoryControllers = [];
    const cardResetters = [];
    let lastCardCollapseInfo = null;

    function recordCardCollapse(e) {
      const hasCoords = Boolean(
        e &&
        typeof e.clientX === 'number' &&
        typeof e.clientY === 'number' &&
        (e.clientX !== 0 || e.clientY !== 0)
      );
      lastCardCollapseInfo = {
        time: Date.now(),
        hasCoords: hasCoords,
        x: hasCoords ? e.clientX : 0,
        y: hasCoords ? e.clientY : 0
      };
    }

    function shouldIgnorePostCollapseClick(e) {
      if (!lastCardCollapseInfo) return false;
      const elapsed = Date.now() - lastCardCollapseInfo.time;
      if (elapsed > 450) {
        lastCardCollapseInfo = null;
        return false;
      }
      if (elapsed < 180) return true;
      if (
        lastCardCollapseInfo.hasCoords &&
        e &&
        typeof e.clientX === 'number' &&
        typeof e.clientY === 'number'
      ) {
        const dx = e.clientX - lastCardCollapseInfo.x;
        const dy = e.clientY - lastCardCollapseInfo.y;
        if ((dx * dx + dy * dy) <= 28 * 28) {
          return true;
        }
      }
      return false;
    }

    function hasAnyTestCounts() {
      return Object.keys(testCounts).some(function(k) {
        return testCounts[k] > 0;
      });
    }

    function hasAnyWaitTimers() {
      const now = Date.now();
      return Object.keys(waitMap).some(function(k) {
        return Number(waitMap[k]) > now;
      });
    }

    function updateResetButtonVisibility() {
      const hasProgress = learnedSet.size > 0 || hasAnyTestCounts() || hasAnyWaitTimers() || hiddenSet.size > 0;
      const allDone = isAllLearned();
      if (footerEl) {
        footerEl.style.display = totalItems > 0 ? 'flex' : 'none';
      }
      if (resetProgressBtn) {
        resetProgressBtn.style.display = '';
        resetProgressBtn.disabled = !hasProgress;
      }
      if (setAllLearnedBtn) {
        setAllLearnedBtn.style.display = '';
        setAllLearnedBtn.disabled = totalItems === 0 || allDone;
      }
    }

    function isCardWaiting(itemId) {
      const expiresAt = Number(waitMap[itemId]);
      return Number.isFinite(expiresAt) && expiresAt > Date.now();
    }

    function tickWaitTimers() {
      const now = Date.now();
      const prevZeroTestable = categoryControllers.map(function(controller) {
        return controller.wasZeroTestable();
      });
      const hadNothingTestableAnywhere =
        categoryControllers.length > 0 &&
        prevZeroTestable.every(Boolean);
      const allCategoriesClosed =
        categoryControllers.length > 0 &&
        categoryControllers.every(function(controller) {
          return !controller.isOpen();
        });
      let anyActive = false;
      let storageDirty = false;
      Object.keys(waitMap).forEach(function(id) {
        const expiresAt = Number(waitMap[id]);
        const syncFn = waitCardSyncers.get(id);
        if (!Number.isFinite(expiresAt) || expiresAt <= now) {
          delete waitMap[id];
          storageDirty = true;
          if (syncFn) syncFn();
        } else {
          anyActive = true;
          if (syncFn) syncFn();
        }
      });
      categoryUpdaters.forEach(function(fn) { fn(); });
      if (storageDirty && (hadNothingTestableAnywhere || allCategoriesClosed)) {
        for (let i = 0; i < categoryControllers.length; i++) {
          if (prevZeroTestable[i] && categoryControllers[i].hasTestableCards()) {
            const wasOpen = categoryControllers[i].isOpen();
            if (!wasOpen) {
              categoryControllers[i].setOpen(true);
            }
            categoryControllers[i].scrollToFirstTestable(!wasOpen);
            break;
          }
        }
      }
      if (storageDirty) {
        saveWaitMap(userObj.user, dateObj.date, waitMap);
        updateDateBreadcrumbProgress();
        updateResetButtonVisibility();
      } else if (anyActive) {
        updateDateBreadcrumbProgress();
      }
      if (!anyActive) {
        clearActiveWaitInterval();
      }
    }

    function ensureWaitInterval() {
      if (activeWaitInterval !== null) return;
      if (!hasAnyWaitTimers()) return;
      activeWaitInterval = setInterval(tickWaitTimers, 200);
    }

    const stack = document.createElement('div');
    stack.className = 'sections-stack';
    let totalItems = 0;
    const allItemIds = [];

    function isAllLearned() {
      if (totalItems <= 0) return false;
      for (let i = 0; i < allItemIds.length; i++) {
        if (!learnedSet.has(allItemIds[i])) return false;
      }
      return true;
    }

    function updateDateBreadcrumbProgress(options) {
      const now = Date.now();
      let learnedCount = 0;
      let waitingCount = 0;
      let minWaitRemainingMs = Infinity;
      for (let i = 0; i < allItemIds.length; i++) {
        const id = allItemIds[i];
        if (learnedSet.has(id)) {
          learnedCount++;
        } else {
          const expiresAt = Number(waitMap[id]);
          if (Number.isFinite(expiresAt) && expiresAt > now) {
            waitingCount++;
            const rem = expiresAt - now;
            if (rem < minWaitRemainingMs) {
              minWaitRemainingMs = rem;
            }
          }
        }
      }
      const testableCount = Math.max(0, totalItems - learnedCount - waitingCount);
      const isWaiting = totalItems > 0 && learnedCount < totalItems && testableCount === 0 && waitingCount > 0;
      const mergedOptions = Object.assign({}, options || {}, {
        isWaiting: isWaiting,
        minWaitRemainingMs: isWaiting && Number.isFinite(minWaitRemainingMs) ? minWaitRemainingMs : 0
      });
      updateBreadcrumbProgress(learnedCount, totalItems, mergedOptions);
    }

    function openNextTestableCategory(completedIndex) {
      const count = categoryControllers.length;
      if (count <= 1) return;
      for (let i = 0; i < count; i++) {
        if (i !== completedIndex && categoryControllers[i].hasTestableCards() && categoryControllers[i].isOpen()) {
          return;
        }
      }
      for (let offset = 1; offset < count; offset++) {
        const idx = (completedIndex + offset) % count;
        if (categoryControllers[idx].hasTestableCards()) {
          categoryControllers[idx].setOpen(true);
          categoryControllers[idx].scrollToFirstTestable(true);
          return;
        }
      }
    }

    let openedFirstTestableCategory = false;
    let defaultOpenedController = null;

    CATEGORIES.forEach(function(cat) {
      const rawItems = Array.isArray(dateObj[cat.key]) ? dateObj[cat.key] : [];
      if (rawItems.length === 0) return;

      const itemsWithIds = [];
      const preSeenFrontCounts = Object.create(null);
      let initialTestableCount = 0;
      rawItems.forEach(function(item) {
        const fk = String(item.front || '');
        const di = preSeenFrontCounts[fk] || 0;
        preSeenFrontCounts[fk] = di + 1;
        const id = cat.key + '::' + fk + '::' + di;
        if (hiddenSet.has(id)) return;
        itemsWithIds.push({ item: item, itemId: id });
        if (!learnedSet.has(id) && !isCardWaiting(id)) {
          initialTestableCount++;
        }
      });
      if (itemsWithIds.length === 0) return;
      const items = itemsWithIds;
      const isInitiallyZeroTestable = initialTestableCount === 0 && items.length > 0;
      const shouldOpenByDefault = !isInitiallyZeroTestable && !openedFirstTestableCategory;
      if (shouldOpenByDefault) {
        openedFirstTestableCategory = true;
      }

      totalItems += items.length;

      const catBlock = document.createElement('section');
      catBlock.className = 'category-block category-' + cat.key + (shouldOpenByDefault ? ' is-open' : '');
      applyLangStyle(catBlock, userObj.targetLang, 'has-lang');

      const bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'category-bar';
      applyLangStyle(bar, userObj.targetLang, 'has-lang');
      bar.setAttribute('aria-expanded', shouldOpenByDefault ? 'true' : 'false');
      bar.innerHTML =
        '<span class="category-bar-title">' +
          '<span class="category-complete-check" aria-hidden="true">' + CHECK_SVG + '</span>' +
          '<span>' + escapeHtml(cat.label) + '</span>' +
        '</span>' +
        '<span class="category-bar-meta">' +
          '<span class="category-wait-countdown" aria-hidden="true">' +
            CLOCK_SVG +
            '<span class="category-wait-countdown-time">05:00</span>' +
          '</span>' +
          '<span class="category-progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + items.length + '" aria-valuenow="0">' +
            '<span class="category-progress-fill"></span>' +
            '<span class="category-progress-wait-fill"></span>' +
            '<span class="category-progress-text">0 of ' + items.length + '</span>' +
          '</span>' +
          '<svg class="category-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>' +
        '</span>';

      const catWaitCountdownEl = bar.querySelector('.category-wait-countdown');
      const catWaitCountdownTimeEl = bar.querySelector('.category-wait-countdown-time');
      const progressEl = bar.querySelector('.category-progress');
      const progressFillEl = bar.querySelector('.category-progress-fill');
      const progressWaitFillEl = bar.querySelector('.category-progress-wait-fill');
      const progressTextEl = bar.querySelector('.category-progress-text');

      let autoCloseTimer = null;
      let autoScrollTimer = null;
      let isFreezing = false;
      function setCategoryFrozen(frozen) {
        isFreezing = frozen;
        catBlock.classList.toggle('is-freezing', frozen);
        bar.disabled = frozen;
        bar.setAttribute('aria-disabled', frozen ? 'true' : 'false');
        catBlock.setAttribute('aria-busy', frozen ? 'true' : 'false');
      }

      function cancelAutoScroll() {
        if (autoScrollTimer !== null) {
          clearTimeout(autoScrollTimer);
          autoScrollTimer = null;
        }
      }

      function cancelAutoClose() {
        if (autoCloseTimer !== null) {
          clearTimeout(autoCloseTimer);
          autoCloseTimer = null;
        }
        if (isFreezing) {
          setCategoryFrozen(false);
        }
      }

      function setCategoryOpen(isOpen) {
        if (!isOpen) {
          cancelAutoScroll();
        }
        catBlock.classList.toggle('is-open', isOpen);
        bar.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }

      bar.addEventListener('click', function(e) {
        if (isFreezing) return;
        if (shouldIgnorePostCollapseClick(e)) return;
        cancelAutoClose();
        const willOpen = !catBlock.classList.contains('is-open');
        setCategoryOpen(willOpen);
        if (willOpen) {
          scrollToFirstTestableCard(true, null);
        }
      });

      catBlock.appendChild(bar);

      const collapseWrap = document.createElement('div');
      collapseWrap.className = 'items-list-collapse';
      const collapseInner = document.createElement('div');
      collapseInner.className = 'items-list-inner';
      const list = document.createElement('div');
      list.className = 'items-list';

      const catItemIds = [];
      const seenFrontCounts = Object.create(null);
      let wasZeroTestable = isInitiallyZeroTestable;
      const catIndex = categoryControllers.length;

      function getCategoryStats() {
        const now = Date.now();
        let learnedCount = 0;
        let waitingCount = 0;
        let soonestWaitExpiresAt = Infinity;
        for (let i = 0; i < catItemIds.length; i++) {
          const id = catItemIds[i];
          if (learnedSet.has(id)) {
            learnedCount++;
          } else {
            const expiresAt = Number(waitMap[id]);
            if (Number.isFinite(expiresAt) && expiresAt > now) {
              waitingCount++;
              if (expiresAt < soonestWaitExpiresAt) {
                soonestWaitExpiresAt = expiresAt;
              }
            }
          }
        }
        return {
          now: now,
          learnedCount: learnedCount,
          waitingCount: waitingCount,
          testableCount: items.length - learnedCount - waitingCount,
          soonestWaitExpiresAt: soonestWaitExpiresAt
        };
      }

      function scrollToFirstTestableCard(waitForTransition, afterCardEl) {
        cancelAutoScroll();
        const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        const delayMs = waitForTransition && !prefersReduced ? 360 : 0;
        function performScroll() {
          autoScrollTimer = null;
          if (!catBlock.isConnected || !catBlock.classList.contains('is-open')) return;
          const allCards = Array.prototype.slice.call(list.querySelectorAll('.note-card'));
          let targetCard = null;
          function isTestableCard(el) {
            return !el.classList.contains('is-learned') && !el.classList.contains('is-waiting');
          }
          if (afterCardEl) {
            const startIdx = allCards.indexOf(afterCardEl);
            if (startIdx >= 0) {
              for (let i = startIdx + 1; i < allCards.length; i++) {
                if (isTestableCard(allCards[i])) {
                  targetCard = allCards[i];
                  break;
                }
              }
              if (!targetCard) {
                for (let i = 0; i < startIdx; i++) {
                  if (isTestableCard(allCards[i])) {
                    targetCard = allCards[i];
                    break;
                  }
                }
              }
            }
          }
          if (!targetCard) {
            targetCard = list.querySelector('.note-card:not(.is-learned):not(.is-waiting)');
          }
          if (!targetCard) return;
          const rect = targetCard.getBoundingClientRect();
          const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
          if (viewportHeight <= 0) return;
          const topMargin = 20;
          const bottomMargin = 24;
          if (rect.top >= topMargin && rect.bottom <= viewportHeight - bottomMargin) {
            return;
          }
          const desiredTopOffset = Math.min(120, Math.max(48, Math.round(viewportHeight * 0.18)));
          const targetY = Math.max(0, window.scrollY + rect.top - desiredTopOffset);
          window.scrollTo({
            top: targetY,
            behavior: prefersReduced ? 'auto' : 'smooth'
          });
        }
        if (delayMs > 0) {
          autoScrollTimer = setTimeout(performScroll, delayMs);
        } else {
          performScroll();
        }
      }

      const categoryController = {
        isComplete: function() {
          return bar.classList.contains('is-complete');
        },
        hasTestableCards: function() {
          return getCategoryStats().testableCount > 0;
        },
        wasZeroTestable: function() {
          return wasZeroTestable;
        },
        isOpen: function() {
          return catBlock.classList.contains('is-open');
        },
        setOpen: function(open) {
          setCategoryOpen(open);
        },
        scrollToFirstTestable: function(waitForTransition) {
          scrollToFirstTestableCard(waitForTransition);
        }
      };
      categoryControllers.push(categoryController);
      if (shouldOpenByDefault) {
        defaultOpenedController = categoryController;
      }

      function updateCategoryProgress(allowAutoClose, forceIfComplete) {
        const stats = getCategoryStats();
        const learnedPct = items.length > 0 ? (stats.learnedCount / items.length) * 100 : 0;
        const waitingPct = items.length > 0 ? Math.min(100 - learnedPct, (stats.waitingCount / items.length) * 100) : 0;
        progressFillEl.style.width = learnedPct + '%';
        progressWaitFillEl.style.left = learnedPct + '%';
        progressWaitFillEl.style.width = waitingPct + '%';
        progressTextEl.textContent = stats.learnedCount + ' of ' + items.length;
        progressEl.setAttribute('aria-valuenow', String(stats.learnedCount));
        const isCatComplete = stats.learnedCount === items.length && items.length > 0;
        progressEl.classList.toggle('is-complete', isCatComplete);
        bar.classList.toggle('is-complete', isCatComplete);

        const isZeroTestable = stats.testableCount === 0 && items.length > 0;
        const showCategoryCountdown = isZeroTestable && stats.waitingCount > 0 && Number.isFinite(stats.soonestWaitExpiresAt);
        catWaitCountdownEl.classList.toggle('is-active', showCategoryCountdown);
        catWaitCountdownEl.setAttribute('aria-hidden', showCategoryCountdown ? 'false' : 'true');
        if (showCategoryCountdown) {
          const formattedNext = formatWaitCountdown(stats.soonestWaitExpiresAt - stats.now);
          if (catWaitCountdownTimeEl.textContent !== formattedNext) {
            catWaitCountdownTimeEl.textContent = formattedNext;
          }
        }

        let scheduledAutoClose = false;
        if (!isZeroTestable) {
          cancelAutoClose();
        } else if (
          allowAutoClose &&
          (!wasZeroTestable || (forceIfComplete && isCatComplete)) &&
          catBlock.classList.contains('is-open')
        ) {
          cancelAutoClose();
          setCategoryFrozen(true);
          scheduledAutoClose = true;
          autoCloseTimer = setTimeout(function() {
            autoCloseTimer = null;
            if (!catBlock.isConnected) return;
            setCategoryFrozen(false);
            const latestStats = getCategoryStats();
            if (latestStats.testableCount === 0 && catBlock.classList.contains('is-open')) {
              setCategoryOpen(false);
              if (isAllLearned()) {
                cancelPendingCompletion();
                const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
                const slideDelayMs = prefersReduced ? 0 : 360;
                pendingCompletionTimer = setTimeout(function() {
                  pendingCompletionTimer = null;
                  if (!catBlock.isConnected || !isAllLearned()) return;
                  updateDateBreadcrumbProgress({ celebrateMedal: true });
                }, slideDelayMs);
              } else {
                openNextTestableCategory(catIndex);
              }
            }
          }, 500);
        }
        wasZeroTestable = isZeroTestable;
        return scheduledAutoClose;
      }

      items.forEach(function(entryObj) {
        const item = entryObj.item;
        const itemId = entryObj.itemId;
        catItemIds.push(itemId);
        allItemIds.push(itemId);

        const cardRow = document.createElement('div');
        cardRow.className = 'note-card-row';

        const card = document.createElement('div');
        card.className = 'note-card';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-expanded', 'false');
        const isFavorite = favoritesSet.has(itemId);
        if (isFavorite) {
          card.classList.add('is-favorite');
        }

        const isCorrection = cat.key === 'corrections';
        const isPronunciation = cat.key === 'pronunciation';
        if (isPronunciation) {
          card.classList.add('is-pronunciation');
        }
        const frontMarkHtml =
          '<span class="note-front-mark" aria-hidden="true">' +
            '<span class="note-front-mark-think">' + THINKING_SVG + '</span>' +
            '<span class="note-front-mark-check">' + RIGHT_SVG + '</span>' +
            '<span class="note-front-mark-clock">' + CLOCK_SVG + '</span>' +
          '</span>';
        const frontHtml = frontMarkHtml +
          '<span class="correction-text">' + escapeHtml(item.front) + '</span>' +
          '<span class="note-favorite-badge" aria-label="Favorite" title="Favorite">' + STAR_SVG + '</span>';

        const lookupPhrase = getCardLookupPhrase(item, cat.key);
        const targetLangCode = userObj.targetLang ? String(userObj.targetLang).trim().toLowerCase() : '';
        const nativeLangCodeRaw = userObj.nativeLang ? String(userObj.nativeLang).trim().toLowerCase() : '';
        const nativeLangCode = nativeLangCodeRaw || 'en';
        const targetLangName = Object.prototype.hasOwnProperty.call(LANG_NAMES, targetLangCode) ? LANG_NAMES[targetLangCode] : '';
        const nativeLangName = Object.prototype.hasOwnProperty.call(LANG_NAMES, nativeLangCodeRaw) ? LANG_NAMES[nativeLangCodeRaw] : '';

        card.innerHTML =
          '<div class="note-front has-front-mark">' + frontHtml + '</div>' +
          '<span class="note-wait-inline-countdown" aria-hidden="true">05:00</span>' +
          '<div class="note-back">' + formatBackHtml(item.back, isCorrection, isPronunciation) + '</div>' +
          '<div class="note-actions">' +
            '<div class="note-actions-group note-actions-study">' +
              '<button type="button" class="note-action-btn note-examples-btn" aria-label="Examples on Google">' +
                MORE_SVG +
                '<span class="note-action-label">Examples</span>' +
              '</button>' +
              '<button type="button" class="note-action-btn note-google-btn" aria-label="Open in Google Translate">' +
                GOOGLE_SVG +
                '<span class="note-action-label">Translate</span>' +
              '</button>' +
            '</div>' +
            '<button type="button" class="note-action-btn note-delete-btn" title="Delete" aria-label="Delete flashcard">' +
              TRASH_SVG +
            '</button>' +
            '<div class="note-actions-group note-actions-status">' +
              '<button type="button" class="note-action-btn note-retry-btn" aria-label="Review again in 5 minutes">' +
                CLOCK_SVG +
                '<span class="note-action-label">Later</span>' +
              '</button>' +
              '<button type="button" class="note-action-btn note-learned-btn" aria-label="Mark as learned">' +
                '<span class="note-learned-icon-check" aria-hidden="true">' + CHECK_SVG + '</span>' +
                '<span class="note-learned-icon-unlearn" aria-hidden="true">' + CLOSE_SVG + '</span>' +
                '<span class="note-action-label">Learned</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="note-rank-row">' +
            '<input type="range" class="note-rank-slider" min="0" max="5" step="0.1" value="' + DEFAULT_USEFUL_RANK.toFixed(1) + '" aria-label="Useful rank from 0 to 5">' +
          '</div>';

        const actionsEl = card.querySelector('.note-actions');
        const examplesBtn = card.querySelector('.note-examples-btn');
        const deleteBtn = card.querySelector('.note-delete-btn');
        const googleBtn = card.querySelector('.note-google-btn');
        const learnedBtn = card.querySelector('.note-learned-btn');
        const retryBtn = card.querySelector('.note-retry-btn');
        const retryLabelEl = retryBtn.querySelector('.note-action-label');
        const waitInlineCountdownEl = card.querySelector('.note-wait-inline-countdown');
        const rankRowEl = card.querySelector('.note-rank-row');
        const rankSliderEl = card.querySelector('.note-rank-slider');
        let lastPromptIdx = -1;

        const hasSavedRank = Object.prototype.hasOwnProperty.call(usefulRanks, itemId);
        const initialRank = hasSavedRank ? normalizeUsefulRank(usefulRanks[itemId]) : DEFAULT_USEFUL_RANK;
        rankSliderEl.value = initialRank.toFixed(1);
        if (hasSavedRank) {
          rankRowEl.classList.add('is-customized');
        }

        ['click', 'pointerdown', 'mousedown', 'touchstart'].forEach(function(evtName) {
          rankRowEl.addEventListener(evtName, function(e) {
            e.stopPropagation();
          });
        });

        rankSliderEl.addEventListener('keydown', function(e) {
          e.stopPropagation();
        });

        rankSliderEl.addEventListener('input', function(e) {
          e.stopPropagation();
          const val = normalizeUsefulRank(rankSliderEl.value);
          usefulRanks[itemId] = val;
          rankRowEl.classList.add('is-customized');
          saveUsefulRanks(userObj.user, dateObj.date, usefulRanks);
        });

        actionsEl.addEventListener('click', function(e) {
          e.stopPropagation();
        });


        deleteBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          openConfirmModal({
            title: 'Delete flashcard?',
            message: 'Hide this flashcard from your progress, counts, and Reinforce list? Clicking "Clear all" will restore hidden cards.',
            confirmLabel: 'Delete',
            confirmVariant: 'danger'
          }, function() {
            hiddenSet.add(itemId);
            saveHiddenSet(userObj.user, dateObj.date, hiddenSet);
            if (learnedSet.has(itemId)) {
              learnedSet.delete(itemId);
              saveLearnedSet(userObj.user, dateObj.date, learnedSet);
            }
            if (waitMap[itemId]) {
              delete waitMap[itemId];
              saveWaitMap(userObj.user, dateObj.date, waitMap);
            }
            renderRoute({ user: userObj.user, date: dateObj.date });
          }, e);
        });

        examplesBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          if (!lookupPhrase) return;
          let idx = Math.floor(Math.random() * EXAMPLE_PROMPT_BUILDERS.length);
          if (idx === lastPromptIdx && EXAMPLE_PROMPT_BUILDERS.length > 1) {
            idx = (idx + 1 + Math.floor(Math.random() * (EXAMPLE_PROMPT_BUILDERS.length - 1))) % EXAMPLE_PROMPT_BUILDERS.length;
          }
          lastPromptIdx = idx;
          const prompt = EXAMPLE_PROMPT_BUILDERS[idx](lookupPhrase, targetLangName, nativeLangName);
          window.open('https://www.google.com/search?q=' + encodeURIComponent(prompt), '_blank', 'noopener,noreferrer');
        });

        googleBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          if (!lookupPhrase) return;
          const sl = targetLangCode || 'auto';
          const tl = nativeLangCode || 'en';
          const translateUrl = 'https://translate.google.com/?sl=' + encodeURIComponent(sl) +
            '&tl=' + encodeURIComponent(tl) +
            '&text=' + encodeURIComponent(lookupPhrase) +
            '&op=translate';
          window.open(translateUrl, '_blank', 'noopener,noreferrer');
        });

        function syncCardStatusButtons() {
          const isLearned = card.classList.contains('is-learned');
          const wasWaiting = card.classList.contains('is-waiting');
          const expiresAt = Number(waitMap[itemId]);
          const remainingMs = Number.isFinite(expiresAt) ? expiresAt - Date.now() : 0;
          const waiting = !isLearned && remainingMs > 0;

          card.classList.toggle('is-waiting', waiting);
          cardRow.classList.toggle('is-waiting', waiting);

          if (wasWaiting && !waiting && card.classList.contains('is-revealed')) {
            setCardOpenPersisted(itemId, false);
            card.classList.remove('is-revealed');
            cardRow.classList.remove('is-flipped');
            card.setAttribute('aria-expanded', 'false');
          }

          learnedBtn.disabled = false;
          retryBtn.disabled = false;
          learnedBtn.setAttribute('aria-pressed', isLearned ? 'true' : 'false');
          retryBtn.setAttribute('aria-pressed', waiting ? 'true' : 'false');

          if (isLearned) {
            learnedBtn.setAttribute('aria-label', 'Unlearn');
          } else {
            learnedBtn.setAttribute('aria-label', 'Mark as learned');
          }

          if (waiting) {
            const formatted = formatWaitCountdown(remainingMs);
            if (retryLabelEl && retryLabelEl.textContent !== formatted) {
              retryLabelEl.textContent = formatted;
            }
            retryBtn.setAttribute('aria-label', 'Cancel wait and return to testing');
            if (waitInlineCountdownEl && waitInlineCountdownEl.textContent !== formatted) {
              waitInlineCountdownEl.textContent = formatted;
            }
          } else {
            if (retryLabelEl && retryLabelEl.textContent !== 'Later') {
              retryLabelEl.textContent = 'Later';
            }
            retryBtn.setAttribute('aria-label', 'Review again in 5 minutes');
          }
        }

        waitCardSyncers.set(itemId, syncCardStatusButtons);

        function syncCardLearnedUi(isLearned) {
          card.classList.toggle('is-learned', isLearned);
          cardRow.classList.toggle('is-learned', isLearned);
          cardRow.classList.remove('is-flipped');
          card.classList.remove('is-revealed');
          card.classList.remove('is-peeking');
          card.setAttribute('aria-expanded', 'false');
          syncCardStatusButtons();
        }

        if (learnedSet.has(itemId)) {
          if (waitMap[itemId]) {
            delete waitMap[itemId];
            saveWaitMap(userObj.user, dateObj.date, waitMap);
          }
          syncCardLearnedUi(true);
        } else {
          syncCardStatusButtons();
        }

        cardResetters.push(function() {
          syncCardLearnedUi(false);
          syncCardStatusButtons();
        });

        function toggleCard() {
          if (card.classList.contains('is-learned')) {
            const peeking = card.classList.toggle('is-peeking');
            setCardOpenPersisted(itemId, peeking);
            cardRow.classList.toggle('is-flipped', peeking);
            card.setAttribute('aria-expanded', peeking ? 'true' : 'false');
            return;
          }
          const waiting = isCardWaiting(itemId);
          const revealed = card.classList.toggle('is-revealed');
          setCardOpenPersisted(itemId, revealed);
          cardRow.classList.toggle('is-flipped', revealed);
          card.setAttribute('aria-expanded', revealed ? 'true' : 'false');
          if (revealed) {
            if (!waiting && !lockedCardIds.has(itemId)) {
              testCounts[itemId] = (testCounts[itemId] || 0) + 1;
              lockedCardIds.add(itemId);
              saveTestCounts(userObj.user, dateObj.date, testCounts);
              updateResetButtonVisibility();
            }
            if (waiting) {
              syncCardStatusButtons();
            }
          } else if (!waiting) {
            const keepSelf = lockedCardIds.has(itemId);
            lockedCardIds.clear();
            if (keepSelf) lockedCardIds.add(itemId);
          }
        }

        function markAsLearned(triggerEvent) {
          if (isFreezing) return;
          if (learnedSet.has(itemId)) {
            recordCardCollapse(triggerEvent);
            learnedSet.delete(itemId);
            saveLearnedSet(userObj.user, dateObj.date, learnedSet);
            lockedCardIds.delete(itemId);
            setCardOpenPersisted(itemId, false);
            card.classList.remove('is-learned', 'is-peeking', 'is-revealed');
            cardRow.classList.remove('is-learned', 'is-flipped');
            card.setAttribute('aria-expanded', 'false');
            syncCardStatusButtons();
            cancelPendingCompletion();
            updateCategoryProgress(false);
            updateDateBreadcrumbProgress(null);
            updateResetButtonVisibility();
            return;
          }
          recordCardCollapse(triggerEvent);
          const wasWaiting = Boolean(waitMap[itemId]);
          if (wasWaiting) {
            delete waitMap[itemId];
            saveWaitMap(userObj.user, dateObj.date, waitMap);
            if (!hasAnyWaitTimers()) {
              clearActiveWaitInterval();
            }
          }
          learnedSet.add(itemId);
          saveLearnedSet(userObj.user, dateObj.date, learnedSet);
          syncCardLearnedUi(true);
          setCardOpenPersisted(itemId, false);
          const scheduledAutoClose = updateCategoryProgress(true, wasWaiting);
          const deferFinalCelebration = Boolean(scheduledAutoClose && isAllLearned());
          if (!deferFinalCelebration) {
            cancelPendingCompletion();
          }
          updateDateBreadcrumbProgress(deferFinalCelebration ? { deferCompletion: true } : null);
          if (!scheduledAutoClose) {
            requestAnimationFrame(function() {
              scrollToFirstTestableCard(false, card);
            });
          }
          updateResetButtonVisibility();
        }

        function triggerRetry(triggerEvent) {
          if (isFreezing) return;
          recordCardCollapse(triggerEvent);
          if (isCardWaiting(itemId)) {
            setCardOpenPersisted(itemId, false);
            delete waitMap[itemId];
            saveWaitMap(userObj.user, dateObj.date, waitMap);
            lockedCardIds.delete(itemId);
            card.classList.remove('is-revealed');
            cardRow.classList.remove('is-flipped');
            card.setAttribute('aria-expanded', 'false');
            syncCardStatusButtons();
            updateCategoryProgress(false);
            if (!hasAnyWaitTimers()) {
              clearActiveWaitInterval();
            }
            updateDateBreadcrumbProgress();
            updateResetButtonVisibility();
            return;
          }
          const wasLearned = learnedSet.has(itemId);
          if (wasLearned) {
            learnedSet.delete(itemId);
            saveLearnedSet(userObj.user, dateObj.date, learnedSet);
            syncCardLearnedUi(false);
            cancelPendingCompletion();
            updateDateBreadcrumbProgress(null);
          } else {
            card.classList.remove('is-revealed');
            cardRow.classList.remove('is-flipped');
            card.setAttribute('aria-expanded', 'false');
          }
          lockedCardIds.delete(itemId);
          setCardOpenPersisted(itemId, false);
          waitMap[itemId] = Date.now() + WAIT_DURATION_MS;
          saveWaitMap(userObj.user, dateObj.date, waitMap);
          syncCardStatusButtons();
          const scheduledAutoClose = updateCategoryProgress(true);
          if (!scheduledAutoClose) {
            requestAnimationFrame(function() {
              scrollToFirstTestableCard(false, card);
            });
          }
          ensureWaitInterval();
          updateDateBreadcrumbProgress();
          updateResetButtonVisibility();
        }

        learnedBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          markAsLearned(e);
        });

        retryBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          triggerRetry(e);
        });

        card.addEventListener('click', function(e) {
          if (isFreezing) return;
          if (shouldIgnorePostCollapseClick(e)) return;
          const selection = window.getSelection && window.getSelection().toString();
          if (selection && selection.length > 0) return;
          toggleCard();
        });

        card.addEventListener('keydown', function(e) {
          if (e.target && e.target.closest && (e.target.closest('.note-actions') || e.target.closest('.note-rank-row'))) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isFreezing) return;
            toggleCard();
          }
        });

        cardRow.appendChild(card);
        list.appendChild(cardRow);
      });

      updateCategoryProgress(false);
      categoryUpdaters.push(function() { updateCategoryProgress(false); });
      categoryResetters.push(function(openFirst) {
        cancelAutoClose();
        setCategoryOpen(openFirst);
      });

      collapseInner.appendChild(list);
      collapseWrap.appendChild(collapseInner);
      catBlock.appendChild(collapseWrap);
      stack.appendChild(catBlock);
    });

    if (totalItems === 0) {
      footerEl.style.display = 'none';
      resetProgressHandler = null;
      setAllLearnedHandler = null;
      viewContainerEl.innerHTML = '<div class="empty-state">No notes recorded for this date.</div>';
      return;
    }

    resetProgressHandler = function(triggerEvent) {
      if (learnedSet.size === 0 && !hasAnyTestCounts() && !hasAnyWaitTimers()) return;
      openConfirmModal({
        title: 'Clear all progress?',
        message: 'This will clear all learned marks, wait timers, test counts, and open cards for ' + dateObj.date + '. Your useful ranks will be kept. Are you sure?',
        confirmLabel: 'Clear all',
        confirmVariant: 'danger'
      }, function() {
        cancelPendingCompletion();
        clearActiveWaitInterval();
        learnedSet.clear();
        saveLearnedSet(userObj.user, dateObj.date, learnedSet);
        Object.keys(testCounts).forEach(function(k) { delete testCounts[k]; });
        lockedCardIds.clear();
        saveTestCounts(userObj.user, dateObj.date, testCounts);
        Object.keys(waitMap).forEach(function(k) { delete waitMap[k]; });
        saveWaitMap(userObj.user, dateObj.date, waitMap);
        const hadHidden = hiddenSet.size > 0;
        saveOpenCardsSet(userObj.user, dateObj.date, new Set());
        saveHiddenSet(userObj.user, dateObj.date, new Set());
        if (hadHidden) {
          renderRoute({ user: userObj.user, date: dateObj.date });
          return;
        }
        cardResetters.forEach(function(fn) { fn(); });
        categoryUpdaters.forEach(function(fn) { fn(); });
        categoryResetters.forEach(function(fn, idx) { fn(idx === 0); });
        updateDateBreadcrumbProgress();
        updateResetButtonVisibility();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, triggerEvent);
    };

    setAllLearnedHandler = function(triggerEvent) {
      if (totalItems === 0 || isAllLearned()) return;
      openConfirmModal({
        title: 'Set all to learned?',
        message: 'This will mark all ' + totalItems + ' flashcards for ' + dateObj.date + ' as learned and clear any active wait timers. Are you sure?',
        confirmLabel: 'Set all to learned',
        confirmVariant: 'positive'
      }, function() {
        cancelPendingCompletion();
        clearActiveWaitInterval();
        allItemIds.forEach(function(id) { learnedSet.add(id); });
        saveLearnedSet(userObj.user, dateObj.date, learnedSet);
        Object.keys(waitMap).forEach(function(k) { delete waitMap[k]; });
        saveWaitMap(userObj.user, dateObj.date, waitMap);
        saveOpenCardsSet(userObj.user, dateObj.date, new Set());
        renderRoute({ user: userObj.user, date: dateObj.date });
      }, triggerEvent);
    };

    ensureWaitInterval();
    updateDateBreadcrumbProgress();
    updateResetButtonVisibility();

    if (typeof dateObj.rawText === 'string' && dateObj.rawText.length > 0) {
      const dayToolbar = document.createElement('div');
      dayToolbar.className = 'day-toolbar';
      const rawNotesBtn = document.createElement('button');
      rawNotesBtn.type = 'button';
      rawNotesBtn.className = 'raw-notes-link';
      rawNotesBtn.setAttribute('aria-haspopup', 'dialog');
      rawNotesBtn.setAttribute('title', 'View raw notes');
      rawNotesBtn.innerHTML = PAGE_SVG + '<span>raw notes</span>';
      rawNotesBtn.addEventListener('click', function() {
        openRawNotesModal(dateObj.rawText, rawNotesBtn);
      });
      dayToolbar.appendChild(rawNotesBtn);
      viewContainerEl.appendChild(dayToolbar);
    }

    viewContainerEl.appendChild(stack);
    if (defaultOpenedController) {
      requestAnimationFrame(function() {
        defaultOpenedController.scrollToFirstTestable(false);
      });
    }
  }

  function renderLoadingState(message) {
    footerEl.style.display = 'none';
    resetProgressHandler = null;
    setAllLearnedHandler = null;
    viewContainerEl.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'notes-loading-state';
    el.setAttribute('role', 'status');
    el.textContent = message || 'Loading notes...';
    viewContainerEl.appendChild(el);
  }

  function renderDateLoadErrorState(userCatalogObj, dateStr) {
    footerEl.style.display = 'none';
    resetProgressHandler = null;
    setAllLearnedHandler = null;
    viewContainerEl.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'notes-error-state';
    wrap.setAttribute('role', 'alert');

    const msg = document.createElement('p');
    msg.textContent = 'Could not load notes for ' + dateStr + '.';
    wrap.appendChild(msg);

    const actions = document.createElement('div');
    actions.className = 'notes-error-actions';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'notes-error-btn notes-error-btn-primary';
    retryBtn.textContent = 'Retry';
    retryBtn.addEventListener('click', function() {
      renderRoute({ user: userCatalogObj.user, date: dateStr });
    });
    actions.appendChild(retryBtn);

    const backToUser = document.createElement('a');
    backToUser.className = 'notes-error-btn';
    backToUser.href = buildHref(userCatalogObj.user, null);
    backToUser.textContent = 'Back to ' + userCatalogObj.user;
    backToUser.addEventListener('click', function(e) {
      if (!shouldHandleSpaClick(e)) return;
      e.preventDefault();
      navigateTo(userCatalogObj.user, null, true);
    });
    actions.appendChild(backToUser);

    wrap.appendChild(actions);
    viewContainerEl.appendChild(wrap);
  }

  async function renderRoute(route) {
    const token = ++activeRouteToken;
    cancelPendingCompletion();
    clearActiveWaitInterval();
    closeConfirmModal(false);
    closeRawNotesModal(false);

    const userCatalogObj = getUserCatalogData(route && route.user);
    const hasValidDate = userCatalogObj && route && route.date && hasCatalogDate(userCatalogObj, route.date);
    const targetDate = hasValidDate ? String(route.date).trim() : null;

    if (userCatalogObj && userCatalogObj.nativeLang) {
      try {
        localStorage.setItem('site_native_lang', String(userCatalogObj.nativeLang).trim().toLowerCase());
      } catch (e) {}
    }

    currentRoute = {
      user: userCatalogObj ? userCatalogObj.user : null,
      date: targetDate
    };

    // 1. Root view (sync from window.NOTES_CATALOG)
    if (!userCatalogObj) {
      renderBreadcrumb(null, null);
      renderUsersView();
      return;
    }

    // 2. Date view (load only that date's JS file)
    if (targetDate) {
      const cached = getCachedSession(userCatalogObj.user, targetDate);
      if (cached) {
        const hydrated = buildHydratedUserObj(userCatalogObj, [cached]);
        renderBreadcrumb(hydrated, cached);
        renderDateDetailView(hydrated, cached);
        return;
      }

      document.title = targetDate + ' — ' + userCatalogObj.user + ' — ' + PAGE_BASE_TITLE;
      renderBreadcrumb(buildHydratedUserObj(userCatalogObj, []), { date: targetDate });
      renderLoadingState('Loading notes for ' + targetDate + '...');

      try {
        const dateObj = await loadSession(userCatalogObj.user, targetDate);
        if (token !== activeRouteToken) return;
        const hydrated = buildHydratedUserObj(userCatalogObj, [dateObj]);
        renderBreadcrumb(hydrated, dateObj);
        renderDateDetailView(hydrated, dateObj);
      } catch (err) {
        if (token !== activeRouteToken) return;
        renderDateLoadErrorState(userCatalogObj, targetDate);
      }
      return;
    }

    // 3. User view (load all dates in parallel via Promise.allSettled)
    const dateList = Array.isArray(userCatalogObj.dates) ? userCatalogObj.dates : [];
    const allCached = dateList.every(function(d) {
      return Boolean(getCachedSession(userCatalogObj.user, d));
    });

    if (allCached) {
      const loadedDates = dateList.map(function(d) {
        return getCachedSession(userCatalogObj.user, d);
      }).filter(Boolean);
      const hydrated = buildHydratedUserObj(userCatalogObj, loadedDates);
      renderBreadcrumb(hydrated, null);
      renderDatesView(hydrated, []);
      return;
    }

    document.title = userCatalogObj.user + ' — ' + PAGE_BASE_TITLE;
    renderBreadcrumb(buildHydratedUserObj(userCatalogObj, []), null);
    renderLoadingState('Loading notes for ' + userCatalogObj.user + '...');

    const results = await Promise.allSettled(dateList.map(function(d) {
      return loadSession(userCatalogObj.user, d);
    }));
    if (token !== activeRouteToken) return;

    const loadedDates = [];
    const failedDates = [];
    results.forEach(function(res, idx) {
      if (res.status === 'fulfilled' && res.value) {
        loadedDates.push(res.value);
      } else {
        failedDates.push(dateList[idx]);
      }
    });

    const hydrated = buildHydratedUserObj(userCatalogObj, loadedDates);
    renderBreadcrumb(hydrated, null);
    renderDatesView(hydrated, failedDates);
  }

  window.addEventListener('popstate', function() {
    renderRoute(getRouteFromLocation());
  });

  window.addEventListener('pageshow', function(e) {
    if (e.persisted) {
      document.querySelectorAll('.note-card.is-revealed, .note-card.is-peeking').forEach(function(card) {
        card.classList.remove('is-revealed', 'is-peeking');
        card.setAttribute('aria-expanded', 'false');
        const row = card.closest('.note-card-row');
        if (row) row.classList.remove('is-flipped');
      });
    }
  });

  // Normalize invalid URL params on initial load without adding a history entry
  const initialRoute = getRouteFromLocation();
  if (isHttpProtocol()) {
    const normalizedUrl = buildHref(initialRoute.user, initialRoute.date);
    const currentUrl = (window.location.pathname || '') + (window.location.search || '');
    if (normalizedUrl !== currentUrl) {
      try {
        window.history.replaceState({ user: initialRoute.user, date: initialRoute.date }, '', normalizedUrl);
      } catch (e) {}
    }
  }

  renderRoute(initialRoute);
})();
