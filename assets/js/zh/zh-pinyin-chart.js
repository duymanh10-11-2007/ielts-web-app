/*
 * HSK Path — Interactive Mandarin Pinyin chart
 * Inventory: 407 standard/common syllable spellings, grouped by initial.
 * The chart lists toneless syllables; tone variants are offered as pronunciation practice.
 */
(function (global) {
  'use strict';

  if (global.__ZH_PINYIN_CHART_INIT__) return;
  global.__ZH_PINYIN_CHART_INIT__ = true;

  const ROWS = [
    { initial: '∅', label: 'Không có thanh mẫu', syllables: 'a o e ai ei ao ou an en ang eng er yi ya yo ye yao you yan yin yang ying yong wu wa wo wai wei wan wen wang weng yu yue yuan yun' },
    { initial: 'b', label: 'b', syllables: 'ba bo bai bei bao ban ben bang beng bi bie biao bian bin bing bu' },
    { initial: 'p', label: 'p', syllables: 'pa po pai pei pao pou pan pen pang peng pi pie piao pian pin ping pu' },
    { initial: 'm', label: 'm', syllables: 'ma mo me mai mei mao mou man men mang meng mi mie miao miu mian min ming mu' },
    { initial: 'f', label: 'f', syllables: 'fa fo fei fou fan fen fang feng fu' },
    { initial: 'd', label: 'd', syllables: 'da de dai dei dao dou dan den dang deng dong di die diao diu dian ding du duo dui duan dun' },
    { initial: 't', label: 't', syllables: 'ta te tai tao tou tan tang teng tong ti tie tiao tian ting tu tuo tui tuan tun' },
    { initial: 'n', label: 'n', syllables: 'na ne nai nei nao nou nan nen nang neng nong ni nie niao niu nian nin niang ning nu nuo nuan nun nü nüe' },
    { initial: 'l', label: 'l', syllables: 'la lo le lai lei lao lou lan lang leng long li lia lie liao liu lian lin liang ling lu luo luan lun lü lüe' },
    { initial: 'z', label: 'z', syllables: 'zi za ze zai zei zao zou zan zen zang zeng zong zu zuo zui zuan zun' },
    { initial: 'c', label: 'c', syllables: 'ci ca ce cai cao cou can cen cang ceng cong cu cuo cui cuan cun' },
    { initial: 's', label: 's', syllables: 'si sa se sai sao sou san sen sang seng song su suo sui suan sun' },
    { initial: 'zh', label: 'zh', syllables: 'zhi zha zhe zhai zhao zhou zhan zhen zhang zheng zhong zhu zhua zhuo zhuai zhui zhuan zhun zhuang' },
    { initial: 'ch', label: 'ch', syllables: 'chi cha che chai chao chou chan chen chang cheng chong chu chua chuo chuai chui chuan chun chuang' },
    { initial: 'sh', label: 'sh', syllables: 'shi sha she shai shei shao shou shan shen shang sheng shu shua shuo shuai shui shuan shun shuang' },
    { initial: 'r', label: 'r', syllables: 'ri re rao rou ran ren rang reng rong ru ruo rui ruan run' },
    { initial: 'j', label: 'j', syllables: 'ji jia jie jiao jiu jian jin jiang jing jiong ju jue juan jun' },
    { initial: 'q', label: 'q', syllables: 'qi qia qie qiao qiu qian qin qiang qing qiong qu que quan qun' },
    { initial: 'x', label: 'x', syllables: 'xi xia xie xiao xiu xian xin xiang xing xiong xu xue xuan xun' },
    { initial: 'g', label: 'g', syllables: 'ga ge gai gei gao gou gan gen gang geng gong gu gua guo guai gui guan gun guang' },
    { initial: 'k', label: 'k', syllables: 'ka ke kai kao kou kan ken kang keng kong ku kua kuo kuai kui kuan kun kuang' },
    { initial: 'h', label: 'h', syllables: 'ha he hai hei hao hou han hen hang heng hong hu hua huo huai hui huan hun huang' }
  ];

  const FINAL_GROUPS = [
    { label: 'Nhóm a', finals: ['a', 'ai', 'ao', 'an', 'ang'] },
    { label: 'Nhóm o', finals: ['o', 'ong', 'ou'] },
    { label: 'Nhóm e', finals: ['e', 'ei', 'en', 'eng', 'er'] },
    { label: 'Nhóm i', finals: ['i', 'ia', 'iao', 'ie', 'iu', 'ian', 'iang', 'in', 'ing', 'iong', 'i*'] },
    { label: 'Nhóm u', finals: ['u', 'ua', 'uo', 'ui', 'uai', 'uan', 'un', 'uang', 'ueng'] },
    { label: 'Nhóm ü', finals: ['ü', 'üe', 'üan', 'ün'] }
  ];
  const FINALS = FINAL_GROUPS.flatMap((group) => group.finals);
  const TOTAL = ROWS.reduce((sum, row) => sum + row.syllables.split(/\s+/).filter(Boolean).length, 0);

  const TONE_MARKS = {
    a: ['ā', 'á', 'ǎ', 'à'], e: ['ē', 'é', 'ě', 'è'], i: ['ī', 'í', 'ǐ', 'ì'],
    o: ['ō', 'ó', 'ǒ', 'ò'], u: ['ū', 'ú', 'ǔ', 'ù'], 'ü': ['ǖ', 'ǘ', 'ǚ', 'ǜ']
  };
  const TONE_NAMES = ['Thanh 1', 'Thanh 2', 'Thanh 3', 'Thanh 4'];

  const root = document.getElementById('zh-pinyin-chart');
  if (!root) return;

  let selectedSyllable = 'ma';
  let searchTerm = '';
  let initialFilter = 'all';
  let finalFilter = 'all';

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function plainPinyin(value) {
    return String(value || '').replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e')
      .replace(/[īíǐì]/g, 'i').replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u')
      .replace(/[ǖǘǚǜ]/g, 'ü').toLowerCase().trim();
  }

  function getFinal(syllable, initial) {
    if (initial === '∅') {
      const zeroMap = {
        yi: 'i', ya: 'ia', yo: 'o', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in',
        yang: 'iang', ying: 'ing', yong: 'iong', wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai',
        wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng', yu: 'ü', yue: 'üe',
        yuan: 'üan', yun: 'ün'
      };
      return zeroMap[syllable] || syllable;
    }
    let rest = syllable.slice(initial.length);
    if (['z', 'c', 's', 'zh', 'ch', 'sh', 'r'].includes(initial) && rest === 'i') return 'i*';
    if (['j', 'q', 'x'].includes(initial)) {
      if (rest === 'u') return 'ü';
      if (rest === 'ue') return 'üe';
      if (rest === 'uan') return 'üan';
      if (rest === 'un') return 'ün';
    }
    return rest;
  }

  function tonePinyin(syllable, tone) {
    if (tone < 1 || tone > 4) return syllable;
    const chars = Array.from(syllable);
    let target = -1;
    const find = (vowel) => chars.findIndex((ch) => ch === vowel);
    target = find('a');
    if (target < 0) target = find('e');
    if (target < 0 && syllable.includes('ou')) target = find('o');
    if (target < 0) {
      for (let i = chars.length - 1; i >= 0; i--) {
        if (TONE_MARKS[chars[i]]) { target = i; break; }
      }
    }
    if (target >= 0) chars[target] = TONE_MARKS[chars[target]][tone - 1];
    return chars.join('');
  }

  function getRows() {
    return ROWS.map((row) => ({
      ...row,
      items: row.syllables.split(/\s+/).filter(Boolean).map((syllable) => ({
        syllable,
        final: getFinal(syllable, row.initial)
      }))
    }));
  }

  const NORMALIZED_ROWS = getRows();
  const SYLLABLE_LOOKUP = new Map();
  NORMALIZED_ROWS.forEach((row) => row.items.forEach((item) => {
    SYLLABLE_LOOKUP.set(item.syllable, { ...item, initial: row.initial, initialLabel: row.label });
  }));

  function renderMatrix() {
    const query = plainPinyin(searchTerm);
    const visibleFinals = finalFilter === 'all' ? FINALS : FINALS.filter((final) => final === finalFilter);
    const rows = NORMALIZED_ROWS.filter((row) => initialFilter === 'all' || row.initial === initialFilter);
    const colGroupHtml = FINAL_GROUPS.map((group) => {
      const span = group.finals.filter((final) => visibleFinals.includes(final)).length;
      return span ? `<th colspan="${span}" class="zh-py-group-head">${escapeHtml(group.label)}</th>` : '';
    }).join('');
    const finalHeadHtml = visibleFinals.map((final) => `<th scope="col" class="zh-py-final-head">${escapeHtml(final)}</th>`).join('');

    let matchCount = 0;
    const bodyHtml = rows.map((row) => {
      const cells = visibleFinals.map((final) => {
        const items = row.items.filter((entry) => entry.final === final);
        const matches = items.filter((item) => !query || item.syllable.includes(query));
        matchCount += matches.length;
        if (!items.length) return '<td class="zh-py-empty" aria-hidden="true"></td>';
        if (!matches.length) return '<td class="zh-py-filtered" aria-hidden="true"></td>';
        const buttons = matches.map((item) => {
          const isSelected = selectedSyllable === item.syllable;
          return `<button type="button" class="zh-py-cell${isSelected ? ' is-selected' : ''}" data-py-syllable="${escapeHtml(item.syllable)}" aria-pressed="${isSelected}" title="Chọn âm ${escapeHtml(item.syllable)}">${escapeHtml(item.syllable)}</button>`;
        }).join('');
        return `<td class="zh-py-cell-wrap"><div class="flex flex-col gap-0.5">${buttons}</div></td>`;
      }).join('');
      return `<tr><th scope="row" class="zh-py-initial-head">${row.initial === '∅' ? '∅' : escapeHtml(row.initial)}</th>${cells}</tr>`;
    }).join('');

    root.querySelector('#zh-py-chart-count').textContent = `${matchCount} / ${TOTAL} âm tiết`;
    root.querySelector('#zh-py-chart-table').innerHTML = `
      <table class="zh-py-matrix" aria-label="Bảng tổ hợp âm tiết Pinyin tiếng Trung">
        <thead>
          <tr><th class="zh-py-corner" rowspan="2">Thanh mẫu<br><span>↓</span></th>${colGroupHtml}</tr>
          <tr>${finalHeadHtml}</tr>
        </thead>
        <tbody>${bodyHtml}</tbody>
      </table>`;

    const noResults = root.querySelector('#zh-py-chart-empty');
    noResults.classList.toggle('hidden', matchCount > 0);
    renderDetail();
  }

  function renderDetail() {
    const info = SYLLABLE_LOOKUP.get(selectedSyllable);
    const panel = root.querySelector('#zh-py-chart-detail');
    if (!info) {
      panel.innerHTML = '<p class="text-sm text-slate-500">Chọn một âm tiết trong bảng để xem chi tiết.</p>';
      return;
    }
    const tones = [1, 2, 3, 4].map((tone) => {
      const marked = tonePinyin(info.syllable, tone);
      return `<button type="button" data-py-tone="${tone}" class="zh-py-tone-button" title="Nghe ${escapeHtml(marked)}">
        <span class="block text-lg font-extrabold">${escapeHtml(marked)}</span>
        <span class="block text-[10px] text-slate-500">${TONE_NAMES[tone - 1]}</span>
        <span class="block text-[10px] text-slate-400">▶ Nghe</span>
      </button>`;
    }).join('');

    const initialDescription = info.initial === '∅'
      ? 'Âm tiết không có phụ âm đầu; một số âm được viết với y hoặc w theo quy tắc chính tả.'
      : `Thanh mẫu: ${info.initial}. Vận mẫu: ${info.final === 'i*' ? 'i đặc biệt sau z, c, s, zh, ch, sh, r' : info.final}.`;
    const spellingNote = ['j', 'q', 'x'].includes(info.initial) && ['ü', 'üe', 'üan', 'ün'].includes(info.final)
      ? 'Lưu ý: sau j, q, x, dấu hai chấm của ü được lược bỏ trong cách viết (ju, jue, juan, jun), nhưng âm vẫn thuộc nhóm ü.'
      : '';

    panel.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-rose-500">Âm tiết đang chọn</p>
          <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl sm:text-4xl font-black tracking-tight">${escapeHtml(info.syllable)}</span><span class="text-xs text-slate-500">${escapeHtml(info.initial === '∅' ? 'Không thanh mẫu' : `Thanh mẫu ${info.initial}`)}</span></div>
        </div>
        <button type="button" data-py-speak-base="${escapeHtml(info.syllable)}" class="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">▶ Nghe âm mẫu</button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">${tones}</div>
      <div class="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-1">
        <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(initialDescription)}</p>
        ${spellingNote ? `<p class="text-xs text-amber-700 dark:text-amber-300">${escapeHtml(spellingNote)}</p>` : ''}
      </div>
      <p class="mt-2 text-[10px] leading-relaxed text-slate-400">Các dạng có dấu thanh là mẫu luyện đọc. Không phải mọi âm tiết đều có đủ cả bốn thanh hoặc đều tạo thành một từ độc lập.</p>`;
  }

  function applyFilters() {
    searchTerm = root.querySelector('#zh-py-chart-search').value;
    initialFilter = root.querySelector('#zh-py-chart-initial-filter').value;
    finalFilter = root.querySelector('#zh-py-chart-final-filter').value;
    renderMatrix();
  }

  function playText(text) {
    let rate = 1;
    try {
      const saved = JSON.parse(localStorage.getItem('zh_progress_v1') || '{}');
      rate = Number(saved.speechRate) || 1;
    } catch (_) { /* Dùng tốc độ mặc định nếu dữ liệu lưu bị lỗi. */ }

    if (global.ZhSpeech && typeof global.ZhSpeech.speak === 'function') {
      global.ZhSpeech.speak(text, rate);
    } else if ('speechSynthesis' in global) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      global.speechSynthesis.cancel();
      global.speechSynthesis.speak(utterance);
    }
  }

  function init() {
    root.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-extrabold">Bảng ghép âm Pinyin</h2>
              <span class="px-2 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">${TOTAL} âm tiết</span>
              <span class="px-2 py-1 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">21 thanh mẫu · 35 vận mẫu</span>
            </div>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Mỗi ô là một cách ghép âm hợp lệ trong tiếng Phổ thông. Ô trống biểu thị tổ hợp không dùng trong bảng này.</p>
          </div>
          <div class="text-xs font-semibold text-emerald-600 dark:text-emerald-400" id="zh-py-chart-count" aria-live="polite">${TOTAL} / ${TOTAL} âm tiết</div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label class="sm:col-span-1">
            <span class="sr-only">Tìm âm tiết</span>
            <input id="zh-py-chart-search" type="search" placeholder="Tìm ba, zhōng, xue..." class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-rose-400">
          </label>
          <label>
            <span class="sr-only">Lọc thanh mẫu</span>
            <select id="zh-py-chart-initial-filter" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm">
              <option value="all">Tất cả thanh mẫu</option>
              ${ROWS.map((row) => `<option value="${escapeHtml(row.initial)}">${row.initial === '∅' ? 'Không có thanh mẫu' : `Thanh mẫu ${escapeHtml(row.initial)}`}</option>`).join('')}
            </select>
          </label>
          <label>
            <span class="sr-only">Lọc vận mẫu</span>
            <select id="zh-py-chart-final-filter" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm">
              <option value="all">Tất cả vận mẫu</option>
              ${FINALS.map((final) => `<option value="${escapeHtml(final)}">Vận mẫu ${escapeHtml(final === 'i*' ? 'i đặc biệt' : final)}</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div id="zh-py-chart-table" class="zh-py-table-scroll" tabindex="0" aria-label="Bảng có thể cuộn ngang để xem các vận mẫu"></div>
          <div id="zh-py-chart-empty" class="hidden px-4 py-8 text-center text-sm text-slate-500">Không tìm thấy âm tiết phù hợp. Hãy thử từ khóa hoặc bộ lọc khác.</div>
        </div>

        <div id="zh-py-chart-detail" class="rounded-2xl border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/50 dark:bg-rose-950/20 p-4" aria-live="polite"></div>
        <p class="text-[10px] leading-relaxed text-slate-400">Gợi ý: dùng thanh tìm kiếm để tra nhanh; chọn một ô để mở chi tiết và nghe các mẫu thanh điệu. Danh sách âm tiết tham khảo từ <a href="https://www.macalaoshi.com/en/guides/pinyin-chart" target="_blank" rel="noopener noreferrer" class="underline hover:text-rose-500">bảng Pinyin phổ thông</a>; các mục hiếm được giữ lại để tra cứu.</p>
      </div>`;

    root.addEventListener('input', (event) => {
      if (event.target && event.target.id === 'zh-py-chart-search') applyFilters();
    });
    root.addEventListener('change', (event) => {
      if (event.target && (event.target.id === 'zh-py-chart-initial-filter' || event.target.id === 'zh-py-chart-final-filter')) applyFilters();
    });
    root.addEventListener('click', (event) => {
      const cell = event.target.closest('[data-py-syllable]');
      if (cell) {
        selectedSyllable = cell.dataset.pySyllable;
        renderMatrix();
        return;
      }
      const toneButton = event.target.closest('[data-py-tone]');
      if (toneButton) {
        playText(tonePinyin(selectedSyllable, Number(toneButton.dataset.pyTone)));
        return;
      }
      const baseButton = event.target.closest('[data-py-speak-base]');
      if (baseButton) playText(baseButton.dataset.pySpeakBase);
    });

    renderMatrix();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
