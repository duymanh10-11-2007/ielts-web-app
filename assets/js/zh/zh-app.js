(function (global) {
  'use strict';

  const PROGRESS_KEY = 'zh_progress_v1';
  const CUSTOM_CARDS_KEY = 'zh_custom_cards_v1';
  const DARK_KEY = 'zh_dark_mode';

  const SRS_STEPS = [1, 3, 7, 14, 30];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDays(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  const data = {
    stages: global.ZH_DATA?.stages || [],
    lessons: (global.ZH_DATA?.lessons || []).slice(),
    flashcards: (global.ZH_DATA?.flashcards || []).slice(),
    shadowing: (global.ZH_DATA?.shadowing || []).slice(),
    pinyin: global.ZH_DATA?.pinyin || { tones: [], initials: [], finals: [], sandhi: [] }
  };

  let customCards = readJson(CUSTOM_CARDS_KEY, []);
  let progress = readJson(PROGRESS_KEY, {
    completedLessons: [],
    srs: {},
    streak: { count: 0, lastDate: '' },
    quizAnswers: {},
    speechRate: 1.0
  });

  const ui = {
    tab: 'roadmap',
    stageFilter: 'all',
    cardView: 'study',
    cardMode: 'due',
    cardIdx: 0,
    cardFlipped: false,
    pinyinSub: 'shadow',
    shadowIdx: 0,
    shadowHidden: false,
    customShadowText: null,
    selectedPyItem: null,
    activeLessonId: null,
    recognizer: null,
    isListening: false
  };

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('zh-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function saveProgress() {
    writeJson(PROGRESS_KEY, progress);
  }

  function markStudiedToday() {
    const today = todayStr();
    if (progress.streak.lastDate === today) return;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    progress.streak.count = progress.streak.lastDate === yesterday ? (progress.streak.count || 0) + 1 : 1;
    progress.streak.lastDate = today;
    saveProgress();
  }

  function allCards() {
    return data.flashcards.concat(customCards);
  }

  function isDue(cardId) {
    const m = progress.srs[cardId];
    if (!m || !m.nextDue) return true;
    return m.nextDue <= todayStr();
  }

  function isMastered(cardId) {
    return (progress.srs[cardId]?.interval || 0) >= 7;
  }

  function filteredCards() {
    return allCards().filter((c) => {
      if (ui.cardMode === 'due') return isDue(c.id);
      if (ui.cardMode === 'learning') return !isMastered(c.id);
      if (ui.cardMode === 'mastered') return isMastered(c.id);
      return true;
    });
  }

  function renderStats() {
    const cards = allCards();
    const mastered = cards.filter((c) => isMastered(c.id)).length;
    const due = cards.filter((c) => isDue(c.id)).length;
    const done = data.lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
    const totalLessons = data.lessons.length;
    const pct = totalLessons ? Math.round((done / totalLessons) * 100) : 0;

    document.getElementById('zh-stat-mastered').textContent = mastered;
    document.getElementById('zh-stat-total-cards').textContent = `/ ${cards.length}`;
    document.getElementById('zh-stat-due-note').textContent = due > 0 ? `${due} thẻ cần ôn` : 'Đã ôn hết hôm nay';

    document.getElementById('zh-stat-lessons').textContent = done;
    document.getElementById('zh-stat-total-lessons').textContent = `/ ${totalLessons}`;
    document.getElementById('zh-stat-lessons-bar').style.width = `${pct}%`;

    document.getElementById('zh-stat-streak').textContent = progress.streak.count || 0;
    document.getElementById('zh-stat-streak-note').textContent = progress.streak.lastDate === todayStr()
      ? 'Đã giữ chuỗi hôm nay'
      : 'Học 1 bài để giữ chuỗi';

    const badge = document.getElementById('zh-nav-due-badge');
    if (due > 0) {
      badge.textContent = due > 99 ? '99+' : String(due);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function updateSpeedButtons() {
    const isSlow = progress.speechRate === 0.75;
    const active = 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm';
    const idle = 'text-slate-500 dark:text-slate-400';
    document.getElementById('zh-speed-075').className = `px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${isSlow ? active : idle}`;
    document.getElementById('zh-speed-100').className = `px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${!isSlow ? active : idle}`;
  }

  function setSpeechRate(rate) {
    progress.speechRate = rate === 0.75 ? 0.75 : 1.0;
    saveProgress();
    updateSpeedButtons();
    toast(`Tốc độ đọc: ${progress.speechRate}x`);
  }

  function toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem(DARK_KEY, isDark ? '1' : '0'); } catch (_) {}
  }

  function switchTab(tab) {
    ui.tab = tab;
    document.querySelectorAll('.zh-tab-panel').forEach((el) => el.classList.add('hidden'));
    const target = document.getElementById(`zh-tab-${tab}`);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.zh-nav-btn').forEach((btn) => {
      const active = btn.getAttribute('data-zh-nav') === tab;
      btn.className = `zh-nav-btn px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
        active
          ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
      }`;
    });

    document.querySelectorAll('.zh-mob-btn').forEach((btn) => {
      const active = btn.getAttribute('data-zh-nav') === tab;
      btn.className = `zh-mob-btn px-3 py-1.5 rounded-xl text-xs font-semibold ${
        active ? 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
      }`;
    });

    if (tab === 'flashcards') {
      renderFlashcard();
      if (ui.cardView === 'list') renderCardList();
    } else if (tab === 'pinyin') {
      renderShadowing();
      renderPinyinTable();
    }
  }

  // -------------------- TAB 1: ROADMAP --------------------
  function setStageFilter(stageId) {
    ui.stageFilter = stageId;
    renderRoadmap();
  }

  function renderRoadmap() {
    const pills = document.getElementById('zh-stage-pills');
    const items = [{ id: 'all', label: 'Tất cả' }].concat(data.stages.map((s) => ({ id: s.id, label: s.label })));
    pills.innerHTML = items.map((p) => {
      const active = String(ui.stageFilter) === String(p.id);
      return `<button type="button" onclick="ZhApp.setStageFilter('${p.id}')" class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
        active ? 'bg-rose-600 text-white shadow-sm' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
      }">${esc(p.label)}</button>`;
    }).join('');

    const stagesToShow = data.stages.filter((s) => ui.stageFilter === 'all' || String(s.id) === String(ui.stageFilter));
    const container = document.getElementById('zh-roadmap-container');

    container.innerHTML = stagesToShow.map((st) => {
      const lessons = data.lessons.filter((l) => Number(l.stage) === Number(st.id));
      return `
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300">${esc(st.label)}</span>
              <h2 class="text-base sm:text-lg font-bold mt-1">${esc(st.title)}</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${esc(st.desc)}</p>
            </div>
            <span class="text-xs font-semibold text-slate-400">${lessons.length} bài</span>
          </div>
          ${lessons.length === 0 ? `
            <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-500 dark:text-slate-400">
              Nội dung cấp độ này đang để trống — bạn có thể thêm từ vựng tự học trong tab <b>Từ vựng SRS</b> hoặc nạp dữ liệu vào Neon với <code>language = 'zh'</code>.
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${lessons.map((l) => {
                const isDone = progress.completedLessons.includes(l.id);
                return `
                  <button type="button" onclick="ZhApp.openLesson('${esc(l.id)}')"
                    class="text-left rounded-2xl p-4 border transition-all hover:shadow-md ${
                      isDone
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/70 hover:border-rose-300'
                    }">
                    <div class="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span class="text-rose-600 dark:text-rose-400">${esc(l.tag || 'Bài học')}</span>
                      <span class="${isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${isDone ? '✓ Đã xong' : esc(l.duration || '')}</span>
                    </div>
                    <div class="font-bold text-sm mt-1.5 text-slate-900 dark:text-white">${esc(l.title)}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">${esc(l.summary || '')}</div>
                  </button>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }).join('');
  }

  function openLesson(id) {
    const l = data.lessons.find((x) => x.id === id);
    if (!l) return;
    ui.activeLessonId = id;
    document.getElementById('zh-modal-tag').textContent = `HSK ${l.stage} · ${l.tag || 'Bài học'} · ${l.duration || ''}`;
    document.getElementById('zh-modal-title').textContent = l.title;

    const body = document.getElementById('zh-modal-body');
    const kpHtml = (l.keyPoints || []).map((k) => `<li class="leading-relaxed">${esc(k)}</li>`).join('');
    const exHtml = (l.examples || []).map((ex) => {
      const zhText = ex.zh || ex.en || '';
      const pyText = ex.py || ex.ipa || '';
      const viText = ex.vi || '';
      return `
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 flex items-start justify-between gap-3">
          <div class="space-y-0.5 min-w-0">
            <div class="font-hanzi text-lg font-bold text-slate-900 dark:text-white">${esc(zhText)}</div>
            <div class="text-xs font-medium text-rose-600 dark:text-rose-400">${esc(pyText)}</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">${esc(viText)}</div>
          </div>
          <button type="button" onclick="ZhSpeech.speak('${esc(zhText).replace(/'/g, '')}', ${progress.speechRate})"
            class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold shrink-0 hover:bg-rose-50">Nghe</button>
        </div>
      `;
    }).join('');

    const quizHtml = (l.quiz || []).map((q, qi) => {
      const picked = progress.quizAnswers[`${l.id}_${qi}`];
      return `
        <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
          <div class="font-semibold text-sm">${qi + 1}. ${esc(q.q)}</div>
          <div class="grid grid-cols-1 gap-1.5">
            ${(q.options || []).map((opt, oi) => {
              let cls = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-rose-400';
              if (picked !== undefined) {
                if (oi === q.answer) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300';
                else if (oi === picked) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-700 dark:text-rose-300';
              }
              return `<button type="button" onclick="ZhApp.answerQuiz('${esc(l.id)}', ${qi}, ${oi})" class="text-left px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors ${cls}">${esc(opt)}</button>`;
            }).join('')}
          </div>
          ${picked !== undefined && q.explain ? `<div class="text-xs text-slate-500 dark:text-slate-400 pt-1">💡 ${esc(q.explain)}</div>` : ''}
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <p class="text-slate-600 dark:text-slate-300">${esc(l.summary || '')}</p>
      ${kpHtml ? `<div class="space-y-1.5"><h3 class="font-bold text-slate-900 dark:text-white">Điểm cần nhớ</h3><ul class="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">${kpHtml}</ul></div>` : ''}
      ${exHtml ? `<div class="space-y-2"><h3 class="font-bold text-slate-900 dark:text-white">Ví dụ nghe mẫu</h3>${exHtml}</div>` : ''}
      ${quizHtml ? `<div class="space-y-2.5"><h3 class="font-bold text-slate-900 dark:text-white">Quiz nhanh</h3>${quizHtml}</div>` : ''}
    `;

    const done = progress.completedLessons.includes(l.id);
    const doneBtn = document.getElementById('zh-modal-done-btn');
    doneBtn.textContent = done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành';
    doneBtn.onclick = () => toggleLessonDone(l.id);

    document.getElementById('zh-lesson-modal').classList.remove('hidden');
  }

  function answerQuiz(lessonId, qIdx, oIdx) {
    progress.quizAnswers[`${lessonId}_${qIdx}`] = oIdx;
    markStudiedToday();
    saveProgress();
    openLesson(lessonId);
    renderStats();
  }

  function toggleLessonDone(id) {
    const idx = progress.completedLessons.indexOf(id);
    if (idx >= 0) progress.completedLessons.splice(idx, 1);
    else {
      progress.completedLessons.push(id);
      markStudiedToday();
      toast('Đã hoàn thành bài học!');
    }
    saveProgress();
    renderStats();
    renderRoadmap();
    openLesson(id);
  }

  function closeLesson() {
    document.getElementById('zh-lesson-modal').classList.add('hidden');
  }

  // -------------------- TAB 2: FLASHCARDS --------------------
  function setCardView(view) {
    ui.cardView = view;
    const isStudy = view === 'study';
    document.getElementById('zh-fc-study-panel').classList.toggle('hidden', !isStudy);
    document.getElementById('zh-fc-list-panel').classList.toggle('hidden', isStudy);
    const active = 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm';
    const idle = 'text-slate-600 dark:text-slate-400';
    document.getElementById('zh-fc-view-study').className = `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isStudy ? active : idle}`;
    document.getElementById('zh-fc-view-list').className = `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${!isStudy ? active : idle}`;
    if (isStudy) renderFlashcard();
    else renderCardList();
  }

  function setCardMode(mode) {
    ui.cardMode = mode;
    ui.cardIdx = 0;
    ui.cardFlipped = false;
    renderFlashcard();
  }

  function nextIntervals(cardId) {
    const cur = progress.srs[cardId]?.interval || 0;
    const stepIdx = SRS_STEPS.findIndex((d) => d > cur);
    const good = stepIdx >= 0 ? SRS_STEPS[stepIdx] : 30;
    const easy = stepIdx >= 0 ? SRS_STEPS[Math.min(stepIdx + 1, SRS_STEPS.length - 1)] : 30;
    return { hard: 1, good, easy };
  }

  function renderFlashcard() {
    document.querySelectorAll('.zh-fcmode-btn').forEach((btn) => {
      const active = btn.getAttribute('data-zh-fcmode') === ui.cardMode;
      btn.className = `zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
        active ? 'bg-rose-600 text-white shadow-sm' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
      }`;
    });

    const list = filteredCards();
    const emptyEl = document.getElementById('zh-fc-empty');
    const wrapEl = document.getElementById('zh-fc-wrapper');
    const rateEl = document.getElementById('zh-fc-rating-bar');
    const counterEl = document.getElementById('zh-fc-counter');

    if (list.length === 0) {
      emptyEl.classList.remove('hidden');
      wrapEl.classList.add('hidden');
      rateEl.classList.add('hidden');
      counterEl.textContent = 'Thẻ 0 / 0';
      return;
    }

    if (ui.cardIdx >= list.length) ui.cardIdx = 0;
    if (ui.cardIdx < 0) ui.cardIdx = list.length - 1;
    const c = list[ui.cardIdx];

    emptyEl.classList.add('hidden');
    wrapEl.classList.remove('hidden');
    rateEl.classList.remove('hidden');
    counterEl.textContent = `Thẻ ${ui.cardIdx + 1} / ${list.length}`;

    document.getElementById('zh-fc-inner').classList.toggle('is-flipped', ui.cardFlipped);
    document.getElementById('zh-front-stage').textContent = `HSK ${c.stage || 1}`;
    const meta = progress.srs[c.id];
    document.getElementById('zh-front-status').textContent = isMastered(c.id) ? 'Đã thuộc' : (meta ? 'Đang học' : 'Mới');
    document.getElementById('zh-front-word').textContent = c.word;
    const showPy = document.getElementById('zh-show-pinyin-front').checked;
    const pyFront = document.getElementById('zh-front-pinyin');
    pyFront.textContent = c.ipa || '';
    pyFront.classList.toggle('hidden', !showPy);

    document.getElementById('zh-back-word').textContent = c.word;
    document.getElementById('zh-back-ipa').textContent = c.ipa || '';
    document.getElementById('zh-back-meaning').textContent = c.meaning || '';
    const exWrap = document.getElementById('zh-back-example-wrap');
    exWrap.classList.toggle('hidden', !c.example);
    document.getElementById('zh-back-example').textContent = c.example || '';
    document.getElementById('zh-back-example-vi').textContent = c.exampleVi || '';
    document.getElementById('zh-back-next').textContent = meta?.nextDue ? `Lịch ôn kế tiếp: ${meta.nextDue}` : 'Chưa xếp lịch ôn';

    const isCustom = String(c.id).startsWith('zh_custom_');
    document.getElementById('zh-delete-custom-btn').classList.toggle('hidden', !isCustom);

    const iv = nextIntervals(c.id);
    document.getElementById('zh-rate-hard').textContent = `Quên (${iv.hard} ngày)`;
    document.getElementById('zh-rate-good').textContent = `Tạm nhớ (${iv.good} ngày)`;
    document.getElementById('zh-rate-easy').textContent = `Thuộc (${iv.easy} ngày)`;
  }

  function flipCard() {
    ui.cardFlipped = !ui.cardFlipped;
    document.getElementById('zh-fc-inner').classList.toggle('is-flipped', ui.cardFlipped);
  }

  function nextCard() { ui.cardIdx++; ui.cardFlipped = false; renderFlashcard(); }
  function prevCard() { ui.cardIdx--; ui.cardFlipped = false; renderFlashcard(); }

  function currentCard() {
    const list = filteredCards();
    return list[ui.cardIdx] || null;
  }

  function speakCurrentWord() {
    const c = currentCard();
    if (c) global.ZhSpeech.speak(c.word, progress.speechRate);
  }

  function speakCurrentExample() {
    const c = currentCard();
    if (c?.example) global.ZhSpeech.speak(c.example, progress.speechRate);
  }

  function rateCard(level) {
    const c = currentCard();
    if (!c) return;
    const iv = nextIntervals(c.id)[level] || 1;
    progress.srs[c.id] = { interval: iv, nextDue: addDays(iv), lastLevel: level };
    markStudiedToday();
    saveProgress();
    ui.cardFlipped = false;
    if (ui.cardMode !== 'due') ui.cardIdx++;
    renderStats();
    renderFlashcard();
  }

  function toggleAddCardForm() {
    document.getElementById('zh-add-card-form').classList.toggle('hidden');
  }

  function addCustomCard() {
    const word = document.getElementById('zh-new-word').value.trim();
    const ipa = document.getElementById('zh-new-ipa').value.trim();
    const meaning = document.getElementById('zh-new-meaning').value.trim();
    const example = document.getElementById('zh-new-example').value.trim();
    const exampleVi = document.getElementById('zh-new-example-vi').value.trim();
    const stage = Number(document.getElementById('zh-new-stage').value) || 1;
    if (!word || !meaning) {
      toast('Nhập ít nhất Chữ Hán và Nghĩa tiếng Việt nhé.');
      return;
    }
    customCards.unshift({ id: `zh_custom_${Date.now()}`, stage, word, ipa, meaning, example, exampleVi });
    writeJson(CUSTOM_CARDS_KEY, customCards);
    ['zh-new-word', 'zh-new-ipa', 'zh-new-meaning', 'zh-new-example', 'zh-new-example-vi'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    toggleAddCardForm();
    ui.cardMode = 'all';
    ui.cardIdx = data.flashcards.length;
    renderStats();
    renderFlashcard();
    toast('Đã lưu từ mới!');
  }

  function deleteCurrentCustomCard() {
    const c = currentCard();
    if (!c || !String(c.id).startsWith('zh_custom_')) return;
    customCards = customCards.filter((x) => x.id !== c.id);
    delete progress.srs[c.id];
    writeJson(CUSTOM_CARDS_KEY, customCards);
    saveProgress();
    ui.cardFlipped = false;
    renderStats();
    renderFlashcard();
    toast('Đã xóa thẻ tự thêm');
  }

  function renderCardList() {
    const q = (document.getElementById('zh-fc-search').value || '').trim().toLowerCase();
    const list = allCards().filter((c) => {
      if (!q) return true;
      return `${c.word} ${c.ipa} ${c.meaning}`.toLowerCase().includes(q);
    });
    document.getElementById('zh-fc-list-count').textContent = `${list.length} từ vựng`;
    document.getElementById('zh-fc-list-rows').innerHTML = list.map((c) => `
      <div class="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
        <div class="min-w-0 cursor-pointer flex-1" onclick="ZhApp.openCardFromList('${esc(c.id)}')">
          <div class="flex items-baseline gap-2 flex-wrap">
            <span class="font-hanzi text-lg font-bold text-slate-900 dark:text-white">${esc(c.word)}</span>
            <span class="text-xs font-medium text-rose-600 dark:text-rose-400">${esc(c.ipa || '')}</span>
            <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">HSK ${c.stage || 1}</span>
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">${esc(c.meaning)}</div>
        </div>
        <button type="button" onclick="ZhSpeech.speak('${esc(c.word).replace(/'/g, '')}', ${progress.speechRate})"
          class="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-xs font-semibold shrink-0">Nghe</button>
      </div>
    `).join('');
  }

  function openCardFromList(id) {
    ui.cardMode = 'all';
    const list = allCards();
    const idx = list.findIndex((c) => c.id === id);
    ui.cardIdx = idx >= 0 ? idx : 0;
    ui.cardFlipped = false;
    setCardView('study');
  }

  // -------------------- TAB 3: SHADOWING & PINYIN --------------------
  function setPinyinSubMode(mode) {
    ui.pinyinSub = mode;
    const isShadow = mode === 'shadow';
    document.getElementById('zh-sub-shadow').classList.toggle('hidden', !isShadow);
    document.getElementById('zh-sub-table').classList.toggle('hidden', isShadow);
    const active = 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm';
    const idle = 'text-slate-600 dark:text-slate-400';
    document.getElementById('zh-sub-shadow-btn').className = `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${isShadow ? active : idle}`;
    document.getElementById('zh-sub-table-btn').className = `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${!isShadow ? active : idle}`;
    if (isShadow) renderShadowing();
    else renderPinyinTable();
  }

  function activeShadow() {
    if (ui.customShadowText) return { stage: 0, cat: 'Tự nhập', zh: ui.customShadowText, py: '', vi: '' };
    return data.shadowing[ui.shadowIdx] || data.shadowing[0] || { stage: 1, cat: '', zh: '你好！', py: 'Nǐ hǎo!', vi: 'Xin chào!' };
  }

  function renderShadowing() {
    const s = activeShadow();
    document.getElementById('zh-sh-stage').textContent = s.stage ? `HSK ${s.stage}` : 'Tự luyện';
    document.getElementById('zh-sh-cat').textContent = s.cat || '';
    const hanziEl = document.getElementById('zh-sh-hanzi');
    const pyEl = document.getElementById('zh-sh-pinyin');
    const viEl = document.getElementById('zh-sh-vi');
    hanziEl.textContent = s.zh;
    pyEl.textContent = s.py || '';
    viEl.textContent = s.vi || '';
    const blur = ui.shadowHidden ? 'blur-md select-none opacity-60' : '';
    hanziEl.className = `font-hanzi text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-wide leading-snug ${blur}`;
    pyEl.className = `text-sm font-medium text-rose-600 dark:text-rose-400 ${blur}`;
    viEl.className = `text-sm text-slate-500 dark:text-slate-400 ${ui.shadowHidden ? 'hidden' : ''}`;
    document.getElementById('zh-sh-dict-btn').textContent = ui.shadowHidden ? 'Hiện chữ' : 'Ẩn chữ luyện nghe';

    document.getElementById('zh-sh-list').innerHTML = data.shadowing.map((item, idx) => {
      const selected = !ui.customShadowText && idx === ui.shadowIdx;
      return `
        <button type="button" onclick="ZhApp.selectShadow(${idx})" class="w-full text-left p-3 rounded-xl border transition-all ${
          selected ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700' : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/70 hover:border-rose-200'
        }">
          <div class="font-hanzi font-bold text-sm text-slate-900 dark:text-white">${esc(item.zh)}</div>
          <div class="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">${esc(item.py)}</div>
        </button>
      `;
    }).join('');
  }

  function selectShadow(idx) {
    ui.customShadowText = null;
    ui.shadowIdx = idx;
    ui.shadowHidden = false;
    resetShadowResult();
    renderShadowing();
  }

  function randomShadow() {
    if (data.shadowing.length <= 1) return;
    let next = ui.shadowIdx;
    while (next === ui.shadowIdx) next = Math.floor(Math.random() * data.shadowing.length);
    selectShadow(next);
  }

  function useCustomShadow() {
    const val = document.getElementById('zh-custom-shadow').value.trim();
    if (!val) return;
    ui.customShadowText = val;
    ui.shadowHidden = false;
    resetShadowResult();
    renderShadowing();
  }

  function toggleDictation() { ui.shadowHidden = !ui.shadowHidden; renderShadowing(); }
  function revealShadow() { if (ui.shadowHidden) { ui.shadowHidden = false; renderShadowing(); } }
  function speakCurrentShadow(rate) { global.ZhSpeech.speak(activeShadow().zh, rate); }

  function resetShadowResult() {
    document.getElementById('zh-sh-status').textContent = 'Bấm "Nói thử" hoặc gõ chữ Hán vào ô bên dưới để chấm từng ký tự.';
    document.getElementById('zh-sh-score-pill').classList.add('hidden');
    document.getElementById('zh-sh-diff').innerHTML = '';
    document.getElementById('zh-sh-extra').classList.add('hidden');
  }

  function showDiffResult(spoken) {
    const target = activeShadow().zh;
    const res = global.ZhSpeech.diffHanzi(target, spoken);
    const pill = document.getElementById('zh-sh-score-pill');
    pill.textContent = `${res.score}%`;
    pill.className = `px-2.5 py-0.5 rounded-full text-xs font-bold ${
      res.score >= 85 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
      : res.score >= 55 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
      : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
    }`;
    document.getElementById('zh-sh-status').textContent = `Nhận được: "${spoken}"`;
    document.getElementById('zh-sh-diff').innerHTML = res.chars.map((c) => `
      <span class="px-2 py-1 rounded-lg ${
        c.ok ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
             : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 line-through'
      }">${esc(c.ch)}</span>
    `).join('');
    const extraEl = document.getElementById('zh-sh-extra');
    if (res.extra) {
      extraEl.textContent = `Ký tự dư: ${res.extra}`;
      extraEl.classList.remove('hidden');
    } else {
      extraEl.classList.add('hidden');
    }
    markStudiedToday();
    renderStats();
  }

  function checkManualShadow() {
    const val = document.getElementById('zh-sh-input').value.trim();
    if (!val) return;
    showDiffResult(val);
  }

  function toggleShadowMic() {
    const btn = document.getElementById('zh-sh-mic-btn');
    if (ui.isListening && ui.recognizer) {
      ui.recognizer.stop();
      return;
    }
    const rec = global.ZhSpeech.createRecognizer({
      onResult: (txt) => showDiffResult(txt),
      onError: (err) => toast(`Micro báo lỗi: ${err}`),
      onEnd: () => {
        ui.isListening = false;
        btn.textContent = 'Nói thử (zh-CN)';
      }
    });
    if (!rec) {
      toast('Trình duyệt không hỗ trợ nhận diện giọng nói — dùng ô gõ chữ nhé.');
      return;
    }
    ui.recognizer = rec;
    ui.isListening = true;
    btn.textContent = 'Đang nghe... (bấm để dừng)';
    rec.start();
  }

  function renderPinyinTable() {
    const py = data.pinyin;
    if (!ui.selectedPyItem && py.tones.length) ui.selectedPyItem = py.tones[0];

    document.getElementById('zh-py-tones').innerHTML = py.tones.map((t, i) => `
      <button type="button" onclick="ZhApp.selectPinyin('tones', ${i})" class="p-3 rounded-xl border text-center transition-all hover:border-rose-400 ${
        ui.selectedPyItem === t ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
      }">
        <div class="text-base font-extrabold text-rose-600 dark:text-rose-400">${esc(t.sym)}</div>
        <div class="font-hanzi text-xl font-bold mt-0.5">${esc(t.sample)}</div>
        <div class="text-[11px] text-slate-500">${esc(t.mean)}</div>
      </button>
    `).join('');

    document.getElementById('zh-py-initials').innerHTML = py.initials.map((it, i) => `
      <button type="button" onclick="ZhApp.selectPinyin('initials', ${i})" class="p-2.5 rounded-xl border text-center transition-all hover:border-orange-400 ${
        ui.selectedPyItem === it ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-400' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
      }">
        <div class="text-base font-extrabold">${esc(it.sym)}</div>
        <div class="font-hanzi text-xs text-slate-500">${esc(it.sample)}</div>
      </button>
    `).join('');

    document.getElementById('zh-py-finals').innerHTML = py.finals.map((fn, i) => `
      <button type="button" onclick="ZhApp.selectPinyin('finals', ${i})" class="p-2.5 rounded-xl border text-center transition-all hover:border-emerald-400 ${
        ui.selectedPyItem === fn ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
      }">
        <div class="text-base font-extrabold">${esc(fn.sym)}</div>
        <div class="font-hanzi text-xs text-slate-500">${esc(fn.sample)}</div>
      </button>
    `).join('');

    document.getElementById('zh-py-sandhi').innerHTML = py.sandhi.map((s) => `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
        <div class="font-bold text-slate-900 dark:text-white">${esc(s.title)}</div>
        <p class="mt-0.5">${esc(s.desc)}</p>
      </div>
    `).join('');

    const cur = ui.selectedPyItem;
    const detail = document.getElementById('zh-py-detail');
    if (!cur) return;
    detail.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-xs font-bold uppercase tracking-wider text-rose-500">${esc(cur.name || `Âm ${cur.sym}`)}</div>
          <div class="text-3xl font-extrabold mt-0.5">${esc(cur.sym)}</div>
        </div>
        <button type="button" onclick="ZhSpeech.speak('${esc(cur.sample).replace(/'/g, '')}', ${progress.speechRate})"
          class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0">Nghe mẫu</button>
      </div>
      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 flex items-center justify-between">
        <div>
          <div class="font-hanzi text-3xl font-bold">${esc(cur.sample)}</div>
          <div class="text-sm font-semibold text-rose-600 dark:text-rose-400">${esc(cur.py)}</div>
        </div>
        <div class="text-xs text-slate-500 text-right">${esc(cur.mean)}</div>
      </div>
      <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${esc(cur.tip)}</p>
    `;
  }

  function selectPinyin(group, idx) {
    const item = data.pinyin[group]?.[idx];
    if (!item) return;
    ui.selectedPyItem = item;
    renderPinyinTable();
    global.ZhSpeech.speak(item.sample, progress.speechRate);
  }

  // -------------------- KHỞI TẠO & PHÍM TẮT --------------------
  function updateVoiceBanner() {
    const el = document.getElementById('zh-voice-banner');
    const info = global.ZhSpeech.checkSupport();
    if (!info.hasTts) {
      el.textContent = 'Trình duyệt này không hỗ trợ phát giọng đọc tự động (Web Speech API). Bạn vẫn học flashcard và gõ kiểm tra bình thường.';
      el.classList.remove('hidden');
    } else if (info.voicesLoaded && !info.hasChineseVoice) {
      el.innerHTML = 'Thiết bị chưa cài gói giọng <b>tiếng Trung (zh-CN)</b> nên nút Nghe có thể không phát âm thanh. Trên Windows, vào <b>Settings → Time &amp; language → Speech</b> để thêm giọng Chinese (Simplified).';
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  async function initSessionAndNeon() {
    if (!global.NeonClient) return;
    try {
      const sess = await global.NeonClient.refreshSession();
      if (sess?.user) {
        document.getElementById('zh-auth-dot').className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
        document.getElementById('zh-auth-label').textContent = sess.profile?.display_name || sess.user.name || sess.user.email.split('@')[0];

        const remote = await global.NeonClient.fetchSharedContent({ language: 'zh' });
        if (remote?.lessons?.length) {
          const seen = new Set(data.lessons.map((x) => x.id));
          remote.lessons.forEach((l) => { if (!seen.has(l.id)) data.lessons.push(l); });
        }
        if (remote?.flashcards?.length) {
          const seen = new Set(data.flashcards.map((x) => x.id));
          remote.flashcards.forEach((c) => { if (!seen.has(c.id)) data.flashcards.push(c); });
        }
        renderStats();
        renderRoadmap();
        if (ui.tab === 'flashcards') renderFlashcard();
      }
    } catch (_) {
      // Nếu chưa đăng nhập hoặc chạy local, giữ dữ liệu mẫu sẵn có
    }
  }

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (ui.tab !== 'flashcards' || ui.cardView !== 'study') return;
    if (e.code === 'Space') { e.preventDefault(); flipCard(); }
    else if (e.key === '1') rateCard('hard');
    else if (e.key === '2') rateCard('good');
    else if (e.key === '3') rateCard('easy');
    else if (e.key === 'ArrowRight') nextCard();
    else if (e.key === 'ArrowLeft') prevCard();
  });

  function init() {
    updateSpeedButtons();
    renderStats();
    renderRoadmap();
    switchTab('roadmap');
    updateVoiceBanner();
    if ('speechSynthesis' in global) {
      global.speechSynthesis.addEventListener('voiceschanged', updateVoiceBanner);
    }
    initSessionAndNeon();
  }

  global.ZhApp = {
    switchTab,
    setSpeechRate,
    toggleDarkMode,
    setStageFilter,
    openLesson,
    answerQuiz,
    closeLesson,
    setCardView,
    setCardMode,
    renderFlashcard,
    flipCard,
    nextCard,
    prevCard,
    speakCurrentWord,
    speakCurrentExample,
    rateCard,
    toggleAddCardForm,
    addCustomCard,
    deleteCurrentCustomCard,
    renderCardList,
    openCardFromList,
    setPinyinSubMode,
    selectShadow,
    randomShadow,
    useCustomShadow,
    toggleDictation,
    revealShadow,
    speakCurrentShadow,
    checkManualShadow,
    toggleShadowMic,
    selectPinyin
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);