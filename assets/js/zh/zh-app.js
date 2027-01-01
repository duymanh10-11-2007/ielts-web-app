/* Bộ điều khiển chính cho HSK Path (zh.html) — 6 tab cân bằng với IELTS Path.
   Dữ liệu lưu độc lập hoàn toàn với IELTS (tiền tố zh_*), chỉ dùng chung theme app_dark_mode và phiên tài khoản. */
(function (global) {
  'use strict';

  const PROGRESS_KEY = 'zh_progress_v1';
  const CUSTOM_CARDS_KEY = 'zh_custom_cards_v1';
  const CUSTOM_SHADOW_KEY = 'zh_custom_shadow_v1';
  const CUSTOM_LESSONS_KEY = 'zh_custom_lessons_v1';
  const DARK_KEY = 'zh_dark_mode';
  const SHARED_DARK_KEY = 'app_dark_mode';
  const AUTH_HINT_KEY = 'ielts_auth_active';
  const SRS_INTERVALS = [1, 3, 7, 14, 30];

  const DEFAULT_GOALS = { cards: 10, shadow: 3, practice: 1 };

  const data = {
    stages: (global.ZH_DATA && global.ZH_DATA.stages) || [],
    lessons: (global.ZH_DATA && global.ZH_DATA.lessons) || [],
    flashcards: (global.ZH_DATA && global.ZH_DATA.flashcards) || [],
    pinyin: (global.ZH_DATA && global.ZH_DATA.pinyin) || { tones: [], initials: [], finals: [], sandhi: [] },
    radicals: (global.ZH_DATA && global.ZH_DATA.radicals) || [],
    shadowing: (global.ZH_DATA && global.ZH_DATA.shadowing) || [],
    readings: (global.ZH_DATA && global.ZH_DATA.readings) || [],
    sentenceBuild: (global.ZH_DATA && global.ZH_DATA.sentenceBuild) || []
  };

  let progress = defaultProgress();
  let customCards = [];
  let customShadow = [];
  let customLessons = [];

  const ui = {
    tab: 'roadmap',
    stageFilter: 'all',
    pinyinSub: 'table',
    rwSub: 'reading',
    cardMode: 'due',
    cardView: 'study',
    cardStage: 'all',
    cardIdx: 0,
    flipped: false,
    editingCardId: null,
    shadowStage: 'all',
    shadowIdx: 0,
    shadowCustomText: null,
    shadowDictation: false,
    shadowRecActive: false,
    shadowRecognizer: null,
    mediaRecorder: null,
    mediaChunks: [],
    mediaStream: null,
    audioBlobUrl: null,
    activeLessonId: null,
    readingIdx: 0,
    readingShowVi: false,
    buildStage: 'all',
    buildIdx: 0,
    buildPicked: [],
    buildChecked: null,
    selectedPyKey: 'tone:0',
    activeRadicalIdx: 0,
    padChar: '好',
    padGuide: true,
    padStrokes: [],
    padDrawing: false,
    neonUser: null,
    confirmCallback: null
  };

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultProgress() {
    return {
      completedLessons: [],
      srs: {},
      streak: { count: 0, lastDate: '' },
      speechRate: 1.0,
      showPinyin: true,
      dailyGoals: { ...DEFAULT_GOALS },
      dailyLog: {},
      shadowBest: {},
      readingAnswers: {},
      sentenceSolved: [],
      writingDrafts: { free: '' }
    };
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  function loadState() {
    const saved = readJson(PROGRESS_KEY, null);
    const base = defaultProgress();
    if (saved && typeof saved === 'object') {
      progress = {
        ...base,
        ...saved,
        completedLessons: Array.isArray(saved.completedLessons) ? saved.completedLessons : [],
        srs: saved.srs && typeof saved.srs === 'object' ? saved.srs : {},
        streak: saved.streak && typeof saved.streak === 'object' ? saved.streak : base.streak,
        dailyGoals: { ...DEFAULT_GOALS, ...(saved.dailyGoals || {}) },
        dailyLog: saved.dailyLog && typeof saved.dailyLog === 'object' ? saved.dailyLog : {},
        shadowBest: saved.shadowBest && typeof saved.shadowBest === 'object' ? saved.shadowBest : {},
        readingAnswers: saved.readingAnswers && typeof saved.readingAnswers === 'object' ? saved.readingAnswers : {},
        sentenceSolved: Array.isArray(saved.sentenceSolved) ? saved.sentenceSolved : [],
        writingDrafts: saved.writingDrafts && typeof saved.writingDrafts === 'object' ? saved.writingDrafts : { free: '' },
        showPinyin: typeof saved.showPinyin === 'boolean' ? saved.showPinyin : true,
        speechRate: Number(saved.speechRate) === 0.75 ? 0.75 : 1.0
      };
    } else {
      progress = base;
    }
    const cc = readJson(CUSTOM_CARDS_KEY, []);
    customCards = Array.isArray(cc) ? cc : [];
    const cs = readJson(CUSTOM_SHADOW_KEY, []);
    customShadow = Array.isArray(cs) ? cs : [];
    const cl = readJson(CUSTOM_LESSONS_KEY, []);
    customLessons = Array.isArray(cl) ? cl : [];
  }

  function saveProgress() {
    writeJson(PROGRESS_KEY, progress);
    scheduleCloudPush();
  }

  function saveCustomCards() {
    writeJson(CUSTOM_CARDS_KEY, customCards);
    scheduleCloudPush();
  }

  function saveCustomShadow() {
    writeJson(CUSTOM_SHADOW_KEY, customShadow);
    scheduleCloudPush();
  }

  function saveCustomLessons() {
    writeJson(CUSTOM_LESSONS_KEY, customLessons);
    scheduleCloudPush();
  }

  let pushTimer = null;
  function scheduleCloudPush() {
    if (!ui.neonUser || !global.NeonClient || typeof global.NeonClient.saveZhState !== 'function') return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      global.NeonClient.saveZhState(ui.neonUser.id, { progress, customCards, customShadow, customLessons }).catch(() => {});
    }, 800);
  }

  function allCards() {
    return [...data.flashcards, ...customCards];
  }

  function allLessons() {
    return [...data.lessons, ...customLessons];
  }

  function allShadow() {
    return [...data.shadowing, ...customShadow];
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractHanziChars(text) {
    const matches = String(text || '').match(/[\u4e00-\u9fff]/g);
    return matches ? Array.from(new Set(matches)) : [];
  }

  function initialsFromName(nameOrEmail) {
    const raw = String(nameOrEmail || '').trim();
    if (!raw) return 'HS';
    const base = raw.includes('@') ? raw.split('@')[0] : raw;
    const parts = base.replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    return base.slice(0, 2).toUpperCase();
  }

  function getTodayLog() {
    const key = todayStr();
    if (!progress.dailyLog[key]) {
      progress.dailyLog[key] = { cards: 0, shadow: 0, practice: 0 };
    }
    return progress.dailyLog[key];
  }

  function bumpDaily(field, amount = 1) {
    const log = getTodayLog();
    log[field] = (Number(log[field]) || 0) + amount;
    bumpStreak();
    saveProgress();
    renderStats();
    renderDailyGoal();
  }

  function bumpStreak() {
    const today = todayStr();
    if (progress.streak.lastDate === today) return;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    if (progress.streak.lastDate === yesterday) {
      progress.streak.count = (progress.streak.count || 0) + 1;
    } else {
      progress.streak.count = 1;
    }
    progress.streak.lastDate = today;
  }

  function toast(msg, ms = 2400) {
    const el = document.getElementById('zh-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), ms);
  }

  function openConfirm(title, desc, onOk, okLabel = 'Xác nhận') {
    ui.confirmCallback = onOk;
    const modal = document.getElementById('zh-confirm-modal');
    if (!modal) {
      if (typeof onOk === 'function') onOk();
      return;
    }
    const tEl = document.getElementById('zh-confirm-title');
    const dEl = document.getElementById('zh-confirm-desc');
    const okBtn = document.getElementById('zh-confirm-ok');
    if (tEl) tEl.textContent = title;
    if (dEl) dEl.textContent = desc;
    if (okBtn) okBtn.textContent = okLabel;
    modal.classList.remove('hidden');
  }

  function closeConfirm(run = false) {
    const modal = document.getElementById('zh-confirm-modal');
    if (modal) modal.classList.add('hidden');
    const cb = ui.confirmCallback;
    ui.confirmCallback = null;
    if (run && typeof cb === 'function') cb();
  }

  function speakSafe(text, rate) {
    const r = typeof rate === 'number' ? rate : progress.speechRate;
    if (global.ZhSpeech && typeof global.ZhSpeech.speak === 'function') {
      global.ZhSpeech.speak(text, r);
      return;
    }
    if (!('speechSynthesis' in global)) {
      toast('Trình duyệt không hỗ trợ đọc tự động.');
      return;
    }
    try {
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'zh-CN';
      u.rate = r;
      global.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // ==================== THEME, SPEED, PINYIN CC ====================
  function applyDarkIcon() {
    // SVG tự ẩn/hiện qua class dark của Tailwind
  }

  function toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle('dark');
    const flag = isDark ? '1' : '0';
    try {
      localStorage.setItem(DARK_KEY, flag);
      localStorage.setItem(SHARED_DARK_KEY, flag);
    } catch (_) {}
    applyDarkIcon();
    drawWritingPad();
  }

  function setSpeechRate(rate) {
    progress.speechRate = Number(rate) === 0.75 ? 0.75 : 1.0;
    saveProgress();
    renderSpeedButtons();
    toast(`Tốc độ đọc: ${progress.speechRate}x`, 1200);
  }

  function renderSpeedButtons() {
    const b075 = document.getElementById('zh-speed-075');
    const b100 = document.getElementById('zh-speed-100');
    const active = 'px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm';
    const idle = 'px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200';
    if (b075) b075.className = progress.speechRate === 0.75 ? active : idle;
    if (b100) b100.className = progress.speechRate === 1.0 ? active : idle;
  }

  function applyPinyinClass() {
    document.documentElement.classList.toggle('zh-hide-pinyin', !progress.showPinyin);
    const btn = document.getElementById('zh-pinyin-toggle-btn');
    const state = document.getElementById('zh-pinyin-toggle-state');
    const shortState = document.getElementById('zh-pinyin-toggle-short');
    if (btn) {
      btn.setAttribute('aria-pressed', progress.showPinyin ? 'true' : 'false');
      if (progress.showPinyin) {
        btn.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300';
      } else {
        btn.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400';
      }
    }
    if (state) state.textContent = progress.showPinyin ? 'Bật' : 'Tắt';
    if (shortState) shortState.textContent = progress.showPinyin ? 'PY' : 'PY×';

    const frontCb = document.getElementById('zh-show-pinyin-front');
    if (frontCb) frontCb.checked = !!progress.showPinyin;
  }

  function togglePinyinMode() {
    progress.showPinyin = !progress.showPinyin;
    saveProgress();
    applyPinyinClass();
    renderFlashcard();
    toast(progress.showPinyin ? 'Đã BẬT Pinyin (chế độ có phụ đề)' : 'Đã TẮT Pinyin — luyện đọc thẳng chữ Hán!', 1800);
  }

  function toggleFrontPinyinCheckbox() {
    renderFlashcard();
  }

  // ==================== ĐIỀU HƯỚNG 6 TAB ====================
  function switchTab(tab) {
    const valid = ['roadmap', 'pinyin', 'flashcards', 'speaking', 'rw', 'data'];
    if (!valid.includes(tab)) tab = 'roadmap';
    ui.tab = tab;

    document.querySelectorAll('.zh-tab-panel').forEach((p) => {
      p.classList.toggle('hidden', p.id !== `zh-tab-${tab}`);
    });

    document.querySelectorAll('.zh-nav-btn').forEach((btn) => {
      const on = btn.dataset.zhNav === tab;
      btn.className = on
        ? 'zh-nav-btn px-2 lg:px-3 py-1.5 rounded-lg text-xs lg:text-[13px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
        : 'zh-nav-btn px-2 lg:px-3 py-1.5 rounded-lg text-xs lg:text-[13px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    });

    document.querySelectorAll('.zh-mob-btn').forEach((btn) => {
      const on = btn.dataset.zhNav === tab;
      btn.className = on
        ? 'zh-mob-btn relative px-1 py-1.5 rounded-xl text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 flex flex-col items-center justify-center gap-0.5 min-w-0'
        : 'zh-mob-btn relative px-1 py-1.5 rounded-xl text-[10px] font-medium text-slate-500 dark:text-slate-400 flex flex-col items-center justify-center gap-0.5 min-w-0';
    });

    if (tab === 'roadmap') renderRoadmap();
    if (tab === 'pinyin') {
      setPinyinSubMode(ui.pinyinSub, false);
    }
    if (tab === 'flashcards') {
      renderFlashcard();
      if (ui.cardView === 'list') renderCardList();
    }
    if (tab === 'speaking') {
      renderSpeakingList();
      renderSpeakingCard();
    }
    if (tab === 'rw') {
      setRwSubMode(ui.rwSub, false);
    }
    if (tab === 'data') {
      renderDataTab();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== THỐNG KÊ & MỤC TIÊU HÔM NAY ====================
  function isCardDue(card) {
    const rec = progress.srs[card.id];
    if (!rec || !rec.nextReview) return true;
    return rec.nextReview <= todayStr();
  }

  function isCardMastered(card) {
    const rec = progress.srs[card.id];
    return !!(rec && rec.interval >= 7);
  }

  function renderStats() {
    const cards = allCards();
    const lessons = allLessons();
    const mastered = cards.filter(isCardMastered).length;
    const due = cards.filter(isCardDue).length;
    const done = lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
    const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;

    setText('zh-stat-mastered', String(mastered));
    setText('zh-stat-total-cards', `/ ${cards.length}`);
    setText('zh-stat-due-note', due > 0 ? `${due} thẻ cần ôn hôm nay` : 'Không còn thẻ trễ hạn!');
    setText('zh-stat-lessons', String(done));
    setText('zh-stat-total-lessons', `/ ${lessons.length}`);
    const bar = document.getElementById('zh-stat-lessons-bar');
    if (bar) bar.style.width = `${pct}%`;

    const streakVal = progress.streak.count || 0;
    setText('zh-stat-streak', String(streakVal));
    setText('zh-stat-streak-note', progress.streak.lastDate === todayStr() ? 'Đã giữ chuỗi hôm nay!' : 'Học 1 mục để giữ chuỗi');

    // Badge trên cả desktop & mobile nav
    ['zh-nav-due-badge', 'zh-mnav-due-badge'].forEach((id) => {
      const b = document.getElementById(id);
      if (!b) return;
      if (due > 0) {
        b.textContent = due > 99 ? '99+' : String(due);
        b.classList.remove('hidden');
      } else {
        b.classList.add('hidden');
      }
    });
  }

  function renderDailyGoal() {
    const log = getTodayLog();
    const goals = progress.dailyGoals || DEFAULT_GOALS;
    const items = [
      ['cards', log.cards || 0, Math.max(1, Number(goals.cards) || 10)],
      ['shadow', log.shadow || 0, Math.max(1, Number(goals.shadow) || 3)],
      ['practice', log.practice || 0, Math.max(1, Number(goals.practice) || 1)]
    ];
    let allDone = true;
    items.forEach(([key, cur, target]) => {
      const pct = Math.min(100, Math.round((cur / target) * 100));
      if (cur < target) allDone = false;
      setText(`zh-dg-${key}-text`, `${cur}/${target}`);
      const bar = document.getElementById(`zh-dg-${key}-bar`);
      if (bar) bar.style.width = `${pct}%`;
    });
    const badge = document.getElementById('zh-dg-complete-badge');
    const dot = document.getElementById('zh-dg-dot');
    if (badge) badge.classList.toggle('hidden', !allDone);
    if (dot) dot.className = allDone ? 'w-2 h-2 rounded-full bg-emerald-500' : 'w-2 h-2 rounded-full bg-rose-500';
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  // ==================== TAB 1: LỘ TRÌNH HSK ====================
  let stageScrollTimer = null;

  function scrollWithHeaderOffset(el) {
    if (!el) return;
    const header = document.querySelector('body > header');
    const offset = (header ? header.getBoundingClientRect().height : 64) + 16;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function setStageFilter(val) {
    const normalized = String(val);
    ui.stageFilter = normalized;
    renderRoadmap();

    const isAll = normalized === 'all';
    const isStage = data.stages.some((s) => String(s.id) === normalized);
    if (!isAll && !isStage) return;

    if (stageScrollTimer) clearTimeout(stageScrollTimer);
    // Đợi DOM cập nhật xong danh sách bài học rồi mới cuộn mượt (đồng bộ với index.html)
    stageScrollTimer = setTimeout(() => {
      const roadmapTab = document.getElementById('zh-tab-roadmap');
      if (!roadmapTab || roadmapTab.classList.contains('hidden')) return;

      if (isAll) {
        scrollWithHeaderOffset(roadmapTab);
      } else {
        const container = document.getElementById('zh-roadmap-container');
        scrollWithHeaderOffset(container);
      }
    }, 80);
  }

  function renderRoadmap() {
    const pillsEl = document.getElementById('zh-stage-pills');
    const listEl = document.getElementById('zh-roadmap-container');
    if (!pillsEl || !listEl) return;

    const filterOpts = [{ id: 'all', label: 'Tất cả' }, ...data.stages.map((s) => ({ id: String(s.id), label: s.label }))];
    pillsEl.innerHTML = filterOpts.map((opt) => {
      const active = String(ui.stageFilter) === opt.id;
      return `<button type="button" onclick="ZhApp.setStageFilter('${opt.id}')"
        class="px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
          active
            ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/20'
            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }">${esc(opt.label)}</button>`;
    }).join('');

    const lessons = allLessons();
    const cards = allCards();
    const stageStyles = {
      1: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
      2: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
      3: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
      4: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
    };

    const visibleStages = data.stages.filter((s) => ui.stageFilter === 'all' || String(s.id) === String(ui.stageFilter));
    listEl.innerHTML = visibleStages.map((st) => {
      const stLessons = lessons.filter((l) => Number(l.stage) === Number(st.id));
      const stCardsCount = cards.filter((c) => Number(c.stage) === Number(st.id)).length;
      const stDone = stLessons.filter((l) => progress.completedLessons.includes(l.id)).length;
      const stPct = stLessons.length ? Math.round((stDone / stLessons.length) * 100) : 0;

      const cardsHtml = stLessons.length
        ? stLessons.map((l) => {
            const done = progress.completedLessons.includes(l.id);
            return `
              <button type="button" onclick="ZhApp.openLesson('${esc(l.id)}')"
                class="text-left group bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border ${
                  done ? 'border-emerald-300 dark:border-emerald-800/80' : 'border-slate-200/80 dark:border-slate-800'
                } shadow-sm hover:shadow-md hover:border-rose-300 dark:hover:border-rose-800 transition-all flex flex-col justify-between gap-3 h-full">
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${stageStyles[st.id] || stageStyles[1]}">${esc(l.tag || st.label)}</span>
                    <span class="text-[11px] font-semibold ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${done ? '✓ Đã xong' : esc(l.duration || '10 phút')}</span>
                  </div>
                  <h3 class="font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors leading-snug">${esc(l.title)}</h3>
                  <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">${esc(l.summary)}</p>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  <span>${(l.examples || []).length} câu ví dụ · ${(l.quiz || []).length} câu quiz</span>
                  <span>Học ngay →</span>
                </div>
              </button>`;
          }).join('')
        : `<div class="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-sm text-slate-500 text-center">Chưa có bài học cho cấp này. Bạn có thể thêm bài qua tab Dữ liệu → Nhập JSON.</div>`;

      return `
        <div class="space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${stageStyles[st.id] || stageStyles[1]}">${esc(st.label)}</span>
                <h2 class="text-base sm:text-lg font-extrabold tracking-tight">${esc(st.title)}</h2>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${esc(st.desc)}</p>
            </div>
            <div class="flex items-center gap-3 shrink-0 text-xs">
              <span class="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">${stCardsCount} thẻ từ vựng</span>
              <span class="font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">${stDone}/${stLessons.length} bài (${stPct}%)</span>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">${cardsHtml}</div>
        </div>`;
    }).join('');
  }

  function openLesson(id) {
    const lesson = allLessons().find((l) => l.id === id);
    if (!lesson) return;
    ui.activeLessonId = id;
    const done = progress.completedLessons.includes(id);

    setText('zh-modal-tag', `HSK ${lesson.stage} · ${lesson.tag || 'Bài học'} · ${lesson.duration || '10 phút'}`);
    setText('zh-modal-title', lesson.title);

    const body = document.getElementById('zh-modal-body');
    if (body) {
      const pointsHtml = (lesson.keyPoints || []).map((pt) => `<li class="leading-relaxed">${esc(pt)}</li>`).join('');
      const exHtml = (lesson.examples || []).map((ex, i) => `
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 p-3 flex items-start justify-between gap-2.5">
          <div class="min-w-0 space-y-0.5">
            <div class="font-hanzi text-lg font-bold text-slate-900 dark:text-white leading-snug">${esc(ex.zh)}</div>
            <div class="zh-py-text text-xs font-semibold text-rose-600 dark:text-rose-400">${esc(ex.py)}</div>
            <div class="text-xs text-slate-600 dark:text-slate-300">${esc(ex.vi)}</div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-speak-text="${esc(ex.zh)}" title="Nghe mẫu"
              class="zh-speak-btn p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-300 hover:bg-rose-50">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
            </button>
          </div>
        </div>`).join('');

      const quizHtml = (lesson.quiz || []).map((q, qi) => `
        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2" id="zh-lq-box-${qi}">
          <div class="text-xs sm:text-sm font-bold">${qi + 1}. ${esc(q.q)}</div>
          <div class="grid grid-cols-1 gap-1.5">
            ${(q.options || []).map((opt, oi) => `
              <button type="button" onclick="ZhApp.answerLessonQuiz(${qi}, ${oi})"
                id="zh-lq-${qi}-${oi}"
                class="text-left px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-xs sm:text-sm font-hanzi transition-all">${esc(opt)}</button>
            `).join('')}
          </div>
          <div id="zh-lq-exp-${qi}" class="hidden text-xs rounded-xl px-3 py-2"></div>
        </div>`).join('');

      body.innerHTML = `
        <div class="space-y-2">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">Ghi nhớ nhanh</h3>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-200 text-xs sm:text-sm">${pointsHtml}</ul>
        </div>
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">Câu ví dụ (nghe &amp; nhắc lại)</h3>
            <span class="text-[11px] text-slate-400">Đồng bộ nút Pinyin ở header</span>
          </div>
          <div class="space-y-2">${exHtml}</div>
        </div>
        ${quizHtml ? `<div class="space-y-2.5"><h3 class="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Kiểm tra nhanh</h3>${quizHtml}</div>` : ''}
      `;
      body.querySelectorAll('.zh-speak-btn').forEach((btn) => {
        btn.addEventListener('click', () => speakSafe(btn.dataset.speakText || ''));
      });
    }

    const doneBtn = document.getElementById('zh-modal-done-btn');
    if (doneBtn) {
      doneBtn.textContent = done ? '✓ Đã hoàn thành (bấm để bỏ)' : 'Đánh dấu hoàn thành';
      doneBtn.className = done
        ? 'px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold'
        : 'px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold';
      doneBtn.onclick = () => toggleLessonDone(id);
    }

    const modal = document.getElementById('zh-lesson-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeLesson() {
    const modal = document.getElementById('zh-lesson-modal');
    if (modal) modal.classList.add('hidden');
    ui.activeLessonId = null;
  }

  function answerLessonQuiz(qi, oi) {
    const lesson = allLessons().find((l) => l.id === ui.activeLessonId);
    if (!lesson || !lesson.quiz || !lesson.quiz[qi]) return;
    const q = lesson.quiz[qi];
    const ok = oi === Number(q.answer);
    (q.options || []).forEach((_, idx) => {
      const btn = document.getElementById(`zh-lq-${qi}-${idx}`);
      if (!btn) return;
      btn.className = 'text-left px-3 py-2 rounded-xl border text-xs sm:text-sm font-hanzi transition-all ';
      if (idx === Number(q.answer)) {
        btn.className += 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold';
      } else if (idx === oi && !ok) {
        btn.className += 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300';
      } else {
        btn.className += 'border-slate-200 dark:border-slate-700 opacity-60';
      }
    });
    const exp = document.getElementById(`zh-lq-exp-${qi}`);
    if (exp) {
      exp.classList.remove('hidden');
      exp.className = ok
        ? 'text-xs rounded-xl px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
        : 'text-xs rounded-xl px-3 py-2 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200';
      exp.textContent = (ok ? 'Chính xác! ' : 'Chưa đúng. ') + (q.explain || '');
      exp.querySelectorAll('.lp-ai-explain-button, .lp-ai-explain-result').forEach((node) => node.remove());
      if (!ok && window.LanguageParkAI) {
        window.LanguageParkAI.mountExplainButton(exp, {
          course: 'zh', activity: 'quiz', question: q.q,
          selectedAnswer: q.options[oi], correctAnswer: q.options[Number(q.answer)],
          lessonExplanation: q.explain || '',
          relatedContent: `${lesson.title || ''} · ${(lesson.keyPoints || []).slice(0, 3).join('；')}`
        });
      }
    }
  }

  function toggleLessonDone(id) {
    const idx = progress.completedLessons.indexOf(id);
    if (idx === -1) {
      progress.completedLessons.push(id);
      bumpDaily('practice', 1);
      toast('Đã hoàn thành bài học! +1 mục tiêu thực hành');
    } else {
      progress.completedLessons.splice(idx, 1);
      saveProgress();
      renderStats();
      renderDailyGoal();
      toast('Đã bỏ đánh dấu hoàn thành.');
    }
    renderRoadmap();
    closeLesson();
  }

  // ==================== TAB 2: NGHE & PINYIN (3 SUB-TAB) ====================
  function setPinyinSubMode(mode, rerenderCheck = true) {
    if (!['table', 'tone', 'write'].includes(mode)) mode = 'table';
    ui.pinyinSub = mode;

    ['table', 'tone', 'write'].forEach((m) => {
      const panel = document.getElementById(`zh-py-panel-${m}`);
      const btn = document.getElementById(`zh-py-sub-${m}`);
      if (panel) panel.classList.toggle('hidden', m !== mode);
      if (btn) {
        btn.className = m === mode
          ? 'px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm whitespace-nowrap'
          : 'px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap';
      }
    });

    if (mode === 'table') renderPinyinTable();
    if (mode === 'tone' && global.ZhEnhancer && typeof global.ZhEnhancer.mountToneQuiz === 'function') {
      global.ZhEnhancer.mountToneQuiz();
    }
    if (mode === 'write') {
      initWritingPad();
      renderRadicals();
    }
    if (rerenderCheck) renderStats();
  }

  function renderPinyinTable() {
    const tonesEl = document.getElementById('zh-py-tones');
    const initEl = document.getElementById('zh-py-initials');
    const finEl = document.getElementById('zh-py-finals');
    const sanEl = document.getElementById('zh-py-sandhi');
    if (!tonesEl || !initEl || !finEl || !sanEl) return;

    tonesEl.innerHTML = (data.pinyin.tones || []).map((t, i) => {
      const active = ui.selectedPyKey === `tone:${i}`;
      return `<button type="button" onclick="ZhApp.selectPinyinItem('tone', ${i})"
        class="p-2.5 rounded-xl border text-center transition-all ${
          active ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 shadow-sm' : 'border-slate-200 dark:border-slate-700 hover:border-rose-300 bg-slate-50/70 dark:bg-slate-800/60'
        }">
        <div class="text-sm font-extrabold text-rose-600 dark:text-rose-400">${esc(t.py)}</div>
        <div class="font-hanzi text-lg font-bold mt-0.5">${esc(t.sample)}</div>
        <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${esc(t.name.split('(')[0].trim())}</div>
      </button>`;
    }).join('');

    initEl.innerHTML = (data.pinyin.initials || []).map((it, i) => {
      const active = ui.selectedPyKey === `init:${i}`;
      const isAsp = /BẬT HƠI/.test(it.tip || '');
      const isRetro = it.group === 'Uốn lưỡi';
      return `<button type="button" onclick="ZhApp.selectPinyinItem('init', ${i})"
        class="py-2 px-1 rounded-xl border text-center transition-all relative ${
          active ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/60 shadow-sm' : 'border-slate-200 dark:border-slate-700 hover:border-orange-300 bg-slate-50/70 dark:bg-slate-800/60'
        }">
        <div class="text-sm font-extrabold">${esc(it.sym)}</div>
        <div class="text-[10px] text-slate-400 font-hanzi">${esc(it.sample)}</div>
        ${isAsp ? '<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-rose-500" title="Âm bật hơi"></span>' : ''}
        ${isRetro ? '<span class="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-amber-500" title="Âm uốn lưỡi"></span>' : ''}
      </button>`;
    }).join('');

    finEl.innerHTML = (data.pinyin.finals || []).map((fn, i) => {
      const active = ui.selectedPyKey === `fin:${i}`;
      return `<button type="button" onclick="ZhApp.selectPinyinItem('fin', ${i})"
        class="py-2 px-1 rounded-xl border text-center transition-all ${
          active ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 shadow-sm' : 'border-slate-200 dark:border-slate-700 hover:border-emerald-300 bg-slate-50/70 dark:bg-slate-800/60'
        }">
        <div class="text-xs sm:text-sm font-extrabold truncate">${esc(fn.sym)}</div>
        <div class="text-[10px] text-slate-400 font-hanzi">${esc(fn.sample)}</div>
      </button>`;
    }).join('');

    sanEl.innerHTML = (data.pinyin.sandhi || []).map((s) => `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 p-3 space-y-1">
        <div class="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">${esc(s.title)}</div>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${esc(s.desc)}</p>
      </div>`).join('');

    renderPinyinDetail();
  }

  function selectPinyinItem(type, idx) {
    ui.selectedPyKey = `${type}:${idx}`;
    renderPinyinTable();
    const item = getSelectedPinyinItem();
    if (item) speakSafe(item.sample, progress.speechRate);
  }

  function getSelectedPinyinItem() {
    const [type, idxStr] = String(ui.selectedPyKey || 'tone:0').split(':');
    const idx = Number(idxStr) || 0;
    if (type === 'init') return { ...data.pinyin.initials[idx], _kind: 'Thanh mẫu' };
    if (type === 'fin') return { ...data.pinyin.finals[idx], _kind: `Vận mẫu · ${data.pinyin.finals[idx]?.group || ''}` };
    return { ...data.pinyin.tones[idx], _kind: 'Thanh điệu' };
  }

  function renderPinyinDetail() {
    const box = document.getElementById('zh-py-detail');
    if (!box) return;
    const item = getSelectedPinyinItem();
    if (!item || !item.sample) return;
    const head = item.sym || item.py;
    box.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300">${esc(item._kind)}</span>
          <h3 class="text-3xl font-extrabold mt-2 text-slate-900 dark:text-white">${esc(head)}</h3>
          ${item.name ? `<div class="text-xs font-semibold text-slate-500 mt-0.5">${esc(item.name)}</div>` : ''}
        </div>
        <div class="text-right">
          <div class="font-hanzi text-4xl font-bold text-rose-600 dark:text-rose-400">${esc(item.sample)}</div>
          <div class="text-xs font-semibold text-slate-500">${esc(item.py)} · ${esc(item.mean)}</div>
        </div>
      </div>
      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        <b class="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">Mẹo đặt lưỡi &amp; khẩu hình (tiếng Việt)</b>
        ${esc(item.tip)}
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" id="zh-py-listen-075" class="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold">Nghe 0.75x</button>
        <button type="button" id="zh-py-listen-100" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">Nghe 1.0x</button>
        <button type="button" id="zh-py-write-btn" class="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-xs font-bold">✎ Tập viết nét</button>
      </div>
      <p class="text-[11px] text-slate-400 leading-relaxed">Mẹo nhanh: phân biệt rõ âm bật hơi (p, t, k, q, ch, c) có dấu chấm đỏ — đặt tờ giấy trước miệng sẽ thấy hơi đẩy mạnh.</p>
    `;
    const b075 = document.getElementById('zh-py-listen-075');
    const b100 = document.getElementById('zh-py-listen-100');
    const bw = document.getElementById('zh-py-write-btn');
    if (b075) b075.onclick = () => speakSafe(item.sample, 0.75);
    if (b100) b100.onclick = () => speakSafe(item.sample, 1.0);
    if (bw) bw.onclick = () => loadCharIntoPad(item.sample, true);
  }

  // ==================== TẬP VIẾT ĐIỀN TỰ CÁCH (CANVAS OFFLINE) & 22 BỘ THỦ ====================
  let padBound = false;
  function initWritingPad() {
    const canvas = document.getElementById('zh-pad-canvas');
    if (!canvas) return;
    if (!padBound) {
      padBound = true;
      let currentStroke = null;

      function getPos(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY
        };
      }

      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        ui.padDrawing = true;
        const pt = getPos(e);
        currentStroke = [pt];
        ui.padStrokes.push(currentStroke);
        drawWritingPad();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!ui.padDrawing || !currentStroke) return;
        e.preventDefault();
        currentStroke.push(getPos(e));
        drawWritingPad();
      });
      const stopDraw = () => {
        ui.padDrawing = false;
        currentStroke = null;
      };
      canvas.addEventListener('pointerup', stopDraw);
      canvas.addEventListener('pointercancel', stopDraw);
    }
    const input = document.getElementById('zh-pad-char-input');
    if (input && !input.value) input.value = ui.padChar;
    updatePadGuideLabel();
    drawWritingPad();
  }

  function updatePadGuideLabel() {
    const guide = document.getElementById('zh-pad-guide');
    if (guide) {
      guide.textContent = ui.padGuide ? ui.padChar : '';
    }
    const toggleBtn = document.getElementById('zh-pad-guide-btn');
    if (toggleBtn) toggleBtn.textContent = ui.padGuide ? 'Ẩn chữ mờ' : 'Hiện chữ mờ';
  }

  function drawWritingPad() {
    const canvas = document.getElementById('zh-pad-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.strokeStyle = isDark ? '#f8fafc' : '#0f172a';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ui.padStrokes.forEach((stroke) => {
      if (!stroke || !stroke.length) return;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      if (stroke.length === 1) {
        ctx.lineTo(stroke[0].x + 0.5, stroke[0].y + 0.5);
      } else {
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
      }
      ctx.stroke();
    });
  }

  function loadCharIntoPad(ch, switchToWriteTab = false) {
    const clean = extractHanziChars(ch)[0] || String(ch || '').trim().slice(0, 1) || '好';
    ui.padChar = clean;
    ui.padStrokes = [];
    const input = document.getElementById('zh-pad-char-input');
    if (input) input.value = clean;
    if (switchToWriteTab) {
      ui.pinyinSub = 'write';
      switchTab('pinyin');
    } else {
      updatePadGuideLabel();
      drawWritingPad();
    }
    toast(`Đã nạp chữ "${clean}" vào ô Điền tự cách`, 1500);
  }

  function applyPadInput() {
    const input = document.getElementById('zh-pad-char-input');
    const val = input ? input.value.trim() : '';
    if (!val) return;
    loadCharIntoPad(val, false);
  }

  function togglePadGuide() {
    ui.padGuide = !ui.padGuide;
    updatePadGuideLabel();
  }

  function undoPadStroke() {
    ui.padStrokes.pop();
    drawWritingPad();
  }

  function clearPad() {
    ui.padStrokes = [];
    drawWritingPad();
  }

  function speakPadChar() {
    speakSafe(ui.padChar, progress.speechRate);
  }

  function openPadStrokeOrder() {
    if (global.ZhEnhancer && typeof global.ZhEnhancer.openHwModal === 'function') {
      global.ZhEnhancer.openHwModal(ui.padChar);
    } else {
      toast('Đang tải công cụ xem thứ tự nét...', 1800);
    }
  }

  function renderRadicals() {
    const grid = document.getElementById('zh-radicals-grid');
    if (!grid) return;
    const q = (document.getElementById('zh-radical-search')?.value || '').trim().toLowerCase();
    const list = (data.radicals || []).filter((r) => {
      if (!q) return true;
      return `${r.char} ${r.name} ${r.py} ${r.mean} ${r.tip}`.toLowerCase().includes(q);
    });
    grid.innerHTML = list.map((r) => `
      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <button type="button" data-pad-char="${esc(r.char)}" title="Tập viết bộ ${esc(r.name)}"
              class="zh-rad-pad w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/70 font-hanzi text-2xl font-bold text-rose-600 dark:text-rose-400 hover:scale-105 transition-transform shrink-0">${esc(r.char)}</button>
            <div>
              <div class="text-sm font-bold text-slate-900 dark:text-white">${esc(r.name)}</div>
              <div class="text-[11px] font-semibold text-rose-600 dark:text-rose-400">${esc(r.py)} · ${esc(r.mean)}</div>
            </div>
          </div>
          <button type="button" data-speak-text="${esc((r.examples && r.examples[0] && r.examples[0].zh) || r.char)}"
            title="Nghe chữ ví dụ" class="zh-speak-btn p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-300 shrink-0">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
          </button>
        </div>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${esc(r.tip)}</p>
        <div class="flex flex-wrap gap-1.5 pt-1">
          ${(r.examples || []).map((ex) => `
            <button type="button" data-pad-char="${esc(ex.zh)}" data-speak-text="${esc(ex.zh)}"
              class="zh-rad-ex px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-[11px] flex items-center gap-1">
              <span class="font-hanzi font-bold text-sm">${esc(ex.zh)}</span>
              <span class="zh-py-text text-rose-500">${esc(ex.py)}</span>
              <span class="text-slate-400">${esc(ex.vi)}</span>
            </button>`).join('')}
        </div>
      </div>`).join('') || '<div class="text-sm text-slate-500 p-4">Không tìm thấy bộ thủ phù hợp.</div>';

    grid.querySelectorAll('.zh-rad-pad').forEach((b) => {
      b.addEventListener('click', () => loadCharIntoPad(b.dataset.padChar || ''));
    });
    grid.querySelectorAll('.zh-speak-btn').forEach((b) => {
      b.addEventListener('click', () => speakSafe(b.dataset.speakText || ''));
    });
    grid.querySelectorAll('.zh-rad-ex').forEach((b) => {
      b.addEventListener('click', () => {
        speakSafe(b.dataset.speakText || '');
        loadCharIntoPad(b.dataset.padChar || '');
      });
    });
  }

  // ==================== TAB 3: FLASHCARD SRS ====================
  function getFilteredCards() {
    return allCards().filter((c) => {
      if (ui.cardStage !== 'all' && String(c.stage) !== String(ui.cardStage)) return false;
      if (ui.cardMode === 'due') return isCardDue(c);
      if (ui.cardMode === 'mastered') return isCardMastered(c);
      if (ui.cardMode === 'learning') return !isCardMastered(c);
      return true;
    });
  }

  function setCardView(view) {
    ui.cardView = view === 'list' ? 'list' : 'study';
    const studyPanel = document.getElementById('zh-fc-study-panel');
    const listPanel = document.getElementById('zh-fc-list-panel');
    const bStudy = document.getElementById('zh-fc-view-study');
    const bList = document.getElementById('zh-fc-view-list');
    if (studyPanel) studyPanel.classList.toggle('hidden', ui.cardView !== 'study');
    if (listPanel) listPanel.classList.toggle('hidden', ui.cardView !== 'list');
    const on = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm';
    const off = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    if (bStudy) bStudy.className = ui.cardView === 'study' ? on : off;
    if (bList) bList.className = ui.cardView === 'list' ? on : off;
    if (ui.cardView === 'list') renderCardList();
    else renderFlashcard();
  }

  function setCardMode(mode) {
    ui.cardMode = mode;
    ui.cardIdx = 0;
    ui.flipped = false;
    renderFlashcard();
  }

  function setCardStage(val) {
    ui.cardStage = val || 'all';
    ui.cardIdx = 0;
    ui.flipped = false;
    renderFlashcard();
  }

  function renderFlashcard() {
    document.querySelectorAll('.zh-fcmode-btn').forEach((btn) => {
      const active = btn.dataset.zhFcmode === ui.cardMode;
      btn.className = active
        ? 'zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all bg-rose-600 text-white shadow-sm'
        : 'zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300';
    });

    const stageSel = document.getElementById('zh-fc-stage-filter');
    if (stageSel && stageSel.value !== ui.cardStage) stageSel.value = ui.cardStage;

    const list = getFilteredCards();
    const emptyEl = document.getElementById('zh-fc-empty');
    const wrapEl = document.getElementById('zh-fc-wrapper');
    const rateEl = document.getElementById('zh-fc-rating-bar');
    const flipEl = document.getElementById('zh-fc-flip-btn-wrap');
    const counterEl = document.getElementById('zh-fc-counter');

    if (!list.length) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (wrapEl) wrapEl.classList.add('hidden');
      if (rateEl) rateEl.classList.add('hidden');
      if (flipEl) flipEl.classList.add('hidden');
      if (counterEl) counterEl.textContent = 'Thẻ 0 / 0';
      return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');
    if (wrapEl) wrapEl.classList.remove('hidden');
    if (rateEl) rateEl.classList.toggle('hidden', !ui.flipped);
    if (flipEl) flipEl.classList.remove('hidden');

    if (ui.cardIdx >= list.length) ui.cardIdx = 0;
    if (ui.cardIdx < 0) ui.cardIdx = list.length - 1;
    const card = list[ui.cardIdx];
    const rec = progress.srs[card.id] || {};
    const isCustom = String(card.id).startsWith('zh_custom_');

    if (counterEl) counterEl.textContent = `Thẻ ${ui.cardIdx + 1} / ${list.length}`;
    const inner = document.getElementById('zh-fc-inner');
    if (inner) inner.classList.toggle('is-flipped', ui.flipped);

    setText('zh-front-stage', `HSK ${card.stage}`);
    setText('zh-front-status', isCardMastered(card) ? `Đã thuộc (${rec.interval} ngày)` : rec.nextReview ? `Ôn lại (${rec.interval || 1} ngày)` : 'Mới');
    setText('zh-front-word', card.word);

    const showFrontPy = !!(document.getElementById('zh-show-pinyin-front')?.checked);
    const frontPy = document.getElementById('zh-front-pinyin');
    if (frontPy) {
      frontPy.textContent = card.ipa || '';
      frontPy.classList.toggle('hidden', !showFrontPy);
    }

    setText('zh-back-word', card.word);
    setText('zh-back-ipa', card.ipa || '');
    setText('zh-back-meaning', card.meaning || '');
    const exWrap = document.getElementById('zh-back-example-wrap');
    if (exWrap) exWrap.classList.toggle('hidden', !card.example);
    setText('zh-back-example', card.example || '');
    const exPy = document.getElementById('zh-back-example-py');
    if (exPy) {
      exPy.textContent = card.examplePy || '';
      exPy.classList.toggle('hidden', !card.examplePy);
    }
    setText('zh-back-example-vi', card.exampleVi || '');
    setText('zh-back-next', rec.nextReview ? `Lịch ôn kế tiếp: ${rec.nextReview}` : 'Chưa xếp lịch ôn');

    const delBtn = document.getElementById('zh-delete-custom-btn');
    const editBtn = document.getElementById('zh-edit-custom-btn');
    if (delBtn) delBtn.classList.toggle('hidden', !isCustom);
    if (editBtn) editBtn.classList.toggle('hidden', !isCustom);

    const curStep = Math.max(0, SRS_INTERVALS.indexOf(rec.interval || 0));
    setText('zh-rate-hard', 'Quên (1 ngày)');
    setText('zh-rate-good', `Tạm nhớ (${SRS_INTERVALS[Math.min(curStep + 1, 2)]} ngày)`);
    setText('zh-rate-easy', `Thuộc (${SRS_INTERVALS[Math.min(Math.max(curStep + 1, 2), SRS_INTERVALS.length - 1)]} ngày)`);
  }

  function currentCard() {
    const list = getFilteredCards();
    return list[ui.cardIdx] || null;
  }

  function flipCard() {
    if (!currentCard()) return;
    ui.flipped = !ui.flipped;
    const inner = document.getElementById('zh-fc-inner');
    const rateEl = document.getElementById('zh-fc-rating-bar');
    if (inner) inner.classList.toggle('is-flipped', ui.flipped);
    if (rateEl) rateEl.classList.toggle('hidden', !ui.flipped);
  }

  function nextCard() {
    const list = getFilteredCards();
    if (!list.length) return;
    ui.cardIdx = (ui.cardIdx + 1) % list.length;
    ui.flipped = false;
    renderFlashcard();
  }

  function prevCard() {
    const list = getFilteredCards();
    if (!list.length) return;
    ui.cardIdx = (ui.cardIdx - 1 + list.length) % list.length;
    ui.flipped = false;
    renderFlashcard();
  }

  function rateCard(level) {
    const card = currentCard();
    if (!card) return;
    if (!ui.flipped) {
      toast('Hãy lật thẻ và xem nghĩa trước khi tự đánh giá nhé.', 1800);
      return;
    }
    const rec = progress.srs[card.id] || { interval: 0, reps: 0 };
    const curStep = Math.max(0, SRS_INTERVALS.indexOf(rec.interval || 0));
    let nextDays = 1;
    if (level === 'hard') nextDays = 1;
    else if (level === 'good') nextDays = SRS_INTERVALS[Math.min(curStep + 1, 2)];
    else nextDays = SRS_INTERVALS[Math.min(Math.max(curStep + 1, 2), SRS_INTERVALS.length - 1)];

    const d = new Date();
    d.setDate(d.getDate() + nextDays);
    const nextDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    progress.srs[card.id] = { interval: nextDays, reps: (rec.reps || 0) + 1, nextReview: nextDate };
    ui.flipped = false;
    bumpDaily('cards', 1);
    renderFlashcard();
    toast(`Đã xếp lịch ôn "${card.word}" sau ${nextDays} ngày`, 1400);
  }

  function speakCurrentWord() {
    const c = currentCard();
    if (c) speakSafe(c.word.split('/')[0].trim(), progress.speechRate);
  }

  function speakCurrentExample() {
    const c = currentCard();
    if (c && c.example) speakSafe(c.example, progress.speechRate);
  }

  function toggleAddCardForm(editCard = null) {
    const form = document.getElementById('zh-add-card-form');
    if (!form) return;
    if (editCard) {
      ui.editingCardId = editCard.id;
      form.classList.remove('hidden');
      setText('zh-card-form-title', 'Chỉnh sửa từ tiếng Trung tự thêm');
      document.getElementById('zh-new-word').value = editCard.word || '';
      document.getElementById('zh-new-ipa').value = editCard.ipa || '';
      document.getElementById('zh-new-meaning').value = editCard.meaning || '';
      document.getElementById('zh-new-example').value = editCard.example || '';
      document.getElementById('zh-new-example-py').value = editCard.examplePy || '';
      document.getElementById('zh-new-example-vi').value = editCard.exampleVi || '';
      document.getElementById('zh-new-stage').value = String(editCard.stage || 1);
      return;
    }
    const willOpen = form.classList.contains('hidden');
    form.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      ui.editingCardId = null;
      setText('zh-card-form-title', 'Thêm từ tiếng Trung mới');
      ['zh-new-word', 'zh-new-ipa', 'zh-new-meaning', 'zh-new-example', 'zh-new-example-py', 'zh-new-example-vi'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
    }
  }

  function editCurrentCustomCard() {
    const c = currentCard();
    if (c && String(c.id).startsWith('zh_custom_')) toggleAddCardForm(c);
  }

  function addCustomCard() {
    const word = (document.getElementById('zh-new-word')?.value || '').trim();
    const ipa = (document.getElementById('zh-new-ipa')?.value || '').trim();
    const meaning = (document.getElementById('zh-new-meaning')?.value || '').trim();
    const example = (document.getElementById('zh-new-example')?.value || '').trim();
    const examplePy = (document.getElementById('zh-new-example-py')?.value || '').trim();
    const exampleVi = (document.getElementById('zh-new-example-vi')?.value || '').trim();
    const stage = Number(document.getElementById('zh-new-stage')?.value) || 1;
    if (!word || !ipa || !meaning) {
      toast('Vui lòng nhập đủ Chữ Hán, Pinyin và Nghĩa.');
      return;
    }

    let targetId = ui.editingCardId;
    if (targetId) {
      const idx = customCards.findIndex((c) => c.id === targetId);
      if (idx !== -1) {
        customCards[idx] = { ...customCards[idx], word, ipa, meaning, example, examplePy, exampleVi, stage };
      }
      toast('Đã cập nhật thẻ tự thêm!');
    } else {
      targetId = `zh_custom_${Date.now()}`;
      customCards.unshift({ id: targetId, stage, word, ipa, meaning, example, examplePy, exampleVi });
      toast('Đã thêm thẻ mới!');
    }
    saveCustomCards();
    ui.editingCardId = null;
    document.getElementById('zh-add-card-form')?.classList.add('hidden');
    ui.cardMode = 'all';
    ui.cardStage = 'all';
    ui.cardIdx = Math.max(0, allCards().findIndex((c) => c.id === targetId));
    ui.flipped = false;
    renderStats();
    renderFlashcard();
  }

  function deleteCurrentCustomCard() {
    const c = currentCard();
    if (!c || !String(c.id).startsWith('zh_custom_')) return;
    openConfirm('Xóa thẻ tự thêm?', `Bạn có chắc muốn xóa thẻ "${c.word}" (${c.meaning})?`, () => {
      customCards = customCards.filter((x) => x.id !== c.id);
      delete progress.srs[c.id];
      saveCustomCards();
      saveProgress();
      ui.cardIdx = 0;
      ui.flipped = false;
      renderStats();
      renderFlashcard();
      if (ui.cardView === 'list') renderCardList();
      toast('Đã xóa thẻ.');
    }, 'Xóa thẻ');
  }

  function renderCardList() {
    const q = (document.getElementById('zh-fc-search')?.value || '').trim().toLowerCase();
    const stFilter = document.getElementById('zh-fc-list-stage')?.value || 'all';
    const list = allCards().filter((c) => {
      if (stFilter !== 'all' && String(c.stage) !== stFilter) return false;
      if (!q) return true;
      return `${c.word} ${c.ipa} ${c.meaning}`.toLowerCase().includes(q);
    });
    setText('zh-fc-list-count', `${list.length} từ vựng`);
    const rows = document.getElementById('zh-fc-list-rows');
    if (!rows) return;
    rows.innerHTML = list.map((c) => {
      const m = isCardMastered(c);
      return `
        <div class="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
          <button type="button" data-open-card="${esc(c.id)}" class="zh-open-card text-left min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-2">
              <span class="font-hanzi text-lg font-bold text-slate-900 dark:text-white">${esc(c.word)}</span>
              <span class="zh-py-text text-xs font-semibold text-rose-600 dark:text-rose-400">${esc(c.ipa)}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">HSK ${c.stage}</span>
              ${m ? '<span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">✓ Đã thuộc</span>' : ''}
            </div>
            <div class="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">${esc(c.meaning)}</div>
          </button>
          <button type="button" data-speak-text="${esc(c.word.split('/')[0].trim())}" title="Nghe từ"
            class="zh-speak-btn p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
          </button>
        </div>`;
    }).join('') || '<div class="p-6 text-center text-sm text-slate-500">Không tìm thấy từ nào.</div>';

    rows.querySelectorAll('.zh-speak-btn').forEach((b) => {
      b.addEventListener('click', () => speakSafe(b.dataset.speakText || ''));
    });
    rows.querySelectorAll('.zh-open-card').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.openCard;
        ui.cardMode = 'all';
        ui.cardStage = 'all';
        ui.cardIdx = Math.max(0, allCards().findIndex((x) => x.id === id));
        ui.flipped = false;
        setCardView('study');
      });
    });
  }

  function bindCardSwipe() {
    const wrap = document.getElementById('zh-fc-wrapper');
    if (!wrap) return;
    let startX = 0;
    let startY = 0;
    wrap.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches[0]) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    wrap.addEventListener('touchend', (e) => {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) nextCard();
        else prevCard();
      }
    }, { passive: true });
  }

  // ==================== TAB 4: SPEAKING & SHADOWING HSK ====================
  function getFilteredShadowList() {
    return allShadow().filter((s) => ui.shadowStage === 'all' || String(s.stage) === String(ui.shadowStage));
  }

  function currentShadowObj() {
    if (ui.shadowCustomText) {
      return { id: 'custom', stage: 0, cat: 'Tự nhập', zh: ui.shadowCustomText, py: '', hv: '', vi: 'Câu tự nhập để luyện đọc & shadowing.' };
    }
    const list = getFilteredShadowList();
    if (!list.length) return data.shadowing[0];
    if (ui.shadowIdx >= list.length) ui.shadowIdx = 0;
    return list[ui.shadowIdx];
  }

  function setShadowStage(val) {
    ui.shadowStage = val || 'all';
    ui.shadowIdx = 0;
    ui.shadowCustomText = null;
    renderSpeakingList();
    renderSpeakingCard();
  }

  function selectShadowById(id) {
    ui.shadowCustomText = null;
    const list = getFilteredShadowList();
    const idx = list.findIndex((x) => x.id === id);
    ui.shadowIdx = idx >= 0 ? idx : 0;
    resetShadowFeedback();
    renderSpeakingList();
    renderSpeakingCard();
  }

  function randomShadow() {
    const list = getFilteredShadowList();
    if (!list.length) return;
    ui.shadowCustomText = null;
    ui.shadowIdx = Math.floor(Math.random() * list.length);
    resetShadowFeedback();
    renderSpeakingList();
    renderSpeakingCard();
  }

  function renderSpeakingList() {
    const listEl = document.getElementById('zh-sh-list');
    if (!listEl) return;
    const list = getFilteredShadowList();
    const cur = currentShadowObj();
    listEl.innerHTML = list.map((s) => {
      const active = !ui.shadowCustomText && cur && cur.id === s.id;
      const best = progress.shadowBest[s.id];
      const isCustom = String(s.id).startsWith('zh_csh_');
      return `
        <button type="button" onclick="ZhApp.selectShadowById('${esc(s.id)}')"
          class="w-full text-left rounded-xl p-3 border transition-all ${
            active ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40' : 'border-slate-200/80 dark:border-slate-800 hover:border-rose-300 bg-slate-50/60 dark:bg-slate-800/40'
          }">
          <div class="flex items-center justify-between gap-2 text-[10px] font-bold">
            <span class="text-rose-600 dark:text-rose-400">${isCustom ? 'Tự lưu' : `HSK ${s.stage}`} · ${esc(s.cat || '')}</span>
            ${best != null ? `<span class="text-emerald-600 dark:text-emerald-400">Cao nhất: ${best}%</span>` : ''}
          </div>
          <div class="font-hanzi text-sm font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">${esc(s.zh)}</div>
          <div class="zh-py-text text-[11px] text-slate-500 dark:text-slate-400 truncate">${esc(s.py || '')}</div>
        </button>`;
    }).join('');
  }

  function renderSpeakingCard() {
    const obj = currentShadowObj();
    if (!obj) return;
    setText('zh-sh-stage', obj.stage ? `HSK ${obj.stage}` : 'Tự nhập');
    setText('zh-sh-cat', obj.cat || 'Giao tiếp');
    const best = progress.shadowBest[obj.id];
    const bestBadge = document.getElementById('zh-sh-best-badge');
    if (bestBadge) {
      bestBadge.classList.toggle('hidden', best == null);
      if (best != null) bestBadge.textContent = `Cao nhất: ${best}%`;
    }

    const wrap = document.getElementById('zh-sh-text-wrap');
    if (wrap) wrap.classList.toggle('dictation-hidden', ui.shadowDictation);
    setText('zh-sh-hanzi', obj.zh || '');
    setText('zh-sh-pinyin', obj.py || '');
    setText('zh-sh-hv', obj.hv ? `Hán-Việt: ${obj.hv}` : '');
    const hvEl = document.getElementById('zh-sh-hv');
    if (hvEl) hvEl.classList.toggle('hidden', !obj.hv);
    setText('zh-sh-vi', obj.vi || '');

    const dBtn = document.getElementById('zh-sh-dict-btn');
    if (dBtn) dBtn.textContent = ui.shadowDictation ? 'Hiện chữ' : 'Ẩn chữ luyện nghe';
  }

  function toggleDictation() {
    ui.shadowDictation = !ui.shadowDictation;
    renderSpeakingCard();
  }

  function revealShadow() {
    if (ui.shadowDictation) {
      ui.shadowDictation = false;
      renderSpeakingCard();
    }
  }

  function speakCurrentShadow(rate) {
    const obj = currentShadowObj();
    if (obj) speakSafe(obj.zh, rate);
  }

  function resetShadowFeedback() {
    const st = document.getElementById('zh-sh-status');
    const pill = document.getElementById('zh-sh-score-pill');
    const diff = document.getElementById('zh-sh-diff');
    const extra = document.getElementById('zh-sh-extra');
    if (st) st.textContent = 'Bấm "Nói thử (zh-CN)" hoặc gõ chữ Hán vào ô bên dưới để chấm từng ký tự.';
    if (pill) pill.classList.add('hidden');
    if (diff) diff.innerHTML = '';
    if (extra) extra.classList.add('hidden');
  }

  function applyShadowScore(spoken) {
    const obj = currentShadowObj();
    if (!obj) return;
    let res;
    if (global.ZhSpeech && typeof global.ZhSpeech.diffHanzi === 'function') {
      res = global.ZhSpeech.diffHanzi(obj.zh, spoken);
    } else {
      const clean = (t) => String(t || '').replace(/[^\u4e00-\u9fff0-9]/g, '');
      const t = clean(obj.zh);
      const s = clean(spoken);
      const chars = Array.from(t).map((ch) => ({ ch, ok: s.includes(ch) }));
      const okCnt = chars.filter((x) => x.ok).length;
      res = { score: chars.length ? Math.round((okCnt / chars.length) * 100) : 0, chars, extra: '' };
    }

    const score = Number(res.score) || 0;
    const pill = document.getElementById('zh-sh-score-pill');
    const diff = document.getElementById('zh-sh-diff');
    const st = document.getElementById('zh-sh-status');
    const extra = document.getElementById('zh-sh-extra');

    if (pill) {
      pill.classList.remove('hidden');
      pill.textContent = `${score}%`;
      pill.className = `px-2.5 py-0.5 rounded-full text-xs font-bold ${
        score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' :
        score >= 50 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
        'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
      }`;
    }
    if (st) st.textContent = `Nhận diện / bạn gõ: "${spoken}"`;
    if (diff) {
      diff.innerHTML = (res.chars || []).map((c) => `
        <span class="px-2 py-0.5 rounded-lg border ${
          c.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
               : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
        }">${esc(c.ch)}</span>`).join('');
    }
    if (extra) {
      if (res.extra) {
        extra.textContent = `Chữ đọc dư: ${res.extra}`;
        extra.classList.remove('hidden');
      } else {
        extra.classList.add('hidden');
      }
    }

    if (obj.id && obj.id !== 'custom') {
      const prev = progress.shadowBest[obj.id];
      if (prev == null || score > prev) progress.shadowBest[obj.id] = score;
    }
    bumpDaily('shadow', 1);
    renderSpeakingList();
    renderSpeakingCard();
  }

  function toggleShadowMic() {
    const btn = document.getElementById('zh-sh-mic-btn');
    if (ui.shadowRecognizer) {
      try { ui.shadowRecognizer.stop(); } catch (_) {}
      ui.shadowRecognizer = null;
      if (btn) btn.textContent = 'Nói thử (zh-CN)';
      return;
    }
    if (!global.ZhSpeech || typeof global.ZhSpeech.createRecognizer !== 'function') {
      toast('Trình duyệt không hỗ trợ nhận diện giọng nói. Bạn có thể gõ chữ hoặc thu âm nghe lại.');
      return;
    }
    const rec = global.ZhSpeech.createRecognizer({
      onResult: (text) => applyShadowScore(text),
      onError: (err) => {
        toast(`Lỗi micro: ${err || 'không nghe rõ'}`);
        if (btn) btn.textContent = 'Nói thử (zh-CN)';
        ui.shadowRecognizer = null;
      },
      onEnd: () => {
        if (btn) btn.textContent = 'Nói thử (zh-CN)';
        ui.shadowRecognizer = null;
      }
    });
    if (!rec) {
      toast('Trình duyệt hiện tại chưa hỗ trợ SpeechRecognition zh-CN.');
      return;
    }
    ui.shadowRecognizer = rec;
    if (btn) btn.textContent = '■ Đang nghe... (bấm dừng)';
    try { rec.start(); } catch (_) {}
  }

  async function toggleAudioRecorder() {
    const btn = document.getElementById('zh-sh-rec-btn');
    const lbl = document.getElementById('zh-sh-rec-label');
    if (ui.shadowRecActive && ui.mediaRecorder) {
      try { ui.mediaRecorder.stop(); } catch (_) {}
      ui.shadowRecActive = false;
      if (btn) btn.classList.remove('recording-pulse');
      if (lbl) lbl.textContent = 'Thu âm nghe lại';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast('Trình duyệt không hỗ trợ ghi âm MediaRecorder.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ui.mediaStream = stream;
      ui.mediaChunks = [];
      const mr = new MediaRecorder(stream);
      ui.mediaRecorder = mr;
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) ui.mediaChunks.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(ui.mediaChunks, { type: mr.mimeType || 'audio/webm' });
        if (ui.audioBlobUrl) URL.revokeObjectURL(ui.audioBlobUrl);
        ui.audioBlobUrl = URL.createObjectURL(blob);
        const wrap = document.getElementById('zh-sh-audio-wrap');
        const player = document.getElementById('zh-sh-audio-player');
        if (player) player.src = ui.audioBlobUrl;
        if (wrap) wrap.classList.remove('hidden');
        bumpDaily('shadow', 1);
        toast('Đã lưu bản ghi tạm trên thiết bị. Bấm Play để tự nghe lại!');
      };
      mr.start();
      ui.shadowRecActive = true;
      if (btn) btn.classList.add('recording-pulse');
      if (lbl) lbl.textContent = 'Dừng ghi âm';
    } catch (_) {
      toast('Không truy cập được micro. Hãy cấp quyền micro cho trình duyệt.');
    }
  }

  function clearRecordedAudio() {
    if (ui.audioBlobUrl) {
      URL.revokeObjectURL(ui.audioBlobUrl);
      ui.audioBlobUrl = null;
    }
    const player = document.getElementById('zh-sh-audio-player');
    const wrap = document.getElementById('zh-sh-audio-wrap');
    if (player) player.removeAttribute('src');
    if (wrap) wrap.classList.add('hidden');
  }

  function checkManualShadow() {
    const val = (document.getElementById('zh-sh-input')?.value || '').trim();
    if (!val) return;
    applyShadowScore(val);
  }

  function useCustomShadow(saveToList = false) {
    const val = (document.getElementById('zh-custom-shadow')?.value || '').trim();
    if (!val) return;
    if (saveToList) {
      const id = `zh_csh_${Date.now()}`;
      customShadow.unshift({ id, stage: 1, cat: 'Tự lưu', zh: val, py: '', hv: '', vi: 'Câu tự lưu để luyện nói' });
      saveCustomShadow();
      ui.shadowStage = 'all';
      ui.shadowCustomText = null;
      ui.shadowIdx = allShadow().findIndex((x) => x.id === id);
      toast('Đã lưu câu vào danh sách Shadowing!');
    } else {
      ui.shadowCustomText = val;
    }
    resetShadowFeedback();
    renderSpeakingList();
    renderSpeakingCard();
  }

  // ==================== TAB 5: ĐỌC & VIẾT (RUBY + GHÉP CÂU) ====================
  function setRwSubMode(mode, check = true) {
    if (!['reading', 'build'].includes(mode)) mode = 'reading';
    ui.rwSub = mode;
    const pRead = document.getElementById('zh-rw-panel-reading');
    const pBuild = document.getElementById('zh-rw-panel-build');
    const bRead = document.getElementById('zh-rw-sub-reading');
    const bBuild = document.getElementById('zh-rw-sub-build');
    if (pRead) pRead.classList.toggle('hidden', mode !== 'reading');
    if (pBuild) pBuild.classList.toggle('hidden', mode !== 'build');
    const on = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm whitespace-nowrap';
    const off = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap';
    if (bRead) bRead.className = mode === 'reading' ? on : off;
    if (bBuild) bBuild.className = mode === 'build' ? on : off;
    if (mode === 'reading') renderReading();
    else renderSentenceBuild();
    if (check) renderStats();
  }

  function selectReading(idx) {
    ui.readingIdx = Number(idx) || 0;
    ui.readingShowVi = false;
    renderReading();
  }

  function toggleReadingVi() {
    ui.readingShowVi = !ui.readingShowVi;
    const box = document.getElementById('zh-rd-translation');
    const btn = document.getElementById('zh-rd-vi-btn');
    if (box) box.classList.toggle('hidden', !ui.readingShowVi);
    if (btn) btn.textContent = ui.readingShowVi ? 'Ẩn bản dịch' : 'Hiện bản dịch Việt';
  }

  function readingFullText(rd) {
    return (rd.paragraphs || []).map((p) => p.map((seg) => seg[0]).join('')).join(' ');
  }

  function speakCurrentReading(rate) {
    const rd = data.readings[ui.readingIdx];
    if (rd) speakSafe(readingFullText(rd), rate);
  }

  function renderReading() {
    const sel = document.getElementById('zh-rd-select');
    if (sel) {
      sel.innerHTML = data.readings.map((r, i) => `<option value="${i}" ${i === ui.readingIdx ? 'selected' : ''}>HSK ${r.stage} · ${esc(r.title)}</option>`).join('');
    }
    const rd = data.readings[ui.readingIdx];
    if (!rd) return;

    setText('zh-rd-stage', `HSK ${rd.stage}`);
    setText('zh-rd-title', rd.title);
    const passageEl = document.getElementById('zh-rd-passage');
    if (passageEl) {
      passageEl.innerHTML = (rd.paragraphs || []).map((p) => {
        const line = p.map(([zh, py]) => py ? `<ruby>${esc(zh)}<rt class="zh-rt">${esc(py)}</rt></ruby>` : `<span>${esc(zh)}</span>`).join('');
        return `<p class="zh-ruby-line font-hanzi text-xl sm:text-2xl leading-[2.4] text-slate-900 dark:text-white">${line}</p>`;
      }).join('');
    }
    setText('zh-rd-translation', rd.vi || '');
    const trBox = document.getElementById('zh-rd-translation');
    const trBtn = document.getElementById('zh-rd-vi-btn');
    if (trBox) trBox.classList.toggle('hidden', !ui.readingShowVi);
    if (trBtn) trBtn.textContent = ui.readingShowVi ? 'Ẩn bản dịch' : 'Hiện bản dịch Việt';

    const vocabEl = document.getElementById('zh-rd-vocab');
    if (vocabEl) {
      vocabEl.innerHTML = (rd.vocab || []).map((v, i) => `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 p-2.5 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-baseline gap-1.5">
              <span class="font-hanzi font-bold text-base">${esc(v.word)}</span>
              <span class="zh-py-text text-[11px] font-semibold text-rose-500">${esc(v.ipa)}</span>
            </div>
            <div class="text-xs text-slate-500 dark:text-slate-400 truncate">${esc(v.meaning)}</div>
          </div>
          <button type="button" onclick="ZhApp.saveReadingVocab(${ui.readingIdx}, ${i})"
            class="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold shrink-0 hover:bg-rose-100">+ SRS</button>
        </div>`).join('');
    }

    const qEl = document.getElementById('zh-rd-questions');
    const savedAns = progress.readingAnswers[rd.id] || {};
    let correctCnt = 0;
    if (qEl) {
      qEl.innerHTML = (rd.questions || []).map((q, qi) => {
        const picked = savedAns[qi];
        const isCorrect = picked != null && Number(picked) === Number(q.answer);
        if (isCorrect) correctCnt++;
        return `
          <div class="rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
            <div class="text-xs sm:text-sm font-bold">${qi + 1}. ${esc(q.q)}</div>
            <div class="space-y-1.5">
              ${(q.options || []).map((opt, oi) => {
                let cls = 'border-slate-200 dark:border-slate-700 hover:border-rose-400';
                if (picked != null) {
                  if (oi === Number(q.answer)) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold';
                  else if (oi === Number(picked)) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300';
                  else cls = 'border-slate-200 dark:border-slate-700 opacity-60';
                }
                return `<button type="button" onclick="ZhApp.answerReading(${qi}, ${oi})"
                  class="w-full text-left px-3 py-2 rounded-xl border text-xs transition-all ${cls}">${esc(opt)}</button>`;
              }).join('')}
            </div>
            ${picked != null ? `<div id="zh-rd-ai-feedback-${qi}" class="text-[11px] rounded-xl px-2.5 py-1.5 ${isCorrect ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'}">${isCorrect ? '✓ Đúng! ' : 'Chưa đúng. '}${esc(q.explain || '')}</div>` : ''}
          </div>`;
      }).join('');

      if (window.LanguageParkAI) {
        (rd.questions || []).forEach((q, qi) => {
          const picked = savedAns[qi];
          if (picked == null || Number(picked) === Number(q.answer)) return;
          const feedback = document.getElementById(`zh-rd-ai-feedback-${qi}`);
          const host = feedback && feedback.parentElement;
          if (!host) return;
          window.LanguageParkAI.mountExplainButton(host, {
            course: 'zh', activity: 'reading', question: q.q,
            selectedAnswer: q.options[picked], correctAnswer: q.options[Number(q.answer)],
            lessonExplanation: q.explain || '',
            sourceText: (rd.paragraphs || []).map((paragraph) =>
              Array.isArray(paragraph)
                ? paragraph.map((pair) => Array.isArray(pair) ? pair[0] : '').join('')
                : ''
            ).join('\n'),
            relatedContent: rd.title || ''
          });
        });
      }
    }
    setText('zh-rd-score', `${correctCnt}/${(rd.questions || []).length} đúng`);
  }

  function answerReading(qi, oi) {
    const rd = data.readings[ui.readingIdx];
    if (!rd) return;
    if (!progress.readingAnswers[rd.id]) progress.readingAnswers[rd.id] = {};
    const firstTime = progress.readingAnswers[rd.id][qi] == null;
    progress.readingAnswers[rd.id][qi] = oi;
    if (firstTime) bumpDaily('practice', 1);
    else saveProgress();
    renderReading();
  }

  function saveReadingVocab(rdIdx, vIdx) {
    const rd = data.readings[rdIdx];
    if (!rd || !rd.vocab || !rd.vocab[vIdx]) return;
    const v = rd.vocab[vIdx];
    if (allCards().some((c) => c.word === v.word)) {
      toast(`Từ "${v.word}" đã có trong Flashcard SRS!`);
      return;
    }
    customCards.unshift({
      id: `zh_custom_${Date.now()}`,
      stage: rd.stage,
      word: v.word,
      ipa: v.ipa || '',
      meaning: v.meaning || '',
      example: v.example || '',
      examplePy: '',
      exampleVi: v.exampleVi || ''
    });
    saveCustomCards();
    renderStats();
    toast(`Đã lưu "${v.word}" vào Flashcard SRS!`);
  }

  // Sub-tab: Ghép câu & Viết tự do
  function getFilteredBuildList() {
    return data.sentenceBuild.filter((b) => ui.buildStage === 'all' || String(b.stage) === String(ui.buildStage));
  }

  function setBuildStage(val) {
    ui.buildStage = val || 'all';
    ui.buildIdx = 0;
    ui.buildPicked = [];
    ui.buildChecked = null;
    renderSentenceBuild();
  }

  function pickBuildToken(tokenIdx) {
    if (ui.buildPicked.includes(tokenIdx)) return;
    ui.buildPicked.push(tokenIdx);
    ui.buildChecked = null;
    renderSentenceBuild();
  }

  function removeBuildToken(pos) {
    ui.buildPicked.splice(pos, 1);
    ui.buildChecked = null;
    renderSentenceBuild();
  }

  function clearBuild() {
    ui.buildPicked = [];
    ui.buildChecked = null;
    renderSentenceBuild();
  }

  function checkBuild() {
    const list = getFilteredBuildList();
    const item = list[ui.buildIdx];
    if (!item) return;
    const built = ui.buildPicked.map((i) => item.tokens[i].zh);
    const ok = built.join('') === item.answer.join('');
    ui.buildChecked = ok ? 'ok' : 'wrong';
    if (ok && !progress.sentenceSolved.includes(item.id)) {
      progress.sentenceSolved.push(item.id);
      bumpDaily('practice', 1);
    } else if (ok) {
      bumpDaily('practice', 1);
    }
    renderSentenceBuild();
    if (ok) speakSafe(item.answer.join(''), progress.speechRate);
  }

  function revealBuildAnswer() {
    const list = getFilteredBuildList();
    const item = list[ui.buildIdx];
    if (!item) return;
    const used = new Set();
    ui.buildPicked = item.answer.map((ans) => {
      const idx = item.tokens.findIndex((t, i) => t.zh === ans && !used.has(i));
      used.add(idx);
      return idx;
    });
    ui.buildChecked = 'ok';
    renderSentenceBuild();
    speakSafe(item.answer.join(''), progress.speechRate);
  }

  function nextBuild() {
    const list = getFilteredBuildList();
    if (!list.length) return;
    ui.buildIdx = (ui.buildIdx + 1) % list.length;
    ui.buildPicked = [];
    ui.buildChecked = null;
    renderSentenceBuild();
  }

  function renderSentenceBuild() {
    const list = getFilteredBuildList();
    const item = list[ui.buildIdx];
    const stSel = document.getElementById('zh-bd-stage');
    if (stSel && stSel.value !== ui.buildStage) stSel.value = ui.buildStage;
    setText('zh-bd-progress', `Câu ${list.length ? ui.buildIdx + 1 : 0} / ${list.length} · Đã giải đúng ${progress.sentenceSolved.length}/${data.sentenceBuild.length}`);
    if (!item) return;

    setText('zh-bd-level', `HSK ${item.stage}`);
    setText('zh-bd-vi', item.vi);

    const dropEl = document.getElementById('zh-bd-answer-zone');
    if (dropEl) {
      dropEl.innerHTML = ui.buildPicked.length
        ? ui.buildPicked.map((tIdx, pos) => {
            const t = item.tokens[tIdx];
            return `<button type="button" onclick="ZhApp.removeBuildToken(${pos})"
              class="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-hanzi text-base sm:text-lg font-bold shadow-sm hover:bg-rose-700 flex flex-col items-center leading-tight">
              <span>${esc(t.zh)}</span>
              <span class="zh-py-text text-[10px] font-medium opacity-85">${esc(t.py)}</span>
            </button>`;
          }).join('')
        : '<span class="text-xs text-slate-400">Chạm các khối từ bên dưới để xếp thành câu đúng...</span>';
    }

    const bankEl = document.getElementById('zh-bd-bank');
    if (bankEl) {
      bankEl.innerHTML = item.tokens.map((t, i) => {
        const used = ui.buildPicked.includes(i);
        return `<button type="button" onclick="ZhApp.pickBuildToken(${i})" ${used ? 'disabled' : ''}
          class="px-3.5 py-2 rounded-xl border text-center transition-all flex flex-col items-center leading-tight ${
            used
              ? 'opacity-30 border-dashed border-slate-300 dark:border-slate-700 cursor-not-allowed'
              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 hover:border-rose-500 shadow-xs active:scale-95'
          }">
          <span class="font-hanzi text-base sm:text-lg font-bold">${esc(t.zh)}</span>
          <span class="zh-py-text text-[10px] text-rose-500 font-medium">${esc(t.py)}</span>
        </button>`;
      }).join('');
    }

    const fb = document.getElementById('zh-bd-feedback');
    if (fb) {
      if (!ui.buildChecked) {
        fb.classList.add('hidden');
      } else {
        fb.classList.remove('hidden');
        const ok = ui.buildChecked === 'ok';
        fb.className = ok
          ? 'rounded-2xl p-3.5 text-xs sm:text-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
          : 'rounded-2xl p-3.5 text-xs sm:text-sm bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200';
        fb.innerHTML = ok
          ? `<b>✓ Chính xác!</b> <span class="font-hanzi font-bold ml-1">${esc(item.answer.join(''))}</span><br/><span class="text-xs opacity-90">${esc(item.note)}</span>`
          : `<b>Chưa đúng trật tự.</b> Gợi ý: ${esc(item.note)}`;
      }
    }

    const draftEl = document.getElementById('zh-free-write');
    if (draftEl && draftEl.value !== (progress.writingDrafts.free || '')) {
      draftEl.value = progress.writingDrafts.free || '';
    }
    updateFreeWriteCount();
  }

  let freeDraftTimer = null;
  function onFreeWriteInput() {
    const val = document.getElementById('zh-free-write')?.value || '';
    progress.writingDrafts.free = val;
    updateFreeWriteCount();
    clearTimeout(freeDraftTimer);
    freeDraftTimer = setTimeout(() => {
      saveProgress();
      const s = document.getElementById('zh-free-write-saved');
      if (s) {
        s.style.opacity = '1';
        setTimeout(() => { s.style.opacity = '0'; }, 1200);
      }
    }, 450);
  }

  function updateFreeWriteCount() {
    const val = document.getElementById('zh-free-write')?.value || '';
    const hanziCount = (val.match(/[\u4e00-\u9fff]/g) || []).length;
    setText('zh-free-write-count', `${hanziCount} chữ Hán`);
  }

  function speakFreeWrite() {
    const val = (document.getElementById('zh-free-write')?.value || '').trim();
    if (!val) {
      toast('Hãy gõ vài câu tiếng Trung trước khi nghe.');
      return;
    }
    speakSafe(val, progress.speechRate);
  }

  // ==================== TAB 6: DỮ LIỆU, SAO LƯU & MỤC TIÊU NGÀY ====================
  function renderDataTab() {
    setText('zh-data-lessons', `${progress.completedLessons.length}/${allLessons().length}`);
    setText('zh-data-cards', `${allCards().length} (${customCards.length} tự thêm)`);
    setText('zh-data-shadow', `${allShadow().length} (${customShadow.length} tự lưu)`);
    setText('zh-data-srs', `${Object.keys(progress.srs).length} thẻ đã xếp lịch`);

    const gc = document.getElementById('zh-goal-in-cards');
    const gs = document.getElementById('zh-goal-in-shadow');
    const gp = document.getElementById('zh-goal-in-practice');
    if (gc) gc.value = progress.dailyGoals.cards || 10;
    if (gs) gs.value = progress.dailyGoals.shadow || 3;
    if (gp) gp.value = progress.dailyGoals.practice || 1;

    const customWrap = document.getElementById('zh-custom-items-list');
    if (customWrap) {
      const items = [
        ...customCards.map((c) => ({ kind: 'card', id: c.id, label: `[Thẻ] ${c.word} — ${c.meaning}` })),
        ...customShadow.map((s) => ({ kind: 'shadow', id: s.id, label: `[Speaking] ${s.zh}` })),
        ...customLessons.map((l) => ({ kind: 'lesson', id: l.id, label: `[Bài học] ${l.title}` }))
      ];
      customWrap.innerHTML = items.length
        ? items.map((it) => `
            <div class="flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-xs">
              <span class="truncate font-medium">${esc(it.label)}</span>
              <button type="button" onclick="ZhApp.deleteCustomItem('${it.kind}','${esc(it.id)}')" class="text-rose-600 dark:text-rose-400 font-bold shrink-0 hover:underline">Xóa</button>
            </div>`).join('')
        : '<div class="text-xs text-slate-400 py-2">Chưa có nội dung tự thêm nào.</div>';
    }
  }

  function saveDailyGoalsForm() {
    const cards = Math.max(1, Math.min(200, Number(document.getElementById('zh-goal-in-cards')?.value) || 10));
    const shadow = Math.max(1, Math.min(50, Number(document.getElementById('zh-goal-in-shadow')?.value) || 3));
    const practice = Math.max(1, Math.min(20, Number(document.getElementById('zh-goal-in-practice')?.value) || 1));
    progress.dailyGoals = { cards, shadow, practice };
    saveProgress();
    renderDailyGoal();
    toast('Đã cập nhật mục tiêu mỗi ngày!');
  }

  function deleteCustomItem(kind, id) {
    if (kind === 'card') {
      customCards = customCards.filter((x) => x.id !== id);
      delete progress.srs[id];
      saveCustomCards();
      saveProgress();
    } else if (kind === 'shadow') {
      customShadow = customShadow.filter((x) => x.id !== id);
      saveCustomShadow();
    } else if (kind === 'lesson') {
      customLessons = customLessons.filter((x) => x.id !== id);
      saveCustomLessons();
    }
    renderStats();
    renderDataTab();
    toast('Đã xóa mục tự thêm.');
  }

  function buildBackupPayload() {
    return {
      app: 'hsk-path',
      version: 2,
      exportedAt: new Date().toISOString(),
      progress,
      customCards,
      customShadow,
      customLessons
    };
  }

  function exportJsonFile() {
    const json = JSON.stringify(buildBackupPayload(), null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hsk-path-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Đã tải file sao lưu JSON tiếng Trung!');
  }

  function copyBackupJson() {
    const json = JSON.stringify(buildBackupPayload(), null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).then(() => toast('Đã sao chép JSON vào clipboard!')).catch(() => toast('Không sao chép tự động được — hãy tải file JSON.'));
    } else {
      const ta = document.getElementById('zh-import-textarea');
      if (ta) { ta.value = json; ta.select(); }
      toast('Đã đưa JSON vào ô nhập bên dưới để bạn sao chép.');
    }
  }

  function copySamplePrompt() {
    const sample = `Hãy tạo JSON đúng chuẩn để nhập vào HSK Path theo cấu trúc sau (chỉ trả về JSON thuần):
{
  "customCards": [
    {"stage": 2, "word": "超市", "ipa": "chāoshì", "meaning": "siêu thị (HV: siêu thị)", "example": "我去超市买苹果。", "examplePy": "Wǒ qù chāoshì mǎi píngguǒ.", "exampleVi": "Tôi đi siêu thị mua táo."}
  ],
  "customShadow": [
    {"stage": 2, "cat": "Mua sắm", "zh": "请问附近有超市吗？", "py": "Qǐngwèn fùjìn yǒu chāoshì ma?", "hv": "Thỉnh vấn phụ cận hữu siêu thị ma?", "vi": "Xin hỏi gần đây có siêu thị không?"}
  ]
}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(sample).then(() => toast('Đã copy Prompt mẫu tạo từ vựng HSK!')).catch(() => {});
    }
  }

  function handleImportFile(event) {
    const file = event.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ta = document.getElementById('zh-import-textarea');
      if (ta) ta.value = String(reader.result || '');
      toast(`Đã nạp file "${file.name}". Chọn Gộp hoặc Khôi phục!`);
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  }

  function importJsonData(mode = 'merge') {
    const raw = (document.getElementById('zh-import-textarea')?.value || '').trim();
    if (!raw) {
      toast('Vui lòng dán JSON hoặc chọn file .json trước.');
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      toast('JSON không hợp lệ! Hãy kiểm tra dấu phẩy/ngoặc.');
      return;
    }
    const doApply = () => {
      if (mode === 'restore' && parsed.progress) {
        progress = { ...defaultProgress(), ...parsed.progress };
        customCards = Array.isArray(parsed.customCards) ? parsed.customCards : [];
        customShadow = Array.isArray(parsed.customShadow) ? parsed.customShadow : [];
        customLessons = Array.isArray(parsed.customLessons) ? parsed.customLessons : [];
      } else {
        if (parsed.progress) {
          const cl = Array.isArray(parsed.progress.completedLessons) ? parsed.progress.completedLessons : [];
          progress.completedLessons = Array.from(new Set([...progress.completedLessons, ...cl]));
          progress.srs = { ...progress.srs, ...(parsed.progress.srs || {}) };
          progress.shadowBest = { ...progress.shadowBest, ...(parsed.progress.shadowBest || {}) };
        }
        const incomingCards = Array.isArray(parsed.customCards) ? parsed.customCards : (Array.isArray(parsed.flashcards) ? parsed.flashcards : []);
        incomingCards.forEach((c) => {
          if (!c || !c.word || !c.meaning) return;
          if (!allCards().some((x) => x.word === c.word)) {
            customCards.unshift({
              id: c.id && String(c.id).startsWith('zh_custom_') ? c.id : `zh_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              stage: Number(c.stage) || 1, word: c.word, ipa: c.ipa || '', meaning: c.meaning,
              example: c.example || '', examplePy: c.examplePy || '', exampleVi: c.exampleVi || ''
            });
          }
        });
        const incomingShadow = Array.isArray(parsed.customShadow) ? parsed.customShadow : [];
        incomingShadow.forEach((s) => {
          if (!s || !s.zh) return;
          if (!allShadow().some((x) => x.zh === s.zh)) {
            customShadow.unshift({
              id: s.id && String(s.id).startsWith('zh_csh_') ? s.id : `zh_csh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              stage: Number(s.stage) || 1, cat: s.cat || 'Nhập JSON', zh: s.zh, py: s.py || '', hv: s.hv || '', vi: s.vi || ''
            });
          }
        });
        const incomingLessons = Array.isArray(parsed.customLessons) ? parsed.customLessons : [];
        incomingLessons.forEach((l) => {
          if (!l || !l.title) return;
          if (!allLessons().some((x) => x.title === l.title)) {
            customLessons.push({ ...l, id: l.id || `zh_cl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, stage: Number(l.stage) || 1 });
          }
        });
      }
      saveProgress();
      saveCustomCards();
      saveCustomShadow();
      saveCustomLessons();
      applyPinyinClass();
      renderSpeedButtons();
      renderStats();
      renderDailyGoal();
      renderRoadmap();
      renderDataTab();
      toast(mode === 'restore' ? 'Đã khôi phục toàn bộ dữ liệu tiếng Trung!' : 'Đã gộp dữ liệu JSON thành công!');
    };
    if (mode === 'restore') {
      openConfirm('Khôi phục toàn bộ?', 'Dữ liệu tiếng Trung hiện tại trên máy sẽ được thay thế bằng bản sao lưu này (không ảnh hưởng IELTS).', doApply, 'Khôi phục');
    } else {
      doApply();
    }
  }

  function resetAllData() {
    openConfirm('Đặt lại dữ liệu tiếng Trung?', 'Thao tác này xóa tiến độ SRS, bài đã học, bản nháp và thẻ tự thêm của HSK Path (không ảnh hưởng IELTS Path).', () => {
      progress = defaultProgress();
      customCards = [];
      customShadow = [];
      customLessons = [];
      saveProgress();
      saveCustomCards();
      saveCustomShadow();
      saveCustomLessons();
      applyPinyinClass();
      renderSpeedButtons();
      renderStats();
      renderDailyGoal();
      renderRoadmap();
      renderFlashcard();
      renderDataTab();
      toast('Đã đặt lại toàn bộ dữ liệu tiếng Trung.');
    }, 'Đặt lại ngay');
  }

  // ==================== TÀI KHOẢN & NEON ====================
  function renderAuthPill() {
    const dot = document.getElementById('zh-auth-dot');
    const avatar = document.getElementById('zh-auth-avatar');
    const lbl = document.getElementById('zh-auth-label');
    const pill = document.getElementById('zh-auth-pill');
    if (ui.neonUser) {
      const name = ui.neonUser.name || ui.neonUser.email || 'Học viên';
      const init = initialsFromName(name);
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 absolute -bottom-0.5 -right-0.5';
      if (avatar) {
        avatar.textContent = init;
        avatar.classList.remove('hidden');
      }
      if (lbl) lbl.textContent = name;
      if (pill) pill.title = `Tài khoản: ${name} (${ui.neonUser.email || ''})`;
    } else {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-slate-400 shrink-0';
      if (avatar) avatar.classList.add('hidden');
      if (lbl) lbl.textContent = 'Đăng nhập';
      if (pill) pill.title = 'Đăng nhập tài khoản để đồng bộ';
    }
  }

  async function initSessionAndNeon() {
    const hasHint = (() => {
      try { return localStorage.getItem(AUTH_HINT_KEY) === '1'; } catch (_) { return false; }
    })();
    if (hasHint) renderAuthPill();

    if (!global.NeonClient) return;
    try {
      if (typeof global.NeonClient.getSession === 'function') {
        const s = await global.NeonClient.getSession();
        if (s && s.user) {
          ui.neonUser = s.user;
          try { localStorage.setItem(AUTH_HINT_KEY, '1'); } catch (_) {}
          renderAuthPill();
          if (typeof global.NeonClient.loadZhState === 'function') {
            const remoteState = await global.NeonClient.loadZhState(s.user.id);
            if (remoteState && remoteState.progress) {
              progress = { ...defaultProgress(), ...remoteState.progress };
              if (Array.isArray(remoteState.customCards)) customCards = remoteState.customCards;
              if (Array.isArray(remoteState.customShadow)) customShadow = remoteState.customShadow;
              if (Array.isArray(remoteState.customLessons)) customLessons = remoteState.customLessons;
              writeJson(PROGRESS_KEY, progress);
              writeJson(CUSTOM_CARDS_KEY, customCards);
              writeJson(CUSTOM_SHADOW_KEY, customShadow);
              writeJson(CUSTOM_LESSONS_KEY, customLessons);
              applyPinyinClass();
              renderStats();
              renderDailyGoal();
              renderRoadmap();
              renderFlashcard();
            }
          }
        }
      }
      if (typeof global.NeonClient.fetchSharedContent === 'function') {
        const remote = await global.NeonClient.fetchSharedContent({ language: 'zh' });
        if (remote) {
          if (Array.isArray(remote.lessons)) {
            remote.lessons.forEach((l) => {
              if (!data.lessons.some((x) => x.id === l.id)) data.lessons.push(l);
            });
          }
          if (Array.isArray(remote.flashcards)) {
            remote.flashcards.forEach((c) => {
              if (!data.flashcards.some((x) => x.id === c.id)) data.flashcards.push(c);
            });
          }
          renderStats();
          renderRoadmap();
          renderFlashcard();
        }
      }
    } catch (_) {}
  }

  function checkVoiceBanner() {
    const banner = document.getElementById('zh-voice-banner');
    if (!banner || !global.ZhSpeech || typeof global.ZhSpeech.checkSupport !== 'function') return;
    const info = global.ZhSpeech.checkSupport();
    if (!info.hasTts) {
      banner.textContent = 'Trình duyệt hiện tại không hỗ trợ giọng đọc TTS tiếng Trung (zh-CN). Bạn vẫn có thể học bình thường bằng văn bản, Pinyin, tập viết nét và quiz.';
      banner.classList.remove('hidden');
    } else if (info.voicesLoaded && !info.hasChineseVoice) {
      banner.textContent = 'Thiết bị chưa cài gói giọng đọc tiếng Trung (zh-CN). Trên Windows/Android hãy bật gói giọng Chinese (Simplified) để phát âm chuẩn hơn.';
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  function initKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (ui.tab !== 'flashcards' || ui.cardView !== 'study') return;
      if (e.code === 'Space') { e.preventDefault(); flipCard(); }
      else if (e.key === '1') rateCard('hard');
      else if (e.key === '2') rateCard('good');
      else if (e.key === '3') rateCard('easy');
      else if (e.key === 'ArrowRight') nextCard();
      else if (e.key === 'ArrowLeft') prevCard();
    });
  }

  function init() {
    loadState();
    applyPinyinClass();
    renderSpeedButtons();
    renderAuthPill();
    renderStats();
    renderDailyGoal();
    renderRoadmap();
    bindCardSwipe();
    initKeyboard();
    setPinyinSubMode('table', false);
    switchTab('roadmap');
    checkVoiceBanner();
    if ('speechSynthesis' in global) {
      global.speechSynthesis.addEventListener?.('voiceschanged', checkVoiceBanner);
    }
    initSessionAndNeon();
  }

  global.ZhApp = {
    switchTab, toggleDarkMode, setSpeechRate, togglePinyinMode, toggleFrontPinyinCheckbox,
    setStageFilter, openLesson, closeLesson, answerLessonQuiz, toggleLessonDone,
    setPinyinSubMode, selectPinyinItem,
    loadCharIntoPad, applyPadInput, togglePadGuide, undoPadStroke, clearPad, speakPadChar, openPadStrokeOrder,
    setCardView, setCardMode, setCardStage, flipCard, nextCard, prevCard, rateCard,
    speakCurrentWord, speakCurrentExample, toggleAddCardForm, editCurrentCustomCard, addCustomCard, deleteCurrentCustomCard, renderCardList,
    setShadowStage, selectShadowById, randomShadow, toggleDictation, revealShadow, speakCurrentShadow,
    toggleShadowMic, toggleAudioRecorder, clearRecordedAudio, checkManualShadow, useCustomShadow,
    setRwSubMode, selectReading, toggleReadingVi, speakCurrentReading, answerReading, saveReadingVocab,
    setBuildStage, pickBuildToken, removeBuildToken, clearBuild, checkBuild, revealBuildAnswer, nextBuild,
    onFreeWriteInput, speakFreeWrite,
    saveDailyGoalsForm, deleteCustomItem, exportJsonFile, copyBackupJson, copySamplePrompt, handleImportFile, importJsonData, resetAllData,
    closeConfirm, speakSafe, renderRadicals
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
