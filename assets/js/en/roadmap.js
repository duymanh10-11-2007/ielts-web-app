/* =====================================================================
       7. TAB 1: LỘ TRÌNH 4 CHẶNG & MODAL CHI TIẾT BÀI HỌC
    ===================================================================== */
    function setRoadmapStageFilter(filter) {
      roadmapStageFilter = filter;
      renderRoadmap();
    }

    function renderRoadmap() {
      const pills = document.getElementById('roadmap-stage-pills');
      const filterOpts = [{ id: 'all', label: 'Tất cả' }, ...STAGES.map(s => ({ id: String(s.id), label: `Chặng ${s.id}` }))];
      pills.innerHTML = filterOpts.map(opt => {
        const active = String(roadmapStageFilter) === opt.id;
        return `<button onclick="setRoadmapStageFilter('${opt.id}')" class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
          active
            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
        }">${escapeHtml(opt.label)}</button>`;
      }).join('');

      const allLessons = getAllLessons();
      const stagesToShow = STAGES.filter(s => roadmapStageFilter === 'all' || String(s.id) === String(roadmapStageFilter));
      const wrap = document.getElementById('roadmap-container');

      wrap.innerHTML = stagesToShow.map(stage => {
        const lessons = allLessons.filter(l => Number(l.stage) === stage.id);
        const doneCount = lessons.filter(l => state.completedLessons.includes(l.id)).length;
        const pct = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;

        return `
          <div class="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border ${stage.borderClass} shadow-sm space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="space-y-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${stage.badgeClass}">Chặng ${stage.id}: ${escapeHtml(stage.range)}</span>
                  <span class="text-xs font-semibold text-slate-400">${doneCount}/${lessons.length} bài (${pct}%)</span>
                </div>
                <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">${escapeHtml(stage.title)}</h2>
                <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">${escapeHtml(stage.desc)}</p>
              </div>
              <div class="w-full sm:w-36 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shrink-0">
                <div class="h-full ${stage.dotClass} rounded-full transition-all duration-300" style="width:${pct}%"></div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${lessons.map(lesson => {
                const isDone = state.completedLessons.includes(lesson.id);
                const isCustom = state.customLessons.some(cl => cl.id === lesson.id);
                return `
                  <button data-lesson-id="${escapeHtml(lesson.id)}" onclick="openLessonModal(this.dataset.lessonId)" class="text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 group ${
                    isDone
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60 hover:border-emerald-400'
                      : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400 hover:bg-white dark:hover:bg-slate-800'
                  }">
                    <div class="space-y-1.5">
                      <div class="flex items-center justify-between gap-2 text-[11px] font-semibold">
                        <span class="text-slate-500 dark:text-slate-400">${escapeHtml(lesson.tag || 'Bài học')} • ${escapeHtml(lesson.duration || '10 phút')}${isCustom ? ' • Tự thêm' : ''}</span>
                        ${isDone
                          ? '<span class="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg></span>'
                          : '<span class="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"></span>'
                        }
                      </div>
                      <h3 class="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors overflow-anywhere">${escapeHtml(lesson.title)}</h3>
                      <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">${escapeHtml(lesson.summary || '')}</p>
                    </div>
                    <div class="text-xs font-semibold ${isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}">
                      ${isDone ? 'Ôn lại bài →' : 'Mở bài học →'}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('');
    }

    function openLessonModal(lessonId) {
      const lesson = getAllLessons().find(l => l.id === lessonId);
      if (!lesson) return;
      currentLessonId = lessonId;

      const stage = getStageInfo(lesson.stage);
      const badge = document.getElementById('lm-stage-badge');
      badge.className = `px-2.5 py-0.5 rounded-full text-xs font-bold ${stage.badgeClass}`;
      badge.textContent = `Chặng ${stage.id}: ${stage.range}`;
      document.getElementById('lm-tag').textContent = lesson.tag || 'Bài học';
      document.getElementById('lm-duration').textContent = `• ${lesson.duration || '10 phút'}`;
      document.getElementById('lm-title').textContent = lesson.title;
      document.getElementById('lm-summary').textContent = lesson.summary || '';

      document.getElementById('lm-keypoints').innerHTML = (lesson.keyPoints || [])
        .map(p => `<li class="flex items-start gap-2.5"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span><span class="overflow-anywhere">${escapeHtml(p)}</span></li>`)
        .join('');

      document.getElementById('lm-examples').innerHTML = (lesson.examples || []).map((ex, idx) => `
        <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
          <p class="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug overflow-anywhere">${escapeHtml(ex.en)}</p>
          ${ex.ipa ? `<p class="text-xs text-indigo-600 dark:text-indigo-400 font-medium overflow-anywhere">${escapeHtml(ex.ipa)}</p>` : ''}
          ${ex.vi ? `<p class="text-xs text-slate-500 dark:text-slate-400 italic">${escapeHtml(ex.vi)}</p>` : ''}
          <div class="flex flex-wrap gap-1.5 pt-1">
            <button onclick="speakLessonExample(${idx}, 0.75)" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-[11px] font-semibold hover:bg-slate-200">Nghe 0.75x</button>
            <button onclick="speakLessonExample(${idx}, 1.0)" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold hover:bg-indigo-100">Nghe 1.0x</button>
            <button onclick="sendExampleToShadowing(${idx})" class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold hover:bg-emerald-100">Luyện Shadowing →</button>
          </div>
        </div>
      `).join('') || '<p class="text-xs text-slate-400">Bài này chưa có câu ví dụ.</p>';

      renderLessonQuiz(lesson);
      renderLessonCompleteButton();
      prepareModalOpen('lesson-modal', 'lm-title');
    }

    function closeLessonModal() {
      document.getElementById('lesson-modal').classList.add('hidden');
      syncModalScrollLock();
    }
    function speakLessonExample(idx, rate) {
      const lesson = getAllLessons().find(l => l.id === currentLessonId);
      if (lesson && lesson.examples && lesson.examples[idx]) {
        speakText(lesson.examples[idx].en, rate);
      }
    }

    function sendExampleToShadowing(idx) {
      const lesson = getAllLessons().find(l => l.id === currentLessonId);
      if (!lesson || !lesson.examples || !lesson.examples[idx]) return;
      const ex = lesson.examples[idx];
      customActiveShadow = {
        id: 'custom-from-lesson',
        stage: lesson.stage || 1,
        category: lesson.tag || 'Từ bài học',
        text: ex.en,
        ipa: ex.ipa || '',
        vi: ex.vi || ''
      };
      shadowSubMode = 'practice';
      closeLessonModal();
      switchTab('shadowing');
      resetShadowFeedback();
      showToast('Đã chuyển câu ví dụ sang phòng Shadowing!', 'success');
    }

    function renderLessonQuiz(lesson) {
      const wrap = document.getElementById('lm-quiz-wrap');
      const listEl = document.getElementById('lm-quiz-list');
      const quiz = lesson.quiz || [];
      if (quiz.length === 0) {
        wrap.classList.add('hidden');
        return;
      }
      wrap.classList.remove('hidden');
      const ansMap = state.quizAnswers[lesson.id] || {};
      listEl.innerHTML = quiz.map((q, qIdx) => {
        const picked = ansMap[qIdx];
        const hasPicked = picked !== undefined;
        return `
          <div class="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
            <p class="text-sm font-bold text-slate-900 dark:text-white">${qIdx + 1}. ${escapeHtml(q.question)}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${q.options.map((opt, oIdx) => {
                let cls = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200';
                if (hasPicked) {
                  if (oIdx === q.answer) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-semibold';
                  else if (oIdx === picked) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                }
                return `<button onclick="answerLessonQuiz(${qIdx}, ${oIdx})" class="text-left px-3 py-2 rounded-xl border text-xs sm:text-sm transition-all ${cls}">${escapeHtml(opt)}</button>`;
              }).join('')}
            </div>
            ${hasPicked ? `<p id="lm-ai-feedback-${qIdx}" class="text-xs p-2.5 rounded-xl ${picked === q.answer ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'}"><strong>${picked === q.answer ? 'Chính xác!' : 'Chưa đúng:'}</strong> ${escapeHtml(q.explain || '')}</p>` : ''}
          </div>
        `;
      }).join('');

      if (window.LanguageParkAI) {
        quiz.forEach((q, qIdx) => {
          const picked = ansMap[qIdx];
          if (picked === undefined || Number(picked) === Number(q.answer)) return;
          const feedback = document.getElementById(`lm-ai-feedback-${qIdx}`);
          const host = feedback && feedback.parentElement;
          if (!host) return;
          window.LanguageParkAI.mountExplainButton(host, {
            course: 'en', activity: 'quiz', question: q.question,
            selectedAnswer: q.options[picked], correctAnswer: q.options[q.answer],
            lessonExplanation: q.explain || '', relatedContent: lesson.title || ''
          });
        });
      }
    }

    function answerLessonQuiz(qIdx, oIdx) {
      if (!currentLessonId) return;
      if (!state.quizAnswers[currentLessonId]) state.quizAnswers[currentLessonId] = {};
      state.quizAnswers[currentLessonId][qIdx] = oIdx;
      recordStudyActivity();
      const lesson = getAllLessons().find(l => l.id === currentLessonId);
      if (lesson) renderLessonQuiz(lesson);
    }

    function renderLessonCompleteButton() {
      const btn = document.getElementById('lm-complete-btn');
      const isDone = state.completedLessons.includes(currentLessonId);
      if (isDone) {
        btn.className = 'px-5 py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-sm font-semibold transition-all flex items-center gap-2';
        btn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> Đã hoàn thành (bấm để bỏ đánh dấu)`;
      } else {
        btn.className = 'px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-all flex items-center gap-2 shadow-sm';
        btn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> Đánh dấu hoàn thành bài học`;
      }
      const isCustom = state.customLessons.some(l => l.id === currentLessonId);
      document.getElementById('lm-delete-custom-btn').classList.toggle('hidden', !isCustom);
    }

    function toggleCurrentLessonComplete() {
      if (!currentLessonId) return;
      const idx = state.completedLessons.indexOf(currentLessonId);
      if (idx === -1) {
        state.completedLessons.push(currentLessonId);
        recordStudyActivity();
        showToast('Chúc mừng! Bạn đã hoàn thành thêm 1 bài học.', 'success');
      } else {
        state.completedLessons.splice(idx, 1);
        saveState();
        renderStats();
        showToast('Đã bỏ đánh dấu hoàn thành bài học.', 'info');
      }
      renderLessonCompleteButton();
      renderRoadmap();
    }

    function promptDeleteCurrentLesson() {
      const lesson = state.customLessons.find(l => l.id === currentLessonId);
      if (!lesson) return;
      openConfirmModal('Xóa bài học tự thêm', `Bạn có chắc muốn xóa bài "${lesson.title}" không?`, 'Xóa bài', () => {
        state.customLessons = state.customLessons.filter(l => l.id !== currentLessonId);
        state.completedLessons = state.completedLessons.filter(id => id !== currentLessonId);
        delete state.quizAnswers[currentLessonId];
        saveState();
        closeLessonModal();
        renderStats();
        renderRoadmap();
        showToast('Đã xóa bài học tự thêm.', 'info');
      });
    }
