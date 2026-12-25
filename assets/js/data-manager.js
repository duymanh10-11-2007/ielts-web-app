/* =====================================================================
       12. TAB 6: CÀI ĐẶT / DỮ LIỆU JSON / MỤC TIÊU NGÀY / ĐẶT LẠI
    ===================================================================== */
    function renderDataSummary() {
      const wrap = document.getElementById('data-summary-pills');
      wrap.innerHTML = `
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${getAllLessons().length} bài học (${state.customLessons.length} tự thêm)</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${getAllCards().length} flashcard (${state.customCards.length} tự thêm)</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${getAllSpeaking().length} đề Speaking (${state.customSpeaking.length} tự thêm)</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${getAllShadowing().length} câu Shadowing (${state.customShadowing.length} tự thêm)</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${getAllReadings().length} bài Đọc (${state.customReadings.length} tự thêm)</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${DEFAULT_WRITING.length} bài Viết</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">${DEFAULT_LISTENING.length} bài Nghe bổ trợ</span>
      `;
      document.getElementById('sample-json-pre').textContent = JSON.stringify(SAMPLE_IMPORT_OBJ, null, 2);
    }

    function renderDailyGoalInputs() {
      const g = state.dailyGoal || { cards: 10, shadow: 3, practice: 1 };
      document.getElementById('dg-input-cards').value = g.cards;
      document.getElementById('dg-input-shadow').value = g.shadow;
      document.getElementById('dg-input-practice').value = g.practice;
    }

    function saveDailyGoalSettings() {
      const cards = Math.max(1, Math.min(100, Number(document.getElementById('dg-input-cards').value) || 10));
      const shadow = Math.max(1, Math.min(30, Number(document.getElementById('dg-input-shadow').value) || 3));
      const practice = Math.max(1, Math.min(10, Number(document.getElementById('dg-input-practice').value) || 1));
      state.dailyGoal = { cards, shadow, practice };
      saveState();
      renderDailyGoalStrip();
      showToast('Đã cập nhật mục tiêu học mỗi ngày!', 'success');
    }

    function renderCustomItemsManager() {
      const wrap = document.getElementById('custom-items-manager');
      const items = [
        ...state.customLessons.map(x => ({ cat: 'lesson', label: 'Bài học', id: x.id, text: x.title })),
        ...state.customCards.map(x => ({ cat: 'card', label: 'Từ vựng', id: x.id, text: `${x.word} — ${x.meaning}` })),
        ...state.customSpeaking.map(x => ({ cat: 'speaking', label: `Speaking P${x.part}`, id: x.id, text: x.title })),
        ...state.customShadowing.map(x => ({ cat: 'shadow', label: 'Shadowing', id: x.id, text: x.text })),
        ...state.customReadings.map(x => ({ cat: 'reading', label: 'Bài Đọc', id: x.id, text: x.title }))
      ];
      if (items.length === 0) {
        wrap.innerHTML = '<p class="text-slate-400 italic py-2">Bạn chưa tự thêm hoặc nhập mục dữ liệu nào.</p>';
        return;
      }
      wrap.innerHTML = items.map(it => `
        <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <div class="min-w-0 flex items-center gap-2">
            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 shrink-0">${escapeHtml(it.label)}</span>
            <span class="truncate text-slate-700 dark:text-slate-200">${escapeHtml(it.text)}</span>
          </div>
          <button data-cat="${escapeHtml(it.cat)}" data-id="${escapeHtml(it.id)}" onclick="promptDeleteCustomGeneric(this.dataset.cat, this.dataset.id)" class="text-rose-500 hover:underline font-semibold shrink-0 px-1.5">Xóa</button>
        </div>
      `).join('');
    }

    function promptDeleteCustomGeneric(cat, id) {
      openConfirmModal('Xóa mục tự thêm', 'Bạn chắc chắn muốn xóa mục này?', 'Xóa', () => {
        if (cat === 'lesson') { state.customLessons = state.customLessons.filter(x => x.id !== id); state.completedLessons = state.completedLessons.filter(x => x !== id); delete state.quizAnswers[id]; }
        if (cat === 'card') { state.customCards = state.customCards.filter(x => x.id !== id); delete state.cardMeta[id]; }
        if (cat === 'speaking') { state.customSpeaking = state.customSpeaking.filter(x => x.id !== id); delete state.speakingNotes[id]; }
        if (cat === 'shadow') { state.customShadowing = state.customShadowing.filter(x => x.id !== id); delete state.shadowScores[id]; }
        if (cat === 'reading') { state.customReadings = state.customReadings.filter(x => x.id !== id); delete state.readingAnswers[id]; }
        saveState();
        renderStats();
        renderDataSummary();
        renderCustomItemsManager();
        showToast('Đã xóa mục tự thêm.', 'info');
      });
    }

    function buildBackupObject() {
      return {
        app: 'IELTS Path 3.0',
        version: 3,
        exportedAt: new Date().toISOString(),
        data: state
      };
    }

    function copyBackupJson() {
      copyTextToClipboard(JSON.stringify(buildBackupObject(), null, 2), 'Đã copy toàn bộ dữ liệu sao lưu JSON!');
    }

    function downloadBackupJson() {
      try {
        const json = JSON.stringify(buildBackupObject(), null, 2);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ielts-path-backup-${getLocalDateStr()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Đã tạo file sao lưu JSON!', 'success');
      } catch (e) {
        showToast('Không tải được file trực tiếp, hãy bấm "Copy bản sao lưu".', 'warning');
      }
    }

    function copySampleJson() {
      copyTextToClipboard(JSON.stringify(SAMPLE_IMPORT_OBJ, null, 2), 'Đã copy đoạn JSON mẫu!');
    }

    function copyAiPrompt() {
      copyTextToClipboard(AI_PROMPT_TEMPLATE, 'Đã copy Prompt AI — dán vào chat để tạo bài mới nhé!');
    }

    function setImportMode(mode) {
      importMode = mode;
      const isMerge = mode === 'merge';
      document.getElementById('imp-mode-merge').className = `flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${isMerge ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`;
      document.getElementById('imp-mode-restore').className = `flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${!isMerge ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`;
    }

    function handleImportFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.getElementById('import-json-textarea').value = String(reader.result || '');
        showToast('Đã nạp file JSON vào ô bên dưới. Bấm "Thực hiện nhập JSON" để áp dụng.', 'info');
      };
      reader.onerror = () => showToast('Không đọc được file này.', 'error');
      reader.readAsText(file, 'utf-8');
      event.target.value = '';
    }

    function showImportFeedback(msg, ok) {
      const el = document.getElementById('import-feedback');
      el.textContent = msg;
      el.className = `text-xs font-medium p-3 rounded-xl ${
        ok
          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
      }`;
      el.classList.remove('hidden');
    }

    function importJsonFromTextarea() {
      const raw = document.getElementById('import-json-textarea').value.trim();
      if (!raw) {
        showImportFeedback('Hãy dán nội dung JSON hoặc chọn file .json trước.', false);
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (e) {
        showImportFeedback('JSON chưa hợp lệ (kiểm tra dấu ngoặc, dấu phẩy hoặc dấu nháy kép): ' + e.message, false);
        return;
      }

      if (importMode === 'restore') {
        const payload = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
        if (!payload || (!Array.isArray(payload.completedLessons) && !payload.cardMeta && !Array.isArray(payload.customCards))) {
          showImportFeedback('Đây không phải file sao lưu hợp lệ của ứng dụng. Nếu muốn thêm bài học mới, hãy chọn tab "Thêm dữ liệu mới".', false);
          return;
        }
        const asObject = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        const asString = (value, fallback = '') => typeof value === 'string' ? value : fallback;
        const safeStage = value => Math.min(4, Math.max(1, Number(value) || 1));
        const safeArray = value => Array.isArray(value) ? value : [];
        const validRestoredQuestion = q => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length >= 2 && q.options.every(o => typeof o === 'string') && Number.isInteger(Number(q.answer)) && Number(q.answer) >= 0 && Number(q.answer) < q.options.length;
        const cleanVocab = value => safeArray(value).filter(v => v && typeof v.word === 'string' && v.word.trim()).map(v => ({
          word: v.word.trim(), ipa: asString(v.ipa), meaning: asString(v.meaning), example: asString(v.example), exampleVi: asString(v.exampleVi)
        }));
        const cleanQuestions = value => safeArray(value).filter(validRestoredQuestion).map(q => ({
          question: q.question.trim(), options: q.options.map(String), answer: Number(q.answer), explain: asString(q.explain)
        }));
        const cleanExamples = value => safeArray(value).filter(ex => ex && typeof ex.en === 'string' && ex.en.trim()).map(ex => ({
          en: ex.en.trim(), ipa: asString(ex.ipa), vi: asString(ex.vi)
        }));
        const cleanCards = safeArray(payload.customCards).filter(c => c && typeof c.word === 'string' && c.word.trim() && typeof c.meaning === 'string' && c.meaning.trim()).map(c => ({
          id: asString(c.id) || makeSafeId('fc-restore'), stage: safeStage(c.stage), band: asString(c.band),
          word: c.word.trim(), ipa: asString(c.ipa), meaning: c.meaning.trim(), example: asString(c.example), exampleVi: asString(c.exampleVi)
        }));
        const cleanLessons = safeArray(payload.customLessons).filter(x => x && typeof x.title === 'string' && x.title.trim()).map(x => ({
          id: asString(x.id) || makeSafeId('l-restore'), stage: safeStage(x.stage), title: x.title.trim(),
          duration: asString(x.duration, '10 phút'), tag: asString(x.tag, 'Tự thêm'), summary: asString(x.summary),
          keyPoints: safeArray(x.keyPoints).filter(v => typeof v === 'string'), examples: cleanExamples(x.examples), quiz: cleanQuestions(x.quiz)
        }));
        const cleanSpeaking = safeArray(payload.customSpeaking).filter(x => x && typeof x.title === 'string' && x.title.trim()).map(x => ({
          id: asString(x.id) || makeSafeId('sp-restore'), part: [1, 2, 3].includes(Number(x.part)) ? Number(x.part) : 2,
          title: x.title.trim(), cueIntro: asString(x.cueIntro, 'You should say:'),
          questions: safeArray(x.questions).filter(v => typeof v === 'string' && v.trim()).map(v => v.trim()),
          vocab: cleanVocab(x.vocab), upgrade: x.upgrade && typeof x.upgrade === 'object' ? { basic: asString(x.upgrade.basic), better: asString(x.upgrade.better) } : null, sample: asString(x.sample)
        })).filter(x => x.questions.length > 0);
        const cleanShadowing = safeArray(payload.customShadowing).filter(x => x && typeof x.text === 'string' && x.text.trim()).map(x => ({
          id: asString(x.id) || makeSafeId('sh-restore'), stage: safeStage(x.stage), category: asString(x.category, 'Tự thêm'),
          text: x.text.trim(), ipa: asString(x.ipa), vi: asString(x.vi)
        }));
        const cleanReadings = safeArray(payload.customReadings).filter(x => x && typeof x.title === 'string' && x.title.trim() && typeof x.passage === 'string' && x.passage.trim()).map(x => ({
          id: asString(x.id) || makeSafeId('rd-restore'), stage: safeStage(x.stage), title: x.title.trim(), passage: x.passage.trim(),
          vocab: cleanVocab(x.vocab), questions: cleanQuestions(x.questions)
        }));
        const rawMeta = asObject(payload.cardMeta);
        const cleanCardMeta = {};
        Object.entries(rawMeta).forEach(([id, meta]) => {
          const value = asObject(meta);
          cleanCardMeta[id] = {
            interval: Math.max(0, Number(value.interval) || 0),
            status: ['new', 'learning', 'reviewing', 'mastered'].includes(value.status) ? value.status : 'new',
            nextReview: Math.max(0, Number(value.nextReview) || 0),
            reviewCount: Math.max(0, Number(value.reviewCount) || 0)
          };
        });
        const oldSettings = asObject(payload.settings);
        const oldGoal = asObject(payload.dailyGoal);
        const oldLog = asObject(payload.dailyLog);
        const oldStreak = asObject(payload.streak);
        const rawListening = asObject(payload.listeningAnswers);
        const cleanListening = {};
        Object.entries(rawListening).forEach(([id, entry]) => {
          const value = asObject(entry);
          cleanListening[id] = {
            answers: asObject(value.answers), submitted: Boolean(value.submitted),
            score: Math.max(0, Number(value.score) || 0), played: Boolean(value.played)
          };
        });
        state = {
          completedLessons: safeArray(payload.completedLessons).filter(v => typeof v === 'string'),
          quizAnswers: asObject(payload.quizAnswers), cardMeta: cleanCardMeta,
          customCards: cleanCards, customLessons: cleanLessons, customSpeaking: cleanSpeaking,
          customShadowing: cleanShadowing, customReadings: cleanReadings,
          speakingNotes: asObject(payload.speakingNotes), shadowScores: asObject(payload.shadowScores),
          readingAnswers: asObject(payload.readingAnswers), writingDrafts: asObject(payload.writingDrafts),
          writingCompleted: asObject(payload.writingCompleted), listeningAnswers: cleanListening,
          dailyGoal: {
            cards: Math.max(1, Number(oldGoal.cards) || 10), shadow: Math.max(1, Number(oldGoal.shadow) || 3),
            practice: Math.max(1, Number(oldGoal.practice) || 1)
          },
          dailyLog: {
            date: asString(oldLog.date), cards: Math.max(0, Number(oldLog.cards) || 0),
            shadow: Math.max(0, Number(oldLog.shadow) || 0), practice: Math.max(0, Number(oldLog.practice) || 0)
          },
          streak: { count: Math.max(0, Number(oldStreak.count) || 0), lastDate: asString(oldStreak.lastDate) },
          settings: {
            speechRate: Math.min(1.5, Math.max(0.5, Number(oldSettings.speechRate) || 1)),
            accent: oldSettings.accent === 'en-GB' ? 'en-GB' : 'en-US',
            darkMode: typeof oldSettings.darkMode === 'boolean' ? oldSettings.darkMode : state.settings.darkMode,
            voiceName: asString(oldSettings.voiceName)
          }
        };
        ensureTodayDailyLog();
        customActiveShadow = null;
        currentShadowId = DEFAULT_SHADOWING[0].id;
        spCurrentPromptId = DEFAULT_SPEAKING[0].id;
        currentReadingId = DEFAULT_READINGS[0].id;
        currentWritingId = DEFAULT_WRITING[0].id;
        currentListeningId = (DEFAULT_LISTENING[0] && DEFAULT_LISTENING[0].id) || '';
        saveState();
        initDarkMode();
        renderSpeedButtons();
        renderAccentButtons();
        renderStats();
        renderDailyGoalStrip();
        renderDataSummary();
        renderDailyGoalInputs();
        renderCustomItemsManager();
        initVoices();
        switchTab(activeTab);
        showImportFeedback('Đã khôi phục toàn bộ tiến độ và dữ liệu sao lưu thành công!', true);
        showToast('Khôi phục bản sao lưu thành công!', 'success');
        return;
      }

      let addedCards = 0, addedSpeaking = 0, addedShadow = 0, addedLessons = 0, addedReadings = 0;
      const norm = value => String(value || '').trim().toLocaleLowerCase();
      const validQuizQuestion = q => q && typeof q.question === 'string' && q.question.trim() && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(Number(q.answer)) && Number(q.answer) >= 0 && Number(q.answer) < q.options.length;
      const existingSpeaking = new Set(getAllSpeaking().map(item => `${Number(item.part)}|${norm(item.title)}`));
      const existingShadow = new Set(getAllShadowing().map(item => norm(item.text)));
      const existingLessons = new Set(getAllLessons().map(item => norm(item.title)));
      const existingReadings = new Set(getAllReadings().map(item => norm(item.title)));

      if (Array.isArray(parsed.flashcards)) {
        const existingWords = new Set(getAllCards().map(c => c.word.toLowerCase()));
        parsed.flashcards.forEach(item => {
          if (item && typeof item.word === 'string' && item.word.trim() && typeof item.meaning === 'string' && item.meaning.trim()) {
            const w = item.word.trim();
            if (!existingWords.has(w.toLowerCase())) {
              existingWords.add(w.toLowerCase());
              state.customCards.unshift({
                id: makeSafeId('fc-imp'),
                stage: Math.min(4, Math.max(1, Number(item.stage) || 4)),
                band: String(item.band || getStageInfo(item.stage || 4).range),
                word: w,
                ipa: String(item.ipa || ''),
                meaning: String(item.meaning).trim(),
                example: String(item.example || ''),
                exampleVi: String(item.exampleVi || '')
              });
              addedCards++;
            }
          }
        });
      }

      if (Array.isArray(parsed.speaking)) {
        parsed.speaking.forEach(item => {
          if (!item || typeof item.title !== 'string' || !Array.isArray(item.questions)) return;
          const title = item.title.trim();
          const part = [1, 2, 3].includes(Number(item.part)) ? Number(item.part) : 2;
          const questions = item.questions.map(q => String(q || '').trim()).filter(Boolean);
          const key = `${part}|${norm(title)}`;
          if (!title || !questions.length || existingSpeaking.has(key)) return;
          existingSpeaking.add(key);
          state.customSpeaking.push({
            id: makeSafeId('sp-imp'),
            part,
            title,
            cueIntro: item.cueIntro ? String(item.cueIntro) : 'You should say:',
            questions,
            vocab: Array.isArray(item.vocab) ? item.vocab.filter(v => v && typeof v.word === 'string' && v.word.trim()).map(v => ({ word: v.word.trim(), ipa: String(v.ipa || ''), meaning: String(v.meaning || ''), example: String(v.example || ''), exampleVi: String(v.exampleVi || '') })) : [],
            upgrade: item.upgrade && typeof item.upgrade === 'object' ? item.upgrade : null,
            sample: String(item.sample || '')
          });
          addedSpeaking++;
        });
      }

      if (Array.isArray(parsed.shadowing)) {
        parsed.shadowing.forEach(item => {
          if (!item || typeof item.text !== 'string') return;
          const textValue = item.text.trim();
          const key = norm(textValue);
          if (!key || existingShadow.has(key)) return;
          existingShadow.add(key);
          state.customShadowing.push({
            id: makeSafeId('sh-imp'),
            stage: Math.min(4, Math.max(1, Number(item.stage) || 2)),
            category: String(item.category || 'Tự thêm'),
            text: textValue,
            ipa: String(item.ipa || ''),
            vi: String(item.vi || '')
          });
          addedShadow++;
        });
      }

      if (Array.isArray(parsed.lessons)) {
        parsed.lessons.forEach(item => {
          if (!item || typeof item.title !== 'string' || !Array.isArray(item.keyPoints)) return;
          const title = item.title.trim();
          const key = norm(title);
          const keyPoints = item.keyPoints.map(k => String(k || '').trim()).filter(Boolean);
          if (!title || !keyPoints.length || existingLessons.has(key)) return;
          existingLessons.add(key);
          const examples = Array.isArray(item.examples) ? item.examples.filter(ex => ex && typeof ex.en === 'string' && ex.en.trim()) : [];
          const quiz = Array.isArray(item.quiz) ? item.quiz.filter(validQuizQuestion).map(q => ({ ...q, answer: Number(q.answer) })) : [];
          state.customLessons.push({
            id: makeSafeId('l-imp'),
            stage: Math.min(4, Math.max(1, Number(item.stage) || 2)),
            title,
            duration: String(item.duration || '10 phút'),
            tag: String(item.tag || 'Tự thêm'),
            summary: String(item.summary || ''),
            keyPoints,
            examples,
            quiz
          });
          addedLessons++;
        });
      }

      if (Array.isArray(parsed.readings)) {
        parsed.readings.forEach(item => {
          if (!item || typeof item.title !== 'string' || typeof item.passage !== 'string') return;
          const title = item.title.trim();
          const passage = item.passage.trim();
          const key = norm(title);
          if (!title || !passage || existingReadings.has(key)) return;
          existingReadings.add(key);
          const questions = Array.isArray(item.questions) ? item.questions.filter(validQuizQuestion).map(q => ({ ...q, answer: Number(q.answer) })) : [];
          state.customReadings.push({
            id: makeSafeId('rd-imp'),
            stage: Math.min(4, Math.max(1, Number(item.stage) || 3)),
            title,
            passage,
            vocab: Array.isArray(item.vocab) ? item.vocab.filter(v => v && typeof v.word === 'string' && v.word.trim()).map(v => ({ word: v.word.trim(), ipa: String(v.ipa || ''), meaning: String(v.meaning || ''), example: String(v.example || ''), exampleVi: String(v.exampleVi || '') })) : [],
            questions
          });
          addedReadings++;
        });
      }

      const total = addedCards + addedSpeaking + addedShadow + addedLessons + addedReadings;
      if (total === 0) {
        showImportFeedback('Không có mục mới nào được thêm (có thể từ vựng đã trùng hoặc JSON chưa đúng khóa flashcards / speaking / shadowing / lessons / readings).', false);
        return;
      }

      saveState();
      renderStats();
      renderDataSummary();
      renderCustomItemsManager();
      switchTab(activeTab);
      const parts = [];
      if (addedCards) parts.push(`${addedCards} từ flashcard`);
      if (addedSpeaking) parts.push(`${addedSpeaking} đề Speaking`);
      if (addedShadow) parts.push(`${addedShadow} câu Shadowing`);
      if (addedLessons) parts.push(`${addedLessons} bài học`);
      if (addedReadings) parts.push(`${addedReadings} bài Đọc`);
      showImportFeedback(`Thành công! Đã thêm ${parts.join(', ')}.`, true);
      showToast(`Đã thêm ${total} mục dữ liệu mới!`, 'success');
      document.getElementById('import-json-textarea').value = '';
    }

    function promptResetAll() {
      openConfirmModal(
        'Đặt lại toàn bộ dữ liệu?',
        'Tất cả tiến độ học, chuỗi ngày học, ghi chú, lịch ôn SRS và dữ liệu tự thêm sẽ bị xóa. Hãy xuất bản sao lưu JSON trước nếu cần giữ lại.',
        'Xóa & đặt lại',
        () => {
          pauseSpeakingTimer();
          stopShadowMic(false);
          stopSpeakingTranscriptMic(false);
          stopAudioRecorder('shadow', true);
          stopAudioRecorder('speaking', true);
          clearRecordedAudio('shadow');
          clearRecordedAudio('speaking');
          stopListeningAudio();
          resetSpeakingTranscriptUI();
          try {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem('ielts_path_0_65_v1');
          } catch (e) {}

          state = {
            completedLessons: [], quizAnswers: {}, cardMeta: {},
            customCards: [], customLessons: [], customSpeaking: [], customShadowing: [], customReadings: [],
            speakingNotes: {}, shadowScores: {}, readingAnswers: {}, writingDrafts: {}, writingCompleted: {}, listeningAnswers: {},
            dailyGoal: { cards: 10, shadow: 3, practice: 1 },
            dailyLog: { date: getLocalDateStr(), cards: 0, shadow: 0, practice: 0 },
            streak: { count: 0, lastDate: '' },
            settings: { speechRate: 1.0, accent: 'en-US', darkMode: state.settings.darkMode, voiceName: '' }
          };

          activeTab = activeTab || 'roadmap';
          roadmapStageFilter = 'all';
          currentLessonId = null;
          shadowSubMode = 'practice';
          currentIpaSym = 'iː';
          shadowDictationHidden = false;
          currentShadowId = DEFAULT_SHADOWING[0].id;
          customActiveShadow = null;
          fcView = 'study'; fcMode = 'due'; fcStageFilter = 'all'; fcFilteredIds = []; fcCurrentIndex = 0; fcIsFlipped = false;
          editingCardId = null;
          spPart = 1; spBandTarget = '6.0'; spCurrentPromptId = DEFAULT_SPEAKING[0].id; spShowHints = true;
          spTimerMode = 'speak';
          rdBandFilter = 'all'; wrBandFilter = 'all'; wrExampleBand = '6.0'; rwMode = 'reading';
          currentReadingId = DEFAULT_READINGS[0].id;
          currentWritingId = DEFAULT_WRITING[0].id;
          currentListeningId = (DEFAULT_LISTENING[0] && DEFAULT_LISTENING[0].id) || '';
          importMode = 'merge';
          resetSpeakingTimer(true);
          saveState();
          initDarkMode();
          renderSpeedButtons();
          renderAccentButtons();
          renderStats();
          renderDailyGoalStrip();
          switchTab(activeTab);
          showToast('Đã đặt lại dữ liệu và các trạng thái đang chạy.', 'success');
        }
      );
    }
