(() => {
  // Mã SHA-256 của mật khẩu mặc định: Admin@2026
  // Hãy thay chuỗi này bằng mã SHA-256 của mật khẩu riêng của bạn (xem bước 4)
  const ADMIN_PASSWORD_HASH =
    'a36aef5a11c4073fbe60314fc9df530a9d5f986533594d1f5190742ff9e0e408';

  const SESSION_KEY = 'ielts_path_admin_unlocked';
  const FAILS_KEY = 'ielts_path_admin_fails';
  const LOCK_UNTIL_KEY = 'ielts_path_admin_lock_until';
  const MAX_FAILS = 5;
  const COOLDOWN_MS = 30 * 1000; // Khóa tạm 30 giây nếu nhập sai 5 lần

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const buffer = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buffer)]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function isUnlocked() {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  }

  function showError(msg) {
    const el = document.getElementById('admin-error-msg');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('hidden', !msg);
  }

  function updateView() {
    const lockScreen = document.getElementById('admin-lock-screen');
    const protectedContent = document.getElementById('admin-protected-content');
    const adminToolbar = document.getElementById('admin-session-toolbar');
    if (!lockScreen || !protectedContent) return;

    if (isUnlocked()) {
      lockScreen.classList.add('hidden');
      protectedContent.classList.remove('hidden');
      if (adminToolbar) adminToolbar.classList.remove('hidden');
    } else {
      lockScreen.classList.remove('hidden');
      protectedContent.classList.add('hidden');
      if (adminToolbar) adminToolbar.classList.add('hidden');
    }
  }

  function lock() {
    sessionStorage.removeItem(SESSION_KEY);
    const input = document.getElementById('admin-password-input');
    if (input) input.value = '';
    showError('');
    updateView();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const lockUntil = Number(sessionStorage.getItem(LOCK_UNTIL_KEY) || 0);
    if (Date.now() < lockUntil) {
      const waitSec = Math.ceil((lockUntil - Date.now()) / 1000);
      showError(`Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau ${waitSec} giây.`);
      return;
    }

    if (!window.crypto || !window.crypto.subtle) {
      showError(
        'Trình duyệt không hỗ trợ xác thực tại file cục bộ. Hãy chạy qua HTTPS (Render) hoặc localhost.'
      );
      return;
    }

    const input = document.getElementById('admin-password-input');
    const password = (input ? input.value : '').trim();
    if (!password) {
      showError('Vui lòng nhập mật khẩu ADMIN.');
      return;
    }

    const hash = await sha256Hex(password);
    if (hash === ADMIN_PASSWORD_HASH) {
      sessionStorage.setItem(SESSION_KEY, '1');
      sessionStorage.removeItem(FAILS_KEY);
      sessionStorage.removeItem(LOCK_UNTIL_KEY);
      if (input) input.value = '';
      showError('');
      updateView();
    } else {
      const fails = Number(sessionStorage.getItem(FAILS_KEY) || 0) + 1;
      sessionStorage.setItem(FAILS_KEY, String(fails));
      if (fails >= MAX_FAILS) {
        sessionStorage.setItem(LOCK_UNTIL_KEY, String(Date.now() + COOLDOWN_MS));
        sessionStorage.removeItem(FAILS_KEY);
        showError('Nhập sai 5 lần liên tiếp. Tạm khóa đăng nhập trong 30 giây.');
      } else {
        showError(
          `Mật khẩu không đúng. Chỉ có ADMIN mới có quyền đăng nhập vào mục Dữ liệu (còn ${MAX_FAILS - fails} lần thử).`
        );
      }
      if (input) input.select();
    }
  }

  function init() {
    const form = document.getElementById('admin-login-form');
    const toggleBtn = document.getElementById('admin-toggle-pw');
    const lockBtn = document.getElementById('admin-lock-btn');
    const input = document.getElementById('admin-password-input');

    if (form && !form.dataset.bound) {
      form.addEventListener('submit', handleSubmit);
      form.dataset.bound = '1';
    }

    if (toggleBtn && input && !toggleBtn.dataset.bound) {
      toggleBtn.addEventListener('click', () => {
        const isPw = input.type === 'password';
        input.type = isPw ? 'text' : 'password';
        toggleBtn.textContent = isPw ? 'Ẩn' : 'Hiện';
      });
      toggleBtn.dataset.bound = '1';
    }

    if (lockBtn && !lockBtn.dataset.bound) {
      lockBtn.addEventListener('click', lock);
      lockBtn.dataset.bound = '1';
    }

    updateView();
  }

  window.AdminLock = { init, lock, isUnlocked, updateView };
  document.addEventListener('DOMContentLoaded', init);
})();