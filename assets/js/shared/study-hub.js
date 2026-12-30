/* assets/js/shared/study-hub.js — Error Notebook + SRS Mini-game/Cloze + 90-Day Heatmap + PWA (Auth-gated & Draggable FAB) */
(() => {
  'use strict';
  if (window.__studyHubLoaded) return;
  window.__studyHubLoaded = true;

  const PAGE_LANG = location.pathname.toLowerCase().includes('zh') ? 'zh' : 'en';
  const ERROR_KEY = 'app_error_notebook_v1';
  const SRS_KEY = 'app_study_mini_srs_v1';
  const ACT_KEY = 'app_study_activity_v1';
  const CUSTOM_DECK_KEY = 'app_custom_deck_v1';
  const BEST_STREAK_KEY = 'app_mini_best_streak_v1';
  const FAB_POS_KEY = 'app_sh_fab_pos_v2';

  const STARTER_CARDS = [
    { id: 'st_en_1', lang: 'en', term: 'sustainable', meaning: 'bền vững', example: 'Cities need sustainable transport systems.' },
    { id: 'st_en_2', lang: 'en', term: 'fluctuate', meaning: 'dao động', example: 'Prices tend to fluctuate during holidays.' },
    { id: 'st_en_3', lang: 'en', term: 'substantial', meaning: 'đáng kể', example: 'There was a substantial rise in online sales.' },
    { id: 'st_en_4', lang: 'en', term: 'mitigate', meaning: 'giảm thiểu', example: 'Trees help mitigate urban heat.' },
    { id: 'st_en_5', lang: 'en', term: 'implement', meaning: 'triển khai, thực hiện', example: 'The school will implement a new policy.' },
    { id: 'st_en_6', lang: 'en', term: 'contribute', meaning: 'đóng góp', example: 'Daily reading can contribute to fluency.' },
    { id: 'st_zh_1', lang: 'zh', term: '谢谢', pinyin: 'xièxie', meaning: 'cảm ơn', example: '谢谢你的帮助！' },
    { id: 'st_zh_2', lang: 'zh', term: '学习', pinyin: 'xuéxí', meaning: 'học tập', example: '我每天学习中文。' },
    { id: 'st_zh_3', lang: 'zh', term: '准备', pinyin: 'zhǔnbèi', meaning: 'chuẩn bị', example: '我在准备考试。' },
    { id: 'st_zh_4', lang: 'zh', term: '因为', pinyin: 'yīnwèi', meaning: 'bởi vì', example: '因为下雨，我没去。' },
    { id: 'st_zh_5', lang: 'zh', term: '觉得', pinyin: 'juéde', meaning: 'cảm thấy', example: '我觉得这个很好。' },
    { id: 'st_zh_6', lang: 'zh', term: '帮助', pinyin: 'bāngzhù', meaning: 'giúp đỡ', example: '你能帮助我吗？' }
  ];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const isDark = () => {
    const de = document.documentElement;
    return de.classList.contains('dark')
      || document.body.classList.contains('dark')
      || localStorage.getItem('app_dark_mode') === 'true'
      || localStorage.getItem('app_dark_mode') === '1';
  };

  const localDateKey = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const readJSON = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? fallback; }
    catch { return fallback; }
  };
  const writeJSON = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  };

  /* ---------- Auth / Workspace Visibility Gate (Fail-Closed) ---------- */
  const isElVisible = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.closest('#sh-root, #cdm-root')) return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    let cur = el;
    while (cur && cur !== document.documentElement) {
      if (cur.hasAttribute('hidden') || cur.getAttribute('aria-hidden') === 'true') return false;
      const cs = window.getComputedStyle(cur);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (parseFloat(cs.opacity) === 0 && cs.pointerEvents === 'none') return false;
      cur = cur.parentElement;
    }
    return true;
  };

  const isInModalOverlay = (el) => {
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.getAttribute('role') === 'dialog' || cur.getAttribute('aria-modal') === 'true') return true;
      if (window.getComputedStyle(cur).position === 'fixed') return true;
      cur = cur.parentElement;
    }
    return false;
  };

  const NAV_KEYS = [
    'lộ trình', 'nghe & ipa', 'từ vựng', 'speaking', 'đọc & viết', 'dữ liệu',
    'pinyin', 'thanh điệu', 'hsk', 'hán tự', 'chữ hán', 'flashcard', 'ôn tập',
    'ngữ pháp', 'giao tiếp'
  ];
  const KPI_KEYS = ['từ đã thuộc', 'bài hoàn thành', 'chuỗi ngày', 'mục tiêu hôm nay'];

  const isWorkspaceActive = () => {
    if (typeof window.__IP_TOOLS_AUTH__ === 'boolean') return window.__IP_TOOLS_AUTH__;

    // 1. Hide if any password modal (Login / Register / Account) is visible
    const pwInputs = document.querySelectorAll('input[type="password"]');
    for (const pw of pwInputs) {
      if (isElVisible(pw) && isInModalOverlay(pw)) return false;
    }

    // 2. Hide if common landing/guest containers are visible
    const guestGates = document.querySelectorAll(
      '#landing-view, #guest-view, #auth-gate, #guest-gate, [data-auth-gate], [data-view="landing"]'
    );
    for (const g of guestGates) {
      if (isElVisible(g)) return false;
    }

    let hasLoginBtn = false;
    let hasRegisterBtn = false;
    let hasLogoutBtn = false;
    const navHits = new Set();
    let kpiHits = 0;

    const nodes = document.querySelectorAll('h1, h2, h3, h4, p, button, a, label, [role="tab"], div, span');
    for (const el of nodes) {
      if (el.closest('#sh-root, #cdm-root')) continue;
      const tag = el.tagName;
      const isCandidateLeaf = (tag === 'DIV' || tag === 'SPAN') ? el.children.length === 0 : el.children.length <= 2;
      if (!isCandidateLeaf && tag !== 'BUTTON' && tag !== 'A') continue;

      const raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!raw || raw.length > 90) continue;
      const low = raw.toLowerCase();

      if (
        low.includes('tài khoản & đồng bộ') ||
        low.includes('nội dung dành cho thành viên') ||
        low.includes('đăng nhập để mở khóa')
      ) {
        if (isElVisible(el)) return false;
      }

      if (tag === 'BUTTON' || tag === 'A') {
        if (low === 'đăng nhập') {
          if (isElVisible(el)) hasLoginBtn = true;
        } else if (low === 'đăng ký') {
          if (isElVisible(el)) hasRegisterBtn = true;
        } else if (/^(đăng xuất|log\s*out|sign\s*out)$/i.test(low)) {
          if (isElVisible(el)) hasLogoutBtn = true;
        }
        if (el.closest('header, nav, [role="tablist"]')) {
          for (const kw of NAV_KEYS) {
            if (low.includes(kw) && isElVisible(el)) navHits.add(kw);
          }
        }
      } else if (KPI_KEYS.includes(low)) {
        if (isElVisible(el)) kpiHits += 1;
      }
    }

    if (hasLoginBtn && hasRegisterBtn) return false;
    if (hasLogoutBtn) return true;

    // 3. Only show once logged-in app workspace is positively detected
    const mobileNav = document.querySelector('nav[aria-label="Điều hướng di động"]');
    if (mobileNav && isElVisible(mobileNav)) return true;
    if (navHits.size >= 2) return true;
    if (kpiHits >= 2) return true;
    if (isElVisible(document.getElementById('study-heatmap-slot'))) return true;
    if (isElVisible(document.getElementById('shadow-subpanel-listening'))) return true;

    return false;
  };

  /* ---------- Draggable Helper (Pointer Events, Header & Mobile Nav Safe) ---------- */
  const bindDraggable = (btn, posKey, { onResetToggle, onMove, onDragEnd } = {}) => {
    let activeId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;
    let moved = false;
    let lastDragAt = 0;

    const getNavH = () => {
      const nav = document.querySelector('nav[aria-label="Điều hướng di động"]');
      if (!nav) return 0;
      const cs = window.getComputedStyle(nav);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      return Math.ceil(nav.getBoundingClientRect().height);
    };

    const getHeaderH = () => {
      const hdr = document.querySelector('header');
      if (!hdr) return 0;
      const cs = window.getComputedStyle(hdr);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      if (cs.position !== 'fixed' && cs.position !== 'sticky') return 0;
      const r = hdr.getBoundingClientRect();
      if (r.top > 10 || r.bottom <= 0) return 0;
      return Math.ceil(r.bottom);
    };

    const getBounds = () => {
      const margin = 8;
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const navH = getNavH();
      const hdrH = getHeaderH();
      const maxLeft = Math.max(margin, vw - r.width - margin);
      const maxTop = Math.max(margin, vh - navH - r.height - margin);
      const minTop = Math.min(maxTop, hdrH > 0 ? hdrH + 8 : margin);
      return { margin, minTop, maxLeft, maxTop };
    };

    const setPx = (left, top) => {
      const b = getBounds();
      if (!b) return null;
      const x = Math.max(b.margin, Math.min(b.maxLeft, left));
      const y = Math.max(b.minTop, Math.min(b.maxTop, top));
      btn.style.left = `${Math.round(x)}px`;
      btn.style.top = `${Math.round(y)}px`;
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
      btn.classList.add('is-pos-custom');
      return { x, y, b };
    };

    const saveFromPx = (x, y, b) => {
      const availX = Math.max(1, b.maxLeft - b.margin);
      const availY = Math.max(1, b.maxTop - b.minTop);
      const rx = Math.max(0, Math.min(1, (x - b.margin) / availX));
      const ry = Math.max(0, Math.min(1, (y - b.minTop) / availY));
      writeJSON(posKey, { rx, ry });
      if (onResetToggle) onResetToggle(true);
    };

    const hasSaved = () => {
      const raw = readJSON(posKey, null);
      return !!(raw && Number.isFinite(raw.rx) && Number.isFinite(raw.ry));
    };

    const applySaved = () => {
      const raw = readJSON(posKey, null);
      if (!raw || !Number.isFinite(raw.rx) || !Number.isFinite(raw.ry)) {
        btn.classList.remove('is-pos-custom');
        if (onResetToggle) onResetToggle(false);
        return false;
      }
      const b = getBounds();
      if (!b) return false;
      const x = b.margin + raw.rx * Math.max(0, b.maxLeft - b.margin);
      const y = b.minTop + raw.ry * Math.max(0, b.maxTop - b.minTop);
      setPx(x, y);
      if (onResetToggle) onResetToggle(true);
      return true;
    };

    const reset = () => {
      try { localStorage.removeItem(posKey); } catch {}
      btn.style.left = '';
      btn.style.top = '';
      btn.style.right = '';
      btn.style.bottom = '';
      btn.classList.remove('is-pos-custom');
      if (onResetToggle) onResetToggle(false);
      if (onMove) onMove();
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      activeId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      originLeft = r.left;
      originTop = r.top;
      moved = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (activeId === null || e.pointerId !== activeId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) >= 8) {
        moved = true;
        btn.classList.add('is-dragging');
        window.getSelection()?.removeAllRanges();
        try { btn.setPointerCapture(activeId); } catch {}
      }
      if (moved) {
        e.preventDefault();
        setPx(originLeft + dx, originTop + dy);
        if (onMove) onMove();
      }
    }, { passive: false });

    const finishPointer = (e) => {
      if (activeId === null || e.pointerId !== activeId) return;
      const pid = activeId;
      activeId = null;
      if (moved) {
        btn.classList.remove('is-dragging');
        try { btn.releasePointerCapture(pid); } catch {}
        const r = btn.getBoundingClientRect();
        const res = setPx(r.left, r.top);
        if (res) saveFromPx(res.x, res.y, res.b);
        lastDragAt = Date.now();
        if (onDragEnd) onDragEnd();
      }
    };
    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', finishPointer);

    btn.addEventListener('click', (e) => {
      if (lastDragAt && Date.now() - lastDragAt < 350) {
        e.preventDefault();
        e.stopImmediatePropagation();
        lastDragAt = 0;
      }
    }, true);

    applySaved();
    return { applySaved, reset, hasSaved };
  };

  /* ---------- Activity Heatmap Store ---------- */
  const Activity = {
    getAll: () => readJSON(ACT_KEY, {}),
    log: (lang = PAGE_LANG, amount = 1) => {
      const db = Activity.getAll();
      const k = localDateKey();
      const cur = db[k] || { en: 0, zh: 0, total: 0 };
      const key = lang === 'zh' ? 'zh' : 'en';
      cur[key] = (cur[key] || 0) + amount;
      cur.total = (cur.total || 0) + amount;
      db[k] = cur;
      writeJSON(ACT_KEY, db);
      window.dispatchEvent(new CustomEvent('app:activity-updated'));
    }
  };
  window.AppStudyActivity = Activity;

  /* ---------- Error Notebook Store ---------- */
  const Notebook = {
    list: () => {
      const arr = readJSON(ERROR_KEY, []);
      return Array.isArray(arr) ? arr : [];
    },
    add: (entry) => {
      const list = Notebook.list();
      const lang = entry.lang === 'zh' ? 'zh' : (entry.lang === 'en' ? 'en' : PAGE_LANG);
      const prompt = String(entry.prompt || entry.meaning || '').trim();
      const correctAnswer = String(entry.correctAnswer || entry.term || '').trim();
      const term = String(entry.term || '').trim();
      const meaning = String(entry.meaning || '').trim();
      const pinyin = String(entry.pinyin || '').trim();
      const userAnswer = String(entry.userAnswer || '').trim();
      if (!prompt && !correctAnswer) return null;

      const nC = correctAnswer.toLowerCase();
      const nP = prompt.toLowerCase();
      const exist = list.find((x) => {
        if (x.resolved || x.lang !== lang) return false;
        const xC = String(x.correctAnswer || '').toLowerCase();
        const xP = String(x.prompt || '').toLowerCase();
        const exact = xC === nC && xP === nP;
        const legacyFlipped = !x.term && !x.meaning && x.source === 'Mini-game Quiz' && xC === nP && xP === nC;
        return exact || legacyFlipped;
      });

      if (exist) {
        exist.count = (exist.count || 1) + 1;
        if (userAnswer) exist.userAnswer = userAnswer;
        if (entry.note) exist.note = String(entry.note).trim();
        if (term && meaning) {
          exist.term = term;
          exist.meaning = meaning;
          exist.prompt = prompt;
          exist.correctAnswer = correctAnswer;
        }
        if (pinyin) exist.pinyin = pinyin;
        writeJSON(ERROR_KEY, list);
        window.dispatchEvent(new CustomEvent('app:mistake-updated'));
        return exist;
      }

      const item = {
        id: 'err_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        lang,
        prompt,
        term,
        meaning,
        pinyin,
        userAnswer,
        correctAnswer,
        source: entry.source || (PAGE_LANG === 'zh' ? 'ZH Practice' : 'EN Practice'),
        note: String(entry.note || '').trim(),
        count: 1,
        resolved: false,
        createdAt: new Date().toISOString()
      };
      list.unshift(item);
      writeJSON(ERROR_KEY, list.slice(0, 500));
      window.dispatchEvent(new CustomEvent('app:mistake-updated'));
      return item;
    },
    resolve: (id, resolved) => {
      const list = Notebook.list();
      const it = list.find((x) => x.id === id);
      if (it) {
        it.resolved = !!resolved;
        writeJSON(ERROR_KEY, list);
        if (resolved) Activity.log(it.lang, 1);
        window.dispatchEvent(new CustomEvent('app:mistake-updated'));
      }
    },
    remove: (id) => {
      writeJSON(ERROR_KEY, Notebook.list().filter((x) => x.id !== id));
      window.dispatchEvent(new CustomEvent('app:mistake-updated'));
    },
    exportJSON: () => {
      const blob = new Blob([JSON.stringify(Notebook.list(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `so-tay-loi-sai-${localDateKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
  };
  window.AppErrorNotebook = Notebook;
  window.addEventListener('app:mistake', (e) => { if (e.detail) Notebook.add(e.detail); });
  window.addEventListener('app:activity', (e) => {
    if (e.detail) Activity.log(e.detail.lang || PAGE_LANG, e.detail.amount || 1);
  });

  /* ---------- Safe Card Collector ---------- */
  const extractCardsFromObj = (val, fallbackLang, out, seen) => {
    if (!val) return;
    const arr = Array.isArray(val)
      ? val
      : (val.cards || val.customCards || val.vocab || val.words || val.items || null);
    if (!Array.isArray(arr)) return;
    for (const raw of arr) {
      if (!raw || typeof raw !== 'object') continue;
      const term = String(raw.term ?? raw.word ?? raw.front ?? raw.en ?? raw.hanzi ?? raw.zh ?? raw.char ?? '').trim();
      const meaning = String(raw.meaning ?? raw.back ?? raw.vi ?? raw.vn ?? raw.def ?? raw.definition ?? raw.translation ?? raw.nghia ?? '').trim();
      if (!term || !meaning || term.length > 60 || meaning.length > 140) continue;
      const lang = /[\u4e00-\u9fff]/.test(term) ? 'zh' : fallbackLang;
      const k = `${lang}|${term.toLowerCase()}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({
        id: 'card_' + k.replace(/[^a-z0-9\u4e00-\u9fff]/gi, '').slice(0, 24),
        lang,
        term,
        pinyin: String(raw.pinyin || '').trim(),
        meaning,
        example: String(raw.example || raw.sentence || '').trim()
      });
      if (out.length >= 300) return;
    }
  };

  const collectDeck = (source) => {
    const out = [];
    const seen = new Set();

    if (source === 'errors') {
      Notebook.list().filter((x) => !x.resolved && (x.correctAnswer || x.term)).forEach((e) => {
        let term = String(e.term || e.correctAnswer || '').trim();
        let meaning = String(e.meaning || e.prompt || '').trim();
        if (!e.term && !e.meaning && e.source === 'Mini-game Quiz' && meaning && term) {
          const tmp = term;
          term = meaning;
          meaning = tmp;
        }
        if (!term) return;
        const lang = e.lang === 'zh' || /[\u4e00-\u9fff]/.test(term) ? 'zh' : 'en';
        const k = `${lang}|${term.toLowerCase()}`;
        if (!seen.has(k)) {
          seen.add(k);
          out.push({
            id: e.id,
            lang,
            term,
            pinyin: String(e.pinyin || '').trim(),
            meaning: meaning && meaning !== term ? meaning : (e.note || 'Từ trong sổ tay lỗi sai'),
            example: '',
            fromError: true
          });
        }
      });
      return out;
    }

    if (source === 'saved') {
      const custom = readJSON(CUSTOM_DECK_KEY, []);
      extractCardsFromObj(custom, PAGE_LANG, out, seen);
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !/^(ielts_|zh_)/i.test(k)) continue;
        if (k === 'zh_dark_mode' || k === 'zh_tone_quiz_stats_v1') continue;
        const raw = localStorage.getItem(k) || '';
        if (raw.length > 500000) continue;
        const parsed = readJSON(k, null);
        extractCardsFromObj(parsed, k.toLowerCase().startsWith('zh_') ? 'zh' : 'en', out, seen);
        if (out.length >= 300) break;
      }
      return out;
    }

    return STARTER_CARDS.filter((c) => source === 'starter' || c.lang === source);
  };

  /* ---------- Mini SM-2 ---------- */
  const updateSRS = (cardId, passed) => {
    const db = readJSON(SRS_KEY, {});
    const cur = db[cardId] || { interval: 0, ease: 2.5, reps: 0 };
    if (passed) {
      cur.reps += 1;
      cur.interval = cur.reps === 1 ? 1 : cur.reps === 2 ? 3 : Math.round(cur.interval * cur.ease);
      cur.ease = Math.min(3.0, +(cur.ease + 0.08).toFixed(2));
    } else {
      cur.reps = 0;
      cur.interval = 0;
      cur.ease = Math.max(1.3, +(cur.ease - 0.2).toFixed(2));
    }
    cur.due = Date.now() + cur.interval * 86400000;
    db[cardId] = cur;
    writeJSON(SRS_KEY, db);
  };

  const speak = (text, lang) => {
    try {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
      u.rate = 0.92;
      speechSynthesis.speak(u);
    } catch {}
  };

  /* ---------- Heatmap Renderer ---------- */
  const computeStats = (act) => {
    const today = new Date();
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const val = (act[localDateKey(d)] || {}).total || 0;
      if (val > 0) streak += 1;
      else if (i > 0) break;
    }
    let best = 0, run = 0;
    for (let i = 89; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const val = (act[localDateKey(d)] || {}).total || 0;
      if (val > 0) { run += 1; if (run > best) best = run; } else run = 0;
    }
    let activeDays = 0;
    const days = [];
    for (let i = 89; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = localDateKey(d);
      const entry = act[key] || { en: 0, zh: 0, total: 0 };
      if (entry.total > 0) activeDays += 1;
      const lvl = entry.total === 0 ? 0 : entry.total <= 2 ? 1 : entry.total <= 5 ? 2 : entry.total <= 10 ? 3 : 4;
      days.push({ key, ...entry, lvl });
    }
    const todayTotal = (act[localDateKey(today)] || {}).total || 0;
    return { days, streak, best: Math.max(best, streak), activeDays, todayTotal };
  };

  const renderHeatmapInto = (container) => {
    if (!container) return;
    const stats = computeStats(Activity.getAll());
    container.innerHTML = `
      <div class="sh-kpis">
        <div class="sh-kpi"><div class="sh-kpi-v">${stats.streak}</div><div class="sh-kpi-l">Chuỗi ngày</div></div>
        <div class="sh-kpi"><div class="sh-kpi-v">${stats.best}</div><div class="sh-kpi-l">Kỷ lục 90 ngày</div></div>
        <div class="sh-kpi"><div class="sh-kpi-v">${stats.activeDays}/90</div><div class="sh-kpi-l">Ngày đã học</div></div>
        <div class="sh-kpi"><div class="sh-kpi-v">${stats.todayTotal}</div><div class="sh-kpi-l">Hoạt động hôm nay</div></div>
      </div>
      <div class="sh-hm-grid" aria-label="Bản đồ nhiệt 90 ngày">
        ${stats.days.map((d) => `
          <div class="sh-hm-cell lvl-${d.lvl}" title="${d.key}: ${d.total} (EN: ${d.en || 0}, ZH: ${d.zh || 0})"></div>
        `).join('')}
      </div>
      <div class="sh-row" style="justify-content:space-between;font-size:11px;color:var(--sh-muted)">
        <span>90 ngày trước</span>
        <span style="display:inline-flex;align-items:center;gap:3px">Ít
          <i class="sh-hm-cell lvl-0"></i><i class="sh-hm-cell lvl-1"></i><i class="sh-hm-cell lvl-2"></i><i class="sh-hm-cell lvl-3"></i><i class="sh-hm-cell lvl-4"></i>
        Nhiều</span>
        <span>Hôm nay</span>
      </div>
    `;
  };

  /* ---------- CSS ---------- */
  const injectStyles = () => {
    if (document.getElementById('sh-styles')) return;
    const s = document.createElement('style');
    s.id = 'sh-styles';
    s.textContent = `
      .sh-root{--sh-bg:#fff;--sh-bg2:#f3f4f6;--sh-fg:#111827;--sh-muted:#6b7280;--sh-bd:#e5e7eb;--sh-acc:#6366f1;font-family:system-ui,-apple-system,sans-serif;color:var(--sh-fg)}
      .sh-root.sh-dark{--sh-bg:#0f172a;--sh-bg2:#1e293b;--sh-fg:#f1f5f9;--sh-muted:#94a3b8;--sh-bd:#334155;--sh-acc:#818cf8}
      .sh-root.sh-auth-hidden,.sh-root.sh-auth-hidden .sh-fab,.sh-root.sh-auth-hidden .sh-modal-bg{display:none !important}
      .sh-fab{position:fixed;left:16px;bottom:16px;z-index:35;display:flex;align-items:center;gap:7px;padding:9px 14px;border-radius:999px;border:1px solid var(--sh-bd);background:var(--sh-bg);color:var(--sh-fg);box-shadow:0 8px 24px rgba(0,0,0,.22);cursor:grab;font-size:13px;font-weight:700;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
      .sh-fab.is-dragging{cursor:grabbing;z-index:36;transform:scale(1.04);opacity:.92;box-shadow:0 12px 28px rgba(0,0,0,.32)}
      .sh-fab-grip{opacity:.5;font-size:12px;line-height:1;letter-spacing:-1px;flex-shrink:0}
      .sh-fab .sh-badge{padding:1px 6px;border-radius:999px;background:#ef4444;color:#fff;font-size:11px;display:none;flex-shrink:0}
      .sh-modal-bg{position:fixed;inset:0;z-index:9991;background:rgba(0,0,0,.62);backdrop-filter:blur(2px);display:none;align-items:center;justify-content:center;padding:12px}
      .sh-modal-bg.open{display:flex}
      .sh-modal{width:min(740px,100%);max-height:90vh;display:flex;flex-direction:column;border-radius:16px;border:1px solid var(--sh-bd);background:var(--sh-bg);color:var(--sh-fg);box-shadow:0 24px 60px rgba(0,0,0,.45);overflow:hidden}
      .sh-head{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--sh-bd);flex-wrap:wrap}
      .sh-tabs{display:flex;gap:6px;flex:1;flex-wrap:wrap}
      .sh-tab{padding:6px 12px;border-radius:8px;border:1px solid var(--sh-bd);background:var(--sh-bg2);color:var(--sh-fg);font-size:12px;font-weight:700;cursor:pointer}
      .sh-tab.active{background:var(--sh-acc);border-color:var(--sh-acc);color:#fff}
      .sh-body{padding:16px;overflow-y:auto;font-size:13px}
      .sh-tab-panel{display:none;flex-direction:column;gap:12px}
      .sh-tab-panel.active{display:flex}
      .sh-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .sh-btn{padding:7px 12px;border-radius:8px;border:1px solid var(--sh-bd);background:var(--sh-bg2);color:var(--sh-fg);font-size:12px;font-weight:600;cursor:pointer;transition:border-color .15s,opacity .15s}
      .sh-btn:hover{border-color:var(--sh-acc)}
      .sh-btn.primary{background:var(--sh-acc);border-color:var(--sh-acc);color:#fff}
      .sh-btn.ok{background:#10b981;border-color:#10b981;color:#fff}
      .sh-btn.danger{color:#ef4444;border-color:rgba(239,68,68,.35)}
      .sh-input,.sh-select{padding:7px 9px;border-radius:8px;border:1px solid var(--sh-bd);background:var(--sh-bg2);color:var(--sh-fg);font-size:12px;outline:none}
      .sh-input:focus,.sh-select:focus{border-color:var(--sh-acc)}
      .sh-card{padding:12px;border-radius:12px;border:1px solid var(--sh-bd);background:var(--sh-bg2);display:flex;flex-direction:column;gap:8px}
      .sh-card summary{cursor:pointer;font-weight:700;list-style:none;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
      .sh-card summary::-webkit-details-marker{display:none}
      .sh-card summary::before{content:'▸';color:var(--sh-muted);transition:transform .15s}
      .sh-card[open] summary::before{transform:rotate(90deg)}
      .sh-card code{padding:1px 5px;border-radius:4px;background:var(--sh-bg);font-size:11px}
      .sh-err-list{display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto}
      .sh-err-item{padding:10px;border-radius:10px;border:1px solid var(--sh-bd);background:var(--sh-bg2);display:flex;flex-direction:column;gap:4px}
      .sh-err-item.resolved{opacity:.65}
      .sh-pill{font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;text-transform:uppercase;background:rgba(99,102,241,.16);color:#818cf8}
      .sh-pill.zh{background:rgba(245,158,11,.18);color:#f59e0b}
      .sh-qbox{padding:20px 18px;border-radius:14px;border:1px solid var(--sh-bd);background:var(--sh-bg2);display:flex;flex-direction:column;gap:14px;text-align:center}
      .sh-qmeta{font-size:11px;color:var(--sh-muted);letter-spacing:.02em}
      .sh-qprompt{font-size:22px;font-weight:800;line-height:1.4;word-break:break-word}
      .sh-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%}
      @media(max-width:520px){.sh-opts{grid-template-columns:1fr}}
      .sh-opt{min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid var(--sh-bd);background:var(--sh-bg);color:var(--sh-fg);font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.35;word-break:break-word;transition:border-color .15s,background .15s}
      .sh-opt:hover:not(:disabled){border-color:var(--sh-acc);background:rgba(99,102,241,.1)}
      .sh-opt:disabled{cursor:default}
      .sh-opt.right{background:rgba(16,185,129,.16);border-color:#10b981;color:#059669}
      .sh-dark .sh-opt.right{color:#34d399}
      .sh-opt.wrong{background:rgba(239,68,68,.16);border-color:#ef4444;color:#dc2626}
      .sh-dark .sh-opt.wrong{color:#f87171}
      .sh-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:4px}
      .sh-kpi{padding:10px;border-radius:10px;border:1px solid var(--sh-bd);background:var(--sh-bg);text-align:center}
      .sh-kpi-v{font-size:20px;font-weight:800}
      .sh-kpi-l{font-size:11px;color:var(--sh-muted)}
      .sh-hm-grid{display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin:4px 0}
      @media(max-width:520px){.sh-hm-grid{grid-template-columns:repeat(10,1fr)}}
      .sh-hm-cell{display:inline-block;width:100%;aspect-ratio:1/1;min-width:11px;min-height:11px;border-radius:3px;background:#e5e7eb}
      .sh-dark .sh-hm-cell{background:#0f172a}
      .sh-hm-cell.lvl-1{background:#a5b4fc}.sh-dark .sh-hm-cell.lvl-1{background:#312e81}
      .sh-hm-cell.lvl-2{background:#818cf8}.sh-dark .sh-hm-cell.lvl-2{background:#4338ca}
      .sh-hm-cell.lvl-3{background:#6366f1}.sh-dark .sh-hm-cell.lvl-3{background:#6366f1}
      .sh-hm-cell.lvl-4{background:#4338ca}.sh-dark .sh-hm-cell.lvl-4{background:#a5b4fc}
      i.sh-hm-cell{width:11px;height:11px;aspect-ratio:auto}
      @media(max-width:767.98px){
        .sh-fab{left:12px;bottom:calc(var(--ip-mobile-nav-h,calc(72px + env(safe-area-inset-bottom,0px))) + 12px);padding:7px 10px;font-size:12px;gap:5px;max-width:calc(50vw - 16px);white-space:nowrap;overflow:hidden}
        .sh-fab.is-pos-custom{max-width:calc(100vw - 16px)}
        .sh-fab > span:nth-child(2){overflow:hidden;text-overflow:ellipsis}
        .sh-modal-bg{padding:12px 12px max(12px,env(safe-area-inset-bottom,0px))}
      }
    `;
    document.head.appendChild(s);
  };

  /* ---------- Build UI ---------- */
  const buildUI = () => {
    injectStyles();
    const root = document.createElement('div');
    root.className = 'sh-root sh-auth-hidden' + (isDark() ? ' sh-dark' : '');
    root.id = 'sh-root';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = `
      <button type="button" class="sh-fab" id="sh-fab" title="Chạm để mở Study Hub · Kéo để di chuyển vị trí">
        <span class="sh-fab-grip" aria-hidden="true">⠿</span>
        <span>📊 Study Hub</span>
        <span class="sh-badge" id="sh-fab-badge">0</span>
      </button>

      <div class="sh-modal-bg" id="sh-bg">
        <div class="sh-modal" role="dialog" aria-label="Study Hub">
          <div class="sh-head">
            <div class="sh-tabs">
              <button type="button" class="sh-tab active" data-sh-tab="errors">Sổ tay lỗi sai</button>
              <button type="button" class="sh-tab" data-sh-tab="game">Mini-game / Cloze</button>
              <button type="button" class="sh-tab" data-sh-tab="heatmap">Heatmap 90 ngày</button>
            </div>
            <button type="button" class="sh-btn" id="sh-fab-reset" title="Đưa nút Study Hub về góc mặc định" style="display:none">↺ Vị trí nút</button>
            <button type="button" class="sh-btn" id="sh-pwa-install" style="display:none">📲 Cài App</button>
            <button type="button" class="sh-btn" id="sh-close">Đóng</button>
          </div>

          <div class="sh-body">
            <!-- TAB: ERROR NOTEBOOK -->
            <section id="sh-tab-errors" class="sh-tab-panel active">
              <div id="sh-tone-hint" style="display:none" class="sh-card"></div>
              <div class="sh-card">
                <div class="sh-row">
                  <select id="sh-err-lang" class="sh-select">
                    <option value="en">EN</option>
                    <option value="zh">ZH</option>
                  </select>
                  <input id="sh-err-prompt" class="sh-input" placeholder="Nghĩa / Ngữ cảnh / Câu hỏi..." style="flex:1;min-width:140px">
                  <input id="sh-err-wrong" class="sh-input" placeholder="Hay nhầm thành..." style="flex:1;min-width:120px">
                  <input id="sh-err-right" class="sh-input" placeholder="Đáp án đúng *" style="flex:1;min-width:120px">
                </div>
                <div class="sh-row">
                  <input id="sh-err-note" class="sh-input" placeholder="Ghi chú sửa lỗi (tùy chọn)" style="flex:1">
                  <button type="button" class="sh-btn primary" id="sh-err-add">+ Lưu lỗi sai</button>
                </div>
              </div>
              <div class="sh-row" style="justify-content:space-between">
                <div class="sh-row">
                  <select id="sh-err-filter" class="sh-select">
                    <option value="open">Chưa thuộc</option>
                    <option value="all">Tất cả</option>
                    <option value="en">Chỉ EN</option>
                    <option value="zh">Chỉ ZH</option>
                    <option value="resolved">Đã thuộc</option>
                  </select>
                  <input id="sh-err-search" class="sh-input" placeholder="Tìm trong sổ tay...">
                </div>
                <div class="sh-row">
                  <button type="button" class="sh-btn primary" id="sh-err-practice">Luyện lỗi sai</button>
                  <button type="button" class="sh-btn" id="sh-err-export">Xuất JSON</button>
                  <label class="sh-btn" style="cursor:pointer">Nhập JSON<input type="file" id="sh-err-import" accept=".json,application/json" style="display:none"></label>
                </div>
              </div>
              <div class="sh-err-list" id="sh-err-list"></div>
            </section>

            <!-- TAB: MINI-GAME / CLOZE -->
            <section id="sh-tab-game" class="sh-tab-panel">
              <div class="sh-row" style="justify-content:space-between">
                <div class="sh-row">
                  <select id="sh-game-src" class="sh-select">
                    <option value="saved">Thẻ đã lưu trên máy</option>
                    <option value="errors">Từ Sổ tay lỗi sai</option>
                    <option value="en">Bộ mẫu EN</option>
                    <option value="zh">Bộ mẫu ZH</option>
                    <option value="starter">Bộ mẫu EN + ZH</option>
                  </select>
                  <select id="sh-game-mode" class="sh-select">
                    <option value="quiz">Quiz 4 đáp án</option>
                    <option value="cloze">Cloze (Điền từ)</option>
                  </select>
                  <button type="button" class="sh-btn primary" id="sh-game-start">Bắt đầu lượt</button>
                </div>
                <div style="font-size:12px;font-weight:700">Chuỗi: <span id="sh-g-streak">0</span> | Kỷ lục: <span id="sh-g-best">0</span></div>
              </div>

              <div class="sh-qbox" id="sh-game-stage">
                <div style="color:var(--sh-muted)">Chọn nguồn thẻ và bấm <b>Bắt đầu lượt</b>. Câu trả lời sai sẽ tự động ghi vào <b>Sổ tay lỗi sai</b>.</div>
              </div>

              <details class="sh-card">
                <summary>+ Nạp nhanh danh sách từ riêng (mỗi dòng: <code>từ | nghĩa | câu ví dụ</code>)</summary>
                <textarea id="sh-deck-paste" rows="3" class="sh-input" placeholder="resilient | kiên cường | She stayed resilient."></textarea>
                <div class="sh-row">
                  <button type="button" class="sh-btn primary" id="sh-deck-save">Thêm vào kho</button>
                  <button type="button" class="sh-btn danger" id="sh-deck-clear">Xóa kho nhập nhanh</button>
                </div>
              </details>
            </section>

            <!-- TAB: HEATMAP -->
            <section id="sh-tab-heatmap" class="sh-tab-panel">
              <div class="sh-card" id="sh-hm-mount"></div>
              <div class="sh-row" style="justify-content:space-between">
                <button type="button" class="sh-btn primary" id="sh-hm-checkin">+1 buổi tự học (${PAGE_LANG.toUpperCase()})</button>
                <span style="font-size:11px;color:var(--sh-muted)" id="sh-sw-status">PWA: đang kiểm tra...</span>
              </div>
            </section>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const fab = document.getElementById('sh-fab');
    const resetBtn = document.getElementById('sh-fab-reset');
    const bg = document.getElementById('sh-bg');
    const fabDrag = bindDraggable(fab, FAB_POS_KEY, {
      onResetToggle: (show) => { resetBtn.style.display = show ? 'inline-block' : 'none'; }
    });
    resetBtn.addEventListener('click', () => fabDrag.reset());

    let observedNav = null;
    const navResizeObserver = ('ResizeObserver' in window)
      ? new ResizeObserver(() => syncMobileNavOffset())
      : null;

    const syncMobileNavOffset = () => {
      const nav = document.querySelector('nav[aria-label="Điều hướng di động"]');
      if (nav && navResizeObserver && nav !== observedNav) {
        if (observedNav) navResizeObserver.unobserve(observedNav);
        navResizeObserver.observe(nav);
        observedNav = nav;
      }
      let h = 0;
      if (nav) {
        const cs = window.getComputedStyle(nav);
        if (cs.display !== 'none' && cs.visibility !== 'hidden') {
          h = Math.ceil(nav.getBoundingClientRect().height);
        }
      }
      if (h > 0) document.documentElement.style.setProperty('--ip-mobile-nav-h', `${h}px`);
      else document.documentElement.style.removeProperty('--ip-mobile-nav-h');
      if (fabDrag.hasSaved()) fabDrag.applySaved();
    };

    if ('ResizeObserver' in window) {
      let lastFabW = 0;
      let lastFabH = 0;
      new ResizeObserver(() => {
        const r = fab.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (Math.abs(r.width - lastFabW) < 1 && Math.abs(r.height - lastFabH) < 1) return;
        lastFabW = r.width;
        lastFabH = r.height;
        if (fabDrag.hasSaved()) fabDrag.applySaved();
      }).observe(fab);
    }

    const syncTheme = () => root.classList.toggle('sh-dark', isDark());
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const errLangSel = document.getElementById('sh-err-lang');
    errLangSel.value = PAGE_LANG;

    const srcSel = document.getElementById('sh-game-src');
    const modeSel = document.getElementById('sh-game-mode');
    const stage = document.getElementById('sh-game-stage');

    let gPool = [];
    let gCur = null;
    let gLastId = null;
    let gTimer = null;
    let gActive = false;
    let gStreak = 0;
    let gBest = parseInt(localStorage.getItem(BEST_STREAK_KEY) || '0', 10) || 0;
    let authVisible = false;

    const clearGameTimer = () => {
      if (gTimer) { clearTimeout(gTimer); gTimer = null; }
    };

    const updateBadge = () => {
      const openCount = Notebook.list().filter((x) => !x.resolved).length;
      const b = document.getElementById('sh-fab-badge');
      b.textContent = String(openCount);
      b.style.display = openCount > 0 ? 'inline-block' : 'none';
    };

    const switchTab = (name) => {
      clearGameTimer();
      root.querySelectorAll('[data-sh-tab]').forEach((t) => t.classList.toggle('active', t.dataset.shTab === name));
      ['errors', 'game', 'heatmap'].forEach((n) => {
        document.getElementById(`sh-tab-${n}`).classList.toggle('active', n === name);
      });
      if (name === 'errors') renderErrors();
      if (name === 'heatmap') refreshHeatmaps();
    };

    /* ----- Sync Auth Gate ----- */
    const syncAuthVisibility = () => {
      const next = isWorkspaceActive();
      if (next !== authVisible) {
        authVisible = next;
        root.classList.toggle('sh-auth-hidden', !next);
        root.setAttribute('aria-hidden', next ? 'false' : 'true');
        if (!next) {
          clearGameTimer();
          bg.classList.remove('open');
        } else {
          syncMobileNavOffset();
          updateBadge();
          refreshHeatmaps();
        }
      }
      return authVisible;
    };

    let authSyncTimer = null;
    const scheduleAuthSync = () => {
      if (authSyncTimer) return;
      authSyncTimer = setTimeout(() => {
        authSyncTimer = null;
        syncAuthVisibility();
      }, 90);
    };

    const authObserver = new MutationObserver((mutations) => {
      const onlyInternal = mutations.every((m) => {
        const t = m.target && m.target.nodeType === 1 ? m.target : m.target?.parentElement;
        return !!(t && t.closest('#sh-root, #cdm-root'));
      });
      if (onlyInternal) return;
      scheduleAuthSync();
    });
    authObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
    });

    window.addEventListener('resize', () => {
      scheduleAuthSync();
      if (authVisible) syncMobileNavOffset();
    }, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => {
      syncAuthVisibility();
      if (authVisible) syncMobileNavOffset();
    }, 150), { passive: true });
    window.addEventListener('load', () => { syncAuthVisibility(); if (authVisible) syncMobileNavOffset(); }, { once: true });
    window.addEventListener('pageshow', scheduleAuthSync);
    window.addEventListener('popstate', scheduleAuthSync);
    window.addEventListener('hashchange', scheduleAuthSync);
    window.addEventListener('focus', scheduleAuthSync);
    window.addEventListener('app:auth-changed', syncAuthVisibility);
    setTimeout(syncAuthVisibility, 300);
    setTimeout(syncAuthVisibility, 1000);

    window.addEventListener('storage', (e) => {
      if (e.key === 'app_dark_mode' || e.key === 'zh_dark_mode') syncTheme();
      if (e.key === ERROR_KEY) { renderErrors(); updateBadge(); }
      if (e.key === ACT_KEY) refreshHeatmaps();
      if (e.key === FAB_POS_KEY && authVisible) fabDrag.applySaved();
    });

    window.AppStudyHub = {
      open: (tab = 'errors') => {
        if (!syncAuthVisibility()) return;
        bg.classList.add('open');
        switchTab(tab);
      },
      syncAuth: syncAuthVisibility
    };

    fab.addEventListener('click', () => {
      if (!syncAuthVisibility()) return;
      bg.classList.add('open');
      renderErrors();
      refreshHeatmaps();
    });
    document.getElementById('sh-close').addEventListener('click', () => { clearGameTimer(); bg.classList.remove('open'); });
    bg.addEventListener('click', (e) => { if (e.target === bg) { clearGameTimer(); bg.classList.remove('open'); } });
    root.querySelectorAll('[data-sh-tab]').forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.shTab)));

    /* ----- Tone Quiz Hint ----- */
    const renderToneHint = () => {
      const box = document.getElementById('sh-tone-hint');
      const raw = readJSON('zh_tone_quiz_stats_v1', null);
      if (!raw || typeof raw !== 'object') { box.style.display = 'none'; return; }
      const total = raw.total || raw.attempts || 0;
      const correct = raw.correct || raw.right || 0;
      if (!total) { box.style.display = 'none'; return; }
      box.style.display = 'flex';
      box.innerHTML = `<div style="font-size:12px">🔔 <b>Thống kê Tone Quiz ZH:</b> đúng ${correct}/${total} lượt (${Math.round((correct / total) * 100)}%).</div>`;
    };

    /* ----- Error Notebook ----- */
    const renderErrors = () => {
      renderToneHint();
      const filter = document.getElementById('sh-err-filter').value;
      const q = document.getElementById('sh-err-search').value.trim().toLowerCase();
      let items = Notebook.list();
      if (filter === 'open') items = items.filter((x) => !x.resolved);
      else if (filter === 'resolved') items = items.filter((x) => x.resolved);
      else if (filter === 'en' || filter === 'zh') items = items.filter((x) => x.lang === filter);
      if (q) {
        items = items.filter((x) =>
          `${x.prompt} ${x.userAnswer} ${x.correctAnswer} ${x.note} ${x.source}`.toLowerCase().includes(q)
        );
      }
      const box = document.getElementById('sh-err-list');
      if (!items.length) {
        box.innerHTML = `<div style="color:var(--sh-muted);text-align:center;padding:16px">Chưa có mục lỗi nào khớp bộ lọc.</div>`;
        return;
      }
      box.innerHTML = items.map((x) => `
        <div class="sh-err-item ${x.resolved ? 'resolved' : ''}">
          <div class="sh-row" style="justify-content:space-between">
            <div class="sh-row">
              <span class="sh-pill ${x.lang === 'zh' ? 'zh' : ''}">${esc(x.lang)}</span>
              <b>${esc(x.term || x.correctAnswer || x.prompt)}</b>
              ${x.count > 1 ? `<span style="font-size:11px;color:#ef4444">×${x.count} lần</span>` : ''}
            </div>
            <span style="font-size:11px;color:var(--sh-muted)">${esc(x.source || '')}</span>
          </div>
          ${(x.meaning || (x.prompt && x.prompt !== (x.term || x.correctAnswer))) ? `<div>Nghĩa / Ngữ cảnh: ${esc(x.meaning || x.prompt)}</div>` : ''}
          ${x.userAnswer ? `<div style="font-size:12px;color:#ef4444">Hay nhầm: ${esc(x.userAnswer)}</div>` : ''}
          ${x.note ? `<div style="font-size:12px;color:var(--sh-muted)">Ghi chú: ${esc(x.note)}</div>` : ''}
          <div class="sh-row" style="justify-content:flex-end;margin-top:4px">
            <button type="button" class="sh-btn ${x.resolved ? '' : 'ok'}" data-sh-res="${esc(x.id)}" data-sh-next="${x.resolved ? '0' : '1'}">${x.resolved ? 'Mở lại' : 'Đã thuộc'}</button>
            <button type="button" class="sh-btn danger" data-sh-del="${esc(x.id)}">Xóa</button>
          </div>
        </div>
      `).join('');
      box.querySelectorAll('[data-sh-res]').forEach((b) => {
        b.addEventListener('click', () => { Notebook.resolve(b.dataset.shRes, b.dataset.shNext === '1'); renderErrors(); updateBadge(); });
      });
      box.querySelectorAll('[data-sh-del]').forEach((b) => {
        b.addEventListener('click', () => { Notebook.remove(b.dataset.shDel); renderErrors(); updateBadge(); });
      });
    };

    document.getElementById('sh-err-add').addEventListener('click', () => {
      const right = document.getElementById('sh-err-right').value.trim();
      const prompt = document.getElementById('sh-err-prompt').value.trim();
      if (!right && !prompt) return;
      Notebook.add({
        lang: errLangSel.value,
        prompt,
        userAnswer: document.getElementById('sh-err-wrong').value.trim(),
        correctAnswer: right || prompt,
        note: document.getElementById('sh-err-note').value.trim(),
        source: 'Ghi thủ công'
      });
      ['sh-err-prompt', 'sh-err-wrong', 'sh-err-right', 'sh-err-note'].forEach((id) => { document.getElementById(id).value = ''; });
      renderErrors();
      updateBadge();
    });
    document.getElementById('sh-err-filter').addEventListener('change', renderErrors);
    document.getElementById('sh-err-search').addEventListener('input', renderErrors);
    document.getElementById('sh-err-export').addEventListener('click', () => Notebook.exportJSON());
    document.getElementById('sh-err-import').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const arr = JSON.parse(String(fr.result || '[]'));
          if (Array.isArray(arr)) { arr.forEach((x) => Notebook.add(x)); renderErrors(); updateBadge(); }
        } catch { alert('File JSON không hợp lệ.'); }
      };
      fr.readAsText(file);
      e.target.value = '';
    });
    document.getElementById('sh-err-practice').addEventListener('click', () => {
      srcSel.value = 'errors';
      switchTab('game');
      startGame();
    });

    /* ----- Mini-game / Cloze Logic ----- */
    const updateStreakUI = () => {
      document.getElementById('sh-g-streak').textContent = String(gStreak);
      document.getElementById('sh-g-best').textContent = String(gBest);
    };
    updateStreakUI();

    const maskCloze = (card) => {
      if (card.example && card.example.toLowerCase().includes(card.term.toLowerCase())) {
        const re = new RegExp(card.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        return card.example.replace(re, '_____');
      }
      if (card.lang === 'zh') return `Nghĩa: ${card.meaning} (${card.pinyin || card.term.length + ' chữ Hán'})`;
      return `${card.term[0]}${' _'.repeat(Math.max(2, card.term.length - 1))}  —  ${card.meaning}`;
    };

    const renderActionRow = (actionsEl, canResolve) => {
      actionsEl.innerHTML = `
        ${canResolve ? '<button type="button" class="sh-btn ok" id="sh-g-resolve">✓ Đánh dấu đã thuộc</button>' : ''}
        <button type="button" class="sh-btn primary" id="sh-g-next">Câu tiếp →</button>
      `;
      document.getElementById('sh-g-next').addEventListener('click', () => {
        clearGameTimer();
        nextQuestion();
      });
      const resBtn = document.getElementById('sh-g-resolve');
      if (resBtn) {
        resBtn.addEventListener('click', () => {
          clearGameTimer();
          Notebook.resolve(gCur.id, true);
          gPool = gPool.filter((c) => c.id !== gCur.id);
          updateBadge();
          if (!gPool.length) {
            stage.innerHTML = `
              <div style="color:#10b981;font-weight:700">🎉 Bạn đã ôn xong toàn bộ mục trong Sổ tay lỗi sai!</div>
              <div class="sh-row" style="justify-content:center">
                <button type="button" class="sh-btn primary" data-sh-pick="${PAGE_LANG}">Chơi bộ mẫu ${PAGE_LANG.toUpperCase()}</button>
              </div>
            `;
            stage.querySelector('[data-sh-pick]')?.addEventListener('click', (e) => {
              srcSel.value = e.currentTarget.dataset.shPick;
              startGame();
            });
            return;
          }
          nextQuestion();
        });
      }
    };

    const nextQuestion = () => {
      clearGameTimer();
      if (!gPool.length) return;
      const mode = modeSel.value;
      const candidates = gPool.length > 1 ? gPool.filter((c) => c.id !== gLastId) : gPool;
      gCur = candidates[Math.floor(Math.random() * candidates.length)];
      gLastId = gCur.id;
      const sourceTag = gCur.fromError ? ' · Từ Sổ tay lỗi sai' : '';

      if (mode === 'cloze') {
        stage.innerHTML = `
          <div class="sh-qmeta">${esc(gCur.lang.toUpperCase())} · Cloze${sourceTag}</div>
          <div class="sh-qprompt">${esc(maskCloze(gCur))}</div>
          ${gCur.example ? `<div style="font-size:12px;color:var(--sh-muted)">Gợi ý nghĩa: ${esc(gCur.meaning)}</div>` : ''}
          <div class="sh-row" style="justify-content:center">
            <input id="sh-cl-in" class="sh-input" placeholder="Gõ đáp án..." style="min-width:200px">
            <button type="button" class="sh-btn primary" id="sh-cl-chk">Kiểm tra</button>
            <button type="button" class="sh-btn" id="sh-cl-spk">🔊</button>
          </div>
          <div id="sh-g-fb" style="font-size:13px;font-weight:700"></div>
          <div class="sh-row" id="sh-g-actions" style="justify-content:center;display:none"></div>
        `;
        const inp = document.getElementById('sh-cl-in');
        const fb = document.getElementById('sh-g-fb');
        const actions = document.getElementById('sh-g-actions');
        let done = false;
        const check = () => {
          if (done) { clearGameTimer(); nextQuestion(); return; }
          const ans = inp.value.trim().toLowerCase();
          const target = gCur.term.trim().toLowerCase();
          if (!ans) return;
          done = true;
          const ok = ans === target;
          if (ok) {
            gStreak += 1;
            if (gStreak > gBest) { gBest = gStreak; localStorage.setItem(BEST_STREAK_KEY, String(gBest)); }
            fb.style.color = '#10b981';
            fb.textContent = `✅ Chính xác! ${gCur.term}${gCur.pinyin ? ` (${gCur.pinyin})` : ''}`;
          } else {
            gStreak = 0;
            fb.style.color = '#ef4444';
            fb.textContent = `❌ Chưa đúng. Đáp án: ${gCur.term} (đã lưu vào Sổ tay lỗi sai)`;
            Notebook.add({
              lang: gCur.lang,
              term: gCur.term,
              meaning: gCur.meaning,
              pinyin: gCur.pinyin || '',
              prompt: gCur.meaning,
              userAnswer: inp.value.trim(),
              correctAnswer: gCur.term,
              source: 'Mini-game Cloze'
            });
            updateBadge();
          }
          updateSRS(gCur.id, ok);
          Activity.log(gCur.lang, 1);
          updateStreakUI();
          document.getElementById('sh-cl-chk').style.display = 'none';
          actions.style.display = 'flex';
          renderActionRow(actions, ok && gCur.fromError);
          if (ok && !gCur.fromError) gTimer = setTimeout(nextQuestion, 900);
        };
        document.getElementById('sh-cl-chk').addEventListener('click', check);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
        document.getElementById('sh-cl-spk').addEventListener('click', () => speak(gCur.term, gCur.lang));
        inp.focus();
      } else {
        const curMeaning = gCur.meaning.toLowerCase();
        const sameLangPool = gPool.filter((c) => c.lang === gCur.lang && c.meaning.toLowerCase() !== curMeaning);
        const sameLangStarter = STARTER_CARDS.filter((c) => c.lang === gCur.lang && c.meaning.toLowerCase() !== curMeaning);
        const anyPool = gPool.filter((c) => c.meaning.toLowerCase() !== curMeaning);
        const candidateLists = [sameLangPool, sameLangStarter, anyPool, STARTER_CARDS];

        const opts = [gCur];
        for (const list of candidateLists) {
          const shuffled = list.slice().sort(() => Math.random() - 0.5);
          for (const pick of shuffled) {
            if (opts.length >= 4) break;
            if (!opts.some((o) => o.meaning.toLowerCase() === pick.meaning.toLowerCase())) {
              opts.push(pick);
            }
          }
          if (opts.length >= 4) break;
        }
        opts.sort(() => Math.random() - 0.5);

        stage.innerHTML = `
          <div class="sh-qmeta">${esc(gCur.lang.toUpperCase())} · Quiz nhanh${sourceTag}</div>
          <div class="sh-qprompt">${esc(gCur.term)} ${gCur.pinyin ? `<span style="font-size:15px;font-weight:600;color:var(--sh-muted)">(${esc(gCur.pinyin)})</span>` : ''}</div>
          <div class="sh-row" style="justify-content:center"><button type="button" class="sh-btn" id="sh-qz-spk">🔊 Nghe phát âm</button></div>
          <div class="sh-opts">
            ${opts.map((o, idx) => `<button type="button" class="sh-opt" data-sh-idx="${idx}">${esc(o.meaning)}</button>`).join('')}
          </div>
          <div id="sh-g-fb" style="font-size:13px;font-weight:700"></div>
          <div class="sh-row" id="sh-g-actions" style="justify-content:center;display:none"></div>
        `;
        document.getElementById('sh-qz-spk').addEventListener('click', () => speak(gCur.term, gCur.lang));
        let answered = false;
        const optBtns = Array.from(stage.querySelectorAll('.sh-opt'));
        const fb = document.getElementById('sh-g-fb');
        const actions = document.getElementById('sh-g-actions');

        optBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const chosen = opts[Number(btn.dataset.shIdx)];
            const ok = chosen && chosen.meaning.toLowerCase() === curMeaning;
            optBtns.forEach((b) => {
              b.disabled = true;
              const o = opts[Number(b.dataset.shIdx)];
              if (o && o.meaning.toLowerCase() === curMeaning) b.classList.add('right');
            });
            if (ok) {
              gStreak += 1;
              if (gStreak > gBest) { gBest = gStreak; localStorage.setItem(BEST_STREAK_KEY, String(gBest)); }
              fb.style.color = '#10b981';
              fb.textContent = '✅ Chính xác!';
            } else {
              gStreak = 0;
              btn.classList.add('wrong');
              fb.style.color = '#ef4444';
              fb.textContent = `❌ Sai rồi — đáp án: ${gCur.meaning} (đã ghi sổ lỗi sai)`;
              Notebook.add({
                lang: gCur.lang,
                term: gCur.term,
                meaning: gCur.meaning,
                pinyin: gCur.pinyin || '',
                prompt: gCur.meaning,
                userAnswer: chosen ? chosen.meaning : '',
                correctAnswer: gCur.term,
                source: 'Mini-game Quiz'
              });
              updateBadge();
            }
            updateSRS(gCur.id, ok);
            Activity.log(gCur.lang, 1);
            updateStreakUI();
            actions.style.display = 'flex';
            renderActionRow(actions, ok && gCur.fromError);
            if (ok && !gCur.fromError) gTimer = setTimeout(nextQuestion, 800);
          });
        });
      }
    };

    const startGame = () => {
      clearGameTimer();
      gActive = true;
      gLastId = null;
      const src = srcSel.value;
      gPool = collectDeck(src);

      if (!gPool.length) {
        if (src === 'errors') {
          stage.innerHTML = `
            <div style="color:#f59e0b;font-size:13px;font-weight:600">Sổ tay lỗi sai hiện chưa có mục nào cần ôn.</div>
            <div class="sh-row" style="justify-content:center">
              <button type="button" class="sh-btn primary" data-sh-pick="en">Chơi bộ mẫu EN</button>
              <button type="button" class="sh-btn" data-sh-pick="zh">Chơi bộ mẫu ZH</button>
            </div>
          `;
        } else if (src === 'saved') {
          stage.innerHTML = `
            <div style="color:#f59e0b;font-size:13px;font-weight:600">Chưa tìm thấy thẻ đã lưu trong bộ nhớ trình duyệt. Bạn có thể dán danh sách từ riêng bên dưới hoặc chọn bộ mẫu:</div>
            <div class="sh-row" style="justify-content:center">
              <button type="button" class="sh-btn primary" data-sh-pick="${PAGE_LANG}">Chơi bộ mẫu ${PAGE_LANG.toUpperCase()}</button>
              <button type="button" class="sh-btn" data-sh-pick="${PAGE_LANG === 'en' ? 'zh' : 'en'}">Chơi bộ mẫu ${PAGE_LANG === 'en' ? 'ZH' : 'EN'}</button>
            </div>
          `;
        } else {
          stage.innerHTML = `<div style="color:var(--sh-muted)">Không có thẻ nào trong nguồn này.</div>`;
        }
        stage.querySelectorAll('[data-sh-pick]').forEach((b) => {
          b.addEventListener('click', () => {
            srcSel.value = b.dataset.shPick;
            startGame();
          });
        });
        return;
      }
      nextQuestion();
    };

    document.getElementById('sh-game-start').addEventListener('click', startGame);
    srcSel.addEventListener('change', () => {
      clearGameTimer();
      if (gActive) startGame();
    });
    modeSel.addEventListener('change', () => {
      clearGameTimer();
      if (gActive && gPool.length) nextQuestion();
    });

    document.getElementById('sh-deck-save').addEventListener('click', () => {
      const lines = document.getElementById('sh-deck-paste').value.split('\n').map((l) => l.trim()).filter(Boolean);
      const cur = readJSON(CUSTOM_DECK_KEY, []);
      let added = 0;
      lines.forEach((line) => {
        const parts = line.split('|').map((x) => x.trim());
        if (parts.length >= 2 && parts[0] && parts[1]) {
          cur.push({ term: parts[0], meaning: parts[1], example: parts[2] || '' });
          added += 1;
        }
      });
      if (!added) {
        alert('Chưa có dòng hợp lệ. Định dạng đúng: từ | nghĩa | câu ví dụ');
        return;
      }
      writeJSON(CUSTOM_DECK_KEY, cur.slice(0, 400));
      document.getElementById('sh-deck-paste').value = '';
      srcSel.value = 'saved';
      alert(`Đã lưu thêm ${added} thẻ vào kho ôn tập nhanh.`);
      if (gActive) startGame();
    });
    document.getElementById('sh-deck-clear').addEventListener('click', () => {
      if (confirm('Xóa toàn bộ thẻ trong kho nhập nhanh?')) localStorage.removeItem(CUSTOM_DECK_KEY);
    });

    /* ----- Heatmap refresh + optional inline mount ----- */
    const refreshHeatmaps = () => {
      renderHeatmapInto(document.getElementById('sh-hm-mount'));
      const slot = document.getElementById('study-heatmap-slot');
      if (slot) renderHeatmapInto(slot);
    };
    window.addEventListener('app:activity-updated', refreshHeatmaps);
    window.addEventListener('app:mistake-updated', () => { updateBadge(); if (bg.classList.contains('open')) renderErrors(); });

    document.getElementById('sh-hm-checkin').addEventListener('click', () => { Activity.log(PAGE_LANG, 1); refreshHeatmaps(); });

    /* ----- PWA setup ----- */
    const swStatus = document.getElementById('sh-sw-status');
    const installBtn = document.getElementById('sh-pwa-install');
    let deferredPrompt = null;
    if (!document.querySelector('link[rel="manifest"]')) {
      const ln = document.createElement('link');
      ln.rel = 'manifest';
      ln.href = 'manifest.webmanifest';
      document.head.appendChild(ln);
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.style.display = 'inline-block';
    });
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => {});
      deferredPrompt = null;
      installBtn.style.display = 'none';
    });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
          .then(() => { swStatus.textContent = 'PWA: đã sẵn sàng (offline cache đang bật)'; })
          .catch(() => { swStatus.textContent = 'PWA: chưa thấy file sw.js ở thư mục gốc'; });
      });
    } else {
      swStatus.textContent = 'PWA: cần HTTPS hoặc localhost để kích hoạt';
    }

    updateBadge();
    refreshHeatmaps();
    syncAuthVisibility();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);
  else buildUI();
})();