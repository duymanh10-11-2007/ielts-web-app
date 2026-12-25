/* =====================================================================
       8. TAB 2: NGHE, SHADOWING & BẢNG 44 ÂM IPA
    ===================================================================== */
    function getSpeechRecognitionCtor() {
      return window.SpeechRecognition || window.webkitSpeechRecognition || null;
    }

    function checkSpeechSupportBanner() {
      const banner = document.getElementById('speech-support-banner');
      if (!banner) return;
      if (!getSpeechRecognitionCtor()) {
        banner.innerHTML = '<strong>Lưu ý trình duyệt:</strong> Thiết bị/trình duyệt này chưa hỗ trợ nhận diện giọng nói tự động (SpeechRecognition). Bạn vẫn có thể <strong>nghe mẫu US/UK</strong>, <strong>ghi âm nghe lại giọng thật</strong> và <strong>gõ chép chính tả</strong> để chấm điểm!';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    function setShadowSubMode(mode) {
      shadowSubMode = mode;
      const isPractice = mode === 'practice';
      const isIpa = mode === 'ipa';
      const isListening = mode === 'listening';
      document.getElementById('shadow-subpanel-practice').classList.toggle('hidden', !isPractice);
      document.getElementById('shadow-subpanel-ipa').classList.toggle('hidden', !isIpa);
      document.getElementById('shadow-subpanel-listening').classList.toggle('hidden', !isListening);
      const activeClass = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm';
      const inactiveClass = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900';
      document.getElementById('sh-mode-practice').className = isPractice ? activeClass : inactiveClass;
      document.getElementById('sh-mode-ipa').className = isIpa ? activeClass : inactiveClass;
      document.getElementById('sh-mode-listening').className = isListening ? activeClass : inactiveClass;
      if (isPractice) {
        stopListeningAudio();
        renderShadowingList();
        renderCurrentShadow();
      } else if (isIpa) {
        stopListeningAudio();
        stopShadowMic();
        stopAudioRecorder('shadow');
        renderIpaChart();
      } else {
        stopShadowMic();
        stopAudioRecorder('shadow');
        renderListeningPanel();
      }
    }

    function toggleShadowDictation() {
      shadowDictationHidden = !shadowDictationHidden;
      applyShadowDictationVisual();
    }

    function revealShadowIfHidden() {
      if (shadowDictationHidden) {
        shadowDictationHidden = false;
        applyShadowDictationVisual();
      }
    }

    function applyShadowDictationVisual() {
      const wrap = document.getElementById('shadow-sentence-wrap');
      const hint = document.getElementById('shadow-dictation-hint');
      const lbl = document.getElementById('shadow-dictation-label');
      if (!wrap || !hint || !lbl) return;
      wrap.classList.toggle('dictation-hidden', shadowDictationHidden);
      hint.classList.toggle('hidden', !shadowDictationHidden);
      lbl.textContent = shadowDictationHidden ? 'Hiện chữ đáp án' : 'Ẩn chữ luyện nghe';
    }

    function renderIpaChart() {
      const makeGrid = (group, targetId, activeBg) => {
        const el = document.getElementById(targetId);
        if (!el) return;
        const items = IPA_CHART_DATA.filter(x => x.group === group);
        el.innerHTML = items.map(item => {
          const isSel = item.sym === currentIpaSym;
          const dot = group === 'cons'
            ? `<span class="w-1.5 h-1.5 rounded-full absolute top-1.5 right-1.5 ${item.voiced ? 'bg-emerald-500' : 'bg-slate-400'}"></span>`
            : '';
          return `
            <button type="button" data-ipa-sym="${escapeHtml(item.sym)}" onclick="selectIpaSymbol(this.dataset.ipaSym)" class="relative flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border transition-all min-h-[56px] ${
              isSel
                ? `${activeBg} border-indigo-500 shadow-sm scale-[1.03]`
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400'
            }">
              ${dot}
              <span class="text-base sm:text-lg font-extrabold leading-none">/${escapeHtml(item.sym)}/</span>
              <span class="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate max-w-full px-1">${escapeHtml(item.words[0].w)}</span>
            </button>
          `;
        }).join('');
      };
      makeGrid('mono', 'ipa-grid-mono', 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200');
      makeGrid('diph', 'ipa-grid-diph', 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200');
      makeGrid('cons', 'ipa-grid-cons', 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200');
      renderIpaDetail();
    }

    function selectIpaSymbol(sym) {
      currentIpaSym = sym;
      const item = IPA_CHART_DATA.find(x => x.sym === sym);
      renderIpaChart();
      if (item && item.words && item.words[0]) {
        speakText(item.words[0].w, state.settings.speechRate);
      }
    }

    function renderIpaDetail() {
      const panel = document.getElementById('ipa-detail-panel');
      if (!panel) return;
      const item = IPA_CHART_DATA.find(x => x.sym === currentIpaSym) || IPA_CHART_DATA[0];
      const badge = item.group === 'mono'
        ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">Nguyên âm đơn</span>'
        : item.group === 'diph'
          ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">Nguyên âm đôi</span>'
          : `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${item.voiced ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}">${item.voiced ? 'Phụ âm hữu thanh (rung cổ)' : 'Phụ âm vô thanh (chỉ hơi)'}</span>`;

      panel.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div>
            ${badge}
            <div class="text-4xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-2">/${escapeHtml(item.sym)}/</div>
            <div class="text-sm font-bold text-slate-900 dark:text-white mt-0.5">${escapeHtml(item.name)}</div>
          </div>
          <button onclick="speakIpaWordIdx(0, 0.75)" class="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 transition-colors shrink-0">Nghe chậm</button>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Mẹo khẩu hình &amp; lưỡi</div>
          <p>${escapeHtml(item.tip)}</p>
          ${item.pair ? `<p class="text-xs font-medium text-amber-700 dark:text-amber-400 mt-2">Lưu ý: ${escapeHtml(item.pair)}</p>` : ''}
        </div>
        <div class="space-y-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Từ mẫu (chạm để nghe)</div>
          ${item.words.map((wd, idx) => `
            <button onclick="speakIpaWordIdx(${idx}, null)" class="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200/70 dark:border-slate-700/70 text-left transition-colors">
              <div>
                <div class="text-sm font-bold text-slate-900 dark:text-white">${escapeHtml(wd.w)} <span class="text-xs font-medium text-indigo-600 dark:text-indigo-400 ml-1">${escapeHtml(wd.ipa)}</span></div>
                <div class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(wd.vi)}</div>
              </div>
              <svg class="w-4 h-4 text-indigo-500 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
            </button>
          `).join('')}
        </div>
      `;
    }

    function speakIpaWordIdx(idx, rate) {
      const item = IPA_CHART_DATA.find(x => x.sym === currentIpaSym);
      if (item && item.words && item.words[idx]) {
        speakText(item.words[idx].w, rate);
      }
    }

    function getActiveShadowItem() {
      if (customActiveShadow) return customActiveShadow;
      const all = getAllShadowing();
      return all.find(x => x.id === currentShadowId) || all[0];
    }

    function renderCurrentShadow() {
      const item = getActiveShadowItem();
      if (!item) return;
      const stage = getStageInfo(item.stage || 1);
      const badge = document.getElementById('shadow-stage-badge');
      badge.className = `px-2.5 py-1 rounded-full text-xs font-semibold ${stage.badgeClass}`;
      badge.textContent = `Chặng ${stage.id}: ${stage.range}`;
      document.getElementById('shadow-category').textContent = item.category || 'Shadowing';
      document.getElementById('shadow-target-text').textContent = item.text;
      document.getElementById('shadow-target-ipa').textContent = item.ipa || '';
      document.getElementById('shadow-target-vi').textContent = item.vi || '';

      const best = (!customActiveShadow && state.shadowScores[item.id]) || 0;
      const bestBadge = document.getElementById('shadow-best-badge');
      if (best > 0) {
        bestBadge.textContent = `Cao nhất: ${best}%`;
        bestBadge.className = `px-2 py-0.5 rounded-full text-[11px] font-bold ${best >= 85 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'}`;
        bestBadge.classList.remove('hidden');
      } else {
        bestBadge.classList.add('hidden');
      }
      applyShadowDictationVisual();
    }

    function renderShadowingList() {
      const filter = document.getElementById('shadow-stage-filter').value;
      const list = getAllShadowing().filter(x => filter === 'all' || String(x.stage) === filter);
      const wrap = document.getElementById('shadow-list');
      wrap.innerHTML = list.map(item => {
        const active = !customActiveShadow && item.id === currentShadowId;
        const stage = getStageInfo(item.stage || 1);
        const best = state.shadowScores[item.id] || 0;
        const isCustom = state.customShadowing.some(x => x.id === item.id);
        return `
          <div class="p-3 rounded-xl border transition-all flex items-start gap-2 ${
            active
              ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700'
              : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
          }">
            <button data-sh-id="${escapeHtml(item.id)}" onclick="selectShadowingItem(this.dataset.shId)" class="flex-1 text-left min-w-0">
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${stage.badgeClass}">Chặng ${stage.id}</span>
                <div class="flex items-center gap-1 shrink-0">
                  ${best >= 85 ? `<span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">✓ ${best}%</span>` : best > 0 ? `<span class="text-[10px] font-semibold text-amber-600">${best}%</span>` : ''}
                  <span class="text-[10px] text-slate-400 truncate max-w-[85px]">${escapeHtml(item.category || '')}</span>
                </div>
              </div>
              <p class="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug overflow-anywhere">${escapeHtml(item.text)}</p>
            </button>
            ${isCustom ? `<button type="button" data-del-sh="${escapeHtml(item.id)}" onclick="promptDeleteShadowing(this.dataset.delSh)" title="Xóa câu tự thêm" class="p-1 text-slate-400 hover:text-rose-500 shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg></button>` : ''}
          </div>
        `;
      }).join('');
    }

    function promptDeleteShadowing(id) {
      const item = state.customShadowing.find(x => x.id === id);
      if (!item) return;
      openConfirmModal('Xóa câu Shadowing', 'Bạn muốn xóa câu luyện nói tự thêm này?', 'Xóa', () => {
        state.customShadowing = state.customShadowing.filter(x => x.id !== id);
        delete state.shadowScores[id];
        if (currentShadowId === id) currentShadowId = DEFAULT_SHADOWING[0].id;
        saveState();
        renderShadowingList();
        renderCurrentShadow();
        showToast('Đã xóa câu Shadowing.', 'info');
      });
    }

    function selectShadowingItem(id) {
      stopShadowMic();
      stopAudioRecorder('shadow');
      clearRecordedAudio('shadow');
      customActiveShadow = null;
      currentShadowId = id;
      renderCurrentShadow();
      renderShadowingList();
      resetShadowFeedback();
    }

    function pickRandomShadowing() {
      const list = getAllShadowing();
      if (list.length <= 1) return;
      let next = list[Math.floor(Math.random() * list.length)];
      if (next.id === currentShadowId) {
        next = list[(list.findIndex(x => x.id === currentShadowId) + 1) % list.length];
      }
      selectShadowingItem(next.id);
    }

    function applyCustomShadowSentence(saveToLib = false) {
      const raw = document.getElementById('custom-shadow-input').value.trim();
      if (!raw) {
        showToast('Hãy nhập một câu tiếng Anh trước nhé.', 'warning');
        return;
      }
      stopShadowMic();
      stopAudioRecorder('shadow');
      clearRecordedAudio('shadow');

      if (saveToLib) {
        const savedObj = {
          id: makeSafeId('sh-u'),
          stage: 2,
          category: 'Tự lưu',
          text: raw,
          ipa: '',
          vi: 'Câu luyện nói do bạn tự lưu'
        };
        state.customShadowing.unshift(savedObj);
        customActiveShadow = null;
        currentShadowId = savedObj.id;
        saveState();
        document.getElementById('custom-shadow-input').value = '';
        showToast('Đã lưu câu vào thư viện Shadowing!', 'success');
      } else {
        customActiveShadow = {
          id: 'custom-active',
          stage: 2,
          category: 'Câu tự nhập',
          text: raw,
          ipa: '',
          vi: 'Câu luyện nói do bạn tự thêm'
        };
        showToast('Đã nạp câu của bạn. Bấm nghe mẫu hoặc thu âm ngay!', 'success');
      }
      renderCurrentShadow();
      renderShadowingList();
      resetShadowFeedback();
    }

    function speakCurrentShadow(rate) {
      speakText(getActiveShadowItem().text, rate);
    }

    function resetShadowFeedback() {
      document.getElementById('shadow-status-text').textContent = 'Chưa có kết quả. Bấm "Đối chiếu câu nói" để đọc theo câu mẫu hoặc dùng ô gõ bên dưới.';
      document.getElementById('shadow-score-pill').classList.add('hidden');
      document.getElementById('shadow-diff-words').innerHTML = '';
      const rawBox = document.getElementById('shadow-raw-transcript');
      rawBox.classList.add('hidden');
      rawBox.textContent = '';
      document.getElementById('shadow-manual-input').value = '';
    }

    function renderShadowDiff(spokenText) {
      const item = getActiveShadowItem();
      const result = compareSentencesLCS(item.text, spokenText);

      if (shadowDictationHidden) revealShadowIfHidden();

      if (!customActiveShadow && item.id) {
        const prevBest = state.shadowScores[item.id] || 0;
        if (result.score > prevBest) state.shadowScores[item.id] = result.score;
      }

      const pill = document.getElementById('shadow-score-pill');
      pill.textContent = `Khớp ${result.score}% (${result.matchCount}/${result.total} từ)`;
      pill.classList.remove('hidden');
      if (result.score >= 85) {
        pill.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
      } else if (result.score >= 55) {
        pill.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
      } else {
        pill.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300';
      }

      document.getElementById('shadow-status-text').textContent = result.score >= 85
        ? 'Rất chuẩn! Câu nhận diện khớp nhiều với câu mẫu.'
        : 'Độ khớp văn bản nhận diện (không phải điểm phát âm):';

      document.getElementById('shadow-diff-words').innerHTML = result.words.map(w =>
        `<span class="px-2 py-0.5 rounded-lg font-medium ${
          w.ok
            ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
            : 'bg-rose-100/90 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 line-through decoration-rose-400/70'
        }">${escapeHtml(w.word)}</span>`
      ).join('');

      const rawBox = document.getElementById('shadow-raw-transcript');
      rawBox.textContent = `Nội dung nhận diện / nhập: "${spokenText}"`;
      rawBox.classList.remove('hidden');

      incrementDailyGoal('shadow');
      renderCurrentShadow();
      renderShadowingList();
    }

    function checkManualShadowInput() {
      const val = document.getElementById('shadow-manual-input').value.trim();
      if (!val) {
        showToast('Hãy gõ câu bạn nghe được trước khi bấm Chấm điểm.', 'warning');
        return;
      }
      renderShadowDiff(val);
    }

    function toggleShadowMic() {
      if (isShadowRecording) {
        stopShadowMic(true);
        return;
      }
      const Rec = getSpeechRecognitionCtor();
      if (!Rec) {
        showToast('Trình duyệt này chưa hỗ trợ SpeechRecognition. Hãy dùng Chrome/Edge hoặc ô gõ chép chính tả.', 'warning');
        return;
      }
      try {
        stopAudioRecorder('shadow');
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        const rec = new Rec();
        let finalHeard = '';
        rec.__finalHeard = '';
        shadowRecognizer = rec;
        rec.lang = state.settings.accent || 'en-US';
        rec.interimResults = true;
        rec.continuous = false;

        rec.onstart = () => {
          if (shadowRecognizer !== rec) return;
          isShadowRecording = true;
          updateShadowMicUI(true);
          document.getElementById('shadow-status-text').textContent = 'Đang nghe bạn đọc theo câu mẫu...';
        };
        rec.onresult = (event) => {
          if (shadowRecognizer !== rec) return;
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const t = (event.results[i][0].transcript || '').trim();
            if (event.results[i].isFinal) finalHeard = (finalHeard + ' ' + t).trim();
            else interim += t + ' ';
          }
          rec.__finalHeard = finalHeard;
          const show = (finalHeard + ' ' + interim).trim();
          if (show) {
            const rawBox = document.getElementById('shadow-raw-transcript');
            rawBox.textContent = `Đang nhận diện: "${show}"`;
            rawBox.classList.remove('hidden');
          }
        };
        rec.onerror = (event) => {
          if (shadowRecognizer !== rec) return;
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            showToast(`Lỗi nhận diện giọng nói (${event.error}). Hãy kiểm tra quyền micro.`, 'warning');
          }
          stopShadowMic(false);
        };
        rec.onend = () => {
          if (shadowRecognizer !== rec) return;
          shadowRecognizer = null;
          isShadowRecording = false;
          updateShadowMicUI(false);
          if (finalHeard) renderShadowDiff(finalHeard);
        };
        rec.start();
      } catch (e) {
        showToast('Không thể khởi động nhận diện giọng nói.', 'error');
        stopShadowMic(false);
      }
    }
    function stopShadowMic(processResult = false) {
      const rec = shadowRecognizer;
      const finalHeard = rec && rec.__finalHeard ? rec.__finalHeard : '';
      shadowRecognizer = null; // Vô hiệu hóa callback cũ trước khi gọi stop().
      isShadowRecording = false;
      updateShadowMicUI(false);
      if (rec) {
        rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
        try { rec.stop(); } catch (e) {}
      }
      if (processResult && finalHeard) renderShadowDiff(finalHeard);
    }
    function updateShadowMicUI(recording) {
      const btn = document.getElementById('shadow-mic-btn');
      const label = document.getElementById('shadow-mic-label');
      if (!btn || !label) return;
      if (recording) {
        btn.className = 'px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 recording-pulse';
        label.textContent = 'Đang nghe... (bấm dừng)';
      } else {
        btn.className = 'px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-sm shadow-indigo-500/20';
        label.textContent = 'Đối chiếu câu nói';
      }
    }
