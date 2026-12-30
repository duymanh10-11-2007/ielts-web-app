/* Japanese Path application — UI, learning interactions and local progress. */
(function (global) {
  'use strict';

  const DATA = global.JP_DATA;
  if (!DATA) {
    console.error('[Japanese Path] JP_DATA was not loaded. Check jp-data.js script order.');
    return;
  }

  const STORAGE_KEY = 'jp_path_progress_v1';
  const GOALS = { cards: 10, lessons: 1, practice: 3 };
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
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  };

  function freshState() {
    return {
      version: 1,
      completedLessons: [],
      cards: {},
      customVocab: [],
      reviewedCount: 0,
      correctAnswers: 0,
      streak: { days: 0, lastDate: '' },
      today: { date: todayKey(), cards: 0, lessons: 0, practice: 0 },
      lastActivity: ''
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return freshState();
      const base = freshState();
      const state = Object.assign(base, parsed);
      if (!Array.isArray(state.completedLessons)) state.completedLessons = [];
      if (!state.cards || typeof state.cards !== 'object') state.cards = {};
      if (!Array.isArray(state.customVocab)) state.customVocab = [];
      if (!state.streak || typeof state.streak !== 'object') state.streak = base.streak;
      if (!state.today || state.today.date !== todayKey()) state.today = base.today;
      ['cards', 'lessons', 'practice'].forEach((key) => {
        if (!Number.isFinite(Number(state.today[key]))) state.today[key] = 0;
      });
      return state;
    } catch (error) {
      console.warn('[Japanese Path] Could not read saved progress.', error);
      return freshState();
    }
  }

  let state = loadState();
  let activeTab = 'roadmap';
  let activeKanaType = 'hiragana';
  let activeKanaGroup = '';
  let selectedKana = DATA.kana.hiragana[0];
  let activeVocabId = '';
  let cardFlipped = false;
  let visibleVocab = [];
  let grammarFilter = 'all';
  let currentLessonId = '';
  let currentListeningIndex = 0;
  let listeningAnswered = false;
  let speakingIndex = 0;
  let recognition = null;
  let toastTimer = null;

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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error('[Japanese Path] Could not save progress.', error);
      showToast('Không thể lưu dữ liệu. Bộ nhớ trình duyệt có thể đã đầy.');
      return false;
    }
  }

  function touchStudy(kind) {
    const today = todayKey();
    if (!state.today || state.today.date !== today) state.today = { date: today, cards: 0, lessons: 0, practice: 0 };
    const last = state.streak.lastDate;
    if (last !== today) {
      const diff = dayDifference(last, today);
      state.streak.days = diff === 1 ? Math.max(1, Number(state.streak.days) || 0) + 1 : 1;
      state.streak.lastDate = today;
    }
    if (kind && Object.prototype.hasOwnProperty.call(state.today, kind)) state.today[kind] += 1;
    state.lastActivity = new Date().toISOString();
    saveState();
    renderStats();
  }

  function showToast(message) {
    const toast = $('jp-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  function speakJapanese(text) {
    if (!('speechSynthesis' in global) || !('SpeechSynthesisUtterance' in global)) {
      showToast('Trình duyệt này chưa hỗ trợ giọng đọc.');
      return;
    }
    global.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text || ''));
    utterance.lang = 'ja-JP';
    utterance.rate = 0.86;
    utterance.pitch = 1;
    const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
    const japaneseVoice = voices.find((voice) => /^ja(-|_)/i.test(voice.lang));
    if (japaneseVoice) utterance.voice = japaneseVoice;
    global.speechSynthesis.speak(utterance);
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
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    if (tab === 'vocab') renderVocab();
    if (tab === 'grammar') renderGrammar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderStats() {
    const completed = state.completedLessons.length;
    const totalVocab = allVocab().length;
    const mastered = Object.values(state.cards).filter((card) => card && Number(card.repetitions) >= 3).length;
    const due = allVocab().filter((item) => isCardDue(item.id)).length;
    const percent = Math.round((completed / DATA.lessons.length) * 100);
    const set = (id, value) => { const node = $(id); if (node) node.textContent = String(value); };
    set('jp-stat-lessons', completed);
    set('jp-stat-mastered', mastered);
    set('jp-stat-vocab-total', `/ ${totalVocab}`);
    set('jp-stat-due', `${due} thẻ cần ôn`);
    set('jp-stat-streak', state.streak.days || 0);
    set('jp-roadmap-percent', percent);
    set('jp-progress-lessons', completed);
    set('jp-progress-reviewed', state.reviewedCount || 0);
    set('jp-progress-mastered', mastered);
    set('jp-progress-correct', state.correctAnswers || 0);
    set('jp-progress-ring-label', `${percent}%`);
    set('jp-progress-summary', completed ? `Bạn đã hoàn thành ${completed}/${DATA.lessons.length} bài học.` : 'Bạn chưa hoàn thành bài học nào.');
    const bar = $('jp-stat-lessons-bar'); if (bar) bar.style.width = `${percent}%`;
    const roadmapBar = $('jp-roadmap-bar'); if (roadmapBar) roadmapBar.style.width = `${percent}%`;
    const ring = $('jp-progress-ring'); if (ring) ring.style.setProperty('--progress-angle', `${percent * 3.6}deg`);
    const goalValues = [
      ['cards', 'jp-goal-cards-text', 'jp-goal-cards-bar'],
      ['lessons', 'jp-goal-lessons-text', 'jp-goal-lessons-bar'],
      ['practice', 'jp-goal-practice-text', 'jp-goal-practice-bar']
    ];
    goalValues.forEach(([key, textId, barId]) => {
      const current = Math.min(Number(state.today[key]) || 0, GOALS[key]);
      set(textId, `${current}/${GOALS[key]}`);
      const element = $(barId); if (element) element.style.width = `${Math.min(100, current / GOALS[key] * 100)}%`;
    });
  }

  function renderLessons() {
    const host = $('jp-lesson-grid');
    if (!host) return;
    host.innerHTML = DATA.lessons.map((lesson, index) => {
      const done = state.completedLessons.includes(lesson.id);
      return `<button type="button" class="jp-lesson-card ${done ? 'is-done' : ''}" data-open-lesson="${esc(lesson.id)}">
        <div class="flex items-center justify-between gap-2"><span class="jp-lesson-kicker">Chặng ${index + 1} · ${esc(lesson.stage)}</span><span class="text-[10px] font-bold ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${done ? '✓ Đã hoàn thành' : esc(lesson.duration)}</span></div>
        <div class="jp-lesson-title">${esc(lesson.title)}</div><p class="jp-lesson-summary">${esc(lesson.summary)}</p>
        <div class="mt-3 flex items-center justify-between text-[11px] font-bold"><span class="text-slate-400">${done ? 'Ôn lại bài học' : 'Mở bài học'}</span><span class="text-red-600 dark:text-red-400">${done ? '✓' : '→'}</span></div>
      </button>`;
    }).join('');
  }

  function openLesson(id) {
    const lesson = DATA.lessons.find((item) => item.id === id);
    if (!lesson) return;
    currentLessonId = id;
    $('jp-modal-stage').textContent = `${lesson.stage} · ${lesson.duration}`;
    $('jp-modal-title').textContent = lesson.title;
    $('jp-modal-body').innerHTML = `
      <p class="text-sm text-slate-600 dark:text-slate-300 leading-7">${esc(lesson.summary)}</p>
      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4"><h3 class="font-extrabold text-sm mb-3">Nội dung cần nắm</h3><ul class="space-y-2">${lesson.points.map((point) => `<li class="flex items-start gap-2 text-sm leading-6"><span class="text-red-500 font-black">•</span><span>${esc(point)}</span></li>`).join('')}</ul></div>
      <div><h3 class="font-extrabold text-sm mb-3">Ví dụ</h3><div class="space-y-2">${lesson.examples.map((example) => `<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div class="font-jp text-lg font-extrabold">${esc(example.jp)}</div><div class="text-xs text-red-600 dark:text-red-400 font-semibold mt-1">${esc(example.reading)}</div><div class="text-sm text-slate-500 dark:text-slate-400 mt-1">${esc(example.vi)}</div><button type="button" class="text-xs text-red-600 dark:text-red-400 font-bold mt-2" data-speak="${esc(example.jp)}">▶ Nghe câu</button></div>`).join('')}</div></div>
      <div class="rounded-2xl border border-red-100 dark:border-red-950/70 p-4"><div class="text-xs font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">Kiểm tra nhanh</div><p class="mt-2 text-sm font-bold">${esc(lesson.quiz.q)}</p><div class="grid gap-2 mt-3">${lesson.quiz.options.map((option, index) => `<button type="button" class="jp-quiz-option" data-lesson-answer="${index}">${esc(option)}</button>`).join('')}</div><div id="jp-lesson-quiz-feedback" class="hidden jp-feedback mt-3"></div></div>`;
    const doneButton = $('jp-modal-done');
    doneButton.textContent = state.completedLessons.includes(id) ? 'Đã hoàn thành ✓' : 'Đánh dấu hoàn thành';
    doneButton.disabled = state.completedLessons.includes(id);
    doneButton.classList.toggle('opacity-60', doneButton.disabled);
    $('jp-lesson-modal').classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  function closeLesson() {
    $('jp-lesson-modal').classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
    currentLessonId = '';
  }

  function completeLesson() {
    if (!currentLessonId || state.completedLessons.includes(currentLessonId)) return;
    state.completedLessons.push(currentLessonId);
    touchStudy('lessons');
    renderLessons();
    showToast('Đã lưu bài học hoàn thành!');
    closeLesson();
  }

  function renderKana() {
    const host = $('jp-kana-grid');
    if (!host) return;
    const list = DATA.kana[activeKanaType];
    const groups = [...new Set(list.map((item) => item.group))];
    host.innerHTML = groups.map((group) => {
      const items = list.filter((item) => item.group === group);
      return `<div class="jp-kana-group">${esc(group)}</div>${items.map((item) => `<button type="button" class="jp-kana-cell ${selectedKana && selectedKana.char === item.char ? 'is-active' : ''}" data-kana-char="${esc(item.char)}"><strong>${esc(item.char)}</strong><small>${esc(item.romaji)}</small></button>`).join('')}`;
    }).join('');
    $('jp-kana-count').textContent = `${list.length} ký tự cơ bản`;
    updateKanaDetail();
  }

  function updateKanaDetail() {
    if (!selectedKana) return;
    $('jp-kana-char').textContent = selectedKana.char;
    $('jp-kana-romaji').textContent = selectedKana.romaji;
    $('jp-kana-hint').textContent = `${activeKanaType === 'hiragana' ? 'Hiragana' : 'Katakana'} · Nhóm ${selectedKana.group}. Bấm nghe để luyện phát âm.`;
  }

  function allVocab() {
    return DATA.vocabulary.concat(state.customVocab || []);
  }

  function isCardDue(id) {
    const card = state.cards[id];
    return !card || !card.due || card.due <= todayKey();
  }

  function renderVocabFilters() {
    const filter = $('jp-vocab-filter');
    if (!filter) return;
    const oldValue = filter.value || 'all';
    const categories = [...new Set(allVocab().map((item) => item.category || 'Cá nhân'))].sort();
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
    $('jp-vocab-current').textContent = visibleVocab.length ? activeIndex + 1 : 0;
    $('jp-vocab-total').textContent = visibleVocab.length;
    $('jp-vocab-due').textContent = allVocab().filter((item) => isCardDue(item.id)).length;
    $('jp-card-ratings').classList.toggle('hidden', !cardFlipped || !activeVocabId);
    $('jp-vocab-list').innerHTML = visibleVocab.map((item) => {
      const card = state.cards[item.id];
      const due = isCardDue(item.id);
      const learned = card && Number(card.repetitions) >= 3;
      return `<button type="button" class="jp-vocab-item ${item.id === activeVocabId ? 'is-active' : ''}" data-select-vocab="${esc(item.id)}"><span class="min-w-0"><b>${esc(item.word)}</b><small>${esc(item.reading)} · ${esc(item.meaning)}</small></span><span class="text-[9px] shrink-0 font-bold ${learned ? 'text-emerald-600' : due ? 'text-red-600' : 'text-slate-400'}">${learned ? 'Thuộc' : due ? 'Ôn' : 'Đã ôn'}</span></button>`;
    }).join('') || '<p class="py-6 text-center text-xs text-slate-400">Không tìm thấy từ phù hợp.</p>';
    renderActiveCard();
  }

  function renderActiveCard() {
    const item = allVocab().find((entry) => entry.id === activeVocabId);
    if (!item) {
      $('jp-card-word').textContent = 'Không có thẻ';
      $('jp-card-reading').textContent = '';
      $('jp-card-meaning').textContent = '';
      $('jp-card-example').textContent = '';
      $('jp-card-example-vi').textContent = '';
      $('jp-card-ratings').classList.add('hidden');
      return;
    }
    $('jp-card-category').textContent = item.category || 'Cá nhân';
    $('jp-card-side').textContent = cardFlipped ? 'MẶT SAU' : 'MẶT TRƯỚC';
    $('jp-card-word').textContent = item.word;
    $('jp-card-reading').textContent = item.reading;
    $('jp-card-meaning').textContent = item.meaning;
    $('jp-card-example').textContent = item.example || 'Chưa có câu ví dụ.';
    $('jp-card-example-vi').textContent = item.exampleVi || '';
    ['jp-card-meaning', 'jp-card-example', 'jp-card-example-vi'].forEach((id) => $(id).classList.toggle('hidden', !cardFlipped));
    $('jp-card-ratings').classList.toggle('hidden', !cardFlipped);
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
    if (!item) return;
    const current = state.cards[item.id] || { repetitions: 0, interval: 0 };
    const intervals = { again: 1, good: current.repetitions >= 1 ? 3 : 2, easy: 7 };
    current.repetitions = rating === 'again' ? 0 : (Number(current.repetitions) || 0) + 1;
    current.interval = intervals[rating] || 1;
    current.due = dateOffset(current.interval);
    current.lastReviewed = todayKey();
    state.cards[item.id] = current;
    state.reviewedCount = (Number(state.reviewedCount) || 0) + 1;
    touchStudy('cards');
    cardFlipped = false;
    showToast(rating === 'again' ? 'Đã lên lịch ôn lại thẻ này.' : 'Đã lưu kết quả ôn từ.');
    moveVocab(1);
  }

  function addVocab(form) {
    const formData = new FormData(form);
    const word = String(formData.get('word') || '').trim();
    const reading = String(formData.get('reading') || '').trim();
    const meaning = String(formData.get('meaning') || '').trim();
    const example = String(formData.get('example') || '').trim();
    if (!word || !reading || !meaning) return;
    if (allVocab().some((item) => item.word === word)) {
      showToast('Từ này đã có trong bộ thẻ.');
      return;
    }
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    state.customVocab.push({ id, word, reading, meaning, example, exampleVi: '', category: 'Cá nhân' });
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
    const entries = DATA.grammar.filter((item) => grammarFilter === 'all' || item.tag === grammarFilter || (grammarFilter === 'Trợ từ' && item.tag === 'Trợ từ'));
    host.innerHTML = entries.map((item) => `<article class="jp-grammar-card space-y-2">
      <div class="flex items-start justify-between gap-2"><div><span class="text-[10px] font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">${esc(item.tag)}</span><h3 class="mt-1 font-extrabold">${esc(item.title)}</h3></div><span class="w-7 h-7 shrink-0 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-xs font-black flex items-center justify-center">${esc(item.id.replace('g',''))}</span></div>
      <p class="text-xs leading-6 text-slate-500 dark:text-slate-400">${esc(item.meaning)}</p><div class="jp-grammar-pattern">${esc(item.pattern)}</div><div class="jp-grammar-example">${esc(item.example)}</div><div class="text-xs text-red-600 dark:text-red-400 font-semibold">${esc(item.reading)}</div><p class="text-xs text-slate-500 dark:text-slate-400">${esc(item.vi)}</p>
      <div class="jp-grammar-quiz"><button type="button" data-toggle-grammar-quiz="${esc(item.id)}" class="text-xs font-extrabold text-red-600 dark:text-red-400">＋ Thử nhanh</button><div id="jp-grammar-quiz-${esc(item.id)}" class="hidden mt-3 space-y-2"><p class="text-xs font-bold">${esc(item.quiz.q)}</p>${item.quiz.options.map((option,index) => `<button type="button" class="jp-quiz-option" data-grammar-id="${esc(item.id)}" data-grammar-answer="${index}">${esc(option)}</button>`).join('')}<div class="hidden jp-feedback" id="jp-grammar-feedback-${esc(item.id)}"></div></div></div>
    </article>`).join('');
  }

  function loadListeningQuestion() {
    const item = DATA.listening[currentListeningIndex % DATA.listening.length];
    listeningAnswered = false;
    $('jp-listen-sentence').textContent = item.jp;
    $('jp-listen-reading').textContent = item.reading;
    $('jp-listen-question').textContent = item.question;
    $('jp-listen-count').textContent = `Câu ${currentListeningIndex % DATA.listening.length + 1} / ${DATA.listening.length}`;
    $('jp-listen-feedback').className = 'hidden jp-feedback';
    $('jp-listen-feedback').textContent = '';
    $('jp-listen-options').innerHTML = item.options.map((option,index) => `<button type="button" class="jp-quiz-option" data-listen-answer="${index}">${esc(option)}</button>`).join('');
  }

  function answerListening(index) {
    if (listeningAnswered) return;
    const item = DATA.listening[currentListeningIndex % DATA.listening.length];
    const correct = index === item.answer;
    listeningAnswered = true;
    $('jp-listen-options').querySelectorAll('[data-listen-answer]').forEach((button) => {
      const answer = Number(button.getAttribute('data-listen-answer'));
      button.disabled = true;
      if (answer === item.answer) button.classList.add('is-correct');
      else if (answer === index) button.classList.add('is-wrong');
    });
    const feedback = $('jp-listen-feedback');
    feedback.classList.remove('hidden');
    feedback.classList.add(correct ? 'is-correct' : 'is-wrong');
    feedback.textContent = `${correct ? 'Chính xác! ' : 'Chưa đúng. '}${item.vi}`;
    if (correct) {
      state.correctAnswers = (Number(state.correctAnswers) || 0) + 1;
      touchStudy('practice');
    }
    saveState();
    renderStats();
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
    try {
      if (recognition) recognition.abort();
      recognition = new Recognition();
      recognition.lang = 'ja-JP';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      $('jp-speak-status').textContent = 'Đang nghe... Hãy đọc rõ câu tiếng Nhật.';
      $('jp-speak-status').className = 'jp-feedback';
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        $('jp-speak-result').textContent = transcript;
        const expected = speakingPrompts[speakingIndex % speakingPrompts.length].jp.replace(/[。！？、\s]/g, '');
        const actual = transcript.replace(/[。！？、\s]/g, '');
        const close = actual === expected || expected.includes(actual) || actual.includes(expected);
        $('jp-speak-status').textContent = close ? 'Nhận diện khá khớp với câu mẫu. Hãy tiếp tục luyện độ rõ và nhịp điệu.' : 'Đã nhận diện được giọng nói. So sánh với câu mẫu và thử lại nhé.';
        $('jp-speak-status').className = `jp-feedback ${close ? 'is-correct' : ''}`;
        if (close) {
          state.correctAnswers = (Number(state.correctAnswers) || 0) + 1;
          touchStudy('practice');
        }
        saveState();
        renderStats();
      };
      recognition.onerror = (event) => {
        const message = event.error === 'not-allowed' ? 'Bạn chưa cấp quyền microphone.' : event.error === 'no-speech' ? 'Chưa nghe thấy giọng nói. Thử lại nhé.' : 'Không thể nhận diện giọng nói lúc này.';
        $('jp-speak-status').textContent = message;
        $('jp-speak-status').className = 'jp-feedback is-wrong';
      };
      recognition.onend = () => { const mic = $('jp-speak-mic'); if (mic) mic.disabled = false; };
      $('jp-speak-mic').disabled = true;
      recognition.start();
    } catch (error) {
      $('jp-speak-mic').disabled = false;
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
    $('jp-reading-questions').innerHTML = item.questions.map((question,index) => `<div class="space-y-2"><p class="text-sm font-bold">${index + 1}. ${esc(question.q)}</p><div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${question.options.map((option,optionIndex) => `<button type="button" class="jp-quiz-option" data-reading-question="${index}" data-reading-answer="${optionIndex}">${esc(option)}</button>`).join('')}</div><div class="hidden jp-feedback" id="jp-reading-feedback-${index}"></div></div>`).join('');
  }

  function answerReading(questionIndex, answerIndex) {
    const question = DATA.reading.questions[questionIndex];
    const host = $('jp-reading-questions');
    const group = host.querySelectorAll(`[data-reading-question="${questionIndex}"]`);
    if (!question || !group.length || group[0].disabled) return;
    const correct = answerIndex === question.answer;
    group.forEach((button) => {
      button.disabled = true;
      const answer = Number(button.getAttribute('data-reading-answer'));
      if (answer === question.answer) button.classList.add('is-correct');
      else if (answer === answerIndex) button.classList.add('is-wrong');
    });
    const feedback = $(`jp-reading-feedback-${questionIndex}`);
    feedback.classList.remove('hidden');
    feedback.classList.add(correct ? 'is-correct' : 'is-wrong');
    feedback.textContent = `${correct ? 'Chính xác! ' : 'Chưa đúng. '}${question.explain}`;
    if (correct) {
      state.correctAnswers = (Number(state.correctAnswers) || 0) + 1;
      touchStudy('practice');
    }
    saveState();
    renderStats();
  }

  function exportProgress() {
    const payload = { app: 'Japanese Path', version: 1, exportedAt: new Date().toISOString(), progress: state };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `japanese-path-progress-${todayKey()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('Đã xuất dữ liệu tiến độ.');
  }

  async function importProgress(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = parsed && parsed.progress ? parsed.progress : parsed;
      if (!incoming || typeof incoming !== 'object' || !Array.isArray(incoming.completedLessons) || typeof incoming.cards !== 'object') {
        throw new Error('Định dạng tệp không hợp lệ.');
      }
      const base = freshState();
      state = Object.assign(base, incoming);
      state.completedLessons = state.completedLessons.filter((id) => DATA.lessons.some((lesson) => lesson.id === id));
      state.customVocab = Array.isArray(state.customVocab) ? state.customVocab : [];
      if (!state.cards || typeof state.cards !== 'object') state.cards = {};
      state.streak = state.streak && typeof state.streak === 'object' ? state.streak : base.streak;
      state.today = state.today && state.today.date === todayKey() ? state.today : base.today;
      saveState();
      activeVocabId = '';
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
    activeVocabId = '';
    cardFlipped = false;
    saveState();
    renderAll();
    showToast('Đã đặt lại tiến độ tiếng Nhật.');
  }

  function renderAll() {
    renderLessons();
    renderKana();
    renderVocab();
    renderGrammar();
    loadListeningQuestion();
    updateSpeakingPrompt();
    renderReading();
    renderStats();
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const tabButton = event.target.closest('[data-jp-tab], [data-jp-nav]');
      if (tabButton) {
        const tab = tabButton.getAttribute('data-jp-tab') || tabButton.getAttribute('data-jp-nav');
        switchTab(tab);
        return;
      }
      const lessonButton = event.target.closest('[data-open-lesson]');
      if (lessonButton) { openLesson(lessonButton.getAttribute('data-open-lesson')); return; }
      const speakButton = event.target.closest('[data-speak]');
      if (speakButton) { speakJapanese(speakButton.getAttribute('data-speak')); return; }
      const kanaTypeButton = event.target.closest('[data-kana-type]');
      if (kanaTypeButton) {
        activeKanaType = kanaTypeButton.getAttribute('data-kana-type');
        selectedKana = DATA.kana[activeKanaType][0];
        document.querySelectorAll('[data-kana-type]').forEach((button) => button.classList.toggle('is-active', button === kanaTypeButton));
        renderKana();
        return;
      }
      const kanaButton = event.target.closest('[data-kana-char]');
      if (kanaButton) {
        selectedKana = DATA.kana[activeKanaType].find((item) => item.char === kanaButton.getAttribute('data-kana-char')) || selectedKana;
        renderKana();
        return;
      }
      const vocabButton = event.target.closest('[data-select-vocab]');
      if (vocabButton) { selectVocab(vocabButton.getAttribute('data-select-vocab')); return; }
      const ratingButton = event.target.closest('[data-card-rating]');
      if (ratingButton) { rateCard(ratingButton.getAttribute('data-card-rating')); return; }
      const grammarToggle = event.target.closest('[data-toggle-grammar-quiz]');
      if (grammarToggle) {
        const box = $(`jp-grammar-quiz-${grammarToggle.getAttribute('data-toggle-grammar-quiz')}`);
        box.classList.toggle('hidden');
        grammarToggle.textContent = box.classList.contains('hidden') ? '＋ Thử nhanh' : '− Thu gọn';
        return;
      }
      const grammarAnswer = event.target.closest('[data-grammar-answer]');
      if (grammarAnswer) {
        const item = DATA.grammar.find((entry) => entry.id === grammarAnswer.getAttribute('data-grammar-id'));
        if (!item) return;
        const container = $(`jp-grammar-quiz-${item.id}`);
        if (container.getAttribute('data-answered') === '1') return;
        container.setAttribute('data-answered', '1');
        const chosen = Number(grammarAnswer.getAttribute('data-grammar-answer'));
        const correct = chosen === item.quiz.answer;
        container.querySelectorAll('[data-grammar-answer]').forEach((button) => {
          button.disabled = true;
          const answer = Number(button.getAttribute('data-grammar-answer'));
          if (answer === item.quiz.answer) button.classList.add('is-correct');
          else if (answer === chosen) button.classList.add('is-wrong');
        });
        const feedback = $(`jp-grammar-feedback-${item.id}`);
        feedback.classList.remove('hidden');
        feedback.classList.add(correct ? 'is-correct' : 'is-wrong');
        feedback.textContent = `${correct ? 'Chính xác! ' : 'Chưa đúng. '}${item.quiz.explain}`;
        if (correct) {
          state.correctAnswers = (Number(state.correctAnswers) || 0) + 1;
          touchStudy('practice');
        }
        saveState();
        renderStats();
        return;
      }
      const listenAnswer = event.target.closest('[data-listen-answer]');
      if (listenAnswer) { answerListening(Number(listenAnswer.getAttribute('data-listen-answer'))); return; }
      const readingAnswer = event.target.closest('[data-reading-answer]');
      if (readingAnswer) { answerReading(Number(readingAnswer.getAttribute('data-reading-question')), Number(readingAnswer.getAttribute('data-reading-answer'))); return; }
    });

    $('theme-toggle-btn').addEventListener('click', () => {
      const dark = !document.documentElement.classList.contains('dark');
      document.documentElement.classList.toggle('dark', dark);
      try {
        localStorage.setItem('app_dark_mode', dark ? '1' : '0');
        localStorage.setItem('jp_dark_mode', dark ? '1' : '0');
        localStorage.setItem('zh_dark_mode', dark ? '1' : '0');
      } catch (_) {}
    });
    $('jp-modal-close').addEventListener('click', closeLesson);
    $('jp-modal-close-bottom').addEventListener('click', closeLesson);
    $('jp-lesson-modal').addEventListener('click', (event) => { if (event.target === $('jp-lesson-modal')) closeLesson(); });
    $('jp-modal-done').addEventListener('click', completeLesson);
    $('jp-modal-body').addEventListener('click', (event) => {
      const answerButton = event.target.closest('[data-lesson-answer]');
      if (!answerButton || !currentLessonId) return;
      const lesson = DATA.lessons.find((item) => item.id === currentLessonId);
      const box = $('jp-modal-body').querySelector('[data-lesson-answer]')?.parentElement;
      if (!lesson || !box || box.getAttribute('data-answered') === '1') return;
      box.setAttribute('data-answered', '1');
      const chosen = Number(answerButton.getAttribute('data-lesson-answer'));
      const correct = chosen === lesson.quiz.answer;
      box.querySelectorAll('[data-lesson-answer]').forEach((button) => {
        button.disabled = true;
        const answer = Number(button.getAttribute('data-lesson-answer'));
        if (answer === lesson.quiz.answer) button.classList.add('is-correct');
        else if (answer === chosen) button.classList.add('is-wrong');
      });
      const feedback = $('jp-lesson-quiz-feedback');
      feedback.classList.remove('hidden');
      feedback.classList.add(correct ? 'is-correct' : 'is-wrong');
      feedback.textContent = `${correct ? 'Chính xác! ' : 'Chưa đúng. '}${lesson.quiz.explain}`;
      if (correct) {
        state.correctAnswers = (Number(state.correctAnswers) || 0) + 1;
        touchStudy('practice');
      }
      saveState();
      renderStats();
    });

    $('jp-kana-speak').addEventListener('click', () => speakJapanese(selectedKana.char));
    $('jp-vocab-search').addEventListener('input', renderVocab);
    $('jp-vocab-filter').addEventListener('change', renderVocab);
    $('jp-flashcard').addEventListener('click', () => { cardFlipped = !cardFlipped; renderActiveCard(); });
    $('jp-card-flip').addEventListener('click', () => { cardFlipped = !cardFlipped; renderActiveCard(); });
    $('jp-card-prev').addEventListener('click', () => moveVocab(-1));
    $('jp-card-next').addEventListener('click', () => moveVocab(1));
    $('jp-card-audio').addEventListener('click', () => { const item = allVocab().find((entry) => entry.id === activeVocabId); if (item) speakJapanese(item.word); });
    $('jp-add-vocab-form').addEventListener('submit', (event) => { event.preventDefault(); addVocab(event.currentTarget); });

    $('jp-grammar-filters').addEventListener('click', (event) => {
      const button = event.target.closest('[data-grammar-filter]');
      if (!button) return;
      grammarFilter = button.getAttribute('data-grammar-filter');
      $('jp-grammar-filters').querySelectorAll('[data-grammar-filter]').forEach((item) => item.classList.toggle('is-active', item === button));
      renderGrammar();
    });
    $('jp-listen-play').addEventListener('click', () => speakJapanese(DATA.listening[currentListeningIndex % DATA.listening.length].jp));
    $('jp-listen-next').addEventListener('click', () => { currentListeningIndex = (currentListeningIndex + 1) % DATA.listening.length; loadListeningQuestion(); });
    $('jp-speak-play').addEventListener('click', () => speakJapanese(speakingPrompts[speakingIndex % speakingPrompts.length].jp));
    $('jp-speak-mic').addEventListener('click', startRecognition);
    $('jp-speak-next').addEventListener('click', () => { speakingIndex = (speakingIndex + 1) % speakingPrompts.length; updateSpeakingPrompt(); });
    $('jp-reading-audio').addEventListener('click', () => speakJapanese(DATA.reading.jp));
    $('jp-export-progress').addEventListener('click', exportProgress);
    $('jp-import-progress').addEventListener('change', (event) => importProgress(event.target.files && event.target.files[0]));
    $('jp-reset-progress').addEventListener('click', resetProgress);

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !$('jp-lesson-modal').classList.contains('hidden')) closeLesson();
    });
  }

  function init() {
    bindEvents();
    activeVocabId = DATA.vocabulary[0] ? DATA.vocabulary[0].id : '';
    renderAll();
    switchTab(activeTab);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('[Japanese Path] Service worker registration failed.', error));
    }
  }

  const api = { switchTab, speak: speakJapanese, openLesson, closeLesson };
  global.JPApp = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window);
