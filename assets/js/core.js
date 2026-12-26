/* =====================================================================
       0. BẮT LỖI TOÀN CỤC (KHÔNG BAO GIỜ ĐỂ TRẮNG TRANG ÂM THẦM)
    ===================================================================== */
    window.addEventListener('error', (event) => {
      const box = document.getElementById('runtime-error-banner');
      const txt = document.getElementById('runtime-error-text');
      if (box && txt) {
        txt.textContent = 'Phát hiện lỗi: ' + (event.message || 'Lỗi không xác định');
        box.classList.remove('hidden');
      }
    });

    /* =====================================================================
       3. HÀM TIỆN ÍCH CHUNG (ESCAPE HTML, NGÀY, COPY, TOAST, MODAL, LCS)
    ===================================================================== */
    function escapeHtml(str) {
      return String(str === null || str === undefined ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function makeSafeId(prefix) {
      return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    }

    function getLocalDateStr(date = new Date()) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function getYesterdayStr() {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return getLocalDateStr(d);
    }

    function formatMMSS(sec) {
      const s = Math.max(0, Math.floor(sec));
      const mm = String(Math.floor(s / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      return `${mm}:${ss}`;
    }

    function fallbackExecCopy(text, successMsg) {
      const ta = document.createElement('textarea');
      ta.value = String(text == null ? '' : text);
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) showToast(successMsg || 'Đã sao chép vào bộ nhớ tạm!', 'success');
      else showToast('Trình duyệt chặn sao chép tự động. Bạn có thể chọn và sao chép thủ công.', 'warning');
    }

    function copyTextToClipboard(text, successMsg) {
      const value = String(text == null ? '' : text);
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value)
          .then(() => showToast(successMsg || 'Đã sao chép vào bộ nhớ tạm!', 'success'))
          .catch(() => fallbackExecCopy(value, successMsg));
        return;
      }
      fallbackExecCopy(value, successMsg);
    }
    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const colorMap = {
        success: 'bg-emerald-600 text-white',
        warning: 'bg-amber-500 text-slate-950',
        error: 'bg-rose-600 text-white',
        info: 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-lg transition-all duration-300 opacity-0 translate-y-2 ${colorMap[type] || colorMap.info}`;
      el.textContent = message;
      container.appendChild(el);
      requestAnimationFrame(() => {
        el.classList.remove('opacity-0', 'translate-y-2');
      });
      setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => el.remove(), 300);
      }, 2800);
    }

    let modalReturnFocus = null;
    let modalPreviousBodyOverflow = '';

    function syncModalScrollLock() {
      
      const modalIds = ['auth-modal','lesson-modal', 'edit-card-modal', 'confirm-modal'];
      const anyOpen = modalIds.some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
      });
      if (anyOpen) {
        if (!document.body.dataset.modalLocked) {
          modalPreviousBodyOverflow = document.body.style.overflow || '';
          document.body.dataset.modalLocked = '1';
        }
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = modalPreviousBodyOverflow;
        delete document.body.dataset.modalLocked;
        if (modalReturnFocus && typeof modalReturnFocus.focus === 'function') {
          modalReturnFocus.focus();
        }
        modalReturnFocus = null;
      }
    }

    function prepareModalOpen(modalId, focusId) {
      if (!modalReturnFocus) modalReturnFocus = document.activeElement;
      const modal = document.getElementById(modalId);
      if (modal) modal.classList.remove('hidden');
      syncModalScrollLock();
      if (focusId) requestAnimationFrame(() => document.getElementById(focusId)?.focus());
    }

    function openConfirmModal(title, message, okLabel, onConfirm) {
      document.getElementById('cm-title').textContent = title;
      document.getElementById('cm-message').textContent = message;
      document.getElementById('cm-ok-btn').textContent = okLabel || 'Xác nhận';
      pendingConfirmAction = onConfirm;
      prepareModalOpen('confirm-modal', 'cm-ok-btn');
    }
    function closeConfirmModal() {
      pendingConfirmAction = null;
      document.getElementById('confirm-modal').classList.add('hidden');
      syncModalScrollLock();
    }
    function executeConfirmModal() {
      const fn = pendingConfirmAction;
      closeConfirmModal();
      if (typeof fn === 'function') fn();
    }

    // Chuẩn hóa từ và so khớp LCS từng từ cho Shadowing
    function tokenizeWords(text) {
      return String(text || '')
        .toLowerCase()
        .replace(/[’']/g, "'")
        .replace(/[^a-z0-9'\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
    }

    function compareSentencesLCS(targetText, spokenText) {
      const displayTokens = String(targetText || '').trim().split(/\s+/).filter(Boolean);
      const tWords = displayTokens.map(w => w.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']/g, ''));
      const sWords = tokenizeWords(spokenText);
      const m = tWords.length;
      const n = sWords.length;
      if (m === 0) return { score: 0, matchCount: 0, total: 0, words: [] };

      const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
      for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
          if (tWords[i - 1] && tWords[i - 1] === sWords[j - 1]) {
            dp[i][j] = dp[i - 1][j - 1] + 1;
          } else {
            dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
          }
        }
      }

      const matched = new Array(m).fill(false);
      let i = m, j = n;
      while (i > 0 && j > 0) {
        if (tWords[i - 1] && tWords[i - 1] === sWords[j - 1]) {
          matched[i - 1] = true;
          i--;
          j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) {
          i--;
        } else {
          j--;
        }
      }

      const matchCount = matched.filter(Boolean).length;
      const score = Math.round((matchCount / m) * 100);
      return {
        score,
        matchCount,
        total: m,
        words: displayTokens.map((w, idx) => ({ word: w, ok: matched[idx] }))
      };
    }

    /* =====================================================================
       4. LƯU TRỮ LOCALSTORAGE, MỤC TIÊU NGÀY & CHUỖI STREAK
    ===================================================================== */
    function loadState() {
      try {
        // Đọc khóa mới v2, nếu chưa có thì thử đọc dữ liệu cũ v1 để tương thích ngược
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('ielts_path_0_65_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          state = {
            ...state,
            ...parsed,
            streak: { ...state.streak, ...(parsed.streak || {}) },
            settings: { speechRate: 1.0, accent: 'en-US', darkMode: null, voiceName: '', ...(parsed.settings || {}) },
            dailyGoal: { cards: 10, shadow: 3, practice: 1, ...(parsed.dailyGoal || {}) },
            dailyLog: { date: '', cards: 0, shadow: 0, practice: 0, ...(parsed.dailyLog || {}) },
            cardMeta: parsed.cardMeta || {},
            quizAnswers: parsed.quizAnswers || {},
            speakingNotes: parsed.speakingNotes || {},
            shadowScores: parsed.shadowScores || {},
            readingAnswers: parsed.readingAnswers || {},
            writingDrafts: parsed.writingDrafts || {},
            writingCompleted: parsed.writingCompleted || {},
            listeningAnswers: parsed.listeningAnswers || {},
            completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
            customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
            customLessons: Array.isArray(parsed.customLessons) ? parsed.customLessons : [],
            customSpeaking: Array.isArray(parsed.customSpeaking) ? parsed.customSpeaking : [],
            customShadowing: Array.isArray(parsed.customShadowing) ? parsed.customShadowing : [],
            customReadings: Array.isArray(parsed.customReadings) ? parsed.customReadings : []
          };
        }
      } catch (e) {
        console.warn('Không đọc được localStorage:', e);
      }
      ensureTodayDailyLog();
    }

    let storageWarnShown = false;

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        storageWarnShown = false;
        if (typeof scheduleCloudSync === 'function') scheduleCloudSync();
        return true;
      } catch (e) {
        console.warn('Không ghi được localStorage:', e);
        if (!storageWarnShown) {
          storageWarnShown = true;
          showToast('Không lưu được dữ liệu vào trình duyệt. Hãy xuất bản sao lưu và kiểm tra bộ nhớ/quyền lưu trữ.', 'error');
        }
        return false;
      }
    }
    function ensureTodayDailyLog() {
      const today = getLocalDateStr();
      if (!state.dailyLog || state.dailyLog.date !== today) {
        state.dailyLog = { date: today, cards: 0, shadow: 0, practice: 0 };
      }
    }

    function incrementDailyGoal(kind) {
      ensureTodayDailyLog();
      if (kind === 'cards') state.dailyLog.cards++;
      else if (kind === 'shadow') state.dailyLog.shadow++;
      else if (kind === 'practice') state.dailyLog.practice++;
      recordStudyActivity();
    }

    function recordStudyActivity() {
      const today = getLocalDateStr();
      const yesterday = getYesterdayStr();
      if (state.streak.lastDate === today) {
        if (!state.streak.count) state.streak.count = 1;
      } else if (state.streak.lastDate === yesterday) {
        state.streak.count = (state.streak.count || 0) + 1;
        state.streak.lastDate = today;
      } else {
        state.streak.count = 1;
        state.streak.lastDate = today;
      }
      saveState();
      renderStats();
      renderDailyGoalStrip();
    }

    function getDisplayStreak() {
      const today = getLocalDateStr();
      const yesterday = getYesterdayStr();
      if (state.streak.lastDate === today || state.streak.lastDate === yesterday) {
        return state.streak.count || 0;
      }
      return 0;
    }

    function getStageInfo(stageId) {
      return STAGES.find(s => s.id === Number(stageId)) || STAGES[0];
    }
    function getAllLessons() {
      return [...DEFAULT_LESSONS, ...state.customLessons];
    }
    function getAllCards() {
      return [...DEFAULT_FLASHCARDS, ...state.customCards];
    }
    function getAllShadowing() {
      return [...DEFAULT_SHADOWING, ...state.customShadowing];
    }
    function getAllSpeaking() {
      return [...DEFAULT_SPEAKING, ...state.customSpeaking];
    }
    function getAllReadings() {
      return [...DEFAULT_READINGS, ...state.customReadings];
    }
    function getCardMeta(cardId) {
      return state.cardMeta[cardId] || { interval: 0, status: 'new', nextReview: 0, reviewCount: 0 };
    }

    /* =====================================================================
       5. DARK MODE, GIỌNG ĐỌC (TTS) & GHI ÂM THẬT (MEDIARECORDER)
    ===================================================================== */
    function initDarkMode() {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const useDark = state.settings.darkMode !== null ? Boolean(state.settings.darkMode) : prefersDark;
      document.documentElement.classList.toggle('dark', useDark);
      const moon = document.getElementById('icon-moon');
      const sun = document.getElementById('icon-sun');
      if (moon && sun) {
        moon.classList.toggle('hidden', useDark);
        sun.classList.toggle('hidden', !useDark);
      }
    }

    function toggleDarkMode() {
      const isDark = document.documentElement.classList.contains('dark');
      state.settings.darkMode = !isDark;
      saveState();
      initDarkMode();
    }

    function initVoices() {
      if (!('speechSynthesis' in window)) return;
      const load = () => {
        try {
          const all = window.speechSynthesis.getVoices() || [];
          availableVoices = all.filter(v => /^en(-|_|$)/i.test(v.lang));
          const select = document.getElementById('voice-select');
          if (!select) return;
          const current = state.settings.voiceName || '';
          select.innerHTML = `<option value="">Tự động theo US / UK</option>` +
            availableVoices.map(v => `<option value="${escapeHtml(v.name)}" ${v.name === current ? 'selected' : ''}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('');
        } catch (e) {}
      };
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }

    function onVoiceChange(name) {
      state.settings.voiceName = name;
      saveState();
      showToast('Đã đổi giọng đọc mẫu.', 'info');
    }

    function setSpeechAccent(accent) {
      state.settings.accent = accent;
      state.settings.voiceName = '';
      const select = document.getElementById('voice-select');
      if (select) select.value = '';
      saveState();
      renderAccentButtons();
      showToast(`Đã chọn giọng ${accent === 'en-GB' ? 'Anh-Anh (UK)' : 'Anh-Mỹ (US)'}.`, 'info');
    }

    function renderAccentButtons() {
      const bUs = document.getElementById('accent-us-btn');
      const bGb = document.getElementById('accent-gb-btn');
      if (!bUs || !bGb) return;
      const activeCls = 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm';
      const inactiveCls = 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200';
      bUs.className = `px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all ${state.settings.accent !== 'en-GB' ? activeCls : inactiveCls}`;
      bGb.className = `px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all ${state.settings.accent === 'en-GB' ? activeCls : inactiveCls}`;
    }

    function setSpeechRate(rate) {
      state.settings.speechRate = rate;
      saveState();
      renderSpeedButtons();
      showToast(`Tốc độ đọc mẫu: ${rate === 1 ? '1.0' : rate.toFixed(2)}x`, 'info');
    }

    function renderSpeedButtons() {
      const b75 = document.getElementById('speed-075-btn');
      const b100 = document.getElementById('speed-100-btn');
      if (!b75 || !b100) return;
      const activeCls = 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm';
      const inactiveCls = 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200';
      const isSlow = Number(state.settings.speechRate) < 0.9;
      b75.className = `px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${isSlow ? activeCls : inactiveCls}`;
      b100.className = `px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${!isSlow ? activeCls : inactiveCls}`;
    }

    function speakText(text, customRate = null) {
      if (!text) return;
      if (!('speechSynthesis' in window)) {
        showToast('Trình duyệt hiện tại không hỗ trợ đọc mẫu (SpeechSynthesis).', 'warning');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const accent = state.settings.accent || 'en-US';
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = accent;
        utter.rate = customRate !== null ? customRate : (state.settings.speechRate || 1.0);
        if (state.settings.voiceName) {
          const found = availableVoices.find(v => v.name === state.settings.voiceName);
          if (found) utter.voice = found;
        } else {
          const exactLang = availableVoices.filter(v => v.lang.toLowerCase().replace('_', '-') === accent.toLowerCase());
          const preferred = exactLang.find(v => /Google|Natural|Samantha|Daniel|Serena|Zira|David/i.test(v.name)) || exactLang[0] || availableVoices[0];
          if (preferred) utter.voice = preferred;
        }
        window.speechSynthesis.speak(utter);
      } catch (e) {
        showToast('Không thể phát âm thanh trên thiết bị này.', 'error');
      }
    }

    function pickSupportedAudioMime() {
      if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      return candidates.find(t => {
        try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; }
      }) || '';
    }

    async function toggleAudioRecorder(slot) {
      const st = mediaRecState[slot];
      if (!st) return;
      if (st.isRec) {
        stopAudioRecorder(slot);
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
        showToast('Trình duyệt chưa hỗ trợ ghi âm. Hãy dùng Chrome/Edge/Safari bản mới qua HTTPS.', 'warning');
        return;
      }
      if (slot === 'shadow') stopShadowMic(false);
      if (slot === 'speaking') stopSpeakingTranscriptMic(false);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();

      const requestToken = ++st.requestToken;
      st.discardOnStop = false;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Người dùng có thể đã rời tab/hủy ghi âm trong lúc trình duyệt hỏi quyền micro.
        if (requestToken !== st.requestToken) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        st.stream = stream;
        st.chunks = [];
        const mime = pickSupportedAudioMime();
        const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        st.recorder = recorder;

        recorder.ondataavailable = (event) => {
          if (st.recorder === recorder && event.data && event.data.size > 0) st.chunks.push(event.data);
        };
        recorder.onstop = () => {
          const isCurrentRecorder = st.recorder === recorder;
          try {
            if (!isCurrentRecorder) return; // Bản ghi cũ không được ghi đè phiên mới.
            if (!st.discardOnStop) {
              const blob = new Blob(st.chunks, { type: recorder.mimeType || 'audio/webm' });
              if (blob.size > 200) {
                if (st.url) URL.revokeObjectURL(st.url);
                st.url = URL.createObjectURL(blob);
                const player = document.getElementById(slot === 'shadow' ? 'shadow-audio-player' : 'sp-audio-player');
                const wrap = document.getElementById(slot === 'shadow' ? 'shadow-audio-wrap' : 'sp-audio-wrap');
                if (player && wrap) {
                  player.pause();
                  player.src = st.url;
                  player.load();
                  wrap.classList.remove('hidden');
                }
                showToast('Đã ghi âm xong! Bấm phát để tự nghe lại.', 'success');
                if (slot === 'shadow') incrementDailyGoal('shadow');
                else incrementDailyGoal('practice');
              }
            }
          } catch (err) {
            showToast('Không thể xử lý bản ghi âm.', 'error');
          } finally {
            stream.getTracks().forEach(track => track.stop());
            // A previous recording must not reset the state of a newer session.
            if (isCurrentRecorder) {
              if (st.stream === stream) st.stream = null;
              if (st.recorder === recorder) st.recorder = null;
              st.chunks = [];
              st.isRec = false;
              st.discardOnStop = false;
              updateRecorderBtnUI(slot, false);
            } else if (st.stream === stream) {
              st.stream = null;
            }
          }
        };

        recorder.onerror = () => showToast('Có lỗi trong lúc ghi âm. Hãy thử lại.', 'warning');
        recorder.start();
        st.isRec = true;
        updateRecorderBtnUI(slot, true);
        showToast('Đang ghi âm giọng thật... Bấm lại để dừng.', 'info');
      } catch (e) {
        if (requestToken !== st.requestToken) return;
        const msg = e && e.name === 'NotAllowedError'
          ? 'Bạn chưa cấp quyền micro. Hãy cấp quyền micro trong trình duyệt.'
          : 'Không thể mở micro trên thiết bị này. Hãy kiểm tra quyền truy cập micro.';
        showToast(msg, 'warning');
        stopAudioRecorder(slot, true);
      }
    }
    function stopAudioRecorder(slot, discard = false) {
      const st = mediaRecState[slot];
      if (!st) return;
      // Vô hiệu hóa yêu cầu getUserMedia còn đang chờ.
      st.requestToken = (st.requestToken || 0) + 1;
      if (discard) st.discardOnStop = true;
      const recorder = st.recorder;
      if (recorder && recorder.state !== 'inactive') {
        try { recorder.stop(); } catch (e) {
          if (st.stream) st.stream.getTracks().forEach(track => track.stop());
          st.stream = null;
          st.recorder = null;
        }
      } else {
        if (st.stream) st.stream.getTracks().forEach(track => track.stop());
        st.stream = null;
        st.recorder = null;
        st.chunks = [];
        st.isRec = false;
        st.discardOnStop = false;
      }
      st.isRec = false;
      updateRecorderBtnUI(slot, false);
    }
    function updateRecorderBtnUI(slot, recording) {
      const btn = document.getElementById(slot === 'shadow' ? 'shadow-rec-btn' : 'sp-rec-btn');
      const label = document.getElementById(slot === 'shadow' ? 'shadow-rec-label' : 'sp-rec-label');
      if (!btn || !label) return;
      if (recording) {
        btn.className = 'px-3.5 py-2.5 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 recording-pulse';
        label.textContent = 'Dừng ghi âm';
      } else {
        btn.className = 'px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5';
        label.textContent = 'Ghi âm nghe lại';
      }
    }

    function clearRecordedAudio(slot) {
      const st = mediaRecState[slot];
      if (!st) return;
      stopAudioRecorder(slot, true);
      if (st.url) {
        URL.revokeObjectURL(st.url);
        st.url = null;
      }
      const player = document.getElementById(slot === 'shadow' ? 'shadow-audio-player' : 'sp-audio-player');
      const wrap = document.getElementById(slot === 'shadow' ? 'shadow-audio-wrap' : 'sp-audio-wrap');
      if (player) {
        player.pause();
        player.removeAttribute('src');
        player.load();
      }
      if (wrap) wrap.classList.add('hidden');
    }
    /* =====================================================================
       6. ĐIỀU HƯỚNG TAB, THỐNG KÊ & MỤC TIÊU NGÀY
    ===================================================================== */
    function switchTab(tabId) {
      stopShadowMic();
      stopSpeakingTranscriptMic(false);
      stopAudioRecorder('shadow');
      stopAudioRecorder('speaking');
      stopListeningAudio();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();

      activeTab = tabId;
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      const target = document.getElementById(`tab-${tabId}`);
      if (target) target.classList.remove('hidden');

      document.querySelectorAll('.nav-btn').forEach(btn => {
        const isActive = btn.dataset.nav === tabId;
        btn.className = `nav-btn px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
          isActive
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`;
      });

      document.querySelectorAll('.mnav-btn').forEach(btn => {
        const isActive = btn.dataset.navM === tabId;
        btn.className = `mnav-btn flex flex-col items-center justify-center py-1 rounded-xl gap-0.5 text-[10px] transition-colors ${
          isActive
            ? 'text-indigo-600 dark:text-indigo-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 font-medium'
        }`;
      });

      if (tabId === 'roadmap') renderRoadmap();
      if (tabId === 'shadowing') { checkSpeechSupportBanner(); setShadowSubMode(shadowSubMode); }
      if (tabId === 'flashcards') { setFlashcardView(fcView); }
      if (tabId === 'speaking') { renderSpeakingTab(); }
      if (tabId === 'rw') { renderRwTab(); }
      if (tabId === 'data') { renderDataSummary(); renderDailyGoalInputs(); renderCustomItemsManager(); }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function renderStats() {
      const allCards = getAllCards();
      const now = Date.now();
      let mastered = 0;
      let due = 0;
      allCards.forEach(c => {
        const meta = getCardMeta(c.id);
        if (meta.status === 'mastered') mastered++;
        if ((meta.nextReview || 0) <= now) due++;
      });

      document.getElementById('stat-mastered').textContent = mastered;
      document.getElementById('stat-total-cards').textContent = `/ ${allCards.length}`;
      document.getElementById('stat-due-note').textContent = due > 0 ? `${due} thẻ cần ôn` : 'Đã ôn xong hôm nay!';

      const navDue = document.getElementById('nav-due-badge');
      const mnavDue = document.getElementById('mnav-due-badge');
      [navDue, mnavDue].forEach(badge => {
        if (!badge) return;
        badge.textContent = due > 99 ? '99+' : String(due);
        badge.classList.toggle('hidden', due === 0);
      });

      const allLessons = getAllLessons();
      const validIds = new Set(allLessons.map(l => l.id));
      const done = state.completedLessons.filter(id => validIds.has(id)).length;
      const pct = allLessons.length ? Math.round((done / allLessons.length) * 100) : 0;
      document.getElementById('stat-lessons-done').textContent = done;
      document.getElementById('stat-total-lessons').textContent = `/ ${allLessons.length}`;
      document.getElementById('stat-lessons-bar').style.width = `${pct}%`;

      const streak = getDisplayStreak();
      document.getElementById('stat-streak').textContent = streak;
      document.getElementById('stat-streak-note').textContent = state.streak.lastDate === getLocalDateStr()
        ? 'Đã giữ chuỗi hôm nay!'
        : (streak > 0 ? 'Học 1 bài để nối chuỗi' : 'Học 1 bài để bắt đầu');
    }

    function renderDailyGoalStrip() {
      ensureTodayDailyLog();
      const g = state.dailyGoal || { cards: 10, shadow: 3, practice: 1 };
      const l = state.dailyLog || { cards: 0, shadow: 0, practice: 0 };

      const cPct = Math.min(100, Math.round((l.cards / Math.max(1, g.cards)) * 100));
      const sPct = Math.min(100, Math.round((l.shadow / Math.max(1, g.shadow)) * 100));
      const pPct = Math.min(100, Math.round((l.practice / Math.max(1, g.practice)) * 100));

      document.getElementById('dg-cards-text').textContent = `${l.cards}/${g.cards}`;
      document.getElementById('dg-shadow-text').textContent = `${l.shadow}/${g.shadow}`;
      document.getElementById('dg-practice-text').textContent = `${l.practice}/${g.practice}`;
      document.getElementById('dg-cards-bar').style.width = `${cPct}%`;
      document.getElementById('dg-shadow-bar').style.width = `${sPct}%`;
      document.getElementById('dg-practice-bar').style.width = `${pPct}%`;

      const doneAll = cPct >= 100 && sPct >= 100 && pPct >= 100;
      document.getElementById('dg-complete-badge').classList.toggle('hidden', !doneAll);
      document.getElementById('dg-dot').className = `w-2 h-2 rounded-full ${doneAll ? 'bg-emerald-500' : 'bg-indigo-500'}`;
    }
