function bootstrapApp() {
  try {
    loadState();
    initDarkMode();
    renderSpeedButtons();
    renderAccentButtons();
    initVoices();
    initFlashcardSwipe();
    renderStats();
    renderDailyGoalStrip();
    renderRoadmap();
    spTimerMode = 'speak';
    configureTimerButtonsForPart();
    resetSpeakingTimer(true);

    if (window.AdminLock && typeof window.AdminLock.init === 'function') {
      window.AdminLock.init();
    }
    if (typeof initNeonIntegration === 'function') {
      initNeonIntegration();
    }
  } catch (err) {
    console.error('Lỗi khởi tạo ứng dụng:', err);
    const box = document.getElementById('runtime-error-banner');
    const txt = document.getElementById('runtime-error-text');
    if (box && txt) {
      txt.textContent = 'Không thể khởi chạy đầy đủ: ' + (err && err.message ? err.message : String(err));
      box.classList.remove('hidden');
    }
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}