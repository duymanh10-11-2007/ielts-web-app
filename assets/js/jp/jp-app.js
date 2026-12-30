/* Japanese Path bootstrap. The provided project did not include Japanese course content. */
(function () {
  'use strict';
  const button = document.getElementById('jp-theme-toggle');
  if (!button) return;

  button.addEventListener('click', function () {
    const isDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('app_dark_mode', isDark ? '1' : '0');
      localStorage.setItem('zh_dark_mode', isDark ? '1' : '0');
    } catch (_) {}
  });
})();
