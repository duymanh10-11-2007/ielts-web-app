/* Japanese Path — accessible UI, practice tools and local progress. */
(function (global) {
  'use strict';

  const DATA = global.JP_DATA;
  if (!DATA) {
    console.error('[Japanese Path] JP_DATA chưa được tải. Hãy kiểm tra thứ tự script trong jp.html.');
    return;
  }

  const STORAGE_KEY = 'jp_path_progress_v1';
  const GOALS = Object.freeze({ cards: 10, lessons: 1, practice: 3 });
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const dateOffset = (days) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const dayDifference = (from, to) => {
    if (!from || !to) return Infinity;
    const [fy, fm, fd] = from.split('-').map(Number);
    const [ty, tm, td] = to.split('-').map(Number);
    if (![fy, fm, fd, ty, tm, td].every(Number.isFinite)) return Infinity;
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  };
  const normalizeSpeech = (value) => String(value || '').replace(/[\s、。，．！？!?・「」『』（）()]/g, '').toLowerCase();

  function freshState() {
    return {
      version: 2,
      completedLessons: [],
      cards: {},
      customVocab: [],
      reviewedCount: 0,
      correctAnswers: 0,
      readingAnswers: {},
      streak: { days: 0, lastDate: '' },
      today: { date: todayKey(), cards: 0, lessons: 0, practice: 0 },
      activityLog: [],
      lastActivity: ''
    };
  }

  function normalizeState(input) {
    const base = freshState();
    if (!input || typeof input !== 'object' || Array.isArray(input)) return base;
    const state = Object.assign(base, input);
    state.version = 2;
    state.completedLessons = Array.isArray(input.completedLessons)
      ? input.completedLessons.filter((id) => DATA.lessons.some((lesson) => lesson.id === id)) : [];
    state.cards = input.cards && typeof input.cards === 'object' && !Array.isArray(input.cards) ? input.cards : {};
    state.customVocab = Array.isArray(input.customVocab) ? input.customVocab.filter((item) => item && typeof item === 'object' && item.word && item.meaning).map((item, index) => ({
      id: String(item.id || `custom_import_${index}`), word: String(item.word).slice(0, 80), reading: String(item.reading || ''),
      meaning: String(item.meaning).slice(0, 160), example: String(item.example || '').slice(0, 180),
      exampleVi: String(item.exampleVi || '').slice(0, 180), category: String(item.category || 'Cá nhân')
    })) : [];
    state.reviewedCount = Math.max(0, Number(input.reviewedCount) || 0);
    state.correctAnswers = Math.max(0, Number(input.correctAnswers) || 0);
    state.readingAnswers = input.readingAnswers && typeof input.readingAnswers === 'object' ? input.readingAnswers : {};
    state.streak = input.streak && typeof input.streak === 'object'
      ? { days: Math.max(0, Number(input.streak.days) || 0), lastDate: String(input.streak.lastDate || '') }
      : base.streak;
    state.today = input.today && input.today.date === todayKey()
      ? { date: todayKey(), cards: Math.max(0, Number(input.today.cards) || 0), lessons: Math.max(0, Number(input.today.lessons) || 0), practice: Math.max(0, Number(input.today.practice) || 0) }
      : base.today;
    state.activityLog = Array.isArray(input.activityLog)
      ? input.activityLog.filter((item) => item && /^\d{4}-\d{2}-\d{2}$/.test(item.date)).slice(-45).map((item) => ({
        date: item.date, cards: Math.max(0, Number(item.cards) || 0), lessons: Math.max(0, Number(item.lessons) || 0), practice: Math.max(0, Number(item.practice) || 0)
      })) : [];
    return state;
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : freshState();
    } catch (error) {
      console.warn('[Japanese Path] Không thể đọc tiến độ đã lưu.', error);
      return freshState();
    }
  }

  let state = loadState();
  let activeTab = 'roadmap';
  let activeKanaType = 'hiragana';
  let selectedKana = DATA.kana.hiragana[0] || null;
  let activeVocabId = '';
  let cardFlipped = false;
  let visibleVocab = [];
  let grammarFilter = 'all';
  let stageFilter = 'all';
  let currentLessonId = '';
  let currentListeningIndex = 0;
  let listeningAnswered = false;
  let speakingIndex = 0;
  let recognition = null;
  let toastTimer = null;
  let kanaQuizAnswer = null;
  let lastModalFocus = null;

  const speakingPrompts = [
    { jp: 'こんにちは。', reading: 'Konnichiwa.', vi: 'Xin chào.' },
    { jp: 'わたしは学生です。', reading: 'Watashi wa gakusei desu.', vi: 'Tôi là sinh viên.' },
    { jp: '日本語を勉強しています。', reading: 'Nihongo o benkyou shite imasu.', vi: 'Tôi đang học tiếng Nhật.' },
    { jp: 'ありがとうございます。', reading: 'Arigatou gozaimasu.', vi: 'Xin cảm ơn.' },
    { jp: '駅はどこですか。', reading: 'Eki wa doko desu ka.', vi: 'Nhà ga ở đâu?' },
    { jp: '水をください。', reading: 'Mizu o kudasai.', vi: 'Làm ơn cho tôi nước.' },
    { jp: '毎朝七時に起きます。', reading: 'Maiasa shichi-ji ni okimasu.', vi: 'Mỗi sáng tôi thức dậy lúc 7 giờ.' }
  ];

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error('[Japanese Path] Không thể lưu tiến độ.', error);
      showToast('Không thể lưu dữ liệu. Bộ nhớ trình duyệt có thể đã đầy.');
      return false;
    }
  }

  function recordActivity(kind) {
    const today = todayKey();
    if (!state.today || state.today.date !== today) state.today = { date: today, cards: 0, lessons: 0, practice: 0 };
    if (kind && Object.prototype.hasOwnProperty.call(state.today, kind)) state.today[kind] += 1;

    if (state.streak.lastDate !== today) {
      const diff = dayDifference(state.streak.lastDate, today);
      state.streak.days = diff === 1 ? Math.max(1, Number(state.streak.days) || 0) + 1 : 1;
      state.streak.lastDate = today;
    }

    let log = state.activityLog.find((item) => item.date === today);
    if (!log) {
      log = { date: today, cards: 0, lessons: 0, practice: 0 };
      state.activityLog.push(log);
    }
    if (kind && Object.prototype.hasOwnProperty.call(log, kind)) log[kind] += 1;
    state.activityLog = state.activityLog.slice(-45);
    state.lastActivity = new Date().toISOString();
    saveState();
    renderStats();
    renderDailyGoal();
    renderWeeklyActivity();
  }

  function showToast(message) {
    const toast = $('jp-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = global.setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  function switchTab(tab) {
    const valid = ['roadmap', 'kana', 'vocab', 'grammar', 'practice', 'progress'];
    if (!valid.includes(tab)) return;
    activeTab = tab;
    document.querySelectorAll('[data-jp-panel]').forEach((panel) => {
      panel.classList.toggle('hidden', panel.getAttribute('data-jp-panel') !== tab);
    });
    document.querySelectorAll('[data-jp-nav]').forEach((button) => {
      const active = button.getAttribute('data-jp-nav') === tab;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (tab === 'vocab') renderVocab();
    if (tab === 'grammar') renderGrammar();
    if (tab === 'progress') renderWeeklyActivity();
    if (global.matchMedia && global.matchMedia('(max-width: 767px)').matches) global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function allVocab() {
    return DATA.vocabulary.concat(state.customVocab || []);
  }

  function isCardDue(id) {
    const card = state.cards[id];
    return !card || !card.due || card.due <= todayKey();
  }

  function renderStats() {
    const completed = state.completedLessons.length;
    const vocab = allVocab();
    const total = vocab.length;
    const mastered = vocab.filter((item) => state.cards[item.id] && Number(state.cards[item.id].repetitions) >= 3).length;
    const due = vocab.filter((item) => isCardDue(item.id)).length;
    const percent = DATA.lessons.length ? Math.round(completed / DATA.lessons.length * 100) : 0;
    const setText = (id, value) => { const node = $(id); if (node) node.textContent = String(value); };
    setText('jp-stat-mastered', mastered);
    setText('jp-stat-vocab-total', `/ ${total}`);
    setText('jp-stat-due', `${due} thẻ cần ôn`);
    setText('jp-stat-lessons', completed);
    setText('jp-stat-lesson-total', `/ ${DATA.lessons.length}`);
    setText('jp-stat-streak', state.streak.days || 0);
    setText('jp-stat-streak-note', state.streak.lastDate === todayKey() ? 'Bạn đã học hôm nay · tiếp tục duy trì!' : 'Học một mục hôm nay để giữ chuỗi');
    setText('jp-roadmap-percent', percent);
    setText('jp-progress-lessons', completed);
    setText('jp-progress-reviewed', state.reviewedCount || 0);
    setText('jp-progress-mastered', mastered);
    setText('jp-progress-correct', state.correctAnswers || 0);
    setText('jp-progress-ring-label', `${percent}%`);
    const summary = completed ? `Bạn đã hoàn thành ${completed}/${DATA.lessons.length} bài học.` : 'Bạn chưa hoàn thành bài học nào.';
    setText('jp-progress-summary', summary);
    setText('jp-progress-summary-detail', summary);
    const statsBar = $('jp-stat-lessons-bar');
    const roadmapBar = $('jp-roadmap-bar');
    const ring = $('jp-progress-ring');
    if (statsBar) statsBar.style.width = `${percent}%`;
    if (roadmapBar) roadmapBar.style.width = `${percent}%`;
    if (ring) ring.style.setProperty('--progress-angle', `${percent * 3.6}deg`);
  }

  function renderDailyGoal() {
    const goals = [
      ['cards', 'jp-goal-cards-text', 'jp-goal-cards-bar'],
      ['lessons', 'jp-goal-lessons-text', 'jp-goal-lessons-bar'],
      ['practice', 'jp-goal-practice-text', 'jp-goal-practice-bar']
    ];
    let doneAll = true;
    goals.forEach(([key, textId, barId]) => {
      const count = Math.min(Number(state.today[key]) || 0, GOALS[key]);
      const goal = GOALS[key];
      if (count < goal) doneAll = false;
      const label = $(textId);
      const bar = $(barId);
      if (label) label.textContent = `${count}/${goal}`;
      if (bar) bar.style.width = `${Math.min(100, count / goal * 100)}%`;
    });
    const badge = $('jp-goal-complete');
    if (badge) badge.classList.toggle('hidden', !doneAll);
  }

  function renderWeeklyActivity() {
    const host = $('jp-week-activity');
    if (!host) return;
    const names = ['CN','T2','T3','T4','T5','T6','T7'];
    const items = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = dateOffset(-offset);
      const log = state.activityLog.find((item) => item.date === date) || { cards: 0, lessons: 0, practice: 0 };
      const total = Number(log.cards) + Number(log.lessons) + Number(log.practice);
      const d = new Date(`${date}T12:00:00`);
      items.push(`<div class="jp-week-day" title="${date}: ${total} hoạt động"><span class="jp-week-dot ${total ? 'has-activity' : ''}"></span><small>${names[d.getDay()]}</small></div>`);
    }
    host.innerHTML = items.join('');
  }

  let stageScrollTimer = null;

  function scrollWithHeaderOffset(el) {
    if (!el) return;
    const header = document.querySelector('body > header');
    const offset = (header ? header.getBoundingClientRect().height : 64) + 16;
    const top = el.getBoundingClientRect().top + global.scrollY - offset;
    global.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function renderStagePills() {
    const host = $('jp-stage-pills');
    if (!host) return;
    const stages = [...new Set(DATA.lessons.map((lesson) => lesson.stage))];
    const options = [{ key: 'all', label: 'Tất cả' }, ...stages.map((stage) => ({ key: stage, label: stage }))];
    host.innerHTML = options.map((option) => `<button type="button" class="jp-stage-pill ${stageFilter === option.key ? 'is-active' : ''}" data-stage-filter="${esc(option.key)}">${esc(option.label)}</button>`).join('');
  }

  function renderLessons() {
    const host = $('jp-lesson-grid');
    if (!host) return;
    const lessons = DATA.lessons.filter((lesson) => stageFilter === 'all' || lesson.stage === stageFilter);
    host.innerHTML = lessons.map((lesson) => {
      const index = DATA.lessons.indexOf(lesson);
      const done = state.completedLessons.includes(lesson.id);
      const progressLabel = done ? '✓ Đã hoàn thành' : lesson.duration;
      return `<button type="button" class="jp-lesson-card ${done ? 'is-done' : ''}" data-open-lesson="${esc(lesson.id)}">
        <div class="flex items-center justify-between gap-2"><span class="jp-lesson-kicker">Bài ${String(index + 1).padStart(2, '0')} · ${esc(lesson.stage)}</span><span class="text-[10px] font-extrabold ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${esc(progressLabel)}</span></div>
        <div class="jp-lesson-title">${esc(lesson.title)}</div><p class="jp-lesson-summary">${esc(lesson.summary)}</p>
        <div class="mt-3 flex items-center justify-between text-[10px] font-extrabold"><span class="text-slate-400">${done ? 'Ôn lại bài học' : 'Mở nội dung bài học'}</span><span class="text-red-600 dark:text-red-400">${done ? '✓' : '→'}</span></div>
      </button>`;
    }).join('') || '<div class="jp-card p-5 text-sm text-slate-500">Không có bài học trong chặng này.</div>';
    renderStagePills();
  }

  function openLesson(id) {
    const lesson = DATA.lessons.find((item) => item.id === id);
    const modal = $('jp-lesson-modal');
    if (!lesson || !modal) return;
    currentLessonId = id;
    lastModalFocus = document.activeElement;
    $('jp-modal-stage').textContent = `${lesson.stage} · ${lesson.duration}`;
    $('jp-modal-title').textContent = lesson.title;
    $('jp-modal-body').innerHTML = `
      <p class="text-sm text-slate-600 dark:text-slate-300 leading-7">${esc(lesson.summary)}</p>
      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4"><h3 class="font-extrabold text-sm mb-3">Nội dung cần nắm</h3><ul class="space-y-2">${(lesson.points || []).map((point) => `<li class="flex items-start gap-2 text-sm leading-6"><span class="text-red-500 font-black">•</span><span>${esc(point)}</span></li>`).join('')}</ul></div>
      <div><h3 class="font-extrabold text-sm mb-3">Ví dụ minh họa</h3><div class="space-y-2">${(lesson.examples || []).map((example) => `<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div class="font-jp text-lg font-extrabold">${esc(example.jp)}</div><div class="text-xs text-red-600 dark:text-red-400 font-semibold mt-1">${esc(example.reading)}</div><div class="text-sm text-slate-500 dark:text-slate-400 mt-1">${esc(example.vi)}</div><button type="button" class="text-xs text-red-600 dark:text-red-400 font-bold mt-2" data-speak="${esc(example.jp)}">▶ Nghe câu</button></div>`).join('')}</div></div>
      <div class="rounded-2xl border border-red-100 dark:border-red-950/70 p-4"><div class="text-[10px] font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">Kiểm tra nhanh</div><p class="mt-2 text-sm font-bold">${esc(lesson.quiz.q)}</p><div class="grid gap-2 mt-3" data-lesson-answer-group>${lesson.quiz.options.map((option, index) => `<button type="button" class="jp-quiz-option" data-lesson-answer="${index}">${esc(option)}</button>`).join('')}</div><div id="jp-lesson-quiz-feedback" class="hidden jp-feedback mt-3" role="status"></div></div>`;
    const doneButton = $('jp-modal-done');
    doneButton.textContent = state.completedLessons.includes(id) ? 'Đã hoàn thành ✓' : 'Đánh dấu hoàn thành';
    doneButton.disabled = state.completedLessons.includes(id);
    doneButton.classList.toggle('opacity-60', doneButton.disabled);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('overflow-hidden');
    $('jp-modal-close').focus();
  }

  function closeLesson() {
    const modal = $('jp-lesson-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('overflow-hidden');
    currentLessonId = '';
    if (lastModalFocus && typeof lastModalFocus.focus === 'function') lastModalFocus.focus();
  }

  function completeLesson() {
    if (!currentLessonId || state.completedLessons.includes(currentLessonId)) return;
    state.completedLessons.push(currentLessonId);
    recordActivity('lessons');
    renderLessons();
    showToast('Đã lưu bài học hoàn thành!');
    closeLesson();
  }

  function selectKana(char) {
    const group = [...DATA.kana[activeKanaType], ...(DATA.kana.extended?.[activeKanaType] || [])];
    selectedKana = group.find((item) => item.char === char) || selectedKana;
    renderKana();
  }

  function renderKana() {
    const host = $('jp-kana-grid');
    if (!host) return;
    const list = DATA.kana[activeKanaType] || [];
    const groups = [...new Set(list.map((item) => item.group))];
    host.innerHTML = groups.map((group) => {
      const items = list.filter((item) => item.group === group);
      return `<div class="jp-kana-group">${esc(group)}</div>${items.map((item) => `<button type="button" class="jp-kana-cell ${selectedKana && selectedKana.char === item.char ? 'is-active' : ''}" data-kana-char="${esc(item.char)}"><strong>${esc(item.char)}</strong><small>${esc(item.romaji)}</small></button>`).join('')}`;
    }).join('');
    const count = $('jp-kana-count');
    if (count) count.textContent = `${list.length} ký tự cơ bản`;
    renderKanaExtended();
    updateKanaDetail();
  }

  function renderKanaExtended() {
    const host = $('jp-kana-extended');
    if (!host) return;
    const list = DATA.kana.extended?.[activeKanaType] || [];
    const groups = [...new Set(list.map((item) => item.group))];
    host.innerHTML = groups.map((group) => {
      const items = list.filter((item) => item.group === group);
      return `<section class="jp-kana-extended-group"><h3 class="jp-kana-extended-title">${esc(group)}</h3><div class="jp-kana-extended-items">${items.map((item) => `<button type="button" class="jp-kana-chip" data-kana-char="${esc(item.char)}">${esc(item.char)}<small>${esc(item.romaji)}</small></button>`).join('')}</div></section>`;
    }).join('');
  }

  function updateKanaDetail() {
    if (!selectedKana) return;
    const char = $('jp-kana-char');
    const romaji = $('jp-kana-romaji');
    const hint = $('jp-kana-hint');
    if (char) char.textContent = selectedKana.char;
    if (romaji) romaji.textContent = selectedKana.romaji;
    if (hint) hint.textContent = `${activeKanaType === 'hiragana' ? 'Hiragana' : 'Katakana'} · ${selectedKana.group}.`;
  }

  function createKanaQuiz() {
    const pool = [...DATA.kana.hiragana, ...(DATA.kana.extended?.hiragana || [])].filter((item) => item.romaji.length <= 4);
    if (pool.length < 4) return;
    const correct = pool[Math.floor(Math.random() * pool.length)];
    const choices = [correct];
    while (choices.length < 4) {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      if (!choices.some((item) => item.romaji === candidate.romaji)) choices.push(candidate);
    }
    choices.sort(() => Math.random() - 0.5);
    kanaQuizAnswer = correct.romaji;
    $('jp-kana-quiz-char').textContent = correct.char;
    $('jp-kana-quiz-options').innerHTML = choices.map((item) => `<button type="button" class="jp-quiz-option text-center" data-kana-quiz-answer="${esc(item.romaji)}">${esc(item.romaji)}</button>`).join('');
    const feedback = $('jp-kana-quiz-feedback');
    feedback.className = 'hidden jp-feedback mt-3';
    feedback.textContent = '';
  }

  function answerKanaQuiz(choice) {
    if (!kanaQuizAnswer) return;
    const options = $('jp-kana-quiz-options');
    if (!options || options.querySelector('[disabled]')) return;
    const correct = choice === kanaQuizAnswer;
    options.querySelectorAll('[data-kana-quiz-answer]').forEach((button) => {
      button.disabled = true;
      if (button.getAttribute('data-kana-quiz-answer') === kanaQuizAnswer) button.classList.add('is-correct');
      else if (button.getAttribute('data-kana-quiz-answer') === choice) button.classList.add('is-wrong');
    });
    const feedback = $('jp-kana-quiz-feedback');
    feedback.className = `jp-feedback mt-3 ${correct ? 'is-correct' : 'is-wrong'}`;
    feedback.textContent = correct ? 'Chính xác! Bạn đã nhận diện đúng cách đọc.' : `Chưa đúng. ${$('jp-kana-quiz-char').textContent} được đọc là ${kanaQuizAnswer}.`;
    if (correct) state.correctAnswers += 1;
    recordActivity('practice');
  }

  function renderVocabFilters() {
    const filter = $('jp-vocab-filter');
    if (!filter) return;
    const oldValue = filter.value || 'all';
    const categories = [...new Set(allVocab().map((item) => item.category || 'Cá nhân'))].sort((a, b) => a.localeCompare(b, 'vi'));
    filter.innerHTML = '<option value="all">Tất cả chủ đề</option>' + categories.map((category) => `<option value="${esc(category)}">${esc(category)}</option>`).join('');
    filter.value = categories.includes(oldValue) ? oldValue : 'all';
  }

  function renderVocab() {
    renderVocabFilters();
    const search = ($('jp-vocab-search')?.value || '').trim().toLocaleLowerCase();
    const category = $('jp-vocab-filter')?.value || 'all';
    visibleVocab = allVocab().filter((item) => {
      const content = `${item.word} ${item.reading} ${item.meaning}`.toLocaleLowerCase();
      return (!search || content.includes(search)) && (category === 'all' || (item.category || 'Cá nhân') === category);
    });
    if (!visibleVocab.some((item) => item.id === activeVocabId)) activeVocabId = (visibleVocab[0] || {}).id || '';
    const activeIndex = visibleVocab.findIndex((item) => item.id === activeVocabId);
    const current = $('jp-vocab-current');
    const total = $('jp-vocab-total');
    const due = $('jp-vocab-due');
    if (current) current.textContent = visibleVocab.length ? activeIndex + 1 : 0;
    if (total) total.textContent = visibleVocab.length;
    if (due) due.textContent = allVocab().filter((item) => isCardDue(item.id)).length;
    const list = $('jp-vocab-list');
    if (list) {
      list.innerHTML = visibleVocab.map((item) => {
        const card = state.cards[item.id];
        const dueNow = isCardDue(item.id);
        const learned = card && Number(card.repetitions) >= 3;
        const status = learned ? 'Thuộc' : dueNow ? 'Ôn' : 'Đã ôn';
        const statusClass = learned ? 'text-emerald-600' : dueNow ? 'text-red-600' : 'text-slate-400';
        return `<button type="button" class="jp-vocab-item ${item.id === activeVocabId ? 'is-active' : ''}" data-select-vocab="${esc(item.id)}"><span class="min-w-0"><b>${esc(item.word)}</b><small>${esc(item.reading)} · ${esc(item.meaning)}</small></span><span class="text-[9px] shrink-0 font-extrabold ${statusClass}">${status}</span></button>`;
      }).join('') || '<p class="py-6 text-center text-xs text-slate-400">Không tìm thấy từ phù hợp.</p>';
    }
    renderActiveCard();
  }

  function renderActiveCard() {
    const item = allVocab().find((entry) => entry.id === activeVocabId);
    const set = (id, value) => { const node = $(id); if (node) node.textContent = value; };
    if (!item) {
      set('jp-card-word', 'Không có thẻ'); set('jp-card-reading', ''); set('jp-card-meaning', ''); set('jp-card-example', ''); set('jp-card-example-vi', '');
      $('jp-card-ratings')?.classList.add('hidden');
      return;
    }
    set('jp-card-category', item.category || 'Cá nhân');
    set('jp-card-side', cardFlipped ? 'MẶT SAU' : 'MẶT TRƯỚC');
    set('jp-card-word', item.word);
    set('jp-card-reading', item.reading);
    set('jp-card-meaning', item.meaning);
    set('jp-card-example', item.example || 'Chưa có câu ví dụ.');
    set('jp-card-example-vi', item.exampleVi || '');
    ['jp-card-meaning', 'jp-card-example', 'jp-card-example-vi'].forEach((id) => $(id)?.classList.toggle('hidden', !cardFlipped));
    $('jp-card-ratings')?.classList.toggle('hidden', !cardFlipped);
    $('jp-flashcard')?.setAttribute('aria-label', cardFlipped ? 'Mặt sau thẻ từ vựng. Nhấn để lật lại.' : 'Mặt trước thẻ từ vựng. Nhấn để lật thẻ.');
  }

  function selectVocab(id) {
    activeVocabId = id;
    cardFlipped = false;
    renderVocab();
  }

  function moveVocab(direction) {
    if (!visibleVocab.length) return;
    let index = visibleVocab.findIndex((item) => item.id === activeVocabId);
    if (index < 0) index = 0;
    index = (index + direction + visibleVocab.length) % visibleVocab.length;
    activeVocabId = visibleVocab[index].id;
    cardFlipped = false;
    renderVocab();
  }

  function rateCard(rating) {
    const item = allVocab().find((entry) => entry.id === activeVocabId);
    if (!item || !['again', 'good', 'easy'].includes(rating)) return;
    const current = state.cards[item.id] || { repetitions: 0, interval: 0 };
    const intervals = { again: 1, good: 3, easy: 7 };
    current.repetitions = rating === 'again' ? 0 : Math.max(0, Number(current.repetitions) || 0) + 1;
    current.interval = intervals[rating];
    current.due = dateOffset(current.interval);
    current.lastReviewed = todayKey();
    state.cards[item.id] = current;
    state.reviewedCount += 1;
    recordActivity('cards');
    cardFlipped = false;
    showToast(rating === 'again' ? 'Đã lên lịch ôn lại vào ngày mai.' : 'Đã lưu kết quả ôn từ.');
    moveVocab(1);
  }

  function addVocab(form) {
    const data = new FormData(form);
    const word = String(data.get('word') || '').trim();
    const reading = String(data.get('reading') || '').trim();
    const meaning = String(data.get('meaning') || '').trim();
    const example = String(data.get('example') || '').trim();
    const exampleVi = String(data.get('exampleVi') || '').trim();
    if (!word || !reading || !meaning) return;
    if (allVocab().some((item) => item.word.toLocaleLowerCase() === word.toLocaleLowerCase())) {
      showToast('Từ này đã có trong bộ thẻ.');
      return;
    }
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    state.customVocab.push({ id, word, reading, meaning, example, exampleVi, category: 'Cá nhân' });
    saveState();
    form.reset();
    activeVocabId = id;
    cardFlipped = false;
    renderVocab();
    renderStats();
    showToast('Đã thêm từ vựng cá nhân.');
  }

  function renderGrammar() {
    const host = $('jp-grammar-grid');
    if (!host) return;
    const basics = ['Câu khẳng định', 'Phủ định danh từ', 'Câu nghi vấn'];
    const particles = ['Sở hữu / bổ nghĩa', 'Từ chỉ định', 'Bổ nghĩa danh từ', 'Địa điểm', 'Tồn tại', 'Trợ từ', 'Hướng di chuyển'];
    const entries = DATA.grammar.filter((item) => {
      if (grammarFilter === 'all') return true;
      if (grammarFilter === 'basics') return basics.includes(item.tag);
      if (grammarFilter === 'particles') return particles.includes(item.tag);
      if (grammarFilter === 'time') return item.tag === 'Thời gian';
      return !basics.includes(item.tag) && !particles.includes(item.tag) && item.tag !== 'Thời gian';
    });
    host.innerHTML = entries.map((item) => `<article class="jp-grammar-card space-y-2">
      <div class="flex items-start justify-between gap-2"><div><span class="text-[9px] font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">${esc(item.tag)}</span><h2 class="mt-1 font-extrabold">${esc(item.title)}</h2></div><span class="w-7 h-7 shrink-0 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-[11px] font-black flex items-center justify-center">${esc(item.id.replace('g',''))}</span></div>
      <p class="text-[11px] leading-6 text-slate-500 dark:text-slate-400">${esc(item.meaning)}</p><div class="jp-grammar-pattern">${esc(item.pattern)}</div><div class="jp-grammar-example">${esc(item.example)}</div><div class="text-[11px] text-red-600 dark:text-red-400 font-extrabold">${esc(item.reading)}</div><p class="text-[11px] text-slate-500 dark:text-slate-400">${esc(item.vi)}</p>
      <div class="jp-grammar-quiz"><button type="button" data-toggle-grammar-quiz="${esc(item.id)}" class="text-[11px] font-extrabold text-red-600 dark:text-red-400">＋ Thử nhanh</button><div id="jp-grammar-quiz-${esc(item.id)}" class="hidden mt-3 space-y-2"><p class="text-[11px] font-bold">${esc(item.quiz.q)}</p>${item.quiz.options.map((option, index) => `<button type="button" class="jp-quiz-option" data-grammar-id="${esc(item.id)}" data-grammar-answer="${index}">${esc(option)}</button>`).join('')}<div class="hidden jp-feedback" id="jp-grammar-feedback-${esc(item.id)}" role="status"></div></div></div>
    </article>`).join('') || '<div class="jp-card p-5 text-sm text-slate-500">Không có nội dung cho bộ lọc này.</div>';
    document.querySelectorAll('[data-grammar-filter]').forEach((button) => button.classList.toggle('is-active', button.getAttribute('data-grammar-filter') === grammarFilter));
  }

  function gradeChoice(buttons, chosenIndex, answerIndex, feedback, explanation, aiContext = null) {
    let correct = chosenIndex === answerIndex;
    buttons.forEach((button) => {
      const answerAttribute = ['data-lesson-answer', 'data-grammar-answer', 'data-listen-answer', 'data-reading-answer'].find((name) => button.hasAttribute(name));
      const value = Number(button.getAttribute(answerAttribute));
      button.disabled = true;
      if (value === answerIndex) button.classList.add('is-correct');
      else if (value === chosenIndex) button.classList.add('is-wrong');
    });
    if (feedback) {
      feedback.classList.remove('hidden');
      feedback.classList.add(correct ? 'is-correct' : 'is-wrong');
      feedback.textContent = `${correct ? 'Chính xác! ' : 'Chưa đúng. '}${explanation || ''}`;
      feedback.querySelectorAll('.lp-ai-explain-button, .lp-ai-explain-result').forEach((node) => node.remove());
      if (!correct && aiContext && global.LanguageParkAI) {
        global.LanguageParkAI.mountExplainButton(feedback, {
          course: 'jp', activity: aiContext.activity || 'quiz', question: aiContext.question,
          selectedAnswer: aiContext.options && aiContext.options[chosenIndex],
          correctAnswer: aiContext.options && aiContext.options[answerIndex],
          lessonExplanation: aiContext.explanation || explanation || '',
          sourceText: aiContext.sourceText || '', relatedContent: aiContext.relatedContent || ''
        });
      }
    }
    return correct;
  }

  function loadListeningQuestion() {
    if (!DATA.listening.length) return;
    const item = DATA.listening[currentListeningIndex % DATA.listening.length];
    listeningAnswered = false;
    $('jp-listen-sentence').textContent = item.jp;
    $('jp-listen-reading').textContent = item.reading;
    $('jp-listen-script').classList.add('hidden');
    $('jp-listen-question').textContent = item.question;
    $('jp-listen-count').textContent = `Câu ${currentListeningIndex % DATA.listening.length + 1} / ${DATA.listening.length}`;
    $('jp-listen-feedback').className = 'hidden jp-feedback';
    $('jp-listen-feedback').textContent = '';
    $('jp-listen-options').innerHTML = item.options.map((option, index) => `<button type="button" class="jp-quiz-option" data-listen-answer="${index}">${esc(option)}</button>`).join('');
  }

  function answerListening(index) {
    if (listeningAnswered) return;
    const item = DATA.listening[currentListeningIndex % DATA.listening.length];
    if (!item || !Number.isInteger(index) || index < 0 || index >= item.options.length) return;
    listeningAnswered = true;
    const correct = gradeChoice([...$('jp-listen-options').querySelectorAll('[data-listen-answer]')], index, item.answer, $('jp-listen-feedback'), item.vi, {
      activity: 'listening', question: item.question, options: item.options,
      explanation: item.vi, sourceText: `${item.jp} ${item.reading || ''}`, relatedContent: 'Japanese Path · Listening'
    });
    $('jp-listen-script').classList.remove('hidden');
    if (correct) state.correctAnswers += 1;
    recordActivity('practice');
  }

  function updateSpeakingPrompt() {
    const item = speakingPrompts[speakingIndex % speakingPrompts.length];
    $('jp-speak-sentence').textContent = item.jp;
    $('jp-speak-reading').textContent = item.reading;
    $('jp-speak-result').textContent = 'Chưa có';
    $('jp-speak-status').textContent = 'Nghe mẫu rồi đọc lại câu tiếng Nhật.';
    $('jp-speak-status').className = 'jp-feedback';
  }

  function startRecognition() {
    const Recognition = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!Recognition) {
      $('jp-speak-status').textContent = 'Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Bạn vẫn có thể nghe mẫu và tự luyện đọc.';
      $('jp-speak-status').className = 'jp-feedback is-wrong';
      return;
    }
    const mic = $('jp-speak-mic');
    try {
      if (recognition) recognition.abort();
      recognition = new Recognition();
      recognition.lang = 'ja-JP';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      $('jp-speak-status').textContent = 'Đang nghe... Hãy đọc rõ câu tiếng Nhật.';
      $('jp-speak-status').className = 'jp-feedback';
      if (mic) mic.disabled = true;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        $('jp-speak-result').textContent = transcript || 'Không nhận diện được';
        const expected = normalizeSpeech(speakingPrompts[speakingIndex % speakingPrompts.length].jp);
        const actual = normalizeSpeech(transcript);
        const close = Boolean(actual) && (actual === expected || expected.includes(actual) || actual.includes(expected));
        $('jp-speak-status').textContent = close
          ? 'Bản nhận diện khá khớp câu mẫu. Đây chỉ là đối chiếu văn bản, không phải chấm điểm phát âm chuyên sâu.'
          : 'Đã nhận diện văn bản. Hãy so sánh với câu mẫu và thử đọc lại nhé.';
        $('jp-speak-status').className = `jp-feedback ${close ? 'is-correct' : ''}`;
        if (close) state.correctAnswers += 1;
        recordActivity('practice');
      };
      recognition.onerror = (event) => {
        const message = event.error === 'not-allowed' ? 'Bạn chưa cấp quyền microphone.'
          : event.error === 'no-speech' ? 'Chưa nghe thấy giọng nói. Thử lại nhé.'
            : event.error === 'audio-capture' ? 'Không tìm thấy microphone trên thiết bị.'
              : 'Không thể nhận diện giọng nói lúc này.';
        $('jp-speak-status').textContent = message;
        $('jp-speak-status').className = 'jp-feedback is-wrong';
      };
      recognition.onend = () => { if (mic) mic.disabled = false; };
      recognition.start();
    } catch (error) {
      if (mic) mic.disabled = false;
      $('jp-speak-status').textContent = 'Không thể khởi động microphone. Hãy kiểm tra quyền truy cập và thử lại.';
      $('jp-speak-status').className = 'jp-feedback is-wrong';
    }
  }

  function renderReading() {
    const item = DATA.reading;
    $('jp-reading-title').textContent = item.title;
    $('jp-reading-jp').textContent = item.jp;
    $('jp-reading-romaji').textContent = item.reading;
    $('jp-reading-vi').textContent = item.vi;
    $('jp-reading-questions').innerHTML = item.questions.map((question, index) => {
      const previous = state.readingAnswers[index];
      const answered = previous !== undefined;
      const correct = answered && previous === question.answer;
      return `<div class="space-y-2"><p class="text-[11px] font-extrabold">${index + 1}. ${esc(question.q)}</p><div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${question.options.map((option, optionIndex) => `<button type="button" class="jp-quiz-option ${answered && optionIndex === question.answer ? 'is-correct' : ''} ${answered && optionIndex === previous && !correct ? 'is-wrong' : ''}" data-reading-question="${index}" data-reading-answer="${optionIndex}" ${answered ? 'disabled' : ''}>${esc(option)}</button>`).join('')}</div><div class="${answered ? '' : 'hidden'} jp-feedback ${answered ? (correct ? 'is-correct' : 'is-wrong') : ''}" id="jp-reading-feedback-${index}" role="status">${answered ? `${correct ? 'Chính xác! ' : 'Chưa đúng. '}${esc(question.explain)}` : ''}</div></div>`;
    }).join('');

    if (global.LanguageParkAI) {
      DATA.reading.questions.forEach((question, index) => {
        const picked = state.readingAnswers[index];
        if (picked === undefined || Number(picked) === Number(question.answer)) return;
        const feedback = $(`jp-reading-feedback-${index}`);
        const host = feedback && feedback.parentElement;
        if (!host) return;
        global.LanguageParkAI.mountExplainButton(host, {
          course: 'jp', activity: 'reading', question: question.q,
          selectedAnswer: question.options[picked], correctAnswer: question.options[question.answer],
          lessonExplanation: question.explain || '', sourceText: DATA.reading.jp || '',
          relatedContent: DATA.reading.title || ''
        });
      });
    }
  }

  function answerReading(questionIndex, answerIndex) {
    const question = DATA.reading.questions[questionIndex];
    if (!question || state.readingAnswers[questionIndex] !== undefined) return;
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= question.options.length) return;
    state.readingAnswers[questionIndex] = answerIndex;
    if (answerIndex === question.answer) state.correctAnswers += 1;
    recordActivity('practice');
    renderReading();
  }

  function speakJapanese(text) {
    if (!('speechSynthesis' in global) || typeof global.SpeechSynthesisUtterance !== 'function') {
      showToast('Trình duyệt này chưa hỗ trợ giọng đọc.');
      return;
    }
    const phrase = String(text || '').trim();
    if (!phrase) return;
    try {
      global.speechSynthesis.cancel();
      const utterance = new global.SpeechSynthesisUtterance(phrase);
      utterance.lang = 'ja-JP';
      utterance.rate = 0.86;
      utterance.pitch = 1;
      const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
      const voice = voices.find((item) => /^ja[-_]/i.test(item.lang));
      if (voice) utterance.voice = voice;
      utterance.onerror = () => showToast('Không phát được giọng đọc tiếng Nhật trên thiết bị này.');
      global.speechSynthesis.speak(utterance);
    } catch (error) {
      showToast('Không thể phát âm thanh vào lúc này.');
    }
  }

  function exportProgress() {
    const payload = { app: 'Japanese Path', version: 2, exportedAt: new Date().toISOString(), progress: state };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `japanese-path-progress-${todayKey()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    global.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Đã xuất dữ liệu tiến độ.');
  }

  async function importProgress(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.app && parsed.app !== 'Japanese Path') throw new Error('Tệp này không phải dữ liệu Japanese Path.');
      const incoming = parsed && parsed.progress ? parsed.progress : parsed;
      if (!incoming || typeof incoming !== 'object' || !Array.isArray(incoming.completedLessons) || !incoming.cards || typeof incoming.cards !== 'object') {
        throw new Error('Định dạng tệp không hợp lệ.');
      }
      state = normalizeState(incoming);
      saveState();
      activeVocabId = '';
      cardFlipped = false;
      renderAll();
      showToast('Đã nhập tiến độ Japanese Path.');
    } catch (error) {
      showToast(error.message || 'Không thể đọc tệp dữ liệu.');
    } finally {
      $('jp-import-progress').value = '';
    }
  }

  function resetProgress() {
    const confirmed = global.confirm('Xóa toàn bộ tiến độ Japanese Path trên thiết bị này? Dữ liệu IELTS và HSK không bị ảnh hưởng.');
    if (!confirmed) return;
    state = freshState();
    activeVocabId = DATA.vocabulary[0]?.id || '';
    cardFlipped = false;
    saveState();
    renderAll();
    showToast('Đã đặt lại tiến độ tiếng Nhật.');
  }

  function toggleTheme() {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    try {
      const flag = dark ? '1' : '0';
      global.localStorage.setItem('app_dark_mode', flag);
      global.localStorage.setItem('jp_dark_mode', flag);
      global.localStorage.setItem('zh_dark_mode', flag);
    } catch (_) {}
  }

  function updateAuthPill() {
    const client = global.NeonClient;
    const label = $('jp-auth-label');
    const avatar = $('jp-auth-avatar');
    const dot = $('jp-auth-dot');
    const pill = $('jp-auth-pill');
    if (!label || !avatar || !dot || !pill) return;
    const setUser = (user) => {
      if (!user) {
        label.textContent = 'Đăng nhập'; avatar.textContent = '?'; dot.classList.remove('is-online');
        pill.title = 'Đăng nhập tài khoản từ trang Tiếng Anh để sử dụng tài khoản học tập';
        return;
      }
      const name = user.name || user.email || 'Học viên';
      avatar.textContent = name.trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'JP';
      label.textContent = name;
      dot.classList.add('is-online');
      pill.title = `Đã đăng nhập: ${name}. Tiến độ tiếng Nhật vẫn lưu cục bộ trên trình duyệt.`;
      pill.href = 'index.html?app=1';
    };
    const hint = (() => { try { return global.localStorage.getItem('ielts_auth_hint') === '1'; } catch (_) { return false; } })();
    if (hint) { label.textContent = 'Tài khoản'; pill.title = 'Đang kiểm tra phiên đăng nhập...'; }
    if (client && typeof client.refreshSession === 'function') {
      client.refreshSession().then((session) => setUser(session && session.user ? session.user : null)).catch(() => setUser(null));
    }
  }

  function renderAll() {
    renderStats();
    renderDailyGoal();
    renderWeeklyActivity();
    renderLessons();
    renderKana();
    renderVocab();
    renderGrammar();
    loadListeningQuestion();
    updateSpeakingPrompt();
    renderReading();
    createKanaQuiz();
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;

      const tabButton = target.closest('[data-jp-tab], [data-jp-nav]');
      if (tabButton) {
        const tab = tabButton.getAttribute('data-jp-tab') || tabButton.getAttribute('data-jp-nav');
        switchTab(tab);
        return;
      }

      const stageButton = target.closest('[data-stage-filter]');
      if (stageButton) {
        const selectedStage = stageButton.getAttribute('data-stage-filter');
        stageFilter = selectedStage;
        renderLessons();

        const isAll = selectedStage === 'all';
        const isStage = DATA.lessons.some((lesson) => lesson.stage === selectedStage);
        if (isAll || isStage) {
          if (stageScrollTimer) clearTimeout(stageScrollTimer);
          // Đợi danh sách bài học cập nhật xong rồi mới cuộn mượt (đồng bộ với index.html)
          stageScrollTimer = setTimeout(() => {
            const roadmapTab = $('jp-tab-roadmap');
            if (!roadmapTab || roadmapTab.classList.contains('hidden')) return;

            if (isAll) {
              scrollWithHeaderOffset(roadmapTab);
            } else {
              const grid = $('jp-lesson-grid');
              scrollWithHeaderOffset(grid);
            }
          }, 80);
        }
        return;
      }

      const lessonButton = target.closest('[data-open-lesson]');
      if (lessonButton) { openLesson(lessonButton.getAttribute('data-open-lesson')); return; }
      const speakButton = target.closest('[data-speak]');
      if (speakButton) { speakJapanese(speakButton.getAttribute('data-speak')); return; }

      const kanaTypeButton = target.closest('[data-kana-type]');
      if (kanaTypeButton) {
        activeKanaType = kanaTypeButton.getAttribute('data-kana-type');
        selectedKana = DATA.kana[activeKanaType][0] || null;
        document.querySelectorAll('[data-kana-type]').forEach((button) => button.classList.toggle('is-active', button === kanaTypeButton));
        renderKana();
        return;
      }
      const kanaButton = target.closest('[data-kana-char]');
      if (kanaButton) { selectKana(kanaButton.getAttribute('data-kana-char')); return; }
      if (target.closest('#jp-kana-speak')) { if (selectedKana) speakJapanese(selectedKana.char); return; }
      if (target.closest('#jp-kana-quiz-next')) { createKanaQuiz(); return; }
      const kanaQuizButton = target.closest('[data-kana-quiz-answer]');
      if (kanaQuizButton) { answerKanaQuiz(kanaQuizButton.getAttribute('data-kana-quiz-answer')); return; }

      const vocabButton = target.closest('[data-select-vocab]');
      if (vocabButton) { selectVocab(vocabButton.getAttribute('data-select-vocab')); return; }
      const ratingButton = target.closest('[data-card-rating]');
      if (ratingButton) { rateCard(ratingButton.getAttribute('data-card-rating')); return; }
      if (target.closest('#jp-flashcard, #jp-card-flip')) { cardFlipped = !cardFlipped; renderActiveCard(); return; }
      if (target.closest('#jp-card-prev')) { moveVocab(-1); return; }
      if (target.closest('#jp-card-next')) { moveVocab(1); return; }
      if (target.closest('#jp-card-audio')) { const item = allVocab().find((entry) => entry.id === activeVocabId); if (item) speakJapanese(item.word); return; }

      const grammarToggle = target.closest('[data-toggle-grammar-quiz]');
      if (grammarToggle) {
        const box = $(`jp-grammar-quiz-${grammarToggle.getAttribute('data-toggle-grammar-quiz')}`);
        if (box) {
          box.classList.toggle('hidden');
          grammarToggle.textContent = box.classList.contains('hidden') ? '＋ Thử nhanh' : '− Thu gọn';
        }
        return;
      }
      const grammarAnswer = target.closest('[data-grammar-answer]');
      if (grammarAnswer) {
        const item = DATA.grammar.find((entry) => entry.id === grammarAnswer.getAttribute('data-grammar-id'));
        const container = item && $(`jp-grammar-quiz-${item.id}`);
        if (!item || !container || container.getAttribute('data-answered') === '1') return;
        container.setAttribute('data-answered', '1');
        const correct = gradeChoice([...container.querySelectorAll('[data-grammar-answer]')], Number(grammarAnswer.getAttribute('data-grammar-answer')), item.quiz.answer, $(`jp-grammar-feedback-${item.id}`), item.quiz.explain, {
          activity: 'grammar', question: item.quiz.q, options: item.quiz.options,
          explanation: item.quiz.explain, relatedContent: `${item.title} · ${item.pattern}`
        });
        if (correct) state.correctAnswers += 1;
        recordActivity('practice');
        return;
      }

      const listenAnswer = target.closest('[data-listen-answer]');
      if (listenAnswer) { answerListening(Number(listenAnswer.getAttribute('data-listen-answer'))); return; }
      const readingAnswer = target.closest('[data-reading-answer]');
      if (readingAnswer) { answerReading(Number(readingAnswer.getAttribute('data-reading-question')), Number(readingAnswer.getAttribute('data-reading-answer'))); return; }

      if (target.closest('#jp-modal-close, #jp-modal-close-bottom')) { closeLesson(); return; }
      if (target.closest('#jp-modal-done')) { completeLesson(); return; }
      if (target.closest('#jp-listen-play')) { speakJapanese(DATA.listening[currentListeningIndex % DATA.listening.length].jp); return; }
      if (target.closest('#jp-listen-next')) { currentListeningIndex = (currentListeningIndex + 1) % DATA.listening.length; loadListeningQuestion(); return; }
      if (target.closest('#jp-speak-play')) { speakJapanese(speakingPrompts[speakingIndex % speakingPrompts.length].jp); return; }
      if (target.closest('#jp-speak-mic')) { startRecognition(); return; }
      if (target.closest('#jp-speak-next')) { speakingIndex = (speakingIndex + 1) % speakingPrompts.length; updateSpeakingPrompt(); return; }
      if (target.closest('#jp-reading-audio')) { speakJapanese(DATA.reading.jp); return; }
      if (target.closest('#jp-export-progress')) { exportProgress(); return; }
      if (target.closest('#jp-reset-progress')) { resetProgress(); return; }
      if (target.closest('#theme-toggle-btn')) { toggleTheme(); return; }
      if (target.closest('#jp-lesson-modal') && target === $('jp-lesson-modal')) closeLesson();
    });

    $('jp-vocab-search')?.addEventListener('input', renderVocab);
    $('jp-vocab-filter')?.addEventListener('change', renderVocab);
    $('jp-add-vocab-form')?.addEventListener('submit', (event) => { event.preventDefault(); addVocab(event.currentTarget); });
    $('jp-import-progress')?.addEventListener('change', (event) => importProgress(event.target.files && event.target.files[0]));
    $('jp-grammar-filters')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-grammar-filter]');
      if (!button) return;
      grammarFilter = button.getAttribute('data-grammar-filter');
      renderGrammar();
    });
    $('jp-modal-body')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-lesson-answer]');
      if (!button || !currentLessonId) return;
      const lesson = DATA.lessons.find((item) => item.id === currentLessonId);
      const group = event.currentTarget.querySelector('[data-lesson-answer-group]');
      if (!lesson || !group || group.getAttribute('data-answered') === '1') return;
      group.setAttribute('data-answered', '1');
      const chosen = Number(button.getAttribute('data-lesson-answer'));
      const feedback = $('jp-lesson-quiz-feedback');
      const correct = gradeChoice([...group.querySelectorAll('[data-lesson-answer]')], chosen, lesson.quiz.answer, feedback, lesson.quiz.explain, {
        activity: 'quiz', question: lesson.quiz.q, options: lesson.quiz.options,
        explanation: lesson.quiz.explain, relatedContent: `${lesson.title} · ${lesson.content || ''}`
      });
      if (correct) state.correctAnswers += 1;
      recordActivity('practice');
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !$('jp-lesson-modal').classList.contains('hidden')) closeLesson();
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return;
      if (activeTab !== 'vocab') return;
      if (event.code === 'Space') { event.preventDefault(); cardFlipped = !cardFlipped; renderActiveCard(); }
      else if (event.key === 'ArrowRight') moveVocab(1);
      else if (event.key === 'ArrowLeft') moveVocab(-1);
      else if (event.key === '1') rateCard('again');
      else if (event.key === '2') rateCard('good');
      else if (event.key === '3') rateCard('easy');
    });
  }

  function checkVoiceSupport() {
    const banner = $('jp-voice-banner');
    if (!banner) return;
    const supported = 'speechSynthesis' in global && typeof global.SpeechSynthesisUtterance === 'function';
    if (!supported) {
      banner.textContent = 'Trình duyệt hiện tại chưa hỗ trợ giọng đọc. Bạn vẫn có thể học bằng bảng chữ, Romaji, ví dụ và bài tập trắc nghiệm.';
      banner.classList.remove('hidden');
      return;
    }
    const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
    if (voices.length && !voices.some((voice) => /^ja[-_]/i.test(voice.lang))) {
      banner.textContent = 'Thiết bị chưa có giọng đọc tiếng Nhật (ja-JP). Hãy cài thêm gói ngôn ngữ/giọng Nhật trong cài đặt hệ điều hành để nghe phát âm tốt hơn.';
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  function init() {
    bindEvents();
    activeVocabId = DATA.vocabulary[0]?.id || '';
    renderAll();
    switchTab(activeTab);
    updateAuthPill();
    checkVoiceSupport();
    if ('speechSynthesis' in global) global.speechSynthesis.addEventListener?.('voiceschanged', checkVoiceSupport);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('[Japanese Path] Không thể đăng ký Service Worker.', error));
    }
  }

  global.JPApp = { switchTab, speak: speakJapanese, openLesson, closeLesson, render: renderAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window);
