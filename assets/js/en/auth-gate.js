/* Quản lý cổng đăng nhập: ẩn nội dung bài học với khách chưa đăng nhập */
(function () {
  var HTML = document.documentElement;
  var manualState = null;

  function detectLoggedInFromDom() {
    var dot = document.getElementById('auth-header-dot');
    var profile = document.getElementById('auth-panel-profile');
    var profileEmail = document.getElementById('auth-profile-email');

    var hasActiveDot =
      dot &&
      !dot.classList.contains('bg-slate-400') &&
      (dot.classList.contains('bg-emerald-500') ||
        dot.classList.contains('bg-emerald-400') ||
        dot.classList.contains('bg-green-500') ||
        dot.classList.contains('bg-amber-400') ||
        dot.classList.contains('bg-amber-500'));

    var hasVisibleProfile = profile && !profile.classList.contains('hidden');
    var hasProfileEmail =
      profileEmail && profileEmail.textContent.trim().indexOf('@') !== -1;

    return Boolean(hasActiveDot || hasVisibleProfile || hasProfileEmail);
  }

  function applyAuthGate(isLoggedIn) {
    var wasGuest = HTML.classList.contains('auth-guest');
    if (isLoggedIn) {
      HTML.classList.remove('auth-guest');
      HTML.classList.add('auth-user');
      if (wasGuest) window.scrollTo(0, 0);
    } else {
      HTML.classList.add('auth-guest');
      HTML.classList.remove('auth-user');
      if (!wasGuest) window.scrollTo(0, 0);
    }
  }

  function syncGate() {
    if (manualState !== null) {
      applyAuthGate(manualState);
      return;
    }
    if (window.__AUTH_PENDING__ === true) {
      return;
    }
    applyAuthGate(detectLoggedInFromDom());
  }

  // Hook để admin-lock.js / neon-client.js đồng bộ trạng thái tức thì
  window.setAppAuthGate = function (isLoggedIn) {
    window.__AUTH_PENDING__ = false;
    manualState = Boolean(isLoggedIn);
    applyAuthGate(manualState);
  };

  window.isAppGuest = function () {
    return HTML.classList.contains('auth-guest');
  };

  // Mở modal đăng nhập / đăng ký từ các nút trên Landing Page
  window.lpOpenAuth = function (mode) {
    var target = mode === 'signup' || mode === 'otp' ? mode : 'login';
    if (typeof window.openAuthModal === 'function') {
      window.openAuthModal(target);
    }
    if (typeof window.setAuthTab === 'function') {
      window.setAuthTab(target);
    }
  };

  // Cuộn mượt tới từng mục trên Landing Page
  window.lpScrollTo = function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    var header = document.getElementById('lp-header');
    var offset = (header ? header.getBoundingClientRect().height : 64) + 12;
    var top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  function bootGate() {
    syncGate();

    var targets = [
      document.getElementById('auth-header-dot'),
      document.getElementById('auth-panel-profile'),
      document.getElementById('auth-profile-email')
    ].filter(Boolean);

    if (window.MutationObserver && targets.length) {
      var observer = new MutationObserver(syncGate);
      targets.forEach(function (el) {
        observer.observe(el, {
          attributes: true,
          attributeFilter: ['class'],
          childList: true,
          characterData: true,
          subtree: true
        });
      });
    }

    // Bảo vệ thêm: nếu khách cố gọi openLessonModal qua console thì mở popup đăng nhập
    if (typeof window.openLessonModal === 'function') {
      var origOpenLesson = window.openLessonModal;
      window.openLessonModal = function () {
        if (window.isAppGuest()) {
          window.lpOpenAuth('login');
          return;
        }
        return origOpenLesson.apply(this, arguments);
      };
    }

    // Kiểm tra dự phòng & tự thoát trạng thái chờ sau 6 giây nếu mạng treo
    var checks = 0;
    var timer = setInterval(function () {
      checks += 1;
      if (checks >= 20) {
        if (window.__AUTH_PENDING__ === true && manualState === null) {
          window.__AUTH_PENDING__ = false;
        }
        clearInterval(timer);
      }
      syncGate();
    }, 300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootGate, { once: true });
  } else {
    bootGate();
  }
})();