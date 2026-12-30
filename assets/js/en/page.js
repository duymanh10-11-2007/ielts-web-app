(function () {
      function scrollWithHeaderOffset(el) {
        if (!el) return;
        const header = document.querySelector('body > header');
        const offset = (header ? header.getBoundingClientRect().height : 64) + 16;
        const top = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }

      document.addEventListener('click', function (e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const btn = e.target.closest('#roadmap-stage-pills button');
        if (!btn) return;

        // Đọc nhãn trước khi roadmap.js vẽ lại các nút
        const label = (btn.textContent || '').trim().toLowerCase();
        const isAll = label.includes('tất cả');
        const isStage = /chặng\s*\d+/i.test(label);
        if (!isAll && !isStage) return;

        // Đợi roadmap.js lọc và render lại bài học rồi mới cuộn
        setTimeout(function () {
          const roadmapTab = document.getElementById('tab-roadmap');
          if (!roadmapTab || roadmapTab.classList.contains('hidden')) return;

          if (isAll) {
            scrollWithHeaderOffset(roadmapTab);
          } else {
            const container = document.getElementById('roadmap-container');
            scrollWithHeaderOffset(container);
          }
        }, 80);
      }, true);
    })();
