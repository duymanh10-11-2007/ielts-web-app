(function () {
    if (window.__ZH_ENHANCER_INIT__) return;
    window.__ZH_ENHANCER_INIT__ = true;

    var HW_CDN = 'https://cdn.jsdelivr.net/npm/hanzi-writer/dist/hanzi-writer.min.js';
    var TONE_STATS_KEY = 'zh_tone_quiz_stats_v1';
    var hwLoadPromise = null;
    var activeWriter = null;
    var hwState = { word: '', chars: [], index: 0, showOutline: true, mistakes: 0, done: false };
    var toneState = {
        mode: 'single', // 'single' | 'pair'
        hideSyllable: false,
        current: null,
        options: [],
        answered: false,
        sessionTotal: 0,
        sessionCorrect: 0,
        sessionStreak: 0
    };

    var TONE_META = {
        1: { label: 'Thanh 1', mark: 'ˉ', desc: 'Cao & ngang (5–5)', color: '#e11d48', path: 'M6 12 L54 12' },
        2: { label: 'Thanh 2', mark: 'ˊ', desc: 'Đi lên dứt khoát (3–5)', color: '#f59e0b', path: 'M8 32 L52 10' },
        3: { label: 'Thanh 3', mark: 'ˇ', desc: 'Xuống thấp rồi lên (2–1–4)', color: '#10b981', path: 'M6 24 Q24 42 54 14' },
        4: { label: 'Thanh 4', mark: 'ˋ', desc: 'Xuống nhanh, mạnh (5–1)', color: '#6366f1', path: 'M8 10 L52 36' }
    };

    // Bộ đơn âm 12 nhóm x 4 thanh (không đa âm gây nhầm TTS)
    var TONE_SINGLE_SETS = [
        { base: 'ma', items: { 1: ['妈', 'mā', 'mẹ'], 2: ['麻', 'má', 'cây gai / tê'], 3: ['马', 'mǎ', 'con ngựa'], 4: ['骂', 'mà', 'mắng'] } },
        { base: 'ba', items: { 1: ['八', 'bā', 'số tám'], 2: ['拔', 'bá', 'nhổ, rút'], 3: ['把', 'bǎ', 'cầm, nắm'], 4: ['爸', 'bà', 'bố'] } },
        { base: 'shi', items: { 1: ['师', 'shī', 'thầy giáo'], 2: ['十', 'shí', 'số mười'], 3: ['史', 'shǐ', 'lịch sử'], 4: ['是', 'shì', 'là'] } },
        { base: 'tang', items: { 1: ['汤', 'tāng', 'canh, súp'], 2: ['糖', 'táng', 'đường, kẹo'], 3: ['躺', 'tǎng', 'nằm'], 4: ['烫', 'tàng', 'nóng bỏng'] } },
        { base: 'fang', items: { 1: ['方', 'fāng', 'vuông, hướng'], 2: ['房', 'fáng', 'nhà, phòng'], 3: ['访', 'fǎng', 'thăm hỏi'], 4: ['放', 'fàng', 'đặt, để'] } },
        { base: 'wen', items: { 1: ['温', 'wēn', 'ấm áp'], 2: ['文', 'wén', 'văn tự'], 3: ['吻', 'wěn', 'hôn'], 4: ['问', 'wèn', 'hỏi'] } },
        { base: 'qi', items: { 1: ['七', 'qī', 'số bảy'], 2: ['骑', 'qí', 'cưỡi, đi xe'], 3: ['起', 'qǐ', 'dậy, nổi'], 4: ['气', 'qì', 'giận, không khí'] } },
        { base: 'zhu', items: { 1: ['猪', 'zhū', 'con lợn'], 2: ['竹', 'zhú', 'cây tre'], 3: ['煮', 'zhǔ', 'luộc, nấu'], 4: ['住', 'zhù', 'sống, ở'] } },
        { base: 'wu', items: { 1: ['屋', 'wū', 'căn phòng'], 2: ['无', 'wú', 'không có'], 3: ['五', 'wǔ', 'số năm'], 4: ['雾', 'wù', 'sương mù'] } },
        { base: 'yi', items: { 1: ['衣', 'yī', 'quần áo'], 2: ['姨', 'yí', 'dì, cô'], 3: ['椅', 'yǐ', 'cái ghế'], 4: ['意', 'yì', 'ý nghĩa'] } },
        { base: 'yan', items: { 1: ['烟', 'yān', 'khói, thuốc lá'], 2: ['盐', 'yán', 'muối'], 3: ['眼', 'yǎn', 'mắt'], 4: ['验', 'yàn', 'kiểm tra'] } },
        { base: 'wan', items: { 1: ['弯', 'wān', 'cong'], 2: ['完', 'wán', 'xong'], 3: ['碗', 'wǎn', 'cái bát'], 4: ['万', 'wàn', 'mười nghìn'] } }
    ];

    // Bộ 2 âm HSK 1–2 chuẩn, loại bỏ cặp 3-3 để tránh biến điệu làm nhiễu bài tập
    var TONE_PAIR_ITEMS = [
        { hanzi: '咖啡', plain: 'ka fei', pinyin: 'kāfēi', tones: [1, 1], vi: 'cà phê' },
        { hanzi: '中国', plain: 'zhong guo', pinyin: 'zhōngguó', tones: [1, 2], vi: 'Trung Quốc' },
        { hanzi: '英语', plain: 'ying yu', pinyin: 'yīngyǔ', tones: [1, 3], vi: 'tiếng Anh' },
        { hanzi: '工作', plain: 'gong zuo', pinyin: 'gōngzuò', tones: [1, 4], vi: 'công việc' },
        { hanzi: '医院', plain: 'yi yuan', pinyin: 'yīyuàn', tones: [1, 4], vi: 'bệnh viện' },
        { hanzi: '图书', plain: 'tu shu', pinyin: 'túshū', tones: [2, 1], vi: 'sách vở' },
        { hanzi: '学习', plain: 'xue xi', pinyin: 'xuéxí', tones: [2, 2], vi: 'học tập' },
        { hanzi: '银行', plain: 'yin hang', pinyin: 'yínháng', tones: [2, 2], vi: 'ngân hàng' },
        { hanzi: '牛奶', plain: 'niu nai', pinyin: 'niúnǎi', tones: [2, 3], vi: 'sữa bò' },
        { hanzi: '学校', plain: 'xue xiao', pinyin: 'xuéxiào', tones: [2, 4], vi: 'trường học' },
        { hanzi: '老师', plain: 'lao shi', pinyin: 'lǎoshī', tones: [3, 1], vi: 'giáo viên' },
        { hanzi: '北京', plain: 'bei jing', pinyin: 'běijīng', tones: [3, 1], vi: 'Bắc Kinh' },
        { hanzi: '火车', plain: 'huo che', pinyin: 'huǒchē', tones: [3, 1], vi: 'tàu hỏa' },
        { hanzi: '美国', plain: 'mei guo', pinyin: 'měiguó', tones: [3, 2], vi: 'nước Mỹ' },
        { hanzi: '米饭', plain: 'mi fan', pinyin: 'mǐfàn', tones: [3, 4], vi: 'cơm' },
        { hanzi: '面包', plain: 'mian bao', pinyin: 'miànbāo', tones: [4, 1], vi: 'bánh mì' },
        { hanzi: '面条', plain: 'mian tiao', pinyin: 'miàntiáo', tones: [4, 2], vi: 'mì sợi' },
        { hanzi: '电脑', plain: 'dian nao', pinyin: 'diànnǎo', tones: [4, 3], vi: 'máy tính' },
        { hanzi: '地铁', plain: 'di tie', pinyin: 'dìtiě', tones: [4, 3], vi: 'tàu điện ngầm' },
        { hanzi: '电话', plain: 'dian hua', pinyin: 'diànhuà', tones: [4, 4], vi: 'điện thoại' }
    ];

    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isHanzi(ch) {
        return /[\u4e00-\u9fff\u3400-\u4dbf]/.test(ch);
    }

    function extractHanzi(text, unique) {
        var list = Array.from(String(text || '')).filter(isHanzi);
        if (!unique) return list;
        var seen = {};
        return list.filter(function (c) {
            if (seen[c]) return false;
            seen[c] = true;
            return true;
        });
    }

    function isDark() {
        return document.documentElement.classList.contains('dark');
    }

    function getRate() {
        var b075 = document.getElementById('zh-speed-075');
        if (b075 && (b075.className.indexOf('bg-white') !== -1 || b075.className.indexOf('shadow-sm') !== -1)) {
            return 0.75;
        }
        return 1.0;
    }

    var toastTimer = null;
    function showToast(msg) {
        var el = document.getElementById('zh-toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            el.classList.add('hidden');
        }, 2600);
    }

    function speakZh(text, rateOverride) {
        if (!('speechSynthesis' in window)) {
            showToast('Trình duyệt không hỗ trợ đọc giọng nói TTS.');
            return;
        }
        var voices = window.speechSynthesis.getVoices() || [];
        var zhVoice =
            voices.find(function (v) { return /^zh[-_]CN$/i.test(v.lang); }) ||
            voices.find(function (v) { return /^zh/i.test(v.lang); });

        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(String(text || ''));
        utter.lang = zhVoice ? zhVoice.lang : 'zh-CN';
        if (zhVoice) utter.voice = zhVoice;
        utter.rate = typeof rateOverride === 'number' ? rateOverride : getRate();
        window.speechSynthesis.speak(utter);
    }

    function injectStyles() {
        if (document.getElementById('zh-enhancer-style')) return;
        var style = document.createElement('style');
        style.id = 'zh-enhancer-style';
        style.textContent = [
            '.zh-tianzige { position: relative; background: #ffffff; border: 2px solid #e2e8f0; border-radius: 1rem; overflow: hidden; }',
            'html.dark .zh-tianzige { background: #0f172a; border-color: #334155; }',
            '.zh-tianzige-grid { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; stroke: #fecdd3; }',
            'html.dark .zh-tianzige-grid { stroke: rgba(244,63,94,0.22); }',
            '.zh-hw-canvas-layer { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }',
            '.zh-tone-svg { display: block; width: 60px; height: 42px; margin: 0 auto; }'
        ].join('\n');
        document.head.appendChild(style);
    }

    /* ==================== 1. HANZI WRITER ==================== */
    function ensureHanziWriter() {
        if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
        if (hwLoadPromise) return hwLoadPromise;
        hwLoadPromise = new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = HW_CDN;
            s.async = true;
            s.onload = function () {
                if (window.HanziWriter) resolve(window.HanziWriter);
                else reject(new Error('Không tìm thấy HanziWriter sau khi tải.'));
            };
            s.onerror = function () {
                hwLoadPromise = null;
                reject(new Error('Không tải được Hanzi Writer từ CDN (kiểm tra mạng).'));
            };
            document.head.appendChild(s);
        });
        return hwLoadPromise;
    }

    function buildHwModal() {
        if (document.getElementById('zh-hw-modal')) return;
        var modal = document.createElement('div');
        modal.id = 'zh-hw-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.className = 'hidden fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';
        modal.innerHTML = [
            '<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-4">',
            '  <div class="flex items-center justify-between gap-2">',
            '    <div>',
            '      <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Tập viết thứ tự nét chữ Hán</h3>',
            '      <p class="text-[11px] text-slate-500 dark:text-slate-400">Xem hoạt ảnh nét hoặc tự vẽ bằng chuột / ngón tay</p>',
            '    </div>',
            '    <button type="button" data-hw-action="close" aria-label="Đóng" class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">✕</button>',
            '  </div>',
            '  <div class="flex gap-2">',
            '    <input id="zh-hw-input" type="text" placeholder="Gõ chữ Hán muốn tập (vd: 学习)" class="flex-1 min-w-0 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-hanzi focus:outline-none focus:ring-2 focus:ring-rose-500" />',
            '    <button type="button" data-hw-action="load-input" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0">Tải chữ</button>',
            '  </div>',
            '  <div id="zh-hw-char-tabs" class="flex flex-wrap gap-1.5 justify-center"></div>',
            '  <div class="flex justify-center">',
            '    <div class="zh-tianzige w-[240px] h-[240px] sm:w-[260px] sm:h-[260px]">',
            '      <svg class="zh-tianzige-grid" viewBox="0 0 100 100" preserveAspectRatio="none">',
            '        <line x1="50" y1="0" x2="50" y2="100" stroke-width="0.6" stroke-dasharray="3 3" />',
            '        <line x1="0" y1="50" x2="100" y2="50" stroke-width="0.6" stroke-dasharray="3 3" />',
            '        <line x1="0" y1="0" x2="100" y2="100" stroke-width="0.4" stroke-dasharray="2 4" opacity="0.55" />',
            '        <line x1="100" y1="0" x2="0" y2="100" stroke-width="0.4" stroke-dasharray="2 4" opacity="0.55" />',
            '      </svg>',
            '      <div id="zh-hw-canvas" class="zh-hw-canvas-layer"></div>',
            '    </div>',
            '  </div>',
            '  <div id="zh-hw-status" class="text-center text-xs font-semibold text-slate-500 dark:text-slate-400 min-h-[18px]"></div>',
            '  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">',
            '    <button type="button" data-hw-action="animate" class="px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">Xem nét</button>',
            '    <button type="button" data-hw-action="quiz" class="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Tự vẽ</button>',
            '    <button type="button" id="zh-hw-outline-btn" data-hw-action="toggle-outline" class="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold">Ẩn khung</button>',
            '    <button type="button" data-hw-action="speak" class="px-3 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-bold">Nghe từ</button>',
            '  </div>',
            '</div>'
        ].join('\n');

        document.body.appendChild(modal);

        modal.addEventListener('click', function (e) {
            if (e.target === modal) return closeHwModal();
            var btn = e.target.closest('[data-hw-action]');
            if (btn) {
                var act = btn.dataset.hwAction;
                if (act === 'close') closeHwModal();
                else if (act === 'load-input') {
                    var v = document.getElementById('zh-hw-input').value.trim();
                    var chars = extractHanzi(v, false);
                    if (!chars.length) return showToast('Vui lòng nhập ít nhất 1 chữ Hán.');
                    openHwModal(chars.join(''));
                } else if (act === 'animate') runHwAnimate();
                else if (act === 'quiz') runHwQuiz();
                else if (act === 'toggle-outline') toggleHwOutline();
                else if (act === 'speak') speakZh(hwState.word || hwState.chars[hwState.index] || '');
                return;
            }
            var tab = e.target.closest('[data-hw-idx]');
            if (tab) {
                hwState.index = parseInt(tab.dataset.hwIdx, 10) || 0;
                renderHwTabs();
                mountActiveCharacter();
            }
        });

        var inp = modal.querySelector('#zh-hw-input');
        inp.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                var chars = extractHanzi(inp.value, false);
                if (chars.length) openHwModal(chars.join(''));
            }
        });
    }

    function renderHwTabs() {
        var wrap = document.getElementById('zh-hw-char-tabs');
        if (!wrap) return;
        wrap.innerHTML = hwState.chars.map(function (ch, idx) {
            var active = idx === hwState.index;
            return '<button type="button" data-hw-idx="' + idx + '" class="w-10 h-10 rounded-xl font-hanzi text-xl font-bold border transition-all ' +
                (active
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-rose-400') +
                '">' + esc(ch) + '</button>';
        }).join('');
    }

    function setHwStatus(msg, tone) {
        var el = document.getElementById('zh-hw-status');
        if (!el) return;
        el.textContent = msg;
        el.className = 'text-center text-xs font-semibold min-h-[18px] ' + (
            tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400' :
                tone === 'err' ? 'text-rose-600 dark:text-rose-400' :
                    'text-slate-500 dark:text-slate-400'
        );
    }

    function mountActiveCharacter() {
        var canvas = document.getElementById('zh-hw-canvas');
        if (!canvas) return;
        var ch = hwState.chars[hwState.index];
        if (!ch) return;
        canvas.innerHTML = '<span class="text-xs text-slate-400">Đang tải dữ liệu nét…</span>';
        activeWriter = null;
        hwState.mistakes = 0;
        hwState.done = false;
        setHwStatus('Sẵn sàng luyện chữ "' + ch + '"');

        ensureHanziWriter().then(function (HanziWriter) {
            if (hwState.chars[hwState.index] !== ch) return;
            canvas.innerHTML = '';
            var size = Math.min(240, canvas.parentElement.clientWidth - 10) || 230;
            var dark = isDark();
            activeWriter = HanziWriter.create(canvas, ch, {
                width: size,
                height: size,
                padding: 12,
                showOutline: hwState.showOutline,
                showCharacter: true,
                strokeAnimationSpeed: 1,
                delayBetweenStrokes: 180,
                strokeColor: dark ? '#f8fafc' : '#0f172a',
                outlineColor: dark ? '#334155' : '#cbd5e1',
                radicalColor: dark ? '#fb7185' : '#e11d48',
                highlightColor: dark ? '#fb7185' : '#e11d48',
                drawingColor: dark ? '#fb7185' : '#e11d48',
                drawingWidth: 16,
                onLoadCharDataError: function () {
                    canvas.innerHTML = '<span class="px-4 text-center text-xs text-rose-500">Chưa có dữ liệu nét cho chữ "' + esc(ch) + '" hoặc không kết nối được CDN.</span>';
                    setHwStatus('Không tải được dữ liệu nét chữ.', 'err');
                }
            });
        }).catch(function (err) {
            canvas.innerHTML = '';
            setHwStatus(err.message || 'Lỗi tải Hanzi Writer.', 'err');
        });
    }

    function runHwAnimate() {
        if (!activeWriter) return setHwStatus('Đang chờ tải dữ liệu chữ…');
        setHwStatus('Đang trình diễn thứ tự nét…');
        activeWriter.animateCharacter({
            onComplete: function () {
                setHwStatus('Xong! Bấm "Tự vẽ" để kiểm tra tay.', 'ok');
            }
        });
    }

    function runHwQuiz() {
        if (!activeWriter) return setHwStatus('Đang chờ tải dữ liệu chữ…');
        hwState.mistakes = 0;
        hwState.done = false;
        setHwStatus('Hãy vẽ nét đầu tiên theo đúng thứ tự!');
        activeWriter.quiz({
            onMistake: function (data) {
                hwState.mistakes += 1;
                setHwStatus('Chưa đúng thứ tự nét · Sai ' + hwState.mistakes + ' lần (còn ' + data.strokesRemaining + ' nét)', 'err');
            },
            onCorrectStroke: function (data) {
                setHwStatus('Chuẩn rồi! Còn ' + data.strokesRemaining + ' nét nữa.', 'ok');
            },
            onComplete: function (summary) {
                hwState.done = true;
                setHwStatus('Hoàn thành "' + summary.character + '"! Tổng lỗi: ' + summary.totalMistakes, 'ok');
            }
        });
    }

    function toggleHwOutline() {
        hwState.showOutline = !hwState.showOutline;
        var btn = document.getElementById('zh-hw-outline-btn');
        if (btn) btn.textContent = hwState.showOutline ? 'Ẩn khung' : 'Hiện khung';
        if (!activeWriter) return;
        if (hwState.showOutline) activeWriter.showOutline();
        else activeWriter.hideOutline();
    }

    function openHwModal(wordText, startIndex) {
        buildHwModal();
        var chars = extractHanzi(wordText, false);
        if (!chars.length) {
            chars = ['好'];
            wordText = '好';
        }
        hwState.word = chars.join('');
        hwState.chars = chars;
        hwState.index = Math.min(Math.max(0, startIndex || 0), chars.length - 1);
        var inp = document.getElementById('zh-hw-input');
        if (inp) inp.value = hwState.word;
        var modal = document.getElementById('zh-hw-modal');
        modal.classList.remove('hidden');
        renderHwTabs();
        mountActiveCharacter();
    }

    function closeHwModal() {
        var modal = document.getElementById('zh-hw-modal');
        if (modal) modal.classList.add('hidden');
        activeWriter = null;
    }

    function mountHwButtons() {
        // 1. Nút trong màn luyện Flashcard
        var ratingBar = document.getElementById('zh-fc-rating-bar');
        if (ratingBar && !document.getElementById('zh-fc-hw-bar')) {
            var bar = document.createElement('div');
            bar.id = 'zh-fc-hw-bar';
            bar.className = 'flex justify-center pt-1';
            bar.innerHTML = '<button type="button" id="zh-fc-hw-btn" class="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-bold transition-colors">✎ Tập viết nét chữ thẻ này</button>';
            ratingBar.parentNode.insertBefore(bar, ratingBar.nextSibling);
            bar.querySelector('#zh-fc-hw-btn').addEventListener('click', function () {
                var inner = document.getElementById('zh-fc-inner');
                var wordEl = (inner && inner.classList.contains('is-flipped'))
                    ? document.getElementById('zh-back-word')
                    : document.getElementById('zh-front-word');
                var txt = wordEl ? wordEl.textContent.trim() : '';
                if (!extractHanzi(txt, false).length) return showToast('Thẻ hiện tại chưa có chữ Hán.');
                openHwModal(txt);
            });
        }

        // 2. Nút trong Shadowing
        var shMicBtn = document.getElementById('zh-sh-mic-btn');
        if (shMicBtn && shMicBtn.parentElement && !document.getElementById('zh-sh-hw-btn')) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'zh-sh-hw-btn';
            btn.className = 'px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs sm:text-sm font-semibold';
            btn.textContent = '✎ Tập viết câu';
            shMicBtn.parentElement.appendChild(btn);
            btn.addEventListener('click', function () {
                var el = document.getElementById('zh-sh-hanzi');
                var txt = el ? el.textContent.trim() : '';
                if (!extractHanzi(txt, false).length) return showToast('Chưa có câu chữ Hán để tập viết.');
                openHwModal(txt);
            });
        }

        // 3. Tự thêm dải chữ Hán tập viết vào cuối modal bài học
        var modalBody = document.getElementById('zh-modal-body');
        if (modalBody && !modalBody.dataset.hwObserved) {
            modalBody.dataset.hwObserved = '1';
            var obs = new MutationObserver(function () {
                if (modalBody.querySelector('#zh-lesson-hw-strip')) return;
                var titleEl = document.getElementById('zh-modal-title');
                var chars = extractHanzi((titleEl ? titleEl.textContent : '') + ' ' + modalBody.textContent, true).slice(0, 14);
                if (!chars.length) return;
                var strip = document.createElement('div');
                strip.id = 'zh-lesson-hw-strip';
                strip.className = 'rounded-2xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/60 p-3.5 space-y-2';
                strip.innerHTML =
                    '<div class="text-xs font-bold text-rose-700 dark:text-rose-300">Tập viết nhanh chữ Hán trong bài</div>' +
                    '<div class="flex flex-wrap gap-1.5">' +
                    chars.map(function (c) {
                        return '<button type="button" data-lesson-hw-char="' + esc(c) + '" class="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-800/70 font-hanzi text-lg font-bold text-slate-900 dark:text-white hover:bg-rose-600 hover:text-white transition-colors">' + esc(c) + '</button>';
                    }).join('') +
                    '</div>';
                modalBody.appendChild(strip);
            });
            obs.observe(modalBody, { childList: true });
            modalBody.addEventListener('click', function (e) {
                var b = e.target.closest('[data-lesson-hw-char]');
                if (b) openHwModal(b.dataset.lessonHwChar);
            });
        }
    }

    /* ==================== 2. TONE QUIZ ==================== */
    function loadToneStats() {
        var fallback = { total: 0, correct: 0, bestStreak: 0, perTone: { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0] } };
        try {
            var raw = localStorage.getItem(TONE_STATS_KEY);
            if (!raw) return fallback;
            var parsed = JSON.parse(raw);
            return Object.assign(fallback, parsed);
        } catch (e) {
            return fallback;
        }
    }

    function saveToneStats(stats) {
        try { localStorage.setItem(TONE_STATS_KEY, JSON.stringify(stats)); } catch (e) { }
    }

    function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function buildPairOptions(correctPair) {
        var pool = [
            [1, 1], [1, 2], [1, 3], [1, 4],
            [2, 1], [2, 2], [2, 3], [2, 4],
            [3, 1], [3, 2], [3, 4],
            [4, 1], [4, 2], [4, 3], [4, 4]
        ];
        var used = {};
        used[correctPair.join('-')] = true;
        var out = [correctPair];
        var tries = 0;
        while (out.length < 4 && tries < 80) {
            tries++;
            var cand = pool[Math.floor(Math.random() * pool.length)];
            var k = cand.join('-');
            if (!used[k]) { used[k] = true; out.push(cand); }
        }
        return shuffle(out);
    }

    function toneSvg(t, color) {
        var meta = TONE_META[t];
        return '<svg class="zh-tone-svg" viewBox="0 0 60 44" fill="none">' +
            '<line x1="4" y1="10" x2="56" y2="10" stroke="currentColor" opacity="0.14" stroke-dasharray="2 3" />' +
            '<line x1="4" y1="36" x2="56" y2="36" stroke="currentColor" opacity="0.14" stroke-dasharray="2 3" />' +
            '<path d="' + meta.path + '" stroke="' + (color || meta.color) + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />' +
            '</svg>';
    }

    function nextToneQuestion(autoPlay) {
        toneState.answered = false;
        if (toneState.mode === 'single') {
            var set = TONE_SINGLE_SETS[Math.floor(Math.random() * TONE_SINGLE_SETS.length)];
            var tone = 1 + Math.floor(Math.random() * 4);
            var item = set.items[tone];
            toneState.current = { type: 'single', base: set.base, tone: tone, hanzi: item[0], pinyin: item[1], vi: item[2] };
            toneState.options = [1, 2, 3, 4];
        } else {
            var pair = TONE_PAIR_ITEMS[Math.floor(Math.random() * TONE_PAIR_ITEMS.length)];
            toneState.current = {
                type: 'pair',
                plain: pair.plain,
                tones: pair.tones,
                hanzi: pair.hanzi,
                pinyin: pair.pinyin,
                vi: pair.vi
            };
            toneState.options = buildPairOptions(pair.tones);
        }
        renderTonePanel();
        if (autoPlay !== false) {
            speakZh(toneState.current.hanzi, getRate());
        }
    }

    function submitToneAnswer(val) {
        if (!toneState.current || toneState.answered) return;
        toneState.answered = true;
        var stats = loadToneStats();
        var isCorrect = false;

        if (toneState.current.type === 'single') {
            var picked = Number(val);
            isCorrect = picked === toneState.current.tone;
            var tKey = String(toneState.current.tone);
            stats.perTone[tKey] = stats.perTone[tKey] || [0, 0];
            stats.perTone[tKey][0] += 1;
            if (!isCorrect) stats.perTone[tKey][1] += 1;
        } else {
            isCorrect = String(val) === toneState.current.tones.join('-');
        }

        stats.total += 1;
        toneState.sessionTotal += 1;
        if (isCorrect) {
            stats.correct += 1;
            toneState.sessionCorrect += 1;
            toneState.sessionStreak += 1;
            if (toneState.sessionStreak > stats.bestStreak) stats.bestStreak = toneState.sessionStreak;
        } else {
            toneState.sessionStreak = 0;
        }
        saveToneStats(stats);
        renderTonePanel(val, isCorrect);
    }

    function weakestToneLabel(stats) {
        var best = null;
        for (var t = 1; t <= 4; t++) {
            var row = stats.perTone[String(t)] || [0, 0];
            if (row[0] >= 2 && row[1] > 0) {
                var rate = row[1] / row[0];
                if (!best || rate > best.rate) best = { t: t, rate: rate, wrong: row[1], total: row[0] };
            }
        }
        if (!best) return 'Chưa có thanh điệu yếu nổi bật';
        return 'Hay nhầm nhất: Thanh ' + best.t + ' (' + best.wrong + '/' + best.total + ' sai)';
    }

    function renderTonePanel(pickedVal, wasCorrect) {
        var root = document.getElementById('zh-sub-tone');
        if (!root) return;
        var stats = loadToneStats();
        var c = toneState.current;
        var acc = stats.total ? Math.round((stats.correct / stats.total) * 100) : 0;

        var promptText = toneState.hideSyllable && !toneState.answered
            ? '???'
            : (c.type === 'single' ? c.base : c.plain);

        var optsHtml = toneState.options.map(function (opt, idx) {
            var val = c.type === 'single' ? String(opt) : opt.join('-');
            var isAns = c.type === 'single' ? opt === c.tone : val === c.tones.join('-');
            var isPicked = String(pickedVal) === val;
            var cls = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-rose-400';
            if (toneState.answered) {
                if (isAns) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                else if (isPicked && !wasCorrect) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200';
                else cls = 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-55';
            }

            if (c.type === 'single') {
                var meta = TONE_META[opt];
                return '<button type="button" data-tone-opt="' + val + '" ' + (toneState.answered ? 'disabled' : '') +
                    ' class="rounded-2xl border-2 p-3.5 sm:p-4 text-center space-y-1 transition-all ' + cls + '">' +
                    toneSvg(opt) +
                    '<div class="text-sm font-extrabold">' + meta.label + ' <span class="opacity-70">(' + meta.mark + ')</span></div>' +
                    '<div class="text-[11px] text-slate-500 dark:text-slate-400">' + meta.desc + '</div>' +
                    '<div class="text-[10px] font-bold text-slate-400">Phím ' + (idx + 1) + '</div>' +
                    '</button>';
            }
            return '<button type="button" data-tone-opt="' + val + '" ' + (toneState.answered ? 'disabled' : '') +
                ' class="rounded-2xl border-2 p-3.5 sm:p-4 text-center space-y-1.5 transition-all ' + cls + '">' +
                '<div class="flex items-center justify-center gap-1">' + toneSvg(opt[0]) + toneSvg(opt[1]) + '</div>' +
                '<div class="text-sm font-extrabold">Thanh ' + opt[0] + ' + ' + opt[1] + '</div>' +
                '<div class="text-[10px] font-bold text-slate-400">Phím ' + (idx + 1) + '</div>' +
                '</button>';
        }).join('');

        var feedbackHtml = '';
        if (toneState.answered) {
            feedbackHtml = '<div class="rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ' +
                (wasCorrect
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50/70 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800') + '">' +
                '<div class="space-y-0.5">' +
                '  <div class="text-xs font-extrabold uppercase ' + (wasCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300') + '">' +
                (wasCorrect ? 'Chính xác!' : 'Chưa đúng rồi') + '</div>' +
                '  <div class="flex items-baseline gap-2.5 flex-wrap">' +
                '    <span class="font-hanzi text-3xl font-bold text-slate-900 dark:text-white">' + esc(c.hanzi) + '</span>' +
                '    <span class="text-base font-bold text-rose-600 dark:text-rose-400">' + esc(c.pinyin) + '</span>' +
                '    <span class="text-sm text-slate-600 dark:text-slate-300">— ' + esc(c.vi) + '</span>' +
                '  </div>' +
                '</div>' +
                '<div class="flex items-center gap-2 shrink-0">' +
                '  <button type="button" data-tone-action="write" class="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-rose-400">✎ Tập viết</button>' +
                '  <button type="button" data-tone-action="next" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold">Câu tiếp (Enter) →</button>' +
                '</div>' +
                '</div>';
        }

        root.innerHTML = [
            '<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">',
            '  <div class="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">',
            '    <div class="flex flex-wrap items-center justify-between gap-2">',
            '      <div class="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">',
            '        <button type="button" data-tone-mode="single" class="px-3 py-1.5 rounded-lg text-xs font-bold ' + (toneState.mode === 'single' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500') + '">1 âm (4 thanh)</button>',
            '        <button type="button" data-tone-mode="pair" class="px-3 py-1.5 rounded-lg text-xs font-bold ' + (toneState.mode === 'pair' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500') + '">2 âm (HSK 1–2)</button>',
            '      </div>',
            '      <label class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">',
            '        <input type="checkbox" data-tone-toggle="hide" ' + (toneState.hideSyllable ? 'checked' : '') + ' class="rounded text-rose-600" />',
            '        Ẩn âm tiết (khó)',
            '      </label>',
            '    </div>',
            '    <div class="text-center py-3 space-y-3">',
            '      <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Nghe âm và chọn thanh điệu đúng</div>',
            '      <div class="text-3xl sm:text-4xl font-extrabold tracking-wide text-slate-900 dark:text-white">' + esc(promptText) + '</div>',
            '      <div class="flex flex-wrap justify-center gap-2">',
            '        <button type="button" data-tone-action="play-slow" class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-bold">Nghe chậm 0.7x</button>',
            '        <button type="button" data-tone-action="play" class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-sm">▶ Nghe lại (R)</button>',
            '      </div>',
            '    </div>',
            '    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">' + optsHtml + '</div>',
            feedbackHtml,
            '    <p class="text-[11px] text-slate-400">Chế độ 2 âm chủ ý loại bỏ cặp Thanh 3 + Thanh 3 để tránh biến điệu làm nhiễu bài tập. Phím tắt: 1–4 chọn đáp án, R nghe lại, Enter qua câu mới.</p>',
            '  </div>',
            '  <aside class="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">',
            '    <h3 class="text-sm font-bold">Thống kê luyện thanh điệu</h3>',
            '    <div class="grid grid-cols-2 gap-2.5 text-center">',
            '      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3"><div class="text-[11px] text-slate-400">Phiên này</div><div class="text-xl font-extrabold text-rose-600 dark:text-rose-400">' + toneState.sessionCorrect + '/' + toneState.sessionTotal + '</div></div>',
            '      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3"><div class="text-[11px] text-slate-400">Tỉ lệ tích lũy</div><div class="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">' + acc + '%</div></div>',
            '      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3"><div class="text-[11px] text-slate-400">Chuỗi đúng</div><div class="text-xl font-extrabold text-amber-600 dark:text-amber-400">' + toneState.sessionStreak + '</div></div>',
            '      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3"><div class="text-[11px] text-slate-400">Kỷ lục</div><div class="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">' + stats.bestStreak + '</div></div>',
            '    </div>',
            '    <div class="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60 p-3 text-xs font-semibold text-amber-800 dark:text-amber-200">' + esc(weakestToneLabel(stats)) + '</div>',
            '    <button type="button" data-tone-action="reset-stats" class="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 hover:text-rose-600 hover:border-rose-300 transition-colors">Đặt lại thống kê thanh điệu</button>',
            '  </aside>',
            '</div>'
        ].join('\n');
    }

    function mountToneQuizTab() {
        var shadowBtn = document.getElementById('zh-sub-shadow-btn');
        var tableBtn = document.getElementById('zh-sub-table-btn');
        var shadowPanel = document.getElementById('zh-sub-shadow');
        var tablePanel = document.getElementById('zh-sub-table');
        if (!shadowBtn || !tableBtn || !shadowPanel || !tablePanel) return;
        if (document.getElementById('zh-sub-tone-btn')) return;

        var bar = shadowBtn.parentElement;
        bar.classList.add('flex-wrap');

        var toneBtn = document.createElement('button');
        toneBtn.type = 'button';
        toneBtn.id = 'zh-sub-tone-btn';
        toneBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900';
        toneBtn.textContent = 'Tone Quiz';
        bar.appendChild(toneBtn);

        var tonePanel = document.createElement('div');
        tonePanel.id = 'zh-sub-tone';
        tonePanel.className = 'hidden';
        tablePanel.parentNode.insertBefore(tonePanel, tablePanel.nextSibling);

        function deactivateToneBtn() {
            tonePanel.classList.add('hidden');
            toneBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900';
        }

        shadowBtn.addEventListener('click', function () { setTimeout(deactivateToneBtn, 0); });
        tableBtn.addEventListener('click', function () { setTimeout(deactivateToneBtn, 0); });

        toneBtn.addEventListener('click', function () {
            shadowPanel.classList.add('hidden');
            tablePanel.classList.add('hidden');
            tonePanel.classList.remove('hidden');
            [shadowBtn, tableBtn].forEach(function (b) {
                b.className = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900';
            });
            toneBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm';
            if (!toneState.current) nextToneQuestion(true);
            else renderTonePanel();
        });

        tonePanel.addEventListener('click', function (e) {
            var modeBtn = e.target.closest('[data-tone-mode]');
            if (modeBtn) {
                toneState.mode = modeBtn.dataset.toneMode;
                nextToneQuestion(true);
                return;
            }
            var optBtn = e.target.closest('[data-tone-opt]');
            if (optBtn) {
                submitToneAnswer(optBtn.dataset.toneOpt);
                return;
            }
            var actBtn = e.target.closest('[data-tone-action]');
            if (!actBtn) return;
            var act = actBtn.dataset.toneAction;
            if (act === 'play') speakZh(toneState.current.hanzi, getRate());
            else if (act === 'play-slow') speakZh(toneState.current.hanzi, 0.7);
            else if (act === 'next') nextToneQuestion(true);
            else if (act === 'write') openHwModal(toneState.current.hanzi);
            else if (act === 'reset-stats') {
                try { localStorage.removeItem(TONE_STATS_KEY); } catch (err) { }
                toneState.sessionTotal = 0;
                toneState.sessionCorrect = 0;
                toneState.sessionStreak = 0;
                renderTonePanel();
                showToast('Đã đặt lại thống kê Tone Quiz.');
            }
        });

        tonePanel.addEventListener('change', function (e) {
            if (e.target && e.target.dataset.toneToggle === 'hide') {
                toneState.hideSyllable = !!e.target.checked;
                renderTonePanel();
            }
        });

        // Phím tắt khi đang mở Tone Quiz
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                var hwModal = document.getElementById('zh-hw-modal');
                if (hwModal && !hwModal.classList.contains('hidden')) closeHwModal();
                return;
            }
            var tag = (e.target && e.target.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            var tabPinyin = document.getElementById('zh-tab-pinyin');
            if (!tabPinyin || tabPinyin.classList.contains('hidden') || tonePanel.classList.contains('hidden')) return;
            if (!toneState.current) return;

            if (e.key === 'r' || e.key === 'R') {
                e.preventDefault();
                speakZh(toneState.current.hanzi, getRate());
            } else if (e.key === 'Enter' && toneState.answered) {
                e.preventDefault();
                nextToneQuestion(true);
            } else if (!toneState.answered && /^[1-4]$/.test(e.key)) {
                var idx = parseInt(e.key, 10) - 1;
                var opt = toneState.options[idx];
                if (opt !== undefined) {
                    e.preventDefault();
                    submitToneAnswer(toneState.current.type === 'single' ? String(opt) : opt.join('-'));
                }
            }
        });
    }

    /* ==================== 3. LỌC HSK CHO DANH SÁCH THẺ ==================== */
    function mountHskListFilter() {
        var listPanel = document.getElementById('zh-fc-list-panel');
        var searchInp = document.getElementById('zh-fc-search');
        var rowsWrap = document.getElementById('zh-fc-list-rows');
        var countEl = document.getElementById('zh-fc-list-count');
        if (!listPanel || !searchInp || !rowsWrap || document.getElementById('zh-hsk-list-filter')) return;

        var bar = document.createElement('div');
        bar.className = 'flex flex-col sm:flex-row gap-2';
        searchInp.parentNode.insertBefore(bar, searchInp);
        bar.appendChild(searchInp);
        searchInp.classList.remove('w-full');
        searchInp.classList.add('flex-1', 'min-w-0');

        var select = document.createElement('select');
        select.id = 'zh-hsk-list-filter';
        select.className = 'sm:w-36 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500';
        select.innerHTML = [
            '<option value="all">Tất cả HSK</option>',
            '<option value="1">HSK 1</option>',
            '<option value="2">HSK 2</option>',
            '<option value="3">HSK 3</option>',
            '<option value="4">HSK 4</option>'
        ].join('');
        bar.appendChild(select);

        function applyFilter() {
            var val = select.value;
            var children = rowsWrap.children;
            var visible = 0;
            var hasAnyHskTag = false;
            for (var i = 0; i < children.length; i++) {
                if (/HSK\s*[1-4]/i.test(children[i].textContent || '')) {
                    hasAnyHskTag = true;
                    break;
                }
            }
            for (var j = 0; j < children.length; j++) {
                var row = children[j];
                var txt = row.textContent || '';
                var show = val === 'all' || !hasAnyHskTag || new RegExp('HSK\\s*' + val + '(?![0-9])', 'i').test(txt);
                row.style.display = show ? '' : 'none';
                if (show) visible++;
            }
            if (countEl && val !== 'all' && hasAnyHskTag) {
                countEl.textContent = 'Đang lọc HSK ' + val + ': ' + visible + ' / ' + children.length + ' từ';
            }
        }

        select.addEventListener('change', applyFilter);
        searchInp.addEventListener('input', function () { setTimeout(applyFilter, 20); });
        var obs = new MutationObserver(function () { applyFilter(); });
        obs.observe(rowsWrap, { childList: true });
    }

    function init() {
        injectStyles();
        mountHwButtons();
        mountToneQuizTab();
        mountHskListFilter();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();