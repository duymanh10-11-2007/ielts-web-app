(function () {
  const COURSES = [
    {
      id: 'en',
      label: 'Tiếng Anh',
      sub: 'IELTS 0 → 6.5',
      badge: 'EN',
      href: 'index.html?app=1', // Đổi thành 'index.html?app=1' nếu bạn đổi tên file trang chủ trên Render
      badgeClass: 'bg-indigo-600 text-white'
    },
    {
      id: 'zh',
      label: 'Tiếng Trung',
      sub: 'HSK 1 → 4',
      badge: 'ZH',
      href: 'zh.html',
      badgeClass: 'bg-rose-600 text-white'
    },
    {
      id: 'jp',
      label: 'Tiếng Nhật',
      sub: 'Japanese · N5 cơ bản',
      badge: 'JP',
      href: 'jp.html',
      badgeClass: 'bg-red-600 text-white'
    }
  ];

  function getActiveCourse() {
    if (window.ACTIVE_COURSE) {
      return COURSES.find((c) => c.id === window.ACTIVE_COURSE) || COURSES[0];
    }
    const page = window.location.pathname.split('/').pop().toLowerCase();
    const pageCourse = page === 'zh.html' ? 'zh' : page === 'jp.html' ? 'jp' : 'en';
    return COURSES.find((c) => c.id === pageCourse) || COURSES[0];
  }

  function renderSwitcher() {
    const slot = document.getElementById('course-switcher-slot');
    if (!slot) return;

    const current = getActiveCourse();

    slot.innerHTML = `
      <div class="relative shrink-0" id="course-switcher-root">
        <button
          id="course-switcher-btn"
          type="button"
          aria-haspopup="listbox"
          aria-expanded="false"
          title="Chuyển khóa học / ngôn ngữ"
          class="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
        >
          <span class="w-6 h-6 rounded-lg ${current.badgeClass} text-[10px] font-extrabold flex items-center justify-center shrink-0">
            ${current.badge}
          </span>
          <span class="hidden xl:inline text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
            ${current.label}
          </span>
          <svg id="course-switcher-chevron" class="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 transition-transform duration-150 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        <div
          id="course-switcher-menu"
          role="listbox"
          aria-label="Chọn ngôn ngữ học"
          class="hidden absolute left-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/10 dark:shadow-black/40 p-1.5 z-50"
        >
          <div class="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Khóa học của bạn
          </div>
          ${COURSES.map((course) => {
      const isActive = course.id === current.id;
      return `
              <button
                type="button"
                role="option"
                aria-selected="${isActive ? 'true' : 'false'}"
                data-course-id="${course.id}"
                class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${isActive
          ? 'bg-slate-100 dark:bg-slate-800'
          : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
        }"
              >
                <span class="w-8 h-8 rounded-xl ${course.badgeClass} text-xs font-extrabold flex items-center justify-center shrink-0">
                  ${course.badge}
                </span>
                <div class="min-w-0 flex-1 leading-tight">
                  <div class="text-sm font-bold text-slate-900 dark:text-white truncate">${course.label}</div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${course.sub}</div>
                </div>
                ${isActive
          ? '<svg class="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>'
          : ''
        }
              </button>
            `;
    }).join('')}
        </div>
      </div>
    `;

    const root = document.getElementById('course-switcher-root');
    const btn = document.getElementById('course-switcher-btn');
    const menu = document.getElementById('course-switcher-menu');
    const chevron = document.getElementById('course-switcher-chevron');

    function setOpen(open) {
      menu.classList.toggle('hidden', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      chevron.classList.toggle('rotate-180', open);
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(menu.classList.contains('hidden'));
    });

    menu.querySelectorAll('[data-course-id]').forEach((item) => {
      item.addEventListener('click', () => {
        const target = COURSES.find((c) => c.id === item.getAttribute('data-course-id'));
        if (!target) return;

        try {
          localStorage.setItem('active_course', target.id);
        } catch (_) { }

        setOpen(false);
        if (target.id !== current.id) {
          window.location.href = target.href;
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!root.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderSwitcher, { once: true });
  } else {
    renderSwitcher();
  }
})();