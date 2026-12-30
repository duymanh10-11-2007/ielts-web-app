(function () {
    if (window.__THEME_SYNC_INIT__) return;
    window.__THEME_SYNC_INIT__ = true;

    var SHARED_KEY = 'app_dark_mode';

    function writeDarkStateToStorage(isDark) {
        var flag = isDark ? '1' : '0';
        try {
            localStorage.setItem(SHARED_KEY, flag);
            localStorage.setItem('zh_dark_mode', flag);
            localStorage.setItem('jp_dark_mode', flag);

            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (!k || k.indexOf('ielts_') !== 0) continue;
                var raw = localStorage.getItem(k);
                if (!raw || raw.charAt(0) !== '{') continue;
                try {
                    var parsed = JSON.parse(raw);
                    if (parsed && parsed.settings && typeof parsed.settings.darkMode === 'boolean') {
                        if (parsed.settings.darkMode !== isDark) {
                            parsed.settings.darkMode = isDark;
                            localStorage.setItem(k, JSON.stringify(parsed));
                        }
                    }
                } catch (err) { }
            }
        } catch (e) { }
    }

    function applyDomTheme(isDark) {
        var html = document.documentElement;
        html.classList.toggle('dark', isDark);
        var moon = document.getElementById('icon-moon');
        var sun = document.getElementById('icon-sun');
        if (moon && sun) {
            moon.classList.toggle('hidden', isDark);
            sun.classList.toggle('hidden', !isDark);
        }
    }

    // Bắt nút đổi sáng/tối dùng chung trên các trang EN, ZH và JP
    document.addEventListener('click', function (e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        var btn = e.target.closest('#theme-toggle-btn, [onclick*="toggleDarkMode"]');
        if (!btn) return;
        setTimeout(function () {
            var isDark = document.documentElement.classList.contains('dark');
            writeDarkStateToStorage(isDark);
        }, 0);
    });

    // Nếu mở 2 tab cùng lúc, bật tối tab này tab kia đổi theo ngay
    window.addEventListener('storage', function (e) {
        if (e.key !== SHARED_KEY || (e.newValue !== '0' && e.newValue !== '1')) return;
        var isDark = e.newValue === '1';
        applyDomTheme(isDark);
    });
})();