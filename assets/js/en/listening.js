/* =====================================================================
       8B. IELTS LISTENING PRACTICE (TTS-BASED SUPPLEMENTARY EXERCISES)
    ===================================================================== */
    let currentListeningId = (DEFAULT_LISTENING[0] && DEFAULT_LISTENING[0].id) || '';
    let listeningUtterance = null;
    let listeningPlaybackItemId = '';
    let listeningPlaybackToken = 0;

    function getCurrentListeningTask() {
      return DEFAULT_LISTENING.find(item => item.id === currentListeningId) || DEFAULT_LISTENING[0] || null;
    }

    function renderListeningPanel() {
      const select = document.getElementById('listening-select');
      if (!select) return;
      if (!DEFAULT_LISTENING.length) {
        select.innerHTML = '';
        document.getElementById('ls-title').textContent = 'Chưa có bài Listening';
        document.getElementById('ls-context').textContent = 'Ngân hàng bài nghe đang trống.';
        document.getElementById('ls-part-label').textContent = 'Listening';
        document.getElementById('ls-note').textContent = 'Hãy nhập nội dung bài nghe trong mục dữ liệu.';
        document.getElementById('ls-score').textContent = '—';
        document.getElementById('ls-questions').innerHTML = '';
        document.getElementById('ls-transcript').textContent = '';
        document.getElementById('ls-play-status').textContent = 'Chưa có nội dung audio.';
        return;
      }
      if (!DEFAULT_LISTENING.some(item => item.id === currentListeningId)) currentListeningId = DEFAULT_LISTENING[0].id;
      select.innerHTML = DEFAULT_LISTENING.map(item => `<option value="${escapeHtml(item.id)}" ${item.id === currentListeningId ? 'selected' : ''}>Part ${item.part} · ${escapeHtml(item.title)}</option>`).join('');
      const item = getCurrentListeningTask();
      document.getElementById('ls-title').textContent = item.title;
      document.getElementById('ls-context').textContent = item.context;
      document.getElementById('ls-part-label').textContent = `IELTS Listening Part ${item.part} · Bài luyện ${item.stage}`;
      document.getElementById('ls-note').textContent = item.note || 'Bài luyện nghe ngắn bằng TTS.';
      const saved = state.listeningAnswers[item.id];
      const selected = saved && saved.answers ? saved.answers : {};
      document.getElementById('ls-score').textContent = saved && saved.submitted ? `${saved.score}/${item.questions.length} đúng` : 'Chưa làm';
      document.getElementById('ls-questions').innerHTML = item.questions.map((q, qIndex) => {
        const picked = selected[qIndex];
        return `<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
          <p class="text-sm font-semibold">${qIndex + 1}. ${escapeHtml(q.question)}</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${q.options.map((opt, oIndex) => {
            let cls = 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800';
            if (saved && saved.submitted) {
              if (oIndex === q.answer) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
              else if (picked === oIndex) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
            } else if (picked === oIndex) cls = 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40';
            return `<label class="flex items-start gap-2 rounded-lg border p-2 text-xs cursor-pointer ${cls}"><input type="radio" name="ls-q-${qIndex}" value="${oIndex}" ${picked === oIndex ? 'checked' : ''} ${saved && saved.submitted ? 'disabled' : ''} class="mt-0.5"><span>${escapeHtml(opt)}</span></label>`;
          }).join('')}</div>
          ${saved && saved.submitted ? `<p id="ls-ai-feedback-${qIndex}" class="text-xs ${picked === q.answer ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}"><b>${picked === q.answer ? 'Đúng.' : `Đáp án: ${escapeHtml(q.options[q.answer])}.`}</b> ${escapeHtml(q.explain)}</p>` : ''}
        </div>`;
      }).join('');

      if (saved && saved.submitted && window.LanguageParkAI) {
        item.questions.forEach((q, qIndex) => {
          const picked = selected[qIndex];
          if (picked === undefined || Number(picked) === Number(q.answer)) return;
          const feedback = document.getElementById(`ls-ai-feedback-${qIndex}`);
          const host = feedback && feedback.parentElement;
          if (!host) return;
          window.LanguageParkAI.mountExplainButton(host, {
            course: 'en', activity: 'listening', question: q.question,
            selectedAnswer: q.options[picked], correctAnswer: q.options[q.answer],
            lessonExplanation: q.explain || '', sourceText: item.transcript || '',
            relatedContent: `${item.title || ''} · IELTS Listening Part ${item.part || ''}`
          });
        });
      }
      const transcript = document.getElementById('ls-transcript');
      transcript.textContent = `Transcript · ${item.title}\n\n${item.transcript}`;
      if (!transcript.dataset.revealed) transcript.classList.add('hidden');
      const status = document.getElementById('ls-play-status');
      if (listeningUtterance && listeningPlaybackItemId === item.id) {
        status.textContent = 'Đang phát giọng đọc tổng hợp…';
      } else if (saved && saved.submitted) {
        status.textContent = 'Đã hoàn thành bài nghe. Bạn có thể mở transcript để kiểm tra lại.';
      } else if (saved && saved.played) {
        status.textContent = 'Đã phát bài nghe ít nhất một lần. Hãy hoàn thành câu hỏi trước khi xem transcript.';
      } else {
        status.textContent = 'Chưa phát audio. Hãy nghe trước khi xem transcript.';
      }
    }
    function selectListening(id) {
      stopListeningAudio();
      currentListeningId = id;
      const transcript = document.getElementById('ls-transcript');
      transcript.dataset.revealed = '';
      renderListeningPanel();
    }

    function playListeningAudio() {
      const item = getCurrentListeningTask();
      if (!item) return;
      if (!('speechSynthesis' in window)) {
        showToast('Trình duyệt này chưa hỗ trợ đọc văn bản thành tiếng.', 'warning');
        return;
      }
      const previous = state.listeningAnswers[item.id];
      const replayToggle = document.getElementById('ls-replay-toggle');
      const allowReplay = Boolean(replayToggle && replayToggle.checked);
      if (previous && previous.played && !allowReplay) {
        showToast('Bạn đã nghe bài này. Bật tùy chọn nghe lại để luyện tập thêm.', 'warning');
        return;
      }
      stopListeningAudio();
      const token = ++listeningPlaybackToken;
      const utterance = new SpeechSynthesisUtterance(item.transcript.replace(/\n/g, '. '));
      utterance.lang = state.settings.accent || 'en-US';
      utterance.rate = 0.92;
      const voices = availableVoices.length ? availableVoices : window.speechSynthesis.getVoices();
      let preferred = null;
      if (state.settings.voiceName) preferred = voices.find(v => v.name === state.settings.voiceName) || null;
      if (!preferred) {
        preferred = voices.find(v => v.lang && v.lang.toLowerCase().replace('_', '-') === utterance.lang.toLowerCase()) ||
          voices.find(v => v.lang && v.lang.toLowerCase().startsWith(utterance.lang.slice(0, 2).toLowerCase()));
      }
      if (preferred) utterance.voice = preferred;
      listeningUtterance = utterance;
      listeningPlaybackItemId = item.id;
      utterance.onstart = () => {
        if (token !== listeningPlaybackToken || listeningUtterance !== utterance) return;
        document.getElementById('ls-play-status').textContent = 'Đang phát giọng đọc tổng hợp…';
      };
      utterance.onend = () => {
        if (token !== listeningPlaybackToken || listeningUtterance !== utterance) return;
        listeningUtterance = null;
        listeningPlaybackItemId = '';
        document.getElementById('ls-play-status').textContent = 'Đã phát xong. Hãy trả lời câu hỏi trước khi mở transcript.';
        if (!state.listeningAnswers[item.id]) state.listeningAnswers[item.id] = { answers: {}, submitted: false, score: 0, played: true };
        else state.listeningAnswers[item.id].played = true;
        saveState();
      };
      utterance.onerror = () => {
        if (token !== listeningPlaybackToken || listeningUtterance !== utterance) return;
        listeningUtterance = null;
        listeningPlaybackItemId = '';
        document.getElementById('ls-play-status').textContent = 'Không phát được audio trên thiết bị này.';
      };
      window.speechSynthesis.speak(utterance);
    }
    function stopListeningAudio() {
      const wasPlaying = Boolean(listeningUtterance);
      // Invalidate callbacks before cancel(), because cancel may fire onend/onerror.
      listeningPlaybackToken++;
      listeningUtterance = null;
      listeningPlaybackItemId = '';
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      const status = document.getElementById('ls-play-status');
      if (wasPlaying && status && status.textContent.startsWith('Đang phát')) {
        status.textContent = 'Đã dừng phát audio.';
      }
    }
    function toggleListeningTranscript() {
      const el = document.getElementById('ls-transcript');
      if (!el) return;
      const saved = state.listeningAnswers[currentListeningId];
      const isHidden = el.classList.contains('hidden');
      if (isHidden && !(saved && saved.submitted)) {
        showToast('Bạn nên nộp đáp án trước khi xem transcript để tự kiểm tra khả năng nghe.', 'info');
      }
      el.classList.toggle('hidden', !isHidden);
      el.dataset.revealed = isHidden ? '1' : '';
    }
    function submitListeningAnswers() {
      const item = getCurrentListeningTask();
      const answers = {};
      for (let i = 0; i < item.questions.length; i++) {
        const checked = document.querySelector(`input[name="ls-q-${i}"]:checked`);
        if (checked) answers[i] = Number(checked.value);
      }
      if (Object.keys(answers).length !== item.questions.length) {
        showToast('Hãy trả lời tất cả câu hỏi trước khi kiểm tra.', 'warning');
        return;
      }
      const prev = state.listeningAnswers[item.id];
      const wasAlreadySubmitted = Boolean(prev && prev.submitted);
      const score = item.questions.reduce((sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0), 0);
      state.listeningAnswers[item.id] = { answers, submitted: true, score, played: Boolean(prev && prev.played) };
      saveState();
      if (!wasAlreadySubmitted) incrementDailyGoal('practice');
      renderListeningPanel();
      showToast(`Bạn đúng ${score}/${item.questions.length} câu. Hãy đọc giải thích cho từng câu.`, score >= item.questions.length * 0.7 ? 'success' : 'info');
    }

    function resetListeningTask() {
      delete state.listeningAnswers[currentListeningId];
      saveState();
      const transcript = document.getElementById('ls-transcript');
      transcript.dataset.revealed = '';
      transcript.classList.add('hidden');
      stopListeningAudio();
      renderListeningPanel();
    }
