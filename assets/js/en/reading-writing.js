/* =====================================================================
       11. TAB 5: PHÒNG ĐỌC & VIẾT (READING & WRITING MINI-LAB)
    ===================================================================== */
    function setRwMode(mode) {
      rwMode = mode;
      const isRead = mode === 'reading';
      document.getElementById('rw-panel-reading').classList.toggle('hidden', !isRead);
      document.getElementById('rw-panel-writing').classList.toggle('hidden', isRead);
      document.getElementById('rw-mode-reading').className = `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
        isRead ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
      }`;
      document.getElementById('rw-mode-writing').className = `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
        !isRead ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
      }`;
      renderRwTab();
    }

    function renderRwTab() {
      if (rwMode === 'reading') renderReadingPanel();
      else renderWritingPanel();
    }

    function renderReadingPanel() {
      const allList = getAllReadings();
      const list = rdBandFilter === 'all' ? allList : allList.filter(r => getBandGroupFromStage(r.stage) === rdBandFilter);
      const select = document.getElementById('reading-select');
      const filter = document.getElementById('rd-band-filter');
      if (filter) filter.value = rdBandFilter;
      if (!list.some(r => r.id === currentReadingId) && list[0]) currentReadingId = list[0].id;
      select.innerHTML = list.map(r => `<option value="${escapeHtml(r.id)}" ${r.id === currentReadingId ? 'selected' : ''}>${getBandRangeLabel(r.stage)} • ${escapeHtml(r.title)}</option>`).join('');

      if (!list.length) {
        document.getElementById('rd-title').textContent = 'Chưa có bài đọc ở mức này';
        document.getElementById('rd-passage').textContent = 'Hãy chọn mức khác hoặc bổ sung bài đọc mới trong các phiên bản tiếp theo.';
        document.getElementById('rd-meta').textContent = '0 từ';
        document.getElementById('rd-vocab-list').innerHTML = '';
        document.getElementById('rd-questions-list').innerHTML = '<p class="text-xs text-slate-500">Chưa có câu hỏi cho bộ lọc này.</p>';
        document.getElementById('rd-score-badge').textContent = '0/0 đúng';
        document.getElementById('rd-delete-custom-btn').classList.add('hidden');
        renderReadingBandGuide();
        return;
      }

      const item = list.find(r => r.id === currentReadingId) || list[0];
      if (!item) return;
      const stage = getStageInfo(item.stage);
      const badge = document.getElementById('rd-stage-badge');
      badge.className = `px-2.5 py-0.5 rounded-full text-xs font-bold ${stage.badgeClass}`;
      badge.textContent = `Chặng ${stage.id}: ${stage.range}`;
      const wc = (item.passage || '').trim().split(/\s+/).filter(Boolean).length;
      document.getElementById('rd-meta').textContent = `~${wc} từ`;
      document.getElementById('rd-title').textContent = item.title;
      document.getElementById('rd-passage').textContent = item.passage || '';

      const isCustom = state.customReadings.some(r => r.id === item.id);
      document.getElementById('rd-delete-custom-btn').classList.toggle('hidden', !isCustom);

      const vWrap = document.getElementById('rd-vocab-list');
      vWrap.innerHTML = (item.vocab || []).map((v, idx) => `
        <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">${escapeHtml(v.word)} <span class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">${escapeHtml(v.ipa || '')}</span></div>
            <div class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(v.meaning || '')}</div>
          </div>
          <button onclick="addReadingVocabIdx(${idx})" title="Lưu vào Flashcard" class="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 shrink-0">+</button>
        </div>
      `).join('') || '<p class="text-xs text-slate-400">Chưa có danh sách từ vựng.</p>';

      const ansMap = state.readingAnswers[item.id] || {};
      let correctCount = 0;
      const qs = item.questions || [];
      qs.forEach((q, i) => { if (ansMap[i] === q.answer) correctCount++; });
      document.getElementById('rd-score-badge').textContent = `${correctCount}/${qs.length} đúng`;

      document.getElementById('rd-questions-list').innerHTML = qs.map((q, qIdx) => {
        const picked = ansMap[qIdx];
        const hasPicked = picked !== undefined;
        return `
          <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
            <p class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">${qIdx + 1}. ${escapeHtml(q.question)}</p>
            <div class="flex flex-wrap gap-1.5">
              ${q.options.map((opt, oIdx) => {
                let cls = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200';
                if (hasPicked) {
                  if (oIdx === q.answer) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-semibold';
                  else if (oIdx === picked) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                }
                return `<button onclick="answerReadingQuiz(${qIdx}, ${oIdx})" class="text-left px-3 py-1.5 rounded-lg border text-xs transition-all ${cls}">${escapeHtml(opt)}</button>`;
              }).join('')}
            </div>
            ${hasPicked ? `<p id="rd-ai-feedback-${qIdx}" class="text-[11px] p-2 rounded-lg ${picked === q.answer ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'}"><strong>${picked === q.answer ? 'Chính xác!' : 'Chưa đúng:'}</strong> ${escapeHtml(q.explain || '')}</p>` : ''}
          </div>
        `;
      }).join('');

      if (window.LanguageParkAI) {
        qs.forEach((q, qIdx) => {
          const picked = ansMap[qIdx];
          if (picked === undefined || Number(picked) === Number(q.answer)) return;
          const feedback = document.getElementById(`rd-ai-feedback-${qIdx}`);
          const host = feedback && feedback.parentElement;
          if (!host) return;
          window.LanguageParkAI.mountExplainButton(host, {
            course: 'en', activity: 'reading', question: q.question,
            selectedAnswer: q.options[picked], correctAnswer: q.options[q.answer],
            lessonExplanation: q.explain || '', sourceText: item.passage || '',
            relatedContent: item.title || ''
          });
        });
      }
      renderReadingBandGuide();
    }

    function selectReading(id) {
      currentReadingId = id;
      renderReadingPanel();
    }
    function speakCurrentReading(rate) {
      const item = getAllReadings().find(r => r.id === currentReadingId);
      if (item && item.passage) speakText(item.passage, rate);
    }
    function addReadingVocabIdx(idx) {
      const item = getAllReadings().find(r => r.id === currentReadingId);
      if (item && item.vocab && item.vocab[idx]) {
        const v = item.vocab[idx];
        quickAddVocabToFlashcards(v.word, v.ipa, v.meaning, v.example);
      }
    }
    function answerReadingQuiz(qIdx, oIdx) {
      if (!state.readingAnswers[currentReadingId]) state.readingAnswers[currentReadingId] = {};
      const item = getAllReadings().find(r => r.id === currentReadingId);
      const wasDoneAll = Boolean(item && item.questions && Object.keys(state.readingAnswers[currentReadingId]).length === item.questions.length);
      state.readingAnswers[currentReadingId][qIdx] = oIdx;
      const isNowDoneAll = Boolean(item && item.questions && Object.keys(state.readingAnswers[currentReadingId]).length === item.questions.length);
      if (!wasDoneAll && isNowDoneAll) {
        incrementDailyGoal('practice');
        showToast('Bạn đã hoàn thành toàn bộ câu hỏi bài đọc!', 'success');
      } else {
        recordStudyActivity();
      }
      renderReadingPanel();
    }
    function promptDeleteCurrentReading() {
      const item = state.customReadings.find(r => r.id === currentReadingId);
      if (!item) return;
      openConfirmModal('Xóa bài đọc tự thêm', `Bạn có chắc muốn xóa bài "${item.title}" không?`, 'Xóa', () => {
        state.customReadings = state.customReadings.filter(r => r.id !== item.id);
        delete state.readingAnswers[item.id];
        currentReadingId = DEFAULT_READINGS[0].id;
        saveState();
        renderStats();
        renderReadingPanel();
        showToast('Đã xóa bài đọc tự thêm.', 'info');
      });
    }

    function renderWritingPanel() {
      const select = document.getElementById('writing-select');
      const filter = document.getElementById('wr-band-filter');
      if (filter) filter.value = wrBandFilter;
      const list = wrBandFilter === 'all' ? DEFAULT_WRITING : DEFAULT_WRITING.filter(w => getBandGroupFromStage(w.stage) === wrBandFilter);
      if (!list.length) {
        if (select) select.innerHTML = '';
        document.getElementById('wr-stage-badge').textContent = 'Không có bài';
        document.getElementById('wr-type-badge').textContent = 'Bộ lọc rỗng';
        document.getElementById('wr-title').textContent = 'Chưa có bài viết ở mức này';
        document.getElementById('wr-prompt').textContent = 'Hãy chọn mức luyện tập khác để tiếp tục.';
        document.getElementById('wr-target-label').textContent = 'Mục tiêu: —';
        document.getElementById('wr-visual-data').classList.add('hidden');
        document.getElementById('wr-visual-data').innerHTML = '';
        document.getElementById('wr-checklist').innerHTML = '';
        document.getElementById('wr-model-answer').textContent = '';
        const textarea = document.getElementById('wr-textarea');
        textarea.value = '';
        textarea.disabled = true;
        document.getElementById('wr-word-count').textContent = '0 từ';
        renderWritingBandGuide();
        return;
      }
      if (!list.some(w => w.id === currentWritingId)) currentWritingId = list[0].id;
      select.innerHTML = list.map(w => `<option value="${escapeHtml(w.id)}" ${w.id === currentWritingId ? 'selected' : ''}>${getBandRangeLabel(w.stage)} • ${escapeHtml(w.type)}: ${escapeHtml(w.title)}</option>`).join('');
      const item = list.find(w => w.id === currentWritingId) || list[0];
      const stage = getStageInfo(item.stage);
      const badge = document.getElementById('wr-stage-badge');
      badge.className = `px-2.5 py-0.5 rounded-full text-xs font-bold ${stage.badgeClass}`;
      badge.textContent = `Chặng ${stage.id}: ${stage.range}`;
      document.getElementById('wr-type-badge').textContent = item.type;
      document.getElementById('wr-title').textContent = item.title;
      document.getElementById('wr-prompt').textContent = item.prompt;
      document.getElementById('wr-target-label').textContent = `Mục tiêu: ${item.minWords}–${item.maxWords} từ`;

      const visBox = document.getElementById('wr-visual-data');
      if (item.visualTable && item.visualTable.length) {
        visBox.classList.remove('hidden');
        visBox.innerHTML = `
          <div class="rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60 p-3.5 space-y-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">${escapeHtml(item.visualTitle || 'Dữ liệu đề bài')}</div>
            ${item.visualTable.map(row => `
              <div class="flex items-center gap-3 text-xs">
                <span class="w-16 font-semibold shrink-0">${escapeHtml(row.label)}</span>
                <div class="flex-1 h-3 bg-white dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/60 dark:border-slate-700">
                  <div class="h-full bg-indigo-500 rounded-full" style="width:${Math.max(0, Math.min(100, Number(row.pct) || 0))}%"></div>
                </div>
                <span class="w-20 text-right font-bold shrink-0">${escapeHtml(row.val)}</span>
              </div>
            `).join('')}
          </div>
        `;
      } else {
        visBox.classList.add('hidden');
        visBox.innerHTML = '';
      }

      document.getElementById('wr-checklist').innerHTML = item.checklist.map(c => `<li class="flex items-start gap-2"><span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span><span>${escapeHtml(c)}</span></li>`).join('');
      document.getElementById('wr-model-answer').textContent = item.model;
      const textarea = document.getElementById('wr-textarea');
      textarea.disabled = false;
      textarea.value = state.writingDrafts[item.id] || '';
      updateWritingMetrics();
      renderWritingBandGuide();
    }
    function selectWriting(id) {
      currentWritingId = id;
      renderWritingPanel();
    }

    let wrSaveTimeout = null;
    function onWritingInput() {
      const targetId = currentWritingId;
      const input = document.getElementById('wr-textarea');
      if (!input || input.disabled) return;
      const val = input.value;
      state.writingDrafts[targetId] = val;
      // Không xóa cờ hoàn thành ở mỗi lần gõ: tránh người dùng cộng lặp mục tiêu ngày.
      updateWritingMetrics();
      clearTimeout(wrSaveTimeout);
      wrSaveTimeout = setTimeout(() => {
        saveState();
        if (currentWritingId !== targetId) return;
        const badge = document.getElementById('wr-saved-badge');
        if (badge) {
          badge.classList.remove('opacity-0');
          setTimeout(() => {
            if (currentWritingId === targetId) badge.classList.add('opacity-0');
          }, 1400);
        }
      }, 300);
    }
    function updateWritingMetrics() {
      const item = DEFAULT_WRITING.find(w => w.id === currentWritingId) || DEFAULT_WRITING[0];
      const text = document.getElementById('wr-textarea').value.trim();
      const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
      const wcBadge = document.getElementById('wr-word-count');
      wcBadge.textContent = `${words} từ`;
      if (words >= item.minWords && words <= item.maxWords + 20) {
        wcBadge.className = 'px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
      } else {
        wcBadge.className = 'px-2 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200';
      }

      const linkers = ['because', 'since', 'although', 'though', 'however', 'therefore', 'moreover', 'in addition', 'for instance', 'for example', 'consequently', 'overall', 'on the other hand', 'despite', 'first', 'finally', 'so'];
      const lower = text.toLowerCase();
      const found = linkers.filter(l => new RegExp(`\\b${l}\\b`, 'i').test(lower));
      document.getElementById('wr-linkers-found').innerHTML = found.length
        ? `Từ nối phát hiện (${found.length}): <span class="font-semibold text-indigo-600 dark:text-indigo-400">${found.map(escapeHtml).join(', ')}</span>`
        : 'Từ nối phát hiện: chưa có (thử dùng because, although, however, therefore...)';
    }

    function markWritingDone() {
      const item = DEFAULT_WRITING.find(w => w.id === currentWritingId) || DEFAULT_WRITING[0];
      const text = document.getElementById('wr-textarea').value;
      const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
      if (words < item.minWords) {
        showToast(`Bài này cần tối thiểu ${item.minWords} từ trước khi đánh dấu hoàn thành. Bản nháp vẫn được lưu.`, 'warning');
        return;
      }
      state.writingDrafts[currentWritingId] = text;
      if (state.writingCompleted[currentWritingId]) {
        saveState();
        showToast('Bài viết này đã được tính hoàn thành trước đó. Bạn vẫn có thể tiếp tục chỉnh sửa.', 'info');
        return;
      }
      state.writingCompleted[currentWritingId] = true;
      saveState();
      incrementDailyGoal('practice');
      showToast('Đã hoàn thành bài viết theo số từ mục tiêu!', 'success');
    }

    function speakWritingModel(rate) {
      const item = DEFAULT_WRITING.find(w => w.id === currentWritingId);
      if (item && item.model) speakText(item.model, rate);
    }
