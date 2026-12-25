/* =====================================================================
       10. TAB 4: PHÒNG LUYỆN IELTS SPEAKING
    ===================================================================== */
    function renderSpeakingTab() {
      document.querySelectorAll('.sp-part-btn').forEach(btn => {
        const active = Number(btn.dataset.part) === spPart;
        btn.className = `sp-part-btn px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
          active
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`;
      });

      const list = getAllSpeaking().filter(p => Number(p.part) === spPart);
      if (!list.some(p => p.id === spCurrentPromptId) && list[0]) {
        spCurrentPromptId = list[0].id;
      }
      const select = document.getElementById('speaking-prompt-select');
      select.innerHTML = list.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === spCurrentPromptId ? 'selected' : ''}>${escapeHtml(p.title)}</option>`).join('');

      configureTimerButtonsForPart();
      renderSpeakingPromptContent();
      updateSpeakingTimerUI();
    }

    function resetSpeakingTranscriptUI() {
      spCommittedTranscript = '';
      spFinalTranscript = '';
      const wrap = document.getElementById('sp-transcript-wrap');
      const transcript = document.getElementById('sp-transcript-text');
      const wordCount = document.getElementById('sp-word-count');
      const wpm = document.getElementById('sp-wpm-badge');
      const fillers = document.getElementById('sp-filler-badge');
      const tip = document.getElementById('sp-wpm-tip');
      if (wrap) wrap.classList.add('hidden');
      if (transcript) transcript.textContent = '';
      if (wordCount) wordCount.textContent = '0 từ';
      if (wpm) wpm.classList.add('hidden');
      if (fillers) fillers.classList.add('hidden');
      if (tip) tip.classList.add('hidden');
    }

    function setSpeakingPart(part) {
      if (![1, 2, 3].includes(Number(part))) return;
      pauseSpeakingTimer();
      stopSpeakingTranscriptMic(false);
      stopAudioRecorder('speaking');
      clearRecordedAudio('speaking');
      resetSpeakingTranscriptUI();
      spPart = Number(part);
      spTimerMode = spPart === 2 ? 'prep' : 'speak';
      resetSpeakingTimer(true);
      renderSpeakingTab();
    }
    function selectSpeakingPrompt(id) {
      pauseSpeakingTimer();
      stopSpeakingTranscriptMic(false);
      stopAudioRecorder('speaking');
      clearRecordedAudio('speaking');
      spCurrentPromptId = id;
      resetSpeakingTranscriptUI();
      renderSpeakingPromptContent();
      resetSpeakingTimer(true);
    }

    function promptDeleteCurrentSpeaking() {
      const prompt = state.customSpeaking.find(p => p.id === spCurrentPromptId);
      if (!prompt) return;
      openConfirmModal('Xóa đề Speaking', `Bạn có chắc muốn xóa đề "${prompt.title}" không?`, 'Xóa đề', () => {
        state.customSpeaking = state.customSpeaking.filter(p => p.id !== prompt.id);
        delete state.speakingNotes[prompt.id];
        const remaining = getAllSpeaking().filter(p => Number(p.part) === spPart);
        spCurrentPromptId = remaining[0] ? remaining[0].id : DEFAULT_SPEAKING[0].id;
        saveState();
        renderSpeakingTab();
        showToast('Đã xóa đề Speaking tự thêm.', 'info');
      });
    }

    function getCurrentSpeakingPrompt() {
      const all = getAllSpeaking();
      return all.find(p => p.id === spCurrentPromptId) || all[0];
    }

    function renderSpeakingPromptContent() {
      const prompt = getCurrentSpeakingPrompt();
      if (!prompt) return;
      document.getElementById('sp-part-badge').textContent = `IELTS Speaking Part ${prompt.part}`;
      document.getElementById('sp-title').textContent = prompt.title;
      document.getElementById('sp-prep-notes').value = state.speakingNotes[prompt.id] || '';
      const isCustom = state.customSpeaking.some(p => p.id === prompt.id);
      document.getElementById('sp-delete-custom-btn').classList.toggle('hidden', !isCustom);

      const cue = document.getElementById('sp-cue-intro');
      if (prompt.part === 2 && prompt.cueIntro) {
        cue.textContent = prompt.cueIntro;
        cue.classList.remove('hidden');
      } else {
        cue.classList.add('hidden');
      }

      document.getElementById('sp-questions').innerHTML = (prompt.questions || []).map(q =>
        `<li class="flex items-start gap-2"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span><span class="overflow-anywhere">${escapeHtml(q)}</span></li>`
      ).join('');

      document.getElementById('sp-vocab-list').innerHTML = (prompt.vocab || []).map((v, idx) => `
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-start justify-between gap-2">
          <div class="space-y-0.5 min-w-0">
            <div class="text-sm font-bold text-slate-900 dark:text-white">${escapeHtml(v.word)} <span class="text-xs font-medium text-indigo-600 dark:text-indigo-400 ml-1">${escapeHtml(v.ipa || '')}</span></div>
            <div class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(v.meaning || '')}</div>
            ${v.example ? `<div class="text-[11px] italic text-slate-400 overflow-anywhere">"${escapeHtml(v.example)}"</div>` : ''}
          </div>
          <button onclick="addSpeakingVocabIdx(${idx})" title="Lưu vào Flashcard" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0">+</button>
        </div>
      `).join('') || '<p class="text-xs text-slate-400">Đề này chưa có danh sách từ vựng gợi ý.</p>';

      const upCard = document.getElementById('sp-upgrade-card');
      if (prompt.upgrade && prompt.upgrade.basic && prompt.upgrade.better) {
        upCard.classList.remove('hidden');
        document.getElementById('sp-upgrade-basic').textContent = prompt.upgrade.basic;
        document.getElementById('sp-upgrade-better').textContent = prompt.upgrade.better;
      } else {
        upCard.classList.add('hidden');
      }

      document.getElementById('sp-sample-answer').textContent = prompt.sample || 'Chưa có bài mẫu cho đề này.';
      applySpeakingHintsVisibility();
      renderSpeakingBandPanel();
    }

    function addSpeakingVocabIdx(idx) {
      const prompt = getCurrentSpeakingPrompt();
      if (prompt && prompt.vocab && prompt.vocab[idx]) {
        const v = prompt.vocab[idx];
        quickAddVocabToFlashcards(v.word, v.ipa, v.meaning, v.example);
      }
    }

    function speakSpeakingQuestions() {
      const prompt = getCurrentSpeakingPrompt();
      if (!prompt) return;
      speakText((prompt.questions || []).join('. '));
    }

    function speakSpeakingSample(rate) {
      const prompt = getCurrentSpeakingPrompt();
      if (prompt && prompt.sample) speakText(prompt.sample, rate);
    }

    function toggleSpeakingHints() {
      spShowHints = !spShowHints;
      applySpeakingHintsVisibility();
    }

    function applySpeakingHintsVisibility() {
      const hints = document.getElementById('sp-hints-panel');
      const main = document.getElementById('sp-main-col');
      const btn = document.getElementById('sp-toggle-hints-btn');
      if (!hints || !main || !btn) return;
      hints.classList.toggle('hidden', !spShowHints);
      main.className = spShowHints ? 'lg:col-span-7 space-y-4 min-w-0' : 'lg:col-span-12 max-w-3xl mx-auto w-full space-y-4 min-w-0';
      btn.textContent = spShowHints ? 'Ẩn gợi ý Band 6.5' : 'Hiện gợi ý Band 6.5';
    }

    let spNoteSaveTimeout = null;
    function onSpeakingNoteInput() {
      const prompt = getCurrentSpeakingPrompt();
      if (!prompt) return;
      const targetId = prompt.id;
      state.speakingNotes[targetId] = document.getElementById('sp-prep-notes').value;
      clearTimeout(spNoteSaveTimeout);
      spNoteSaveTimeout = setTimeout(() => {
        saveState();
        const current = getCurrentSpeakingPrompt();
        if (!current || current.id !== targetId) return;
        const badge = document.getElementById('sp-note-saved');
        if (badge) {
          badge.classList.remove('opacity-0');
          setTimeout(() => badge.classList.add('opacity-0'), 1400);
        }
      }, 300);
    }
    function getPartDurations() {
      if (spPart === 2) return { prep: 60, speak: 120 };
      if (spPart === 3) return { prep: 15, speak: 45 };
      return { prep: 15, speak: 30 };
    }

    function configureTimerButtonsForPart() {
      const d = getPartDurations();
      const bPrep = document.getElementById('timer-mode-prep');
      const bSpeak = document.getElementById('timer-mode-speak');
      if (!bPrep || !bSpeak) return;
      bPrep.textContent = `Chuẩn bị (${formatMMSS(d.prep)})`;
      bSpeak.textContent = `Nói (${formatMMSS(d.speak)})`;
      const activeCls = 'bg-indigo-600 text-white border-indigo-600 shadow-sm';
      const inactiveCls = 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
      bPrep.className = `px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${spTimerMode === 'prep' ? activeCls : inactiveCls}`;
      bSpeak.className = `px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${spTimerMode === 'speak' ? activeCls : inactiveCls}`;
    }

    function setSpeakingTimerMode(mode) {
      pauseSpeakingTimer();
      spTimerMode = mode;
      resetSpeakingTimer(true);
      configureTimerButtonsForPart();
    }

    function resetSpeakingTimer(silent = false) {
      pauseSpeakingTimer();
      const d = getPartDurations();
      spTimerTotal = spTimerMode === 'prep' ? d.prep : d.speak;
      spTimerRemaining = spTimerTotal;
      updateSpeakingTimerUI();
      if (!silent) showToast('Đã đặt lại đồng hồ.', 'info');
    }

    function toggleSpeakingTimer() {
      if (spIsTimerRunning) {
        pauseSpeakingTimer();
        return;
      }
      if (spTimerRemaining <= 0) resetSpeakingTimer(true);
      spIsTimerRunning = true;
      document.getElementById('timer-start-label').textContent = 'Tạm dừng';
      spTimerInterval = setInterval(() => {
        spTimerRemaining--;
        updateSpeakingTimerUI();
        if (spTimerRemaining <= 0) {
          playChime();
          if (spPart === 2 && spTimerMode === 'prep') {
            spTimerMode = 'speak';
            spTimerTotal = getPartDurations().speak;
            spTimerRemaining = spTimerTotal;
            configureTimerButtonsForPart();
            updateSpeakingTimerUI();
            showToast('Hết 1 phút chuẩn bị! Bắt đầu nói 2 phút ngay.', 'success');
          } else {
            pauseSpeakingTimer();
            incrementDailyGoal('practice');
            showToast('Hết giờ! Bạn đã hoàn thành lượt luyện nói.', 'success');
          }
        }
      }, 1000);
    }

    function pauseSpeakingTimer() {
      spIsTimerRunning = false;
      if (spTimerInterval) {
        clearInterval(spTimerInterval);
        spTimerInterval = null;
      }
      const lbl = document.getElementById('timer-start-label');
      if (lbl) lbl.textContent = 'Bắt đầu đếm giờ';
    }

    function updateSpeakingTimerUI() {
      const disp = document.getElementById('timer-display');
      const phase = document.getElementById('timer-phase-label');
      const ring = document.getElementById('timer-ring-progress');
      if (!disp || !phase || !ring) return;
      disp.textContent = formatMMSS(spTimerRemaining);
      phase.textContent = spTimerMode === 'prep' ? 'Chuẩn bị' : 'Trả lời';
      const circ = 2 * Math.PI * 52;
      const ratio = spTimerTotal > 0 ? (spTimerRemaining / spTimerTotal) : 0;
      ring.style.strokeDasharray = String(circ);
      ring.style.strokeDashoffset = String(circ * (1 - ratio));
      ring.setAttribute('class', `transition-all duration-300 ${spTimerRemaining <= 10 ? 'text-rose-500' : (spTimerMode === 'prep' ? 'text-amber-500' : 'text-indigo-600 dark:text-indigo-400')}`);
    }

    function playChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!spAudioCtx) spAudioCtx = new AudioCtx();
        if (spAudioCtx.state === 'suspended') spAudioCtx.resume().catch(() => {});
        const osc = spAudioCtx.createOscillator();
        const gain = spAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, spAudioCtx.currentTime);
        gain.gain.setValueAtTime(0.001, spAudioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.18, spAudioCtx.currentTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, spAudioCtx.currentTime + 0.65);
        osc.connect(gain);
        gain.connect(spAudioCtx.destination);
        osc.start();
        osc.stop(spAudioCtx.currentTime + 0.7);
      } catch (e) {}
    }

    function highlightFillersHtml(text) {
      const safe = escapeHtml(text);
      const re = /\b(um+|uh+|er+|ah+|hmm+|you know|i mean|basically|actually)\b/gi;
      return safe.replace(re, '<mark class="filler-mark">$1</mark>');
    }

    function renderSpeakingAnalysis(finalText, elapsedSec) {
      const words = finalText ? finalText.split(/\s+/).filter(Boolean).length : 0;
      document.getElementById('sp-word-count').textContent = `${words} từ`;
      document.getElementById('sp-transcript-text').innerHTML = finalText ? highlightFillersHtml(finalText) : '...';

      const fillerRe = /\b(um+|uh+|er+|ah+|hmm+|you know|i mean|basically|actually)\b/gi;
      const fillers = finalText ? (finalText.match(fillerRe) || []) : [];
      const fillerBadge = document.getElementById('sp-filler-badge');
      fillerBadge.textContent = `${fillers.length} từ đệm`;
      fillerBadge.classList.remove('hidden');

      const wpmBadge = document.getElementById('sp-wpm-badge');
      const wpmTip = document.getElementById('sp-wpm-tip');
      if (elapsedSec >= 4 && words >= 5) {
        const wpm = Math.round((words / elapsedSec) * 60);
        wpmBadge.textContent = `${wpm} WPM`;
        wpmBadge.classList.remove('hidden');
        wpmBadge.className = 'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300';
        wpmTip.textContent = 'WPM chỉ là tốc độ trung bình để tự theo dõi, không quy đổi thành band IELTS. Hãy ưu tiên nói rõ, mạch lạc và dễ hiểu.';
        wpmTip.classList.remove('hidden');
      } else {
        wpmBadge.classList.add('hidden');
        wpmTip.classList.add('hidden');
      }
    }

    function toggleSpeakingTranscriptMic() {
      if (spIsRecording) {
        stopSpeakingTranscriptMic(true);
        return;
      }
      const Rec = getSpeechRecognitionCtor();
      if (!Rec) {
        showToast('Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Hãy dùng Chrome/Edge hoặc ghi âm để tự nghe lại.', 'warning');
        return;
      }
      stopAudioRecorder('speaking');
      try {
        const rec = new Rec();
        spRecognizer = rec;
        rec.lang = state.settings.accent || 'en-US';
        rec.continuous = true;
        rec.interimResults = true;
        spCommittedTranscript = '';
        spFinalTranscript = '';
        spRecordStartTime = Date.now();
        spShouldCountOnEnd = true;
        document.getElementById('sp-transcript-wrap').classList.remove('hidden');
        document.getElementById('sp-transcript-text').textContent = 'Đang lắng nghe bài nói của bạn...';
        document.getElementById('sp-wpm-badge').classList.add('hidden');
        document.getElementById('sp-filler-badge').classList.add('hidden');
        document.getElementById('sp-wpm-tip').classList.add('hidden');

        rec.onstart = () => {
          if (spRecognizer !== rec) return;
          spIsRecording = true;
          const btn = document.getElementById('sp-mic-btn');
          const label = document.getElementById('sp-mic-label');
          if (btn) btn.className = 'px-3.5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 recording-pulse';
          if (label) label.textContent = 'Dừng đo chữ';
        };
        rec.onresult = (event) => {
          if (spRecognizer !== rec) return;
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const chunk = (event.results[i][0].transcript || '').trim();
            if (!chunk) continue;
            if (event.results[i].isFinal) {
              if (!spCommittedTranscript.toLowerCase().endsWith(chunk.toLowerCase())) {
                spCommittedTranscript = (spCommittedTranscript + ' ' + chunk).trim();
              }
            } else {
              interim += chunk + ' ';
            }
          }
          spFinalTranscript = (spCommittedTranscript + ' ' + interim).trim();
          const elapsedSec = Math.max(1, (Date.now() - spRecordStartTime) / 1000);
          renderSpeakingAnalysis(spFinalTranscript, elapsedSec);
        };
        rec.onerror = (event) => {
          if (spRecognizer !== rec) return;
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            showToast(`Lỗi nhận diện giọng nói (${event.error}). Hãy kiểm tra quyền micro.`, 'warning');
          }
          stopSpeakingTranscriptMic(false);
        };
        rec.onend = () => {
          if (spRecognizer !== rec) return;
          const finalText = spFinalTranscript.trim();
          const elapsedSec = spRecordStartTime ? (Date.now() - spRecordStartTime) / 1000 : 0;
          const shouldCount = spShouldCountOnEnd && Boolean(finalText);
          spRecognizer = null;
          spIsRecording = false;
          spShouldCountOnEnd = false;
          resetSpeakingMicBtn();
          if (finalText) renderSpeakingAnalysis(finalText, elapsedSec);
          if (shouldCount) incrementDailyGoal('practice');
        };
        rec.start();
      } catch (e) {
        showToast('Không thể khởi động nhận diện giọng nói.', 'error');
        stopSpeakingTranscriptMic(false);
      }
    }
    function stopSpeakingTranscriptMic(countActivity = false) {
      const rec = spRecognizer;
      const finalText = String(spFinalTranscript || '').trim();
      const elapsedSec = spRecordStartTime ? (Date.now() - spRecordStartTime) / 1000 : 0;
      // Gỡ tham chiếu trước khi stop để callback onend cũ không xử lý lần thứ hai.
      spRecognizer = null;
      spShouldCountOnEnd = false;
      spIsRecording = false;
      if (rec) {
        rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
        try { rec.stop(); } catch (e) {}
      }
      resetSpeakingMicBtn();
      if (countActivity && finalText) {
        renderSpeakingAnalysis(finalText, elapsedSec);
        incrementDailyGoal('practice');
        showToast('Đã phân tích xong nội dung bài nói, tốc độ và từ đệm!', 'success');
      }
    }
    function resetSpeakingMicBtn() {
      const btn = document.getElementById('sp-mic-btn');
      const label = document.getElementById('sp-mic-label');
      if (!btn || !label) return;
      btn.className = 'px-3.5 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5';
      label.textContent = 'Phân tích bài nói';
    }
