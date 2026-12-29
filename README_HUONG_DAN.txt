<!DOCTYPE html>
<html lang="vi">
<link rel="manifest" href="./manifest.webmanifest" />
<meta name="theme-color" content="#4f46e5" />
<link rel="apple-touch-icon" href="./assets/icons/icon-192.png" />

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>HSK Path — Tự học tiếng Trung từ Pinyin đến HSK</title>
  <link rel="icon" type="image/svg+xml"
    href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iI2UxMWQ0OCIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iI2Y5NzMxNiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgcng9IjE4IiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iMzIiIHk9IjQ0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZmZmIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIzMCIgZm9udC13ZWlnaHQ9IjcwMCI+SFA8L3RleHQ+PC9zdmc+" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+SC:wght@400;500;700;900&display=swap"
    rel="stylesheet" />

  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    if (typeof tailwind !== 'undefined') {
      tailwind.config = {
        darkMode: 'class',
        theme: {
          extend: {
            fontFamily: {
              sans: ['Inter', 'Noto Sans SC', 'system-ui', 'sans-serif'],
              hanzi: ['Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'sans-serif']
            }
          }
        }
      };
    }
  </script>
  <style>
    html.dark,
    html.dark body {
      background-color: #020617;
      color: #f1f5f9;
      color-scheme: dark;
    }

    html.theme-booting,
    html.theme-booting *,
    html.theme-booting *::before,
    html.theme-booting *::after {
      transition: none !important;
    }
  </style>
  <script>
    (function () {
      var html = document.documentElement;
      try {
        var isDark = null;
        var shared = localStorage.getItem('app_dark_mode');
        if (shared === '1') isDark = true;
        else if (shared === '0') isDark = false;

        if (isDark === null) {
          var zhSaved = localStorage.getItem('zh_dark_mode');
          if (zhSaved === '1') isDark = true;
          else if (zhSaved === '0') isDark = false;
        }
        if (isDark === null) {
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (!k || k.indexOf('ielts_') !== 0) continue;
            var raw = localStorage.getItem(k);
            if (!raw || raw.charAt(0) !== '{') continue;
            try {
              var p = JSON.parse(raw);
              if (p && p.settings && typeof p.settings.darkMode === 'boolean') {
                isDark = p.settings.darkMode;
                break;
              }
            } catch (err) { }
          }
        }
        if (isDark === null && window.matchMedia) {
          isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        }

        var flag = isDark ? '1' : '0';
        localStorage.setItem('app_dark_mode', flag);
        localStorage.setItem('zh_dark_mode', flag);

        if (isDark) {
          html.classList.add('dark', 'theme-booting');
          var clearBoot = function () {
            requestAnimationFrame(function () {
              requestAnimationFrame(function () { html.classList.remove('theme-booting'); });
            });
          };
          if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', clearBoot, { once: true });
          } else {
            clearBoot();
          }
          setTimeout(function () { html.classList.remove('theme-booting'); }, 500);
        }
      } catch (_) { }
    })();
  </script>

  <style>
    .zh-perspective {
      perspective: 1000px;
    }

    .zh-flip-inner {
      position: relative;
      width: 100%;
      min-height: 310px;
      transform-style: preserve-3d;
      transition: transform 0.45s cubic-bezier(.22, .68, .28, 1.05);
    }

    .zh-flip-inner.is-flipped {
      transform: rotateY(180deg);
    }

    .zh-flip-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      display: flex;
      flex-direction: column;
    }

    .zh-flip-back {
      transform: rotateY(180deg);
    }

    .overflow-anywhere {
      overflow-wrap: anywhere;
    }

    /* Bảng Pinyin tương tác: cuộn ngang trên màn hình nhỏ, cố định cột thanh mẫu. */
    .zh-py-table-scroll {
      overflow-x: auto;
      max-width: 100%;
      overscroll-behavior-x: contain;
    }

    .zh-py-matrix {
      border-collapse: separate;
      border-spacing: 0;
      min-width: 1120px;
      width: 100%;
      font-size: 12px;
    }

    .zh-py-matrix th,
    .zh-py-matrix td {
      border-right: 1px solid rgba(148, 163, 184, .22);
      border-bottom: 1px solid rgba(148, 163, 184, .22);
      text-align: center;
    }

    .zh-py-matrix thead th {
      position: sticky;
      top: 0;
      z-index: 2;
    }

    .zh-py-corner {
      position: sticky !important;
      left: 0;
      z-index: 5 !important;
      min-width: 92px;
      padding: 9px 8px;
      color: #475569;
      background: #eaf2ff;
    }

    .dark .zh-py-corner {
      color: #cbd5e1;
      background: #1e3a5f;
    }

    .zh-py-corner span {
      color: #e11d48;
    }

    .zh-py-group-head {
      padding: 8px 5px;
      background: #dbeafe;
      color: #1e40af;
      font-weight: 800;
      white-space: nowrap;
    }

    .dark .zh-py-group-head {
      background: #1e3a5f;
      color: #bfdbfe;
    }

    .zh-py-final-head {
      min-width: 48px;
      padding: 7px 4px;
      background: #eff6ff;
      color: #334155;
      font-weight: 800;
    }

    .dark .zh-py-final-head {
      background: #172554;
      color: #dbeafe;
    }

    .zh-py-initial-head {
      position: sticky;
      left: 0;
      z-index: 1;
      min-width: 92px;
      padding: 7px 8px;
      background: #eff6ff;
      color: #1e40af;
      font-weight: 900;
    }

    .dark .zh-py-initial-head {
      background: #172554;
      color: #bfdbfe;
    }

    .zh-py-cell-wrap {
      min-width: 48px;
      padding: 3px;
      background: #fff;
    }

    .dark .zh-py-cell-wrap {
      background: #0f172a;
    }

    .zh-py-cell {
      display: block;
      width: 100%;
      min-height: 32px;
      border-radius: 7px;
      padding: 6px 3px;
      font-weight: 700;
      color: #334155;
      transition: background .15s, color .15s, transform .15s;
    }

    .dark .zh-py-cell {
      color: #e2e8f0;
    }

    .zh-py-cell:hover {
      background: #fce7f3;
      color: #be123c;
    }

    .dark .zh-py-cell:hover {
      background: #4c1d35;
      color: #fbcfe8;
    }

    .zh-py-cell.is-selected {
      background: #e11d48;
      color: white;
      box-shadow: 0 2px 7px rgba(225, 29, 72, .25);
    }

    .zh-py-empty {
      background: #f8fafc;
      min-width: 48px;
    }

    .dark .zh-py-empty {
      background: #111827;
    }

    .zh-py-filtered {
      background: repeating-linear-gradient(135deg, rgba(148, 163, 184, .08) 0 4px, transparent 4px 8px);
      min-width: 48px;
    }

    .zh-py-tone-button {
      border: 1px solid rgba(225, 29, 72, .2);
      border-radius: 12px;
      background: white;
      padding: 9px 6px;
      text-align: center;
      transition: border-color .15s, background .15s;
    }

    .dark .zh-py-tone-button {
      background: #0f172a;
      border-color: rgba(251, 113, 133, .25);
    }

    .zh-py-tone-button:hover:not(:disabled) {
      border-color: #e11d48;
      background: #fff1f2;
    }

    .dark .zh-py-tone-button:hover:not(:disabled) {
      background: #4c1d35;
    }

    .zh-py-tone-button.is-unavailable,
    .zh-py-tone-button:disabled {
      opacity: .48;
      cursor: not-allowed;
      filter: grayscale(.35);
    }

    @media (max-width: 640px) {
      .zh-py-matrix {
        font-size: 11px;
        min-width: 1050px;
      }

      .zh-py-initial-head,
      .zh-py-corner {
        min-width: 76px;
      }

      .zh-py-cell {
        min-height: 30px;
      }
    }
  </style>
</head>

<body
  class="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen antialiased pb-24 md:pb-20 transition-colors duration-200">

  <!-- HEADER -->
  <header
    class="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
    <div class="max-w-7xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button type="button" onclick="ZhApp.switchTab('roadmap')"
          class="flex items-center gap-2.5 text-left shrink-0 group focus:outline-none">
          <div
            class="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-600 to-orange-500 text-white flex items-center justify-center font-extrabold text-sm shadow-sm shadow-rose-500/25 group-hover:scale-105 transition-transform">
            HP
          </div>
          <div class="leading-tight hidden sm:block">
            <div class="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">HSK Path</div>
            <div class="text-[11px] font-semibold text-rose-600 dark:text-rose-400">Tiếng Trung · HSK 1→4</div>
          </div>
        </button>
        <div id="course-switcher-slot"></div>
      </div>

      <nav aria-label="Điều hướng tiếng Trung"
        class="hidden md:flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl shrink-0">
        <button type="button" data-zh-nav="roadmap" onclick="ZhApp.switchTab('roadmap')"
          class="zh-nav-btn px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap">
          Lộ trình HSK
        </button>
        <button type="button" data-zh-nav="flashcards" onclick="ZhApp.switchTab('flashcards')"
          class="zh-nav-btn px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap">
          Từ vựng SRS
          <span id="zh-nav-due-badge"
            class="hidden text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500 text-white leading-none">0</span>
        </button>
        <button type="button" data-zh-nav="pinyin" onclick="ZhApp.switchTab('pinyin')"
          class="zh-nav-btn px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap">
          Nghe &amp; Pinyin
        </button>
      </nav>

      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div
          class="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5 border border-slate-200/70 dark:border-slate-700"
          title="Tốc độ giọng đọc tiếng Trung">
          <button type="button" id="zh-speed-075" onclick="ZhApp.setSpeechRate(0.75)"
            class="px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all">0.75x</button>
          <button type="button" id="zh-speed-100" onclick="ZhApp.setSpeechRate(1.0)"
            class="px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all">1.0x</button>
        </div>
        <button type="button" onclick="ZhApp.toggleDarkMode()" aria-label="Chuyển chế độ sáng tối"
          class="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
          <svg class="w-4 h-4 dark:hidden" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
          <svg class="w-4 h-4 hidden dark:block" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </button>
        <a id="zh-auth-pill" href="index.html?app=1&openAuth=1&next=zh.html"
          class="px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 shrink-0 transition-colors">
          <span id="zh-auth-avatar"
            class="hidden w-6 h-6 rounded-full text-[10px] font-extrabold items-center justify-center shrink-0"></span>
          <span id="zh-auth-dot" class="w-2 h-2 rounded-full bg-slate-400 shrink-0"></span>
          <span id="zh-auth-label" class="hidden sm:inline max-w-[110px] truncate">Đăng nhập</span>
        </a>
      </div>
    </div>
  </header>

  <!-- NỘI DUNG CHÍNH -->
  <main class="max-w-7xl mx-auto px-3 sm:px-5 pt-4 sm:pt-6 space-y-5">

    <!-- THỐNG KÊ -->
    <section class="grid grid-cols-3 gap-2.5 sm:gap-4">
      <div
        class="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm min-w-0">
        <div class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">Từ đã thuộc</div>
        <div class="mt-1.5 flex items-baseline gap-1.5">
          <span id="zh-stat-mastered" class="text-xl sm:text-2xl font-extrabold">0</span>
          <span id="zh-stat-total-cards" class="text-xs font-medium text-slate-400">/ 0</span>
        </div>
        <div id="zh-stat-due-note" class="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-0.5 truncate">0
          thẻ cần ôn</div>
      </div>

      <div
        class="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm min-w-0">
        <div class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">Bài hoàn thành
        </div>
        <div class="mt-1.5 flex items-baseline gap-1.5">
          <span id="zh-stat-lessons" class="text-xl sm:text-2xl font-extrabold">0</span>
          <span id="zh-stat-total-lessons" class="text-xs font-medium text-slate-400">/ 0</span>
        </div>
        <div class="mt-1.5 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div id="zh-stat-lessons-bar" class="h-full bg-rose-500 rounded-full transition-all duration-300"
            style="width:0%"></div>
        </div>
      </div>

      <div
        class="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm min-w-0">
        <div class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">Chuỗi ngày</div>
        <div class="mt-1.5 flex items-baseline gap-1">
          <span id="zh-stat-streak" class="text-xl sm:text-2xl font-extrabold">0</span>
          <span class="text-xs font-medium text-slate-400">ngày</span>
        </div>
        <div id="zh-stat-streak-note"
          class="text-[11px] text-orange-600 dark:text-orange-400 font-medium mt-0.5 truncate">Học 1 bài để giữ chuỗi
        </div>
      </div>
    </section>

    <div id="zh-voice-banner"
      class="hidden rounded-2xl px-4 py-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs leading-relaxed">
    </div>

    <!-- TAB 1: LỘ TRÌNH HSK -->
    <section id="zh-tab-roadmap" class="zh-tab-panel space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Lộ trình tiếng Trung &amp; HSK</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Học theo bài ngắn kèm chữ Hán, Pinyin, âm
            Hán-Việt, nghe mẫu và quiz nhanh. Tiến độ tiếng Trung lưu riêng, không ảnh hưởng bài IELTS.</p>
        </div>
        <div id="zh-stage-pills" class="flex flex-wrap gap-1.5"></div>
      </div>
      <div id="zh-roadmap-container" class="space-y-5"></div>
    </section>

    <!-- TAB 2: FLASHCARD SRS -->
    <section id="zh-tab-flashcards" class="zh-tab-panel hidden space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Flashcard chữ Hán (SRS)</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Chạm thẻ để lật xem Pinyin, nghĩa Việt &amp; câu
            ví dụ. Tự giãn lịch ôn 1 → 3 → 7 → 14 → 30 ngày.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div class="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button type="button" id="zh-fc-view-study" onclick="ZhApp.setCardView('study')"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all">Luyện thẻ</button>
            <button type="button" id="zh-fc-view-list" onclick="ZhApp.setCardView('list')"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all">Danh sách</button>
          </div>
          <button type="button" onclick="ZhApp.toggleAddCardForm()"
            class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm">+
            Thêm từ</button>
        </div>
      </div>

      <!-- Form thêm thẻ mới -->
      <div id="zh-add-card-form"
        class="hidden bg-white dark:bg-slate-900 rounded-2xl p-5 border border-rose-200 dark:border-rose-900/70 shadow-sm space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-bold text-rose-700 dark:text-rose-300">Thêm từ tiếng Trung mới</h2>
          <button type="button" onclick="ZhApp.toggleAddCardForm()"
            class="text-xs text-slate-400 hover:text-slate-600">Đóng</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input id="zh-new-word" type="text" placeholder="Chữ Hán * (vd: 朋友)"
            class="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-hanzi focus:outline-none focus:ring-2 focus:ring-rose-500" />
          <input id="zh-new-ipa" type="text" placeholder="Pinyin * (vd: péngyou)"
            class="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500" />
          <input id="zh-new-meaning" type="text" placeholder="Nghĩa tiếng Việt * (vd: bạn bè · HV: bằng hữu)"
            class="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500" />
          <input id="zh-new-example" type="text" placeholder="Câu ví dụ chữ Hán (vd: 他是我的好朋友。)"
            class="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-hanzi focus:outline-none focus:ring-2 focus:ring-rose-500" />
          <input id="zh-new-example-vi" type="text" placeholder="Dịch câu ví dụ (tùy chọn)"
            class="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500" />
          <select id="zh-new-stage"
            class="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500">
            <option value="1" selected>HSK 1</option>
            <option value="2">HSK 2</option>
            <option value="3">HSK 3</option>
            <option value="4">HSK 4</option>
          </select>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" onclick="ZhApp.toggleAddCardForm()"
            class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">Hủy</button>
          <button type="button" onclick="ZhApp.addCustomCard()"
            class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold">Lưu thẻ</button>
        </div>
      </div>

      <!-- Chế độ luyện thẻ -->
      <div id="zh-fc-study-panel" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-zh-fcmode="due" onclick="ZhApp.setCardMode('due')"
              class="zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">Cần ôn</button>
            <button type="button" data-zh-fcmode="all" onclick="ZhApp.setCardMode('all')"
              class="zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">Tất cả</button>
            <button type="button" data-zh-fcmode="learning" onclick="ZhApp.setCardMode('learning')"
              class="zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">Chưa thuộc</button>
            <button type="button" data-zh-fcmode="mastered" onclick="ZhApp.setCardMode('mastered')"
              class="zh-fcmode-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">Đã thuộc</button>
          </div>
          <label
            class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input type="checkbox" id="zh-show-pinyin-front" onchange="ZhApp.renderFlashcard()"
              class="rounded text-rose-600 focus:ring-rose-500" />
            Hiện Pinyin ở mặt trước
          </label>
        </div>

        <div class="max-w-2xl mx-auto space-y-4">
          <div class="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
            <span id="zh-fc-counter">Thẻ 0 / 0</span>
            <span class="hidden sm:inline">Phím tắt: Space lật • 1/2/3 chấm • ←/→ đổi thẻ</span>
            <div class="flex items-center gap-1">
              <button type="button" onclick="ZhApp.prevCard()"
                class="px-2 py-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800">← Trước</button>
              <button type="button" onclick="ZhApp.nextCard()"
                class="px-2 py-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800">Tiếp →</button>
            </div>
          </div>

          <div id="zh-fc-empty"
            class="hidden bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-3 shadow-sm">
            <h3 class="text-lg font-bold">Không còn thẻ nào trong mục này!</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400">Các thẻ sẽ tự quay lại đúng lịch SRS. Bạn vẫn có thể
              ôn tự do toàn bộ bộ từ ngay lúc này.</p>
            <button type="button" onclick="ZhApp.setCardMode('all')"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold">Ôn tất cả
              thẻ</button>
          </div>

          <div id="zh-fc-wrapper" class="zh-perspective">
            <div id="zh-fc-inner" onclick="ZhApp.flipCard()" class="zh-flip-inner cursor-pointer select-none">
              <!-- Mặt trước -->
              <div
                class="zh-flip-face bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-md p-6 sm:p-8 justify-between overflow-anywhere">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span id="zh-front-stage"
                      class="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">HSK
                      1</span>
                    <span id="zh-front-status" class="text-xs font-medium text-slate-400">Mới</span>
                  </div>
                  <button type="button" onclick="event.stopPropagation(); ZhApp.speakCurrentWord()"
                    aria-label="Nghe phát âm"
                    class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900 transition-colors">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round"
                        d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    </svg>
                  </button>
                </div>
                <div class="text-center py-6 space-y-2">
                  <div id="zh-front-word"
                    class="font-hanzi text-5xl sm:text-6xl font-bold text-slate-900 dark:text-white tracking-wide">你好
                  </div>
                  <div id="zh-front-pinyin" class="hidden text-lg font-medium text-rose-600 dark:text-rose-400">nǐ hǎo
                  </div>
                </div>
                <div class="text-center text-xs font-medium text-slate-400">Chạm để lật xem Pinyin &amp; nghĩa</div>
              </div>

              <!-- Mặt sau -->
              <div
                class="zh-flip-face zh-flip-back bg-gradient-to-br from-rose-50/80 via-white to-orange-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/35 rounded-3xl border border-rose-200 dark:border-rose-800/70 shadow-md p-6 sm:p-8 justify-between overflow-anywhere">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div id="zh-back-word" class="font-hanzi text-3xl font-bold text-slate-900 dark:text-white">你好</div>
                    <div id="zh-back-ipa" class="text-base font-semibold text-rose-600 dark:text-rose-400 mt-0.5">nǐ hǎo
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="event.stopPropagation(); ZhApp.speakCurrentWord()" title="Nghe từ"
                      class="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-300 hover:bg-rose-50">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round"
                          d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                    </button>
                    <button type="button" id="zh-delete-custom-btn"
                      onclick="event.stopPropagation(); ZhApp.deleteCurrentCustomCard()" title="Xóa thẻ tự thêm"
                      class="hidden p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div class="space-y-3 py-2">
                  <div>
                    <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Nghĩa tiếng Việt
                    </div>
                    <div id="zh-back-meaning"
                      class="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400"></div>
                  </div>
                  <div id="zh-back-example-wrap"
                    class="rounded-2xl bg-white/85 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 p-3 space-y-1">
                    <div class="flex items-start justify-between gap-2">
                      <p id="zh-back-example"
                        class="font-hanzi text-base font-medium text-slate-900 dark:text-white leading-relaxed"></p>
                      <button type="button" onclick="event.stopPropagation(); ZhApp.speakCurrentExample()"
                        title="Nghe câu ví dụ"
                        class="p-1.5 rounded-lg text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950 shrink-0">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round"
                            d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>
                    </div>
                    <p id="zh-back-example-vi" class="text-xs text-slate-500 dark:text-slate-400 italic"></p>
                  </div>
                </div>

                <div id="zh-back-next" class="text-center text-xs text-slate-400">Chưa xếp lịch ôn</div>
              </div>
            </div>
          </div>

          <div id="zh-fc-rating-bar" class="grid grid-cols-3 gap-2 sm:gap-3">
            <button type="button" onclick="ZhApp.rateCard('hard')"
              class="py-3 px-2 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 text-rose-700 dark:text-rose-300 transition-all active:scale-95 text-center">
              <div id="zh-rate-hard" class="text-xs sm:text-sm font-bold">Quên (1 ngày)</div>
              <div class="text-[10px] opacity-75">Phím 1</div>
            </button>
            <button type="button" onclick="ZhApp.rateCard('good')"
              class="py-3 px-2 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 text-amber-700 dark:text-amber-300 transition-all active:scale-95 text-center">
              <div id="zh-rate-good" class="text-xs sm:text-sm font-bold">Tạm nhớ (3 ngày)</div>
              <div class="text-[10px] opacity-75">Phím 2</div>
            </button>
            <button type="button" onclick="ZhApp.rateCard('easy')"
              class="py-3 px-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 transition-all active:scale-95 text-center">
              <div id="zh-rate-easy" class="text-xs sm:text-sm font-bold">Thuộc (7 ngày)</div>
              <div class="text-[10px] opacity-75">Phím 3</div>
            </button>
          </div>
        </div>
      </div>

      <!-- Chế độ danh sách -->
      <div id="zh-fc-list-panel" class="hidden space-y-3">
        <input id="zh-fc-search" type="search" oninput="ZhApp.renderCardList()"
          placeholder="Tìm theo chữ Hán, Pinyin hoặc nghĩa tiếng Việt..."
          class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500" />
        <div
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          <div id="zh-fc-list-count"
            class="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500">0 từ vựng</div>
          <div id="zh-fc-list-rows"
            class="divide-y divide-slate-100 dark:divide-slate-800 max-h-[500px] overflow-y-auto"></div>
        </div>
      </div>
    </section>

    <!-- TAB 3: NGHE & PINYIN -->
    <section id="zh-tab-pinyin" class="zh-tab-panel hidden space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Luyện Nghe, Shadowing &amp; Pinyin</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">So khớp theo từng chữ Hán (bỏ dấu câu), hỗ trợ
            giọng đọc phổ thông (zh-CN) và bảng thanh mẫu, vận mẫu, 4 thanh điệu.</p>
        </div>
        <div class="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-auto">
          <button type="button" id="zh-sub-shadow-btn" onclick="ZhApp.setPinyinSubMode('shadow')"
            class="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all">Shadowing</button>
          <button type="button" id="zh-sub-table-btn" onclick="ZhApp.setPinyinSubMode('table')"
            class="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all">Bảng Pinyin</button>
        </div>
      </div>

      <!-- SUB-PANEL: SHADOWING -->
      <div id="zh-sub-shadow" class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-8 space-y-4">
          <div
            class="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span id="zh-sh-stage"
                  class="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">HSK
                  1</span>
                <span id="zh-sh-cat" class="text-xs font-medium text-slate-500">Giao tiếp</span>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="ZhApp.toggleDictation()" id="zh-sh-dict-btn"
                  class="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold">Ẩn
                  chữ luyện nghe</button>
                <button type="button" onclick="ZhApp.randomShadow()"
                  class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">Ngẫu
                  nhiên</button>
              </div>
            </div>

            <div id="zh-sh-text-wrap" onclick="ZhApp.revealShadow()" class="space-y-1.5 py-2 cursor-pointer">
              <p id="zh-sh-hanzi"
                class="font-hanzi text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-wide leading-snug">
              </p>
              <p id="zh-sh-pinyin" class="text-sm font-medium text-rose-600 dark:text-rose-400"></p>
              <p id="zh-sh-vi" class="text-sm text-slate-500 dark:text-slate-400"></p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="ZhApp.speakCurrentShadow(0.75)"
                class="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold">Nghe
                0.75x</button>
              <button type="button" onclick="ZhApp.speakCurrentShadow(1.0)"
                class="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-semibold">Nghe
                1.0x</button>
              <button type="button" id="zh-sh-mic-btn" onclick="ZhApp.toggleShadowMic()"
                class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shadow-sm">Nói
                thử (zh-CN)</button>
            </div>

            <div
              class="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span id="zh-sh-status" class="text-xs font-semibold text-slate-500 dark:text-slate-400">Bấm "Nói thử"
                  hoặc gõ chữ Hán vào ô bên dưới để chấm từng ký tự.</span>
                <span id="zh-sh-score-pill" class="hidden px-2.5 py-0.5 rounded-full text-xs font-bold">0%</span>
              </div>
              <div id="zh-sh-diff" class="flex flex-wrap gap-1.5 font-hanzi text-xl"></div>
              <div id="zh-sh-extra" class="hidden text-xs text-slate-500 dark:text-slate-400"></div>
            </div>

            <div class="flex flex-col sm:flex-row gap-2">
              <input id="zh-sh-input" type="text" onkeydown="if(event.key==='Enter') ZhApp.checkManualShadow()"
                placeholder="Gõ chữ Hán bạn nghe được để kiểm tra..."
                class="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-hanzi focus:outline-none focus:ring-2 focus:ring-rose-500" />
              <button type="button" onclick="ZhApp.checkManualShadow()"
                class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold shrink-0">Chấm
                điểm</button>
            </div>
          </div>

          <div
            class="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-2">
            <input id="zh-custom-shadow" type="text" placeholder="Dán câu tiếng Trung bất kỳ để nghe &amp; luyện nói..."
              class="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-hanzi focus:outline-none focus:ring-2 focus:ring-rose-500" />
            <button type="button" onclick="ZhApp.useCustomShadow()"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shrink-0">Dùng
              ngay</button>
          </div>
        </div>

        <aside
          class="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col max-h-[640px]">
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <h2 class="text-sm font-bold">Danh sách câu mẫu</h2>
            <span id="zh-sh-count-badge"
              class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">80
              câu</span>
          </div>
          <div class="space-y-2 mb-2.5">
            <input id="zh-sh-filter-input" type="search" placeholder="Tìm chữ Hán, pinyin, nghĩa hoặc mẫu câu..."
              class="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500" />
            <div id="zh-sh-filter-pills" class="flex flex-wrap gap-1" role="group" aria-label="Lọc cấp độ HSK">
              <button type="button" data-sh-stage="all" aria-pressed="true"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white transition-colors">Tất
                cả</button>
              <button type="button" data-sh-stage="1" aria-pressed="false"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">HSK
                1</button>
              <button type="button" data-sh-stage="2" aria-pressed="false"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">HSK
                2</button>
              <button type="button" data-sh-stage="3" aria-pressed="false"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">HSK
                3</button>
              <button type="button" data-sh-stage="4" aria-pressed="false"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">HSK
                4</button>
            </div>
          </div>
          <div id="zh-sh-list" class="space-y-2 overflow-y-auto pr-1 flex-1"></div>
          <div id="zh-sh-filter-empty" class="hidden py-6 text-center text-xs text-slate-500 dark:text-slate-400">Không
            tìm thấy câu mẫu phù hợp.</div>
        </aside>
      </div>

      <!-- SUB-PANEL: BẢNG PINYIN -->
      <div id="zh-sub-table" class="hidden grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Bảng ghép âm đầy đủ được khởi tạo bởi zh-pinyin-chart.js -->
        <div id="zh-pinyin-chart" class="lg:col-span-12 min-w-0"></div>

        <div class="lg:col-span-8 space-y-4">
          <div
            class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <h2 class="text-sm font-bold text-rose-600 dark:text-rose-400">4 Thanh điệu + Thanh nhẹ (Minh họa âm "ma")
            </h2>
            <div id="zh-py-tones" class="grid grid-cols-2 sm:grid-cols-5 gap-2"></div>
          </div>

          <div
            class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <h2 class="text-sm font-bold text-orange-600 dark:text-orange-400">21 Thanh mẫu (Âm đầu)</h2>
            <div id="zh-py-initials" class="grid grid-cols-4 sm:grid-cols-7 gap-2"></div>
          </div>

          <div
            class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <h2 class="text-sm font-bold text-emerald-600 dark:text-emerald-400">Vận mẫu phổ biến (Âm vần)</h2>
            <div id="zh-py-finals" class="grid grid-cols-4 sm:grid-cols-7 gap-2"></div>
          </div>

          <div
            class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
            <h2 class="text-sm font-bold">3 quy tắc biến điệu hay gặp nhất</h2>
            <div id="zh-py-sandhi" class="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300"></div>
          </div>
        </div>

        <aside
          class="lg:col-span-4 lg:sticky lg:top-20 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-rose-200/80 dark:border-rose-900/70 shadow-sm">
          <div id="zh-py-detail" class="space-y-3"></div>
        </aside>
      </div>
    </section>
  </main>

  <!-- ĐIỀU HƯỚNG DƯỚI CÙNG (MOBILE) -->
  <nav
    class="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center justify-around">
    <button type="button" data-zh-nav="roadmap" onclick="ZhApp.switchTab('roadmap')"
      class="zh-mob-btn px-3 py-1.5 rounded-xl text-xs font-semibold">Lộ trình</button>
    <button type="button" data-zh-nav="flashcards" onclick="ZhApp.switchTab('flashcards')"
      class="zh-mob-btn px-3 py-1.5 rounded-xl text-xs font-semibold">Từ vựng</button>
    <button type="button" data-zh-nav="pinyin" onclick="ZhApp.switchTab('pinyin')"
      class="zh-mob-btn px-3 py-1.5 rounded-xl text-xs font-semibold">Nghe &amp; Pinyin</button>
  </nav>

  <!-- MODAL BÀI HỌC -->
  <div id="zh-lesson-modal"
    class="hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    onclick="if(event.target===this) ZhApp.closeLesson()">
    <div
      class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
        <div>
          <span id="zh-modal-tag"
            class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300"></span>
          <h2 id="zh-modal-title" class="text-lg font-extrabold mt-1"></h2>
        </div>
        <button type="button" onclick="ZhApp.closeLesson()"
          class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">✕</button>
      </div>
      <div id="zh-modal-body" class="p-5 overflow-y-auto space-y-5 flex-1 text-sm"></div>
      <div class="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <button type="button" onclick="ZhApp.closeLesson()"
          class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-semibold">Đóng</button>
        <button type="button" id="zh-modal-done-btn"
          class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold">Đánh
          dấu hoàn thành</button>
      </div>
    </div>
  </div>

  <!-- TOAST -->
  <div id="zh-toast"
    class="hidden fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-xl">
  </div>

  <script>window.ACTIVE_COURSE = 'zh';</script>
  <script src="assets/js/course-switcher.js"></script>
  <script src="assets/js/neon-client.js"></script>
  <script>
    (function () {
      function getInitials(text) {
        var parts = String(text || 'HV').trim().split(/\s+/).filter(Boolean);
        if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        return (parts[0] || 'HV').slice(0, 2).toUpperCase();
      }

      function paintZhAuth(user, profile) {
        var pill = document.getElementById('zh-auth-pill');
        var avatar = document.getElementById('zh-auth-avatar');
        var dot = document.getElementById('zh-auth-dot');
        var label = document.getElementById('zh-auth-label');
        if (!pill || !avatar || !dot || !label) return;

        if (!user) {
          pill.className = 'px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 shrink-0 transition-colors';
          avatar.classList.add('hidden');
          avatar.classList.remove('inline-flex');
          dot.classList.remove('hidden');
          dot.className = 'w-2 h-2 rounded-full bg-slate-400 shrink-0';
          label.textContent = 'Đăng nhập';
          pill.title = 'Đăng nhập tài khoản';
          return;
        }

        var isAdmin = Boolean(profile && profile.role === 'admin');
        var name = isAdmin ? 'ADMIN' : ((profile && profile.display_name) || user.name || String(user.email || '').split('@')[0] || 'Học viên');

        dot.classList.add('hidden');
        avatar.classList.remove('hidden');
        avatar.textContent = isAdmin ? 'AD' : getInitials(name);
        label.textContent = name;
        pill.title = isAdmin ? 'Quản trị viên (ADMIN) — Bấm để quản lý / đăng xuất' : 'Học viên (' + (user.email || '') + ') — Bấm để đồng bộ / đăng xuất';

        if (isAdmin) {
          pill.className = 'px-2 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1.5 shrink-0 transition-colors';
          avatar.className = 'w-6 h-6 rounded-full bg-rose-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0';
        } else {
          pill.className = 'px-2 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 flex items-center gap-1.5 shrink-0 transition-colors';
          avatar.className = 'w-6 h-6 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0';
        }
      }

      async function syncZhAuth() {
        var client = window.NeonClient;
        if (!client) return;
        try {
          var sess = await client.refreshSession();
          paintZhAuth((sess && sess.user) || client.getUser(), client.getProfile());
        } catch (_) {
          paintZhAuth(client.getUser(), client.getProfile());
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncZhAuth, { once: true });
      } else {
        syncZhAuth();
      }
    })();
  </script>
  <script src="assets/js/zh/zh-data.js"></script>
  <script src="assets/js/zh/zh-speech.js"></script>
  <script src="assets/js/zh/zh-app.js"></script>
  <script src="assets/js/zh/zh-pinyin-chart.js"></script>
  <script defer src="assets/js/theme-sync.js"></script>
  <script defer src="assets/js/zh/zh-enhancer.js"></script>
  <script defer src="assets/js/study-hub.js"></script>
  <script>
    /* Bộ lọc & tìm kiếm độc lập cho Danh sách câu mẫu (không cần sửa zh-app.js) */
    (function () {
      var listEl = document.getElementById('zh-sh-list');
      var searchEl = document.getElementById('zh-sh-filter-input');
      var pillsWrap = document.getElementById('zh-sh-filter-pills');
      var badgeEl = document.getElementById('zh-sh-count-badge');
      var emptyEl = document.getElementById('zh-sh-filter-empty');
      if (!listEl || !searchEl || !pillsWrap) return;

      var activeStage = 'all';
      var ACTIVE_CLS = ['bg-rose-600', 'text-white'];
      var INACTIVE_CLS = [
        'bg-slate-100', 'dark:bg-slate-800',
        'text-slate-600', 'dark:text-slate-300',
        'hover:bg-slate-200', 'dark:hover:bg-slate-700'
      ];

      function normalize(str) {
        return String(str || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .trim();
      }

      function buildLookup() {
        var rows = (window.ZH_DATA && Array.isArray(window.ZH_DATA.shadowing))
          ? window.ZH_DATA.shadowing
          : [];
        var byId = Object.create(null);
        var byZh = Object.create(null);
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          if (row && row.id) byId[row.id] = row;
          if (row && row.zh) byZh[row.zh] = row;
        }
        return { byId: byId, byZh: byZh, rows: rows };
      }

      function resolveItem(btn, lookup) {
        var onclick = btn.getAttribute('onclick') || '';
        var match = onclick.match(/selectShadowById\(['"]([^'"]+)['"]\)/);
        if (match && lookup.byId[match[1]]) return lookup.byId[match[1]];
        var text = btn.textContent || '';
        for (var i = 0; i < lookup.rows.length; i++) {
          var item = lookup.rows[i];
          if (item && item.zh && text.indexOf(item.zh) !== -1) return item;
        }
        return null;
      }

      function applyFilter() {
        var lookup = buildLookup();
        var query = normalize(searchEl.value);
        var children = listEl.children;
        var total = children.length;
        var visible = 0;

        for (var i = 0; i < total; i++) {
          var btn = children[i];
          var item = resolveItem(btn, lookup);
          var rawText = btn.textContent || '';
          var stageMatch = rawText.match(/HSK\s*([1-4])/i);
          var stage = item ? String(item.stage) : (stageMatch ? stageMatch[1] : '0');
          var stageOk = activeStage === 'all' || stage === activeStage;

          var hay = rawText;
          if (item) {
            hay += ' ' + (item.zh || '') + ' ' + (item.py || '') + ' ' + (item.vi || '') + ' ' + (item.cat || '') + ' hsk ' + item.stage;
          }
          var queryOk = !query || normalize(hay).indexOf(query) !== -1;

          var show = stageOk && queryOk;
          btn.style.display = show ? '' : 'none';
          if (show) visible++;
        }

        if (badgeEl) {
          badgeEl.textContent = (visible === total ? total + ' câu' : visible + ' / ' + total + ' câu');
        }
        if (emptyEl) {
          emptyEl.classList.toggle('hidden', !(total > 0 && visible === 0));
        }
      }

      function setStage(stage) {
        activeStage = stage;
        var buttons = pillsWrap.querySelectorAll('[data-sh-stage]');
        for (var i = 0; i < buttons.length; i++) {
          var b = buttons[i];
          var on = b.getAttribute('data-sh-stage') === stage;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          for (var a = 0; a < ACTIVE_CLS.length; a++) b.classList.toggle(ACTIVE_CLS[a], on);
          for (var j = 0; j < INACTIVE_CLS.length; j++) b.classList.toggle(INACTIVE_CLS[j], !on);
        }
        applyFilter();
      }

      pillsWrap.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sh-stage]');
        if (!btn) return;
        setStage(btn.getAttribute('data-sh-stage') || 'all');
      });
      searchEl.addEventListener('input', applyFilter);

      var observer = new MutationObserver(applyFilter);
      observer.observe(listEl, { childList: true });

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyFilter, { once: true });
      } else {
        applyFilter();
      }
    })();
  </script>
</body>

</html>