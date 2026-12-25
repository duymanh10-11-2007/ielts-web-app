/* =====================================================================
       9. TAB 3: FLASHCARD LẶP LẠI NGẮT QUÃNG (SRS GIÃN DẦN + TÌM KIẾM + SỬA)
    ===================================================================== */
    function setFlashcardView(view) {
      fcView = view;
      const isStudy = view === 'study';
      document.getElementById('fc-study-panel').classList.toggle('hidden', !isStudy);
      document.getElementById('fc-list-panel').classList.toggle('hidden', isStudy);
      document.getElementById('fc-view-study').className = `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
        isStudy ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
      }`;
      document.getElementById('fc-view-list').className = `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
        !isStudy ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
      }`;
      if (isStudy) applyFlashcardFilters();
      else renderFlashcardListTable();
    }

    function getNextSrsInterval(meta, quality) {
      const cur = Number(meta.interval) || 0;
      if (quality === 'hard') return 1;
      if (quality === 'good') return cur >= 3 ? 5 : 3;
      if (cur >= 14) return 30;
      if (cur >= 7) return 14;
      return 7;
    }

    function setFlashcardMode(mode) {
      fcMode = mode;
      fcCurrentIndex = 0;
      applyFlashcardFilters();
    }

    function applyFlashcardFilters() {
      fcStageFilter = document.getElementById('fc-stage-filter').value;
      const now = Date.now();
      const filtered = getAllCards().filter(c => {
        if (fcStageFilter !== 'all' && String(c.stage) !== fcStageFilter) return false;
        const meta = getCardMeta(c.id);
        if (fcMode === 'due') return (meta.nextReview || 0) <= now;
        if (fcMode === 'learning') return meta.status !== 'mastered';
        if (fcMode === 'mastered') return meta.status === 'mastered';
        return true;
      });
      fcFilteredIds = filtered.map(c => c.id);
      if (fcCurrentIndex >= fcFilteredIds.length) fcCurrentIndex = 0;

      document.querySelectorAll('.fc-mode-btn').forEach(btn => {
        const isActive = btn.dataset.fcmode === fcMode;
        btn.className = `fc-mode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
          isActive
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
        }`;
      });

      renderCurrentFlashcard();
    }

    function renderCurrentFlashcard() {
      const empty = document.getElementById('fc-empty-state');
      const cardWrap = document.getElementById('fc-card-wrapper');
      const ratingBar = document.getElementById('fc-rating-bar');
      const flipWrap = document.getElementById('fc-flip-btn-wrap');
      const counter = document.getElementById('fc-counter');

      fcIsFlipped = false;
      document.getElementById('fc-card-inner').classList.remove('is-flipped');

      if (fcFilteredIds.length === 0) {
        empty.classList.remove('hidden');
        cardWrap.classList.add('hidden');
        ratingBar.classList.add('hidden');
        flipWrap.classList.add('hidden');
        counter.textContent = '0 / 0 thẻ';
        return;
      }

      empty.classList.add('hidden');
      cardWrap.classList.remove('hidden');
      ratingBar.classList.add('hidden');
      flipWrap.classList.remove('hidden');
      counter.textContent = `Thẻ ${fcCurrentIndex + 1} / ${fcFilteredIds.length}`;

      const card = getAllCards().find(c => c.id === fcFilteredIds[fcCurrentIndex]);
      if (!card) return;
      const meta = getCardMeta(card.id);
      const stage = getStageInfo(card.stage);

      const frontStage = document.getElementById('fc-front-stage');
      frontStage.className = `px-2.5 py-1 rounded-full text-xs font-semibold ${stage.badgeClass}`;
      frontStage.textContent = `Chặng ${stage.id}`;

      const statusLabelMap = {
        new: 'Thẻ mới',
        learning: 'Đang ôn',
        reviewing: 'Tạm nhớ',
        mastered: 'Đã thuộc'
      };
      const intervalNote = meta.interval > 0 ? ` (${meta.interval}d)` : '';
      const isDueNow = (meta.nextReview || 0) <= Date.now();
      document.getElementById('fc-front-status').textContent = isDueNow && meta.status === 'mastered' ? 'Đến hạn ôn' : (statusLabelMap[meta.status] || 'Thẻ mới') + intervalNote;
      document.getElementById('fc-front-word').textContent = card.word;
      document.getElementById('fc-front-band').textContent = card.band ? `Band ${card.band}` : `Chặng ${stage.id}`;

      document.getElementById('fc-back-word').textContent = card.word;
      document.getElementById('fc-back-ipa').textContent = card.ipa || '';
      document.getElementById('fc-back-meaning').textContent = card.meaning;
      document.getElementById('fc-back-example').textContent = card.example || '(Chưa có câu ví dụ)';
      document.getElementById('fc-back-example-vi').textContent = card.exampleVi || '';

      document.getElementById('fc-rate-label-hard').textContent = `Quên (${getNextSrsInterval(meta, 'hard')} ngày)`;
      document.getElementById('fc-rate-label-good').textContent = `Tạm nhớ (${getNextSrsInterval(meta, 'good')} ngày)`;
      document.getElementById('fc-rate-label-easy').textContent = `Thuộc (${getNextSrsInterval(meta, 'easy')} ngày)`;

      document.getElementById('fc-back-next').textContent = meta.nextReview > 0
        ? `Lịch ôn kế tiếp: ${new Date(meta.nextReview).toLocaleDateString('vi-VN')} (${meta.interval} ngày)`
        : 'Lịch ôn kế tiếp: Cần ôn hôm nay';

      const isCustom = state.customCards.some(c => c.id === card.id);
      document.getElementById('fc-delete-btn').classList.toggle('hidden', !isCustom);
      document.getElementById('fc-edit-btn').classList.toggle('hidden', !isCustom);
    }

    function flipFlashcard() {
      if (fcFilteredIds.length === 0) return;
      fcIsFlipped = !fcIsFlipped;
      document.getElementById('fc-card-inner').classList.toggle('is-flipped', fcIsFlipped);
      document.getElementById('fc-rating-bar').classList.toggle('hidden', !fcIsFlipped);
    }
    function prevFlashcard() {
      if (fcFilteredIds.length === 0) return;
      fcCurrentIndex = (fcCurrentIndex - 1 + fcFilteredIds.length) % fcFilteredIds.length;
      renderCurrentFlashcard();
    }

    function nextFlashcard() {
      if (fcFilteredIds.length === 0) return;
      fcCurrentIndex = (fcCurrentIndex + 1) % fcFilteredIds.length;
      renderCurrentFlashcard();
    }

    function speakFlashcardWord() {
      const card = getAllCards().find(c => c.id === fcFilteredIds[fcCurrentIndex]);
      if (card) speakText(card.word);
    }

    function speakFlashcardExample() {
      const card = getAllCards().find(c => c.id === fcFilteredIds[fcCurrentIndex]);
      if (card && card.example) speakText(card.example);
    }

    function rateFlashcard(quality) {
      if (fcFilteredIds.length === 0) return;
      if (!fcIsFlipped) {
        showToast('Hãy lật thẻ và xem nghĩa trước khi tự đánh giá nhé.', 'info');
        return;
      }
      const cardId = fcFilteredIds[fcCurrentIndex];
      const oldMeta = getCardMeta(cardId);
      const days = typeof quality === 'number' ? quality : getNextSrsInterval(oldMeta, quality);
      const status = (quality === 'easy' || days >= 7)
        ? 'mastered'
        : (quality === 'good' || days >= 3)
          ? 'reviewing'
          : 'learning';

      state.cardMeta[cardId] = {
        interval: days,
        status,
        nextReview: Date.now() + days * 24 * 60 * 60 * 1000,
        reviewCount: (oldMeta.reviewCount || 0) + 1
      };
      incrementDailyGoal('cards');

      const label = status === 'mastered'
        ? `Đã thuộc! Hẹn ôn lại sau ${days} ngày.`
        : status === 'reviewing'
          ? `Tạm nhớ! Hẹn ôn lại sau ${days} ngày.`
          : 'Đã đánh dấu quên! Ôn lại sau 1 ngày.';
      showToast(label, status === 'mastered' ? 'success' : status === 'reviewing' ? 'warning' : 'info');

      if (fcMode === 'all') nextFlashcard();
      else applyFlashcardFilters();
    }
    function initFlashcardSwipe() {
      const el = document.getElementById('fc-card-wrapper');
      if (!el) return;
      let startX = 0, startY = 0;
      el.addEventListener('touchstart', (e) => {
        if (!e.touches || !e.touches[0]) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }, { passive: true });
      el.addEventListener('touchend', (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) nextFlashcard();
          else prevFlashcard();
        }
      }, { passive: true });
    }

    function toggleAddCardForm() {
      document.getElementById('fc-add-form').classList.toggle('hidden');
    }

    function addCustomFlashcard() {
      const word = document.getElementById('new-card-word').value.trim();
      const meaning = document.getElementById('new-card-meaning').value.trim();
      if (!word || !meaning) {
        showToast('Hãy nhập ít nhất Từ tiếng Anh và Nghĩa tiếng Việt.', 'warning');
        return;
      }
      const stage = Number(document.getElementById('new-card-stage').value) || 4;
      const stageObj = getStageInfo(stage);
      const newCard = {
        id: makeSafeId('fc-u'),
        stage,
        band: stageObj.range,
        word,
        ipa: document.getElementById('new-card-ipa').value.trim(),
        meaning,
        example: document.getElementById('new-card-example').value.trim(),
        exampleVi: document.getElementById('new-card-example-vi').value.trim()
      };
      state.customCards.unshift(newCard);
      saveState();
      renderStats();
      ['new-card-word', 'new-card-ipa', 'new-card-meaning', 'new-card-example', 'new-card-example-vi'].forEach(id => {
        document.getElementById(id).value = '';
      });
      toggleAddCardForm();
      if (fcView === 'list') renderFlashcardListTable();
      else applyFlashcardFilters();
      showToast(`Đã thêm thẻ "${word}"!`, 'success');
    }

    function renderFlashcardListTable() {
      const q = (document.getElementById('fc-search-input').value || '').trim().toLowerCase();
      const stageF = document.getElementById('fc-list-stage').value;
      const statusF = document.getElementById('fc-list-status').value;
      const now = Date.now();
      const customSet = new Set(state.customCards.map(c => c.id));

      const rows = getAllCards().filter(c => {
        if (stageF !== 'all' && String(c.stage) !== stageF) return false;
        const meta = getCardMeta(c.id);
        if (statusF === 'due' && (meta.nextReview || 0) > now) return false;
        if (statusF === 'mastered' && meta.status !== 'mastered') return false;
        if (statusF === 'custom' && !customSet.has(c.id)) return false;
        if (q) {
          const hay = `${c.word} ${c.meaning} ${c.ipa || ''} ${c.example || ''}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });

      document.getElementById('fc-list-count').textContent = `${rows.length} từ vựng`;
      const container = document.getElementById('fc-list-rows');
      if (rows.length === 0) {
        container.innerHTML = '<div class="p-8 text-center text-sm text-slate-400">Không tìm thấy từ vựng phù hợp.</div>';
        return;
      }

      container.innerHTML = rows.map(c => {
        const meta = getCardMeta(c.id);
        const stage = getStageInfo(c.stage);
        const isCustom = customSet.has(c.id);
        const isDue = (meta.nextReview || 0) <= now;
        const stBadge = meta.status === 'mastered' && !isDue
          ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Thuộc (${meta.interval}d)</span>`
          : isDue
            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">${meta.status === 'mastered' ? 'Ôn lại' : 'Cần ôn'}</span>`
            : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">Hẹn (${meta.interval}d)</span>`;
        return `
          <div class="p-3.5 sm:px-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <button data-jump-card="${escapeHtml(c.id)}" onclick="jumpToFlashcard(this.dataset.jumpCard)" class="text-left flex-1 min-w-0 space-y-0.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-sm text-slate-900 dark:text-white overflow-anywhere">${escapeHtml(c.word)}</span>
                ${c.ipa ? `<span class="text-xs text-indigo-600 dark:text-indigo-400 font-medium">${escapeHtml(c.ipa)}</span>` : ''}
                <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold ${stage.badgeClass}">C${stage.id}</span>
                ${stBadge}
              </div>
              <div class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 overflow-anywhere">${escapeHtml(c.meaning)}</div>
            </button>
            <div class="flex items-center gap-1.5 shrink-0">
              <button data-speak-word="${escapeHtml(c.word)}" onclick="speakText(this.dataset.speakWord)" title="Nghe" class="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-300">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
              </button>
              ${isCustom ? `
                <button data-edit-cid="${escapeHtml(c.id)}" onclick="openEditCardModal(this.dataset.editCid)" title="Sửa" class="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:text-indigo-600 text-slate-500">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                </button>
                <button data-del-cid="${escapeHtml(c.id)}" onclick="promptDeleteCardById(this.dataset.delCid)" title="Xóa" class="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:text-rose-600 text-slate-500">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    function jumpToFlashcard(cardId) {
      fcMode = 'all';
      document.getElementById('fc-stage-filter').value = 'all';
      setFlashcardView('study');
      const idx = fcFilteredIds.indexOf(cardId);
      if (idx !== -1) {
        fcCurrentIndex = idx;
        renderCurrentFlashcard();
      }
    }

    function openEditCurrentCard() {
      const cardId = fcFilteredIds[fcCurrentIndex];
      if (cardId) openEditCardModal(cardId);
    }

    function openEditCardModal(cardId) {
      const card = state.customCards.find(c => c.id === cardId);
      if (!card) return;
      editingCardId = cardId;
      document.getElementById('edit-card-word').value = card.word || '';
      document.getElementById('edit-card-ipa').value = card.ipa || '';
      document.getElementById('edit-card-meaning').value = card.meaning || '';
      document.getElementById('edit-card-example').value = card.example || '';
      document.getElementById('edit-card-example-vi').value = card.exampleVi || '';
      document.getElementById('edit-card-stage').value = String(card.stage || 4);
      prepareModalOpen('edit-card-modal', 'edit-card-word');
    }

    function closeEditCardModal() {
      editingCardId = null;
      document.getElementById('edit-card-modal').classList.add('hidden');
      syncModalScrollLock();
    }
    function saveEditedCard() {
      if (!editingCardId) return;
      const word = document.getElementById('edit-card-word').value.trim();
      const meaning = document.getElementById('edit-card-meaning').value.trim();
      if (!word || !meaning) {
        showToast('Cần nhập đủ từ tiếng Anh và nghĩa tiếng Việt.', 'warning');
        return;
      }
      const idx = state.customCards.findIndex(c => c.id === editingCardId);
      if (idx !== -1) {
        const stage = Number(document.getElementById('edit-card-stage').value) || 4;
        state.customCards[idx] = {
          ...state.customCards[idx],
          word,
          ipa: document.getElementById('edit-card-ipa').value.trim(),
          meaning,
          example: document.getElementById('edit-card-example').value.trim(),
          exampleVi: document.getElementById('edit-card-example-vi').value.trim(),
          stage,
          band: getStageInfo(stage).range
        };
        saveState();
        closeEditCardModal();
        if (fcView === 'list') renderFlashcardListTable();
        else renderCurrentFlashcard();
        showToast('Đã cập nhật thẻ từ vựng!', 'success');
      }
    }

    function promptDeleteCardById(cardId) {
      const card = state.customCards.find(c => c.id === cardId);
      if (!card) return;
      openConfirmModal('Xóa thẻ từ vựng', `Bạn có chắc muốn xóa thẻ "${card.word}" không?`, 'Xóa thẻ', () => {
        state.customCards = state.customCards.filter(c => c.id !== cardId);
        delete state.cardMeta[cardId];
        saveState();
        renderStats();
        if (fcView === 'list') renderFlashcardListTable();
        else applyFlashcardFilters();
        showToast('Đã xóa thẻ từ vựng.', 'info');
      });
    }

    function promptDeleteCurrentCard() {
      const cardId = fcFilteredIds[fcCurrentIndex];
      if (cardId) promptDeleteCardById(cardId);
    }

    function quickAddVocabToFlashcards(word, ipa, meaning, example) {
      if (!word) return;
      const exists = getAllCards().some(c => c.word.toLowerCase() === word.toLowerCase());
      if (exists) {
        showToast(`"${word}" đã có sẵn trong bộ Flashcard rồi.`, 'info');
        return;
      }
      state.customCards.unshift({
        id: makeSafeId('fc-sp'),
        stage: 4,
        band: '5.5 - 6.5',
        word,
        ipa: ipa || '',
        meaning: meaning || '',
        example: example || '',
        exampleVi: ''
      });
      saveState();
      renderStats();
      showToast(`Đã thêm "${word}" vào Flashcard để ôn SRS!`, 'success');
    }
