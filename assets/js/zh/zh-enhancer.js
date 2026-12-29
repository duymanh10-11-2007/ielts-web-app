/* HSK Path Enhancer — Luyện nghe Thanh điệu (Tone Quiz) + Modal Thứ tự nét chuẩn (Hanzi Writer).
   Hoạt động độc lập, tương thích mượt với zh-app.js bản 6 tab. */
(function (global) {
  'use strict';

  const TONE_STATS_KEY = 'zh_tone_quiz_stats_v1';
  const HW_CDN = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5/dist/hanzi-writer.min.js';

  const TONE_META = {
    1: { label: 'Thanh 1', sub: 'Cao phẳng (5–5)', path: 'M8 10 L52 10', color: '#e11d48' },
    2: { label: 'Thanh 2', sub: 'Đi lên (3→5)', path: 'M8 26 L52 9', color: '#ea580c' },
    3: { label: 'Thanh 3', sub: 'Trầm xuống lên (2–1–4)', path: 'M8 24 Q24 38 52 16', color: '#059669' },
    4: { label: 'Thanh 4', sub: 'Rơi mạnh (5→1)', path: 'M8 9 L52 34', color: '#4f46e5' }
  };

  const TONE_SINGLE_SETS = [
    [ { z: '妈', p: 'mā', t: 1, m: 'mẹ' }, { z: '麻', p: 'má', t: 2, m: 'gai/tê' }, { z: '马', p: 'mǎ', t: 3, m: 'ngựa' }, { z: '骂', p: 'mà', t: 4, m: 'mắng' } ],
    [ { z: '搭', p: 'dā', t: 1, m: 'dựng/bắt' }, { z: '答', p: 'dá', t: 2, m: 'đáp' }, { z: '打', p: 'dǎ', t: 3, m: 'đánh/chơi' }, { z: '大', p: 'dà', t: 4, m: 'to lớn' } ],
    [ { z: '汤', p: 'tāng', t: 1, m: 'canh/súp' }, { z: '糖', p: 'táng', t: 2, m: 'đường/kẹo' }, { z: '躺', p: 'tǎng', t: 3, m: 'nằm' }, { z: '烫', p: 'tàng', t: 4, m: 'nóng bỏng' } ],
    [ { z: '八', p: 'bā', t: 1, m: 'số 8' }, { z: '拔', p: 'bá', t: 2, m: 'nhổ' }, { z: '把', p: 'bǎ', t: 3, m: 'cầm/chữ 把' }, { z: '爸', p: 'bà', t: 4, m: 'bố' } ],
    [ { z: '书', p: 'shū', t: 1, m: 'sách' }, { z: '熟', p: 'shú', t: 2, m: 'chín/quen' }, { z: '鼠', p: 'shǔ', t: 3, m: 'chuột' }, { z: '树', p: 'shù', t: 4, m: 'cây' } ],
    [ { z: '诗', p: 'shī', t: 1, m: 'thơ' }, { z: '十', p: 'shí', t: 2, m: 'số 10' }, { z: '史', p: 'shǐ', t: 3, m: 'lịch sử' }, { z: '是', p: 'shì', t: 4, m: 'là' } ],
    [ { z: '杯', p: 'bēi', t: 1, m: 'cốc/ly' }, { z: '别', p: 'bié', t: 2, m: 'đừng' }, { z: '北', p: 'běi', t: 3, m: 'hướng bắc' }, { z: '被', p: 'bèi', t: 4, m: 'bị/được' } ],
    [ { z: '温', p: 'wēn', t: 1, m: 'ấm' }, { z: '文', p: 'wén', t: 2, m: 'văn chữ' }, { z: '稳', p: 'wěn', t: 3, m: 'vững' }, { z: '问', p: 'wèn', t: 4, m: 'hỏi' } ],
    [ { z: '方', p: 'fāng', t: 1, m: 'phương/vuông' }, { z: '房', p: 'fáng', t: 2, m: 'phòng/nhà' }, { z: '访', p: 'fǎng', t: 3, m: 'thăm' }, { z: '放', p: 'fàng', t: 4, m: 'đặt/để' } ],
    [ { z: '低', p: 'dī', t: 1, m: 'thấp' }, { z: '笛', p: 'dí', t: 2, m: 'sáo' }, { z: '底', p: 'dǐ', t: 3, m: 'đáy' }, { z: '地', p: 'dì', t: 4, m: 'đất' } ],
    [ { z: '姑', p: 'gū', t: 1, m: 'cô' }, { z: '骨', p: 'gú', t: 2, m: 'xương' }, { z: '古', p: 'gǔ', t: 3, m: 'cổ xưa' }, { z: '故', p: 'gù', t: 4, m: 'cũ/chuyện' } ],
    [ { z: '呼', p: 'hū', t: 1, m: 'hô/thở' }, { z: '湖', p: 'hú', t: 2, m: 'hồ nước' }, { z: '虎', p: 'hǔ', t: 3, m: 'hổ' }, { z: '户', p: 'hù', t: 4, m: 'hộ gia đình' } ]
  ];

  // 20 cặp 2 âm tiết phổ biến HSK 1-2 (loại trừ 3+3 biến điệu để luyện nhận biết rõ)
  const TONE_PAIR_ITEMS = [
    { z: '中国', p: 'Zhōngguó', tones: '1-2', m: 'Trung Quốc' },
    { z: '今天', p: 'jīntiān', tones: '1-1', m: 'hôm nay' },
    { z: '老师', p: 'lǎoshī', tones: '3-1', m: 'giáo viên' },
    { z: '学生', p: 'xuésheng', tones: '2-1', m: 'học sinh (lưu ý âm 2 gần nhẹ)' },
    { z: '明天', p: 'míngtiān', tones: '2-1', m: 'ngày mai' },
    { z: '飞机', p: 'fēijī', tones: '1-1', m: 'máy bay' },
    { z: '电脑', p: 'diànnǎo', tones: '4-3', m: 'máy tính' },
    { z: '手机', p: 'shǒujī', tones: '3-1', m: 'điện thoại' },
    { z: '苹果', p: 'píngguǒ', tones: '2-3', m: 'quả táo' },
    { z: '牛奶', p: 'niúnǎi', tones: '2-3', m: 'sữa bò' },
    { z: '咖啡', p: 'kāfēi', tones: '1-1', m: 'cà phê' },
    { z: '时间', p: 'shíjiān', tones: '2-1', m: 'thời gian' },
    { z: '天气', p: 'tiānqì', tones: '1-4', m: 'thời tiết' },
    { z: '工作', p: 'gōngzuò', tones: '1-4', m: 'công việc' },
    { z: '再见', p: 'zàijiàn', tones: '4-4', m: 'tạm biệt' },
    { z: '汉语', p: 'Hànyǔ', tones: '4-3', m: 'tiếng Trung' },
    { z: '米饭', p: 'mǐfàn', tones: '3-4', m: 'cơm' },
    { z: '医院', p: 'yīyuàn', tones: '1-4', m: 'bệnh viện' },
    { z: '学校', p: 'xuéxiào', tones: '2-4', m: 'trường học' },
    { z: '晚上', p: 'wǎnshang', tones: '3-4', m: 'buổi tối (chữ 上 thường nhẹ)' }
  ];

  // Sửa lại cặp 2 âm tiết có thanh nhẹ để chắc chắn chuẩn thanh 1-2-3-4
  TONE_PAIR_ITEMS[3] = { z: '同学', p: 'tóngxué', tones: '2-2', m: 'bạn học' };
  TONE_PAIR_ITEMS[19] = { z: '问题', p: 'wèntí', tones: '4-2', m: 'câu hỏi / vấn đề' };

  const state = {
    mode: 'single',
    current: null,
    options: [],
    answered: false,
    streak: 0,
    totalRight: 0,
    totalAsk: 0,
    stats: loadToneStats(),
    hwLoading: null,
    hwWriter: null,
    hwChars: [],
    hwIdx: 0
  };

  function loadToneStats() {
    try {
      const s = JSON.parse(localStorage.getItem(TONE_STATS_KEY) || '{}');
      return {
        1: { ok: s[1]?.ok || 0, wrong: s[1]?.wrong || 0 },
        2: { ok: s[2]?.ok || 0, wrong: s[2]?.wrong || 0 },
        3: { ok: s[3]?.ok || 0, wrong: s[3]?.wrong || 0 },
        4: { ok: s[4]?.ok || 0, wrong: s[4]?.wrong || 0 }
      };
    } catch (_) {
      return { 1: { ok: 0, wrong: 0 }, 2: { ok: 0, wrong: 0 }, 3: { ok: 0, wrong: 0 }, 4: { ok: 0, wrong: 0 } };
    }
  }

  function saveToneStats() {
    try { localStorage.setItem(TONE_STATS_KEY, JSON.stringify(state.stats)); } catch (_) {}
  }

  function weakestToneLabel() {
    let best = null;
    [1, 2, 3, 4].forEach((t) => {
      const row = state.stats[t];
      const total = row.ok + row.wrong;
      if (total < 2 || row.wrong === 0) return;
      const rate = row.wrong / total;
      if (!best || rate > best.rate) best = { t, rate, wrong: row.wrong, total };
    });
    if (!best) return '';
    return `Thanh dễ nhầm nhất hiện tại: ${TONE_META[best.t].label} (${Math.round(best.rate * 100)}% sai sau ${best.total} lượt).`;
  }

  function speak(text, rate) {
    if (global.ZhApp && typeof global.ZhApp.speakSafe === 'function') {
      global.ZhApp.speakSafe(text, rate);
    } else if (global.ZhSpeech && typeof global.ZhSpeech.speak === 'function') {
      global.ZhSpeech.speak(text, rate || 0.9);
    }
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function toneSvg(t) {
    const m = TONE_META[t] || TONE_META[1];
    return `<svg class="zh-tone-svg" viewBox="0 0 60 42" fill="none" aria-hidden="true">
      <line x1="6" y1="9" x2="54" y2="9" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3"/>
      <line x1="6" y1="22" x2="54" y2="22" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3"/>
      <line x1="6" y1="35" x2="54" y2="35" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3"/>
      <path d="${m.path}" stroke="${m.color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function nextToneQuestion(autoPlay = false) {
    state.answered = false;
    if (state.mode === 'single') {
      const grp = TONE_SINGLE_SETS[Math.floor(Math.random() * TONE_SINGLE_SETS.length)];
      const pick = grp[Math.floor(Math.random() * grp.length)];
      state.current = { kind: 'single', target: pick, group: grp };
      state.options = [1, 2, 3, 4];
    } else {
      const pick = TONE_PAIR_ITEMS[Math.floor(Math.random() * TONE_PAIR_ITEMS.length)];
      const allPatterns = Array.from(new Set(TONE_PAIR_ITEMS.map((x) => x.tones))).filter((x) => x !== pick.tones);
      const shuffled = allPatterns.sort(() => Math.random() - 0.5).slice(0, 3);
      state.current = { kind: 'pair', target: pick };
      state.options = [pick.tones, ...shuffled].sort(() => Math.random() - 0.5);
    }
    renderTonePanel();
    if (autoPlay && state.current) {
      speak(state.current.target.z, 0.85);
    }
  }

  function submitToneAnswer(val) {
    if (state.answered || !state.current) return;
    state.answered = true;
    state.totalAsk++;
    const ok = state.current.kind === 'single'
      ? Number(val) === state.current.target.t
      : String(val) === state.current.target.tones;

    if (ok) {
      state.streak++;
      state.totalRight++;
    } else {
      state.streak = 0;
    }

    if (state.current.kind === 'single') {
      const t = state.current.target.t;
      if (ok) state.stats[t].ok++;
      else state.stats[t].wrong++;
      saveToneStats();
    } else {
      const firstTone = Number(String(state.current.target.tones).split('-')[0]);
      if (state.stats[firstTone]) {
        if (ok) state.stats[firstTone].ok++;
        else state.stats[firstTone].wrong++;
        saveToneStats();
      }
    }
    renderTonePanel(val, ok);
  }

  function mountToneQuiz() {
    if (!document.getElementById('zh-tone-quiz-mount')) return;
    if (!state.current) nextToneQuestion(false);
    else renderTonePanel();
  }

  function renderTonePanel(pickedVal = null, isOk = null) {
    const mount = document.getElementById('zh-tone-quiz-mount');
    if (!mount || !state.current) return;

    const weakTip = weakestToneLabel();
    const cur = state.current.target;
    const isSingle = state.current.kind === 'single';

    const optsHtml = state.options.map((opt) => {
      const correctVal = isSingle ? cur.t : cur.tones;
      const isRight = state.answered && String(opt) === String(correctVal);
      const isWrongPick = state.answered && pickedVal != null && String(opt) === String(pickedVal) && !isOk;
      let cls = 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-rose-400';
      if (isRight) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30';
      else if (isWrongPick) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300';

      if (isSingle) {
        const meta = TONE_META[opt];
        const grpItem = state.current.group.find((g) => g.t === opt);
        return `<button type="button" data-tone-ans="${opt}" class="rounded-2xl border p-3 text-center transition-all ${cls}">
          ${toneSvg(opt)}
          <div class="text-xs font-extrabold mt-1">${esc(meta.label)}</div>
          <div class="text-[10px] text-slate-500 dark:text-slate-400">${state.answered && grpItem ? `${esc(grpItem.p)} · ${esc(grpItem.m)}` : esc(meta.sub)}</div>
        </button>`;
      }
      const [t1, t2] = String(opt).split('-').map(Number);
      return `<button type="button" data-tone-ans="${esc(opt)}" class="rounded-2xl border p-3 text-center transition-all ${cls}">
        <div class="flex items-center justify-center gap-1">${toneSvg(t1)}${toneSvg(t2)}</div>
        <div class="text-sm font-extrabold mt-1">Thanh ${esc(opt)}</div>
        <div class="text-[10px] text-slate-500 dark:text-slate-400">${esc(TONE_META[t1]?.label || '')} + ${esc(TONE_META[t2]?.label || '')}</div>
      </button>`;
    }).join('');

    const statsBars = [1, 2, 3, 4].map((t) => {
      const r = state.stats[t];
      const tot = r.ok + r.wrong;
      const pct = tot ? Math.round((r.ok / tot) * 100) : 0;
      return `<div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 text-center border border-slate-200/70 dark:border-slate-700/70">
        <div class="text-[11px] font-bold" style="color:${TONE_META[t].color}">${TONE_META[t].label}</div>
        <div class="text-sm font-extrabold mt-0.5">${tot ? pct + '%' : '—'}</div>
        <div class="text-[10px] text-slate-400">${r.ok}/${tot} lượt</div>
      </div>`;
    }).join('');

    mount.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold">Bài luyện tai nghe Thanh điệu (Tone Quiz)</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bấm nghe rồi chọn đúng đường cao độ. Tránh nhầm giữa Thanh 2 (đi lên) và Thanh 3 (xuống thấp rồi nhích lên).</p>
          </div>
          <div class="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-auto shrink-0">
            <button type="button" id="zh-tq-mode-single" class="px-3 py-1.5 rounded-lg text-xs font-bold ${state.mode === 'single' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500'}">1 âm tiết</button>
            <button type="button" id="zh-tq-mode-pair" class="px-3 py-1.5 rounded-lg text-xs font-bold ${state.mode === 'pair' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500'}">2 âm tiết</button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">Đúng: ${state.totalRight}/${state.totalAsk}</span>
            <span class="px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 font-bold">Chuỗi: ${state.streak}</span>
          </div>
          ${weakTip ? `<span class="text-[11px] font-semibold text-rose-600 dark:text-rose-400">${esc(weakTip)}</span>` : ''}
        </div>

        <div class="rounded-2xl bg-gradient-to-br from-rose-50/70 to-orange-50/50 dark:from-slate-800/80 dark:to-rose-950/30 border border-rose-200/70 dark:border-rose-900/50 p-5 text-center space-y-3">
          ${state.answered
            ? `<div>
                <div class="font-hanzi text-4xl font-bold text-slate-900 dark:text-white">${esc(cur.z)}</div>
                <div class="text-base font-bold text-rose-600 dark:text-rose-400 mt-1">${esc(cur.p)}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400">${esc(cur.m)}</div>
              </div>`
            : `<div class="text-sm font-bold text-slate-600 dark:text-slate-300">Đang ẩn chữ — Hãy bấm nghe và đoán thanh điệu!</div>`}
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button type="button" id="zh-tq-play-slow" class="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-rose-400">Nghe chậm (0.7x)</button>
            <button type="button" id="zh-tq-play-norm" class="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-sm">▶ Nghe câu hỏi</button>
            ${state.answered ? `<button type="button" id="zh-tq-next" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs sm:text-sm font-bold">Câu tiếp →</button>` : ''}
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">${optsHtml}</div>

        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 dark:text-slate-400">Độ chính xác tích lũy từng thanh (lưu tự động)</span>
            <button type="button" id="zh-tq-reset-stats" class="text-[11px] font-semibold text-slate-400 hover:text-rose-600">Xóa thống kê</button>
          </div>
          <div class="grid grid-cols-4 gap-2">${statsBars}</div>
        </div>
      </div>`;

    document.getElementById('zh-tq-mode-single').onclick = () => { state.mode = 'single'; nextToneQuestion(true); };
    document.getElementById('zh-tq-mode-pair').onclick = () => { state.mode = 'pair'; nextToneQuestion(true); };
    document.getElementById('zh-tq-play-slow').onclick = () => speak(cur.z, 0.7);
    document.getElementById('zh-tq-play-norm').onclick = () => speak(cur.z, 0.95);
    const nextBtn = document.getElementById('zh-tq-next');
    if (nextBtn) nextBtn.onclick = () => nextToneQuestion(true);
    document.getElementById('zh-tq-reset-stats').onclick = () => {
      state.stats = { 1: { ok: 0, wrong: 0 }, 2: { ok: 0, wrong: 0 }, 3: { ok: 0, wrong: 0 }, 4: { ok: 0, wrong: 0 } };
      state.totalAsk = 0; state.totalRight = 0; state.streak = 0;
      saveToneStats();
      renderTonePanel();
    };
    mount.querySelectorAll('[data-tone-ans]').forEach((btn) => {
      btn.onclick = () => submitToneAnswer(btn.dataset.toneAns);
    });
  }

  // ==================== HANZI WRITER MODAL (THỨ TỰ NÉT CHUẨN) ====================
  function ensureHanziWriter() {
    if (global.HanziWriter) return Promise.resolve(global.HanziWriter);
    if (state.hwLoading) return state.hwLoading;
    state.hwLoading = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = HW_CDN;
      sc.async = true;
      sc.onload = () => global.HanziWriter ? resolve(global.HanziWriter) : reject(new Error('HanziWriter missing'));
      sc.onerror = () => { state.hwLoading = null; reject(new Error('CDN blocked')); };
      document.head.appendChild(sc);
    });
    return state.hwLoading;
  }

  function injectHanziWriterModalStyles() {
    if (document.getElementById('zh-hw-modal-styles')) return;
    const style = document.createElement('style');
    style.id = 'zh-hw-modal-styles';
    style.textContent = `
      /* Giữ modal trong viewport, kể cả trình duyệt điện thoại có thanh địa chỉ động. */
      #zh-hw-modal:not(.hidden) { display: flex; }
      #zh-hw-modal.hidden { display: none !important; }
      #zh-hw-modal {
        position: fixed;
        inset: 0;
        z-index: 70;
        box-sizing: border-box;
        padding: 12px;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      #zh-hw-modal .zh-hw-dialog {
        display: flex;
        flex-direction: column;
        width: min(100%, 28rem);
        max-height: min(92vh, 760px);
        max-height: min(92dvh, 760px);
        min-height: 0;
        overflow: hidden;
        margin: auto;
        box-sizing: border-box;
      }
      #zh-hw-modal .zh-hw-header { flex: 0 0 auto; }
      #zh-hw-modal .zh-hw-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        box-sizing: border-box;
      }
      #zh-hw-modal #zh-hw-picker { flex: 0 0 auto; min-height: 0; }
      #zh-hw-modal .zh-hw-board-wrap {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: center;
        width: 100%;
      }
      #zh-hw-modal .zh-tianzige {
        position: relative;
        display: block;
        flex: 0 0 auto;
        width: min(240px, calc(100vw - 84px));
        height: auto;
        aspect-ratio: 1 / 1;
        box-sizing: border-box;
        overflow: hidden;
        isolation: isolate;
        border: 2px solid #e2e8f0;
        border-radius: 16px;
        background: #fff;
      }
      html.dark #zh-hw-modal .zh-tianzige {
        border-color: #334155;
        background: #0f172a;
      }
      #zh-hw-modal .zh-tianzige-grid {
        position: absolute;
        inset: 0;
        display: block;
        z-index: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        stroke: #fecdd3;
      }
      html.dark #zh-hw-modal .zh-tianzige-grid { stroke: rgba(244,63,94,.24); }
      #zh-hw-modal .zh-hw-canvas-layer {
        position: absolute;
        inset: 0;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }
      #zh-hw-modal .zh-hw-canvas-layer svg {
        display: block !important;
        width: 100% !important;
        height: 100% !important;
        max-width: none !important;
      }
      #zh-hw-modal #zh-hw-status {
        flex: 0 0 auto;
        min-height: 18px;
        margin: 0;
        line-height: 1.4;
      }
      #zh-hw-modal .zh-hw-actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        flex: 0 0 auto;
      }
      #zh-hw-modal .zh-hw-actions button {
        min-width: 0;
        min-height: 44px;
        white-space: normal;
      }
      #zh-hw-modal #zh-hw-speak { grid-column: 1 / -1; }
      @media (min-width: 420px) {
        #zh-hw-modal .zh-tianzige { width: 240px; }
        #zh-hw-modal .zh-hw-actions { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        #zh-hw-modal #zh-hw-speak { grid-column: auto; }
      }
      @media (max-width: 480px) {
        #zh-hw-modal { padding: max(8px, env(safe-area-inset-top)) 10px max(8px, env(safe-area-inset-bottom)); }
        #zh-hw-modal .zh-hw-dialog {
          width: 100%;
          max-height: calc(100vh - 16px);
          max-height: calc(100dvh - 16px);
          border-radius: 24px;
        }
        #zh-hw-modal .zh-hw-header { padding: 14px 16px; }
        #zh-hw-modal .zh-hw-body { padding: 14px 16px 18px; gap: 12px; }
        #zh-hw-modal .zh-tianzige { width: min(220px, calc(100vw - 76px)); }
      }
    `;
    document.head.appendChild(style);
  }

  function buildHwModal() {
    if (document.getElementById('zh-hw-modal')) return;
    injectHanziWriterModalStyles();
    const modal = document.createElement('div');
    modal.id = 'zh-hw-modal';
    modal.className = 'hidden fixed inset-0 z-[70] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4';
    modal.innerHTML = `
      <div class="zh-hw-dialog bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div class="zh-hw-header px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Thứ tự nét chuẩn</div>
            <h3 id="zh-hw-title" class="text-lg font-extrabold">Tập viết chữ Hán</h3>
          </div>
          <button type="button" id="zh-hw-close" class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">✕</button>
        </div>
        <div class="zh-hw-body p-5">
          <div id="zh-hw-picker" class="flex flex-wrap gap-1.5"></div>
          <div class="zh-hw-board-wrap">
            <div class="zh-tianzige">
              <svg class="zh-tianzige-grid" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="50" y1="0" x2="50" y2="100" stroke-width="0.6" stroke-dasharray="3 3"/>
                <line x1="0" y1="50" x2="100" y2="50" stroke-width="0.6" stroke-dasharray="3 3"/>
                <line x1="0" y1="0" x2="100" y2="100" stroke-width="0.35" stroke-dasharray="2 3" opacity="0.5"/>
                <line x1="100" y1="0" x2="0" y2="100" stroke-width="0.35" stroke-dasharray="2 3" opacity="0.5"/>
              </svg>
              <div id="zh-hw-target" class="zh-hw-canvas-layer"></div>
            </div>
          </div>
          <p id="zh-hw-status" class="text-xs text-center text-slate-500 dark:text-slate-400">Đang tải dữ liệu nét viết...</p>
          <div class="zh-hw-actions">
            <button type="button" id="zh-hw-animate" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">▶ Xem nét viết</button>
            <button type="button" id="zh-hw-quiz" class="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold">✎ Tập tô kiểm tra</button>
            <button type="button" id="zh-hw-speak" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">Nghe</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    document.getElementById('zh-hw-close').onclick = () => modal.classList.add('hidden');
    document.getElementById('zh-hw-animate').onclick = () => { if (state.hwWriter) state.hwWriter.animateCharacter(); };
    document.getElementById('zh-hw-quiz').onclick = () => {
      const st = document.getElementById('zh-hw-status');
      if (st) st.textContent = 'Tô theo đúng thứ tự từng nét trên ô vuông...';
      if (state.hwWriter) {
        state.hwWriter.quiz({
          onComplete: () => { if (st) st.textContent = '🎉 Tuyệt vời! Bạn đã tô chuẩn thứ tự nét!'; }
        });
      }
    };
    document.getElementById('zh-hw-speak').onclick = () => {
      const ch = state.hwChars[state.hwIdx];
      if (ch) speak(ch, 0.85);
    };
  }

  function renderHwChar(ch) {
    const target = document.getElementById('zh-hw-target');
    const st = document.getElementById('zh-hw-status');
    const title = document.getElementById('zh-hw-title');
    if (!target) return;
    target.innerHTML = '';
    if (title) title.textContent = `Tập viết chữ "${ch}"`;
    if (st) st.textContent = 'Đang nạp nét viết chuẩn từ Hanzi Writer...';
    ensureHanziWriter().then((HW) => {
      const isDark = document.documentElement.classList.contains('dark');
      const board = target.closest('.zh-tianzige');
      const boardSize = Math.max(160, Math.floor((board && board.clientWidth) || 220));
      state.hwWriter = HW.create(target, ch, {
        width: boardSize,
        height: boardSize,
        padding: Math.max(8, Math.round(boardSize * 0.045)),
        strokeColor: isDark ? '#f8fafc' : '#0f172a',
        outlineColor: isDark ? '#334155' : '#e2e8f0',
        drawingColor: '#e11d48',
        radicalColor: '#e11d48',
        showOutline: true,
        showCharacter: true
      });
      if (st) st.textContent = 'Bấm "Xem nét viết" hoặc "Tập tô kiểm tra".';
    }).catch(() => {
      target.innerHTML = `<div class="font-hanzi text-8xl font-bold text-slate-300 dark:text-slate-600">${esc(ch)}</div>`;
      if (st) st.textContent = 'Không kết nối được CDN Hanzi Writer (offline). Bạn vẫn có thể tô trực tiếp trên ô Điền tự cách trong tab Nghe & Pinyin → Nét viết & Bộ thủ.';
    });
  }

  function openHwModal(text) {
    buildHwModal();
    const chars = Array.from(new Set(String(text || '').match(/[\u4e00-\u9fff]/g) || []));
    if (!chars.length) return;
    state.hwChars = chars;
    state.hwIdx = 0;
    const modal = document.getElementById('zh-hw-modal');
    const picker = document.getElementById('zh-hw-picker');
    if (picker) {
      picker.innerHTML = chars.length > 1 ? chars.map((c, i) => `
        <button type="button" data-hw-idx="${i}" class="px-2.5 py-1 rounded-lg border font-hanzi text-base font-bold ${i === 0 ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'border-slate-200 dark:border-slate-700'}">${esc(c)}</button>
      `).join('') : '';
      picker.querySelectorAll('[data-hw-idx]').forEach((b) => {
        b.onclick = () => {
          state.hwIdx = Number(b.dataset.hwIdx) || 0;
          picker.querySelectorAll('[data-hw-idx]').forEach((x, idx) => {
            x.className = `px-2.5 py-1 rounded-lg border font-hanzi text-base font-bold ${idx === state.hwIdx ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'border-slate-200 dark:border-slate-700'}`;
          });
          renderHwChar(state.hwChars[state.hwIdx]);
        };
      });
    }
    if (modal) modal.classList.remove('hidden');
    renderHwChar(chars[0]);
  }

  function mountQuickWriteButtons() {
    // 1. Nút tập viết nhanh ở Flashcards
    const fcBar = document.getElementById('zh-fc-rating-bar');
    if (fcBar && !document.getElementById('zh-fc-hw-btn')) {
      const wrap = document.createElement('div');
      wrap.className = 'flex justify-center pt-1';
      wrap.innerHTML = `<button type="button" id="zh-fc-hw-btn" class="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/70 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors">✎ Xem thứ tự nét chữ thẻ này</button>`;
      fcBar.parentNode.insertBefore(wrap, fcBar.nextSibling);
      document.getElementById('zh-fc-hw-btn').onclick = () => {
        const w = document.getElementById('zh-front-word')?.textContent || '';
        openHwModal(w);
      };
    }

    // 2. Nút tập viết câu ở Speaking
    const shMic = document.getElementById('zh-sh-mic-btn');
    if (shMic && !document.getElementById('zh-sh-hw-btn')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'zh-sh-hw-btn';
      b.className = 'px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold';
      b.textContent = '✎ Nét viết';
      b.onclick = () => openHwModal(document.getElementById('zh-sh-hanzi')?.textContent || '');
      shMic.parentNode.appendChild(b);
    }
  }

  function init() {
    mountQuickWriteButtons();
    mountToneQuiz();
  }

  global.ZhEnhancer = { openHwModal, mountToneQuiz, nextToneQuestion };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
