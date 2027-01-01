/* =====================================================================
   NEON AUTH + ADMIN GUARD + CLOUD SYNC (thay thế mật khẩu client cũ)
===================================================================== */
(() => {
  'use strict';

  const LAST_USER_KEY = 'ielts_neon_last_user';
  const AUTH_ACTIVE_KEY = 'ielts_auth_active';
  const SYNC_DEBOUNCE_MS = 1500;

  let currentAuthTab = 'login';
  let pendingResetToken = '';
  let cloudSyncTimer = null;
  let cloudSyncSuspended = false;
  let lastSyncText = '';
  function syncAuthGateState(isLoggedIn) {
    try {
      if (isLoggedIn) localStorage.setItem(AUTH_ACTIVE_KEY, '1');
      else localStorage.removeItem(AUTH_ACTIVE_KEY);
    } catch { }
    window.__AUTH_PENDING__ = false;
    if (typeof window.setAppAuthGate === 'function') {
      window.setAppAuthGate(Boolean(isLoggedIn));
    }
  }

  function getClient() {
    return window.NeonClient || null;
  }

  function isUnlocked() {
    const client = getClient();
    return Boolean(client && client.isAdmin());
  }

  function setAuthFeedback(msg, kind = 'error') {
    const el = document.getElementById('auth-feedback');
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.classList.add('hidden');
      return;
    }
    const styles = {
      error: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800',
      success: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
      info: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
    };
    el.className = `rounded-xl px-3 py-2 text-xs font-medium ${styles[kind] || styles.info}`;
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function setSyncLabel(text) {
    lastSyncText = text || '';
    const profileSync = document.getElementById('auth-profile-sync');
    const toolbarSync = document.getElementById('admin-sync-status');
    if (profileSync) profileSync.textContent = lastSyncText;
    if (toolbarSync) toolbarSync.textContent = lastSyncText ? `• ${lastSyncText}` : '';
  }

  function formatTimeNow() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function setButtonLoading(btnId, loading, loadingLabel) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.origText) btn.dataset.origText = btn.textContent;
      btn.disabled = true;
      btn.classList.add('opacity-70', 'cursor-wait');
      if (loadingLabel) btn.textContent = loadingLabel;
    } else {
      btn.disabled = false;
      btn.classList.remove('opacity-70', 'cursor-wait');
      if (btn.dataset.origText) btn.textContent = btn.dataset.origText;
    }
  }

  const EYE_ICON_SVG = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_OFF_ICON_SVG = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.584 10.587A2 2 0 0 0 13.414 13.417M9.88 5.09A9.97 9.97 0 0 1 12 5c4.478 0 8.268 2.943 9.542 7a9.98 9.98 0 0 1-4.132 5.411M6.228 6.228A9.98 9.98 0 0 0 2.458 12c1.274 4.057 5.064 7 9.542 7 1.32 0 2.586-.256 3.748-.722"/></svg>`;

  function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    if (!btn) return;
    const label = show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    if (btn.querySelector('svg')) {
      btn.innerHTML = show ? EYE_OFF_ICON_SVG : EYE_ICON_SVG;
    } else {
      btn.textContent = show ? 'Ẩn' : 'Hiện';
    }
  }

  // -------------------- PASSWORD STRENGTH VALIDATION --------------------
  const PASSWORD_RULES = [
    {
      key: 'minLength',
      label: 'Tối thiểu 8 ký tự (khuyến khích ≥ 12 để Rất mạnh)',
      shortLabel: 'tối thiểu 8 ký tự',
      test: (pw) => pw.length >= 8
    },
    {
      key: 'startsUpper',
      label: 'Bắt đầu bằng chữ cái in hoa (A–Z)',
      shortLabel: 'bắt đầu bằng chữ cái in hoa (A–Z)',
      test: (pw) => /^[A-Z]/.test(pw)
    },
    {
      key: 'hasLower',
      label: 'Có ít nhất 1 chữ cái viết thường (a–z)',
      shortLabel: 'có ít nhất 1 chữ cái viết thường (a–z)',
      test: (pw) => /[a-z]/.test(pw)
    },
    {
      key: 'hasNumber',
      label: 'Có ít nhất 1 chữ số (0–9)',
      shortLabel: 'có ít nhất 1 chữ số (0–9)',
      test: (pw) => /[0-9]/.test(pw)
    },
    {
      key: 'hasSpecial',
      label: 'Có ít nhất 1 ký tự đặc biệt (! @ # $ % ^ & * ...)',
      shortLabel: 'có ít nhất 1 ký tự đặc biệt',
      test: (pw) => /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/.test(pw)
    },
    {
      key: 'noSpaceAscii',
      label: 'Không chứa khoảng trắng & không dấu tiếng Việt (chuẩn ASCII)',
      shortLabel: 'không chứa khoảng trắng hoặc ký tự tiếng Việt có dấu',
      test: (pw) => pw.length > 0 && !/\s/.test(pw) && /^[\x21-\x7E]+$/.test(pw)
    }
  ];

  function evaluatePasswordStrength(rawPassword) {
    const pw = String(rawPassword || '');
    const results = PASSWORD_RULES.map((rule) => ({
      key: rule.key,
      label: rule.label,
      shortLabel: rule.shortLabel,
      passed: rule.test(pw)
    }));
    const passedCount = results.filter((r) => r.passed).length;
    const allValid = passedCount === PASSWORD_RULES.length;
    const hasForbidden = pw.length > 0 && (/\s/.test(pw) || !/^[\x21-\x7E]+$/.test(pw));

    let strength = {
      level: 0,
      label: '',
      width: '0%',
      barClass: 'bg-slate-200 dark:bg-slate-700',
      textClass: 'text-slate-400 dark:text-slate-500'
    };

    if (pw.length > 0) {
      if (allValid && pw.length >= 12) {
        strength = {
          level: 4,
          label: 'Rất mạnh',
          width: '100%',
          barClass: 'bg-emerald-600',
          textClass: 'text-emerald-700 dark:text-emerald-400'
        };
      } else if (allValid) {
        strength = {
          level: 3,
          label: 'Mạnh',
          width: '75%',
          barClass: 'bg-emerald-500',
          textClass: 'text-emerald-600 dark:text-emerald-400'
        };
      } else if (!hasForbidden && passedCount >= 4) {
        strength = {
          level: 2,
          label: 'Trung bình',
          width: '50%',
          barClass: 'bg-amber-500',
          textClass: 'text-amber-600 dark:text-amber-400'
        };
      } else {
        strength = {
          level: 1,
          label: 'Yếu',
          width: '25%',
          barClass: 'bg-rose-500',
          textClass: 'text-rose-600 dark:text-rose-400'
        };
      }
    }

    return { password: pw, results, passedCount, allValid, hasForbidden, strength };
  }

  function getPasswordValidationError(rawPassword) {
    const evalRes = evaluatePasswordStrength(rawPassword);
    if (evalRes.allValid) return '';
    const unmet = evalRes.results.filter((r) => !r.passed).map((r) => r.shortLabel);
    return `Mật khẩu chưa đạt yêu cầu: ${unmet.join(', ')}.`;
  }

  function renderPasswordStrengthWidget(containerId, evalRes) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const isEmpty = evalRes.password.length === 0;
    const { strength, results } = evalRes;

    const meterLabel = isEmpty ? 'Chưa nhập mật khẩu' : strength.label;
    const listHtml = results.map((r) => {
      let icon = '○';
      let colorClass = 'text-slate-500 dark:text-slate-400';
      if (r.passed) {
        icon = '✓';
        colorClass = 'text-emerald-600 dark:text-emerald-400 font-medium';
      } else if (!isEmpty) {
        icon = '✕';
        colorClass = r.key === 'noSpaceAscii'
          ? 'text-rose-600 dark:text-rose-400 font-semibold'
          : 'text-rose-500 dark:text-rose-400';
      }
      return `<li class="flex items-start gap-1.5 text-[11px] leading-snug ${colorClass}"><span class="w-3 shrink-0 text-center font-bold" aria-hidden="true">${icon}</span><span>${r.label}</span></li>`;
    }).join('');

    el.innerHTML = `
      <div class="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/50 p-2.5 space-y-2">
        <div class="space-y-1">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-medium text-slate-500 dark:text-slate-400">Độ mạnh mật khẩu</span>
            <span class="font-bold ${strength.textClass}">${meterLabel}</span>
          </div>
          <div class="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-200 ${strength.barClass}" style="width: ${strength.width};"></div>
          </div>
        </div>
        <ul class="space-y-1">${listHtml}</ul>
      </div>
    `;
  }

  function updateSignupPasswordUI() {
    const input = document.getElementById('auth-signup-password');
    const submitBtn = document.getElementById('auth-signup-submit');
    const evalRes = evaluatePasswordStrength(input ? input.value : '');
    renderPasswordStrengthWidget('auth-signup-strength', evalRes);
    if (submitBtn && !submitBtn.classList.contains('cursor-wait')) {
      submitBtn.disabled = !evalRes.allValid;
    }
  }

  function updateResetPasswordUI() {
    const pwInput = document.getElementById('auth-reset-password');
    const confirmInput = document.getElementById('auth-reset-confirm');
    const submitBtn = document.getElementById('auth-reset-submit');
    const hintEl = document.getElementById('auth-reset-match-hint');
    const pw = pwInput ? pwInput.value : '';
    const confirm = confirmInput ? confirmInput.value : '';
    const evalRes = evaluatePasswordStrength(pw);

    renderPasswordStrengthWidget('auth-reset-strength', evalRes);

    const isMatch = confirm.length > 0 && confirm === pw;
    if (hintEl) {
      if (confirm.length === 0) {
        hintEl.textContent = '';
        hintEl.className = 'hidden mt-1.5 text-[11px] font-medium';
      } else if (isMatch) {
        hintEl.textContent = '✓ Mật khẩu xác nhận khớp';
        hintEl.className = 'mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400';
      } else {
        hintEl.textContent = '✕ Mật khẩu xác nhận chưa khớp';
        hintEl.className = 'mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400';
      }
    }

    if (submitBtn && !submitBtn.classList.contains('cursor-wait')) {
      submitBtn.disabled = !(evalRes.allValid && isMatch);
    }
  }

  function bindPasswordStrengthInputs() {
    const signupPw = document.getElementById('auth-signup-password');
    if (signupPw && !signupPw.dataset.pwBound) {
      signupPw.addEventListener('input', updateSignupPasswordUI);
      signupPw.dataset.pwBound = '1';
    }
    const resetPw = document.getElementById('auth-reset-password');
    if (resetPw && !resetPw.dataset.pwBound) {
      resetPw.addEventListener('input', updateResetPasswordUI);
      resetPw.dataset.pwBound = '1';
    }
    const resetConfirm = document.getElementById('auth-reset-confirm');
    if (resetConfirm && !resetConfirm.dataset.pwBound) {
      resetConfirm.addEventListener('input', updateResetPasswordUI);
      resetConfirm.dataset.pwBound = '1';
    }
    updateSignupPasswordUI();
    updateResetPasswordUI();
  }

  // -------------------- HEADER & ADMIN VIEW --------------------
  function updateHeaderAuthUI() {
    const dot = document.getElementById('auth-header-dot');
    const label = document.getElementById('auth-header-label');
    const client = getClient();
    const user = client && client.getUser();
    const profile = client && client.getProfile();

    if (!dot || !label) return;
    if (!user) {
      dot.className = 'w-2 h-2 rounded-full bg-slate-400 shrink-0';
      label.textContent = 'Đăng nhập';
      return;
    }
    if (profile && profile.role === 'admin') {
      dot.className = 'w-2 h-2 rounded-full bg-amber-400 shrink-0';
      label.textContent = 'ADMIN';
      return;
    }
    dot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
    label.textContent = (profile && profile.display_name) || user.name || user.email.split('@')[0];
  }

  function updateView() {
    const lockScreen = document.getElementById('admin-lock-screen');
    const protectedContent = document.getElementById('admin-protected-content');
    const adminToolbar = document.getElementById('admin-session-toolbar');
    const client = getClient();
    const user = client && client.getUser();
    const profile = client && client.getProfile();

    updateHeaderAuthUI();

    if (!lockScreen || !protectedContent) return;

    if (isUnlocked()) {
      lockScreen.classList.add('hidden');
      protectedContent.classList.remove('hidden');
      if (adminToolbar) adminToolbar.classList.remove('hidden');
      const txt = document.getElementById('admin-toolbar-text');
      if (txt && user) txt.textContent = `Đã đăng nhập ADMIN: ${user.email}`;
      if (typeof renderDataSummary === 'function') renderDataSummary();
      if (typeof renderDailyGoalInputs === 'function') renderDailyGoalInputs();
      if (typeof renderCustomItemsManager === 'function') renderCustomItemsManager();
      return;
    }

    lockScreen.classList.remove('hidden');
    protectedContent.classList.add('hidden');
    if (adminToolbar) adminToolbar.classList.add('hidden');

    const badge = document.getElementById('admin-lock-badge');
    const title = document.getElementById('admin-lock-title');
    const desc = document.getElementById('admin-lock-desc');
    const actions = document.getElementById('admin-lock-actions');

    if (user && actions) {
      if (badge) badge.textContent = 'Không đủ quyền';
      if (title) title.textContent = 'Tài khoản này là Học viên (member)';
      if (desc) {
        desc.textContent = `Bạn đang đăng nhập bằng ${user.email} (${(profile && profile.role) || 'member'}). Chỉ tài khoản ADMIN mới được chỉnh sửa hoặc xuất bản dữ liệu chung.`;
      }
      actions.innerHTML = `
        <button type="button" onclick="handleSignOut()" class="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors">
          Đăng xuất / Đổi tài khoản
        </button>
      `;
    } else if (actions) {
      if (badge) badge.textContent = 'Khu vực bị giới hạn';
      if (title) title.textContent = 'Chỉ tài khoản ADMIN mới có quyền truy cập';
      if (desc) {
        desc.textContent = 'Vui lòng đăng nhập bằng tài khoản quản trị viên trên Neon để quản lý và đồng bộ dữ liệu bài học cho toàn bộ học viên.';
      }
      actions.innerHTML = `
        <button type="button" onclick="openAuthModal('login')" class="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors">
          Đăng nhập tài khoản ADMIN
        </button>
      `;
    }
  }

  // -------------------- AUTH MODAL --------------------
  function setAuthModalTitle(text) {
    const titleEl = document.getElementById('auth-modal-title');
    if (titleEl) titleEl.textContent = text || 'Tài khoản & Đồng bộ';
  }

  function stripResetParamsFromUrl() {
    try {
      const url = new URL(window.location.href);
      let changed = false;
      ['token', 'error'].forEach((k) => {
        if (url.searchParams.has(k)) {
          url.searchParams.delete(k);
          changed = true;
        }
      });
      if (changed) {
        const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
        window.history.replaceState({}, '', clean);
      }
    } catch { }
  }

  function hideAllAuthPanels() {
    ['login', 'signup', 'otp', 'forgot', 'reset', 'profile'].forEach((p) => {
      document.getElementById(`auth-panel-${p}`)?.classList.add('hidden');
    });
  }

  function setAuthTab(tab) {
    currentAuthTab = tab;
    const tabs = ['login', 'signup', 'otp'];
    tabs.forEach((t) => {
      const btn = document.getElementById(`auth-tab-${t}`);
      const panel = document.getElementById(`auth-panel-${t}`);
      const active = t === tab;
      if (btn) {
        btn.className = active
          ? 'py-1.5 rounded-lg transition-all bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
          : 'py-1.5 rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
      }
      if (panel) panel.classList.toggle('hidden', !active);
    });
    ['forgot', 'reset', 'profile'].forEach((p) => {
      document.getElementById(`auth-panel-${p}`)?.classList.add('hidden');
    });
    document.getElementById('auth-tab-bar')?.classList.remove('hidden');
    setAuthModalTitle('Tài khoản & Đồng bộ');
    if (tab === 'signup') updateSignupPasswordUI();
  }

  function openForgotPasswordView() {
    setAuthFeedback('');
    const fileWarn = document.getElementById('auth-file-warning');
    if (fileWarn) fileWarn.classList.toggle('hidden', window.location.protocol !== 'file:');

    const loginEmail = (document.getElementById('auth-login-email')?.value || '').trim();
    const forgotEmail = document.getElementById('auth-forgot-email');
    if (forgotEmail && loginEmail && !forgotEmail.value.trim()) {
      forgotEmail.value = loginEmail;
    }

    currentAuthTab = 'forgot';
    document.getElementById('auth-tab-bar')?.classList.add('hidden');
    hideAllAuthPanels();
    document.getElementById('auth-panel-forgot')?.classList.remove('hidden');
    setAuthModalTitle('Quên mật khẩu');

    if (typeof prepareModalOpen === 'function') {
      prepareModalOpen('auth-modal', 'auth-forgot-email');
    } else {
      document.getElementById('auth-modal')?.classList.remove('hidden');
      forgotEmail?.focus();
    }
  }

  function openResetPasswordView({ token = '', errorCode = '' } = {}) {
    setAuthFeedback('');
    const fileWarn = document.getElementById('auth-file-warning');
    if (fileWarn) fileWarn.classList.toggle('hidden', window.location.protocol !== 'file:');

    pendingResetToken = String(token || '').trim();
    currentAuthTab = 'reset';
    document.getElementById('auth-tab-bar')?.classList.add('hidden');
    hideAllAuthPanels();
    document.getElementById('auth-panel-reset')?.classList.remove('hidden');
    setAuthModalTitle('Đặt lại mật khẩu mới');

    const fieldsEl = document.getElementById('auth-reset-fields');
    const reqNewBtn = document.getElementById('auth-reset-request-new-btn');
    const descEl = document.getElementById('auth-reset-desc');
    const pwInput = document.getElementById('auth-reset-password');
    const confirmInput = document.getElementById('auth-reset-confirm');
    if (pwInput) pwInput.value = '';
    if (confirmInput) confirmInput.value = '';

    const hasInvalidError = Boolean(errorCode) || !pendingResetToken;
    updateResetPasswordUI();
    if (hasInvalidError) {
      pendingResetToken = '';
      fieldsEl?.classList.add('hidden');
      reqNewBtn?.classList.remove('hidden');
      if (descEl) descEl.textContent = 'Không thể xác thực liên kết đặt lại mật khẩu này.';
      setAuthFeedback(
        'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (link chỉ có hiệu lực trong 1 giờ). Vui lòng yêu cầu gửi lại liên kết mới.',
        'error'
      );
    } else {
      fieldsEl?.classList.remove('hidden');
      reqNewBtn?.classList.add('hidden');
      if (descEl) descEl.textContent = 'Nhập mật khẩu mới đạt đầy đủ tiêu chuẩn bảo mật bên dưới.';
    }

    if (typeof prepareModalOpen === 'function') {
      prepareModalOpen('auth-modal', hasInvalidError ? 'auth-reset-request-new-btn' : 'auth-reset-password');
    } else {
      document.getElementById('auth-modal')?.classList.remove('hidden');
      if (!hasInvalidError) pwInput?.focus();
    }
  }

  function cancelResetPasswordView() {
    pendingResetToken = '';
    stripResetParamsFromUrl();
    const pwInput = document.getElementById('auth-reset-password');
    const confirmInput = document.getElementById('auth-reset-confirm');
    if (pwInput) pwInput.value = '';
    if (confirmInput) confirmInput.value = '';
    updateResetPasswordUI();
    setAuthFeedback('');
    setAuthTab('login');
  }

  function renderProfilePanel() {
    const client = getClient();
    const user = client && client.getUser();
    const profile = client && client.getProfile();
    if (!user) return;

    document.getElementById('auth-tab-bar')?.classList.add('hidden');
    hideAllAuthPanels();
    document.getElementById('auth-panel-profile')?.classList.remove('hidden');
    setAuthModalTitle('Tài khoản & Đồng bộ');

    const nameEl = document.getElementById('auth-profile-name');
    const emailEl = document.getElementById('auth-profile-email');
    const roleEl = document.getElementById('auth-profile-role');
    if (nameEl) nameEl.textContent = (profile && profile.display_name) || user.name || 'Học viên';
    if (emailEl) emailEl.textContent = user.email;
    if (roleEl) {
      const isAdm = profile && profile.role === 'admin';
      roleEl.textContent = isAdm ? 'ADMIN' : 'Học viên';
      roleEl.className = isAdm
        ? 'px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0'
        : 'px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 shrink-0';
    }
    setSyncLabel(lastSyncText || 'Đã kết nối Neon');
  }

  function openAuthModal(defaultTab = 'login') {
    setAuthFeedback('');
    const fileWarn = document.getElementById('auth-file-warning');
    if (fileWarn) fileWarn.classList.toggle('hidden', window.location.protocol !== 'file:');

    const client = getClient();
    if (client && client.getUser()) {
      renderProfilePanel();
    } else {
      setAuthTab(defaultTab);
    }

    if (typeof prepareModalOpen === 'function') {
      prepareModalOpen('auth-modal', client && client.getUser() ? 'auth-sync-now-btn' : `auth-${defaultTab}-email`);
    } else {
      document.getElementById('auth-modal')?.classList.remove('hidden');
    }
  }

  function closeAuthModal() {
    document.getElementById('auth-modal')?.classList.add('hidden');
    if (typeof syncModalScrollLock === 'function') syncModalScrollLock();
  }


  function redirectAfterAuthIfRequested() {
    const next = new URLSearchParams(window.location.search).get('next');
    // Chỉ cho phép điều hướng đến các trang học cùng domain đã biết.
    if (next === 'zh.html' || next === 'jp.html') {
      window.location.replace(next);
      return true;
    }
    return false;
  }

  // -------------------- AUTH HANDLERS --------------------
  async function handleAuthLoginSubmit(event) {


    event.preventDefault();
    const client = getClient();
    if (!client) {
      setAuthFeedback('Chưa tải được neon-client.js. Kiểm tra lại đường dẫn file assets/js/shared/neon-client.js.');
      return;
    }
    const email = (document.getElementById('auth-login-email')?.value || '').trim().toLowerCase();
    const password = document.getElementById('auth-login-password')?.value || '';
    setAuthFeedback('');
    setButtonLoading('auth-login-submit', true, 'Đang đăng nhập...');

    try {
      const { user } = await client.signIn({ email, password });
      syncAuthGateState(true);
      document.getElementById('auth-login-password').value = '';
      setAuthFeedback('Đăng nhập thành công! Đang đồng bộ dữ liệu...', 'info');
      await hydrateFromNeon(user);
      if (redirectAfterAuthIfRequested()) return;
      setAuthFeedback('');
      renderProfilePanel();
      updateView();
      if (typeof showToast === 'function') showToast(`Xin chào ${user.email}!`, 'success');

    } catch (err) {
      const msg = (err && err.message) || 'Đăng nhập thất bại.';
      if (/verify|not verified|email_not_verified/i.test(msg)) {
        const otpEmail = document.getElementById('auth-otp-email');
        if (otpEmail) otpEmail.value = email;
        setAuthTab('otp');
        setAuthFeedback('Email này chưa được xác thực. Hãy nhập mã OTP hoặc bấm "Gửi lại mã OTP".', 'info');
      } else {
        setAuthFeedback(msg, 'error');
      }
    } finally {
      setButtonLoading('auth-login-submit', false);
    }
  }

  async function handleAuthSignupSubmit(event) {
    event.preventDefault();
    const client = getClient();
    if (!client) {
      setAuthFeedback('Chưa tải được neon-client.js.');
      return;
    }
    const name = (document.getElementById('auth-signup-name')?.value || '').trim();
    const email = (document.getElementById('auth-signup-email')?.value || '').trim().toLowerCase();
    const password = document.getElementById('auth-signup-password')?.value || '';
    const pwError = getPasswordValidationError(password);
    if (pwError) {
      updateSignupPasswordUI();
      setAuthFeedback(pwError, 'error');
      return;
    }
    setAuthFeedback('');
    setButtonLoading('auth-signup-submit', true, 'Đang tạo tài khoản...');

    try {
      await client.signUp({ name, email, password });
      const otpEmail = document.getElementById('auth-otp-email');
      if (otpEmail) otpEmail.value = email;
      document.getElementById('auth-signup-password').value = '';
      setAuthTab('otp');
      setAuthFeedback('Đã tạo tài khoản! Hãy kiểm tra email (cả mục Spam) để lấy mã OTP xác thực.', 'success');
    } catch (err) {
      setAuthFeedback((err && err.message) || 'Không tạo được tài khoản.', 'error');
    } finally {
      setButtonLoading('auth-signup-submit', false);
      updateSignupPasswordUI();
    }
  }

  async function handleAuthOtpSubmit(event) {
    event.preventDefault();
    const client = getClient();
    if (!client) return;
    const email = (document.getElementById('auth-otp-email')?.value || '').trim().toLowerCase();
    const otp = (document.getElementById('auth-otp-code')?.value || '').trim();
    if (!email || !otp) {
      setAuthFeedback('Vui lòng nhập đủ email và mã OTP.', 'error');
      return;
    }
    setAuthFeedback('');
    setButtonLoading('auth-otp-submit', true, 'Đang xác thực...');

    try {
      await client.verifyEmailOtp({ email, otp });
      document.getElementById('auth-otp-code').value = '';
      const user = client.getUser();
      if (user) {
        syncAuthGateState(true);
        await hydrateFromNeon(user);
        setAuthFeedback('Xác thực email thành công!', 'success');
        renderProfilePanel();
        updateView();
        if (redirectAfterAuthIfRequested()) return;
      } else {
        const loginEmail = document.getElementById('auth-login-email');
        if (loginEmail) loginEmail.value = email;
        setAuthTab('login');
        setAuthFeedback('Xác thực thành công! Bây giờ bạn có thể đăng nhập.', 'success');
      }
    } catch (err) {
      setAuthFeedback((err && err.message) || 'Mã OTP không đúng hoặc đã hết hạn.', 'error');
    } finally {
      setButtonLoading('auth-otp-submit', false);
    }
  }

  async function handleResendOtp() {
    const client = getClient();
    if (!client) return;
    const email = (document.getElementById('auth-otp-email')?.value || '').trim().toLowerCase();
    if (!email) {
      setAuthFeedback('Hãy nhập email cần gửi lại mã OTP.', 'error');
      return;
    }
    setButtonLoading('auth-resend-otp-btn', true, 'Đang gửi...');
    try {
      await client.resendOtp(email);
      setAuthFeedback('Đã gửi lại mã OTP mới tới email của bạn.', 'success');
    } catch (err) {
      setAuthFeedback((err && err.message) || 'Không gửi lại được mã OTP.', 'error');
    } finally {
      setButtonLoading('auth-resend-otp-btn', false);
    }
  }

  function mapResetAuthError(err, mode) {
    const status = Number(err && err.status) || 0;
    const code = String((err && err.code) || '').toUpperCase();
    const rawMsg = String((err && err.message) || '');
    const combined = `${code} ${rawMsg}`;

    if (status === 429 || /TOO_MANY_REQUESTS|rate limit|too many/i.test(combined)) {
      return 'Bạn đã gửi yêu cầu quá nhiều lần. Vui lòng chờ vài phút rồi thử lại.';
    }
    if (/Failed to fetch|NetworkError|Load failed/i.test(rawMsg)) {
      return 'Không thể kết nối tới máy chủ xác thực Neon Auth. Vui lòng kiểm tra mạng và thử lại.';
    }
    if (mode === 'request') {
      if (code === 'USER_NOT_FOUND' || status === 404 || /user.*not found|email.*not found|account.*not found/i.test(combined)) {
        return 'Email này chưa được đăng ký trong hệ thống. Vui lòng kiểm tra lại hoặc tạo tài khoản mới.';
      }
      if (/redirect|origin|whitelist|callback|trusted/i.test(combined)) {
        return 'Địa chỉ trang web hiện tại chưa được phép trong danh sách Trusted Domains trên Neon Auth. Vui lòng cấu hình trong dashboard Neon.';
      }
      if (/disabled|not enabled/i.test(combined)) {
        return 'Tính năng đặt lại mật khẩu qua email chưa được bật trên Neon Auth.';
      }
      return rawMsg || 'Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau.';
    }
    // mode === 'reset'
    if (code === 'INVALID_TOKEN' || /INVALID_TOKEN|invalid.*token|expired.*token|token.*expired|token.*invalid|invalid token/i.test(combined)) {
      return 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (link chỉ có hiệu lực trong 1 giờ). Vui lòng yêu cầu gửi lại liên kết mới.';
    }
    if (code === 'PASSWORD_TOO_SHORT' || /password.*short|at least 8/i.test(combined)) {
      return 'Mật khẩu mới cần tối thiểu 8 ký tự.';
    }
    if (code === 'PASSWORD_TOO_LONG' || /password.*long/i.test(combined)) {
      return 'Mật khẩu mới quá dài. Vui lòng chọn mật khẩu ngắn hơn.';
    }
    return rawMsg || 'Không thể cập nhật mật khẩu mới. Liên kết có thể đã hết hạn hoặc bị lỗi.';
  }

  async function handleAuthForgotSubmit(event) {
    event.preventDefault();
    const client = getClient();
    if (!client || typeof client.requestPasswordReset !== 'function') {
      setAuthFeedback('Chưa tải được chức năng đặt lại mật khẩu trong neon-client.js.');
      return;
    }
    if (window.location.protocol === 'file:') {
      setAuthFeedback('Chế độ file:// không hỗ trợ mở liên kết đặt lại từ email. Hãy mở web qua http://localhost hoặc domain đã triển khai.', 'error');
      return;
    }
    const email = (document.getElementById('auth-forgot-email')?.value || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthFeedback('Vui lòng nhập địa chỉ email hợp lệ.', 'error');
      return;
    }
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    setAuthFeedback('');
    setButtonLoading('auth-forgot-submit', true, 'Đang gửi liên kết...');

    try {
      await client.requestPasswordReset({ email, redirectTo });
      setAuthFeedback(
        'Nếu email này đã được đăng ký, liên kết đặt lại mật khẩu đã được gửi tới hộp thư của bạn (có hiệu lực trong 1 giờ). Vui lòng kiểm tra cả mục Thư rác / Spam.',
        'success'
      );
    } catch (err) {
      setAuthFeedback(mapResetAuthError(err, 'request'), 'error');
    } finally {
      setButtonLoading('auth-forgot-submit', false);
    }
  }

  async function handleAuthResetSubmit(event) {
    event.preventDefault();
    const client = getClient();
    if (!client || typeof client.resetPassword !== 'function') {
      setAuthFeedback('Chưa tải được chức năng đặt lại mật khẩu trong neon-client.js.');
      return;
    }
    if (!pendingResetToken) {
      openResetPasswordView({ errorCode: 'INVALID_TOKEN' });
      return;
    }
    const newPassword = document.getElementById('auth-reset-password')?.value || '';
    const confirmPassword = document.getElementById('auth-reset-confirm')?.value || '';
    const pwError = getPasswordValidationError(newPassword);
    if (pwError) {
      updateResetPasswordUI();
      setAuthFeedback(pwError, 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      updateResetPasswordUI();
      setAuthFeedback('Mật khẩu xác nhận không khớp. Vui lòng nhập lại.', 'error');
      return;
    }
    setAuthFeedback('');
    setButtonLoading('auth-reset-submit', true, 'Đang cập nhật...');

    try {
      await client.resetPassword({ newPassword, token: pendingResetToken });
      pendingResetToken = '';
      stripResetParamsFromUrl();
      const pwInput = document.getElementById('auth-reset-password');
      const confirmInput = document.getElementById('auth-reset-confirm');
      if (pwInput) pwInput.value = '';
      if (confirmInput) confirmInput.value = '';
      setAuthTab('login');
      setAuthFeedback('Đặt lại mật khẩu thành công! Bây giờ bạn có thể đăng nhập bằng mật khẩu mới.', 'success');
      if (typeof showToast === 'function') showToast('Đặt lại mật khẩu thành công!', 'success');
    } catch (err) {
      const msg = mapResetAuthError(err, 'reset');
      const code = String((err && err.code) || '').toUpperCase();
      if (code === 'INVALID_TOKEN' || /invalid.*token|expired.*token|token.*expired|token.*invalid|invalid token/i.test(`${code} ${(err && err.message) || ''}`)) {
        pendingResetToken = '';
        stripResetParamsFromUrl();
        document.getElementById('auth-reset-fields')?.classList.add('hidden');
        document.getElementById('auth-reset-request-new-btn')?.classList.remove('hidden');
        const descEl = document.getElementById('auth-reset-desc');
        if (descEl) descEl.textContent = 'Không thể xác thực liên kết đặt lại mật khẩu này.';
      }
      setAuthFeedback(msg, 'error');
    } finally {
      setButtonLoading('auth-reset-submit', false);
      updateResetPasswordUI();
    }
  }

  function buildCleanStateKeepingSettings() {
    const prevSettings = (state && state.settings) || {};
    return {
      completedLessons: [],
      quizAnswers: {},
      cardMeta: {},
      customCards: [],
      customLessons: [],
      customSpeaking: [],
      customShadowing: [],
      customReadings: [],
      speakingNotes: {},
      shadowScores: {},
      readingAnswers: {},
      writingDrafts: {},
      writingCompleted: {},
      listeningAnswers: {},
      dailyGoal: { cards: 10, shadow: 3, practice: 1 },
      dailyLog: { date: typeof getLocalDateStr === 'function' ? getLocalDateStr() : '', cards: 0, shadow: 0, practice: 0 },
      streak: { count: 0, lastDate: '' },
      settings: {
        speechRate: prevSettings.speechRate ?? 1.0,
        accent: prevSettings.accent || 'en-US',
        darkMode: prevSettings.darkMode ?? null,
        voiceName: prevSettings.voiceName || ''
      }
    };
  }

  function hasMeaningfulProgress(s) {
    if (!s) return false;
    return Boolean(
      (s.completedLessons && s.completedLessons.length) ||
      (s.cardMeta && Object.keys(s.cardMeta).length) ||
      (s.customCards && s.customCards.length) ||
      (s.customLessons && s.customLessons.length) ||
      (s.customSpeaking && s.customSpeaking.length) ||
      (s.customShadowing && s.customShadowing.length) ||
      (s.customReadings && s.customReadings.length) ||
      (s.readingAnswers && Object.keys(s.readingAnswers).length) ||
      (s.writingDrafts && Object.keys(s.writingDrafts).length) ||
      (s.listeningAnswers && Object.keys(s.listeningAnswers).length) ||
      (s.shadowScores && Object.keys(s.shadowScores).length) ||
      (s.speakingNotes && Object.keys(s.speakingNotes).length) ||
      (s.streak && s.streak.count > 0)
    );
  }

  async function handleSignOut() {
    const client = getClient();
    if (!client) return;
    if (cloudSyncTimer) {
      await flushCloudSync();
    }
    try {
      await client.signOut();
    } catch (e) {
      console.warn('Sign out lỗi nhẹ:', e);
    }

    cloudSyncSuspended = true;
    state = buildCleanStateKeepingSettings();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('ielts_path_0_65_v1');
      localStorage.removeItem(LAST_USER_KEY);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { }
    cloudSyncSuspended = false;

    const profileEmailEl = document.getElementById('auth-profile-email');
    if (profileEmailEl) profileEmailEl.textContent = '';
    const profilePanelEl = document.getElementById('auth-panel-profile');
    if (profilePanelEl) profilePanelEl.classList.add('hidden');
    syncAuthGateState(false);

    setSyncLabel('');
    if (typeof renderStats === 'function') renderStats();
    if (typeof renderDailyGoalStrip === 'function') renderDailyGoalStrip();
    refreshActiveTabUI();
    updateView();
    if (!document.getElementById('auth-modal')?.classList.contains('hidden')) {
      setAuthTab('login');
      setAuthFeedback('Đã đăng xuất và xóa bản tạm tiến độ trên máy này.', 'info');
    }
    if (typeof showToast === 'function') showToast('Đã đăng xuất.', 'info');
  }

  // -------------------- SHARED CONTENT & CLOUD SYNC --------------------
  function replaceArrayInPlace(target, nextItems) {
    if (!Array.isArray(target) || !Array.isArray(nextItems) || nextItems.length === 0) return;
    try {
      target.splice(0, target.length, ...nextItems);
    } catch (e) {
      console.warn('Không cập nhật được mảng nội dung mặc định:', e);
    }
  }

  function ensureValidSelections() {
    if (typeof currentShadowId !== 'undefined' && typeof getAllShadowing === 'function') {
      const sh = getAllShadowing();
      if (sh.length && !sh.some((x) => x.id === currentShadowId)) currentShadowId = sh[0].id;
    }
    if (typeof spCurrentPromptId !== 'undefined' && typeof getAllSpeaking === 'function') {
      const sp = getAllSpeaking();
      if (sp.length && !sp.some((x) => x.id === spCurrentPromptId)) spCurrentPromptId = sp[0].id;
    }
    if (typeof currentReadingId !== 'undefined' && typeof getAllReadings === 'function') {
      const rd = getAllReadings();
      if (rd.length && !rd.some((x) => x.id === currentReadingId)) currentReadingId = rd[0].id;
    }
    if (typeof currentWritingId !== 'undefined' && typeof DEFAULT_WRITING !== 'undefined') {
      if (DEFAULT_WRITING.length && !DEFAULT_WRITING.some((x) => x.id === currentWritingId)) currentWritingId = DEFAULT_WRITING[0].id;
    }
    if (typeof currentListeningId !== 'undefined' && typeof DEFAULT_LISTENING !== 'undefined') {
      if (DEFAULT_LISTENING.length && !DEFAULT_LISTENING.some((x) => x.id === currentListeningId)) currentListeningId = DEFAULT_LISTENING[0].id;
    }
  }

  function applySharedContent(payload) {
    if (!payload) return;
    if (typeof DEFAULT_LESSONS !== 'undefined') replaceArrayInPlace(DEFAULT_LESSONS, payload.lessons);
    if (typeof DEFAULT_FLASHCARDS !== 'undefined') replaceArrayInPlace(DEFAULT_FLASHCARDS, payload.flashcards);
    if (typeof DEFAULT_SHADOWING !== 'undefined') replaceArrayInPlace(DEFAULT_SHADOWING, payload.shadowing);
    if (typeof DEFAULT_SPEAKING !== 'undefined') replaceArrayInPlace(DEFAULT_SPEAKING, payload.speaking);
    if (typeof DEFAULT_READINGS !== 'undefined') replaceArrayInPlace(DEFAULT_READINGS, payload.readings);
    if (typeof DEFAULT_WRITING !== 'undefined') replaceArrayInPlace(DEFAULT_WRITING, payload.writings);
    if (typeof DEFAULT_LISTENING !== 'undefined') replaceArrayInPlace(DEFAULT_LISTENING, payload.listenings);
    ensureValidSelections();
  }

  function refreshActiveTabUI() {
    if (typeof renderStats === 'function') renderStats();
    if (typeof renderDailyGoalStrip === 'function') renderDailyGoalStrip();
    const tab = typeof activeTab !== 'undefined' ? activeTab : 'roadmap';
    if (tab === 'roadmap' && typeof renderRoadmap === 'function') renderRoadmap();
    if (tab === 'shadowing' && typeof setShadowSubMode === 'function') setShadowSubMode(shadowSubMode);
    if (tab === 'flashcards' && typeof setFlashcardView === 'function') setFlashcardView(fcView);
    if (tab === 'speaking' && typeof renderSpeakingTab === 'function') renderSpeakingTab();
    if (tab === 'rw' && typeof renderRwTab === 'function') renderRwTab();
    if (tab === 'data') {
      if (typeof renderDataSummary === 'function') renderDataSummary();
      if (typeof renderDailyGoalInputs === 'function') renderDailyGoalInputs();
      if (typeof renderCustomItemsManager === 'function') renderCustomItemsManager();
    }
  }

  async function hydrateFromNeon(user) {
    const client = getClient();
    if (!client || !user) return;
    cloudSyncSuspended = true;
    try {
      const [content, remote] = await Promise.all([
        client.fetchSharedContent(),
        client.loadProgress()
      ]);

      applySharedContent(content);

      const email = String(user.email || '').toLowerCase().trim();
      const lastUser = localStorage.getItem(LAST_USER_KEY) || '';

      if (remote) {
        state = {
          ...buildCleanStateKeepingSettings(),
          ...remote,
          dailyGoal: { cards: 10, shadow: 3, practice: 1, ...(remote.dailyGoal || {}) },
          dailyLog: { date: '', cards: 0, shadow: 0, practice: 0, ...(remote.dailyLog || {}) },
          streak: { count: 0, lastDate: '', ...(remote.streak || {}) },
          settings: { speechRate: 1.0, accent: 'en-US', darkMode: state.settings.darkMode, voiceName: '', ...(remote.settings || {}) }
        };
      } else if (lastUser && lastUser !== email) {
        // Tránh mang tiến độ tài khoản cũ trên cùng máy sang tài khoản mới
        state = buildCleanStateKeepingSettings();
      }

      if (typeof ensureTodayDailyLog === 'function') ensureTodayDailyLog();
      localStorage.setItem(LAST_USER_KEY, email);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

      if (!remote && hasMeaningfulProgress(state)) {
        await client.saveProgress(state);
      }

      if (typeof initDarkMode === 'function') initDarkMode();
      if (typeof renderSpeedButtons === 'function') renderSpeedButtons();
      if (typeof renderAccentButtons === 'function') renderAccentButtons();
      refreshActiveTabUI();
      setSyncLabel(`Đã đồng bộ lúc ${formatTimeNow()} (v${content.version}${content.fromCache ? ', cache' : ''})`);
    } catch (err) {
      console.warn('Đồng bộ Neon khi khởi tạo gặp lỗi:', err);
      setSyncLabel('Đang dùng dữ liệu cục bộ');
      if (typeof showToast === 'function') showToast('Chưa tải được dữ liệu từ Neon: ' + (err.message || err), 'warning');
    } finally {
      cloudSyncSuspended = false;
    }
  }

  function scheduleCloudSync() {
    const client = getClient();
    if (cloudSyncSuspended || !client || !client.getUser()) return;
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    setSyncLabel('Đang chờ đồng bộ...');
    cloudSyncTimer = setTimeout(() => {
      flushCloudSync();
    }, SYNC_DEBOUNCE_MS);
  }

  async function flushCloudSync() {
    if (cloudSyncTimer) {
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = null;
    }
    const client = getClient();
    if (cloudSyncSuspended || !client || !client.getUser()) return;
    try {
      await client.saveProgress(state);
      setSyncLabel(`Đã lưu lên Neon lúc ${formatTimeNow()}`);
    } catch (err) {
      console.warn('Lỗi lưu tiến độ lên Neon:', err);
      setSyncLabel('Lỗi đồng bộ — đang giữ bản trên máy');
    }
  }

  async function syncNowToCloud() {
    const client = getClient();
    if (!client || !client.getUser()) return;
    setButtonLoading('auth-sync-now-btn', true, 'Đang đồng bộ...');
    try {
      await client.saveProgress(state);
      setSyncLabel(`Đã lưu lên Neon lúc ${formatTimeNow()}`);
      if (typeof showToast === 'function') showToast('Đã đồng bộ tiến độ lên Neon!', 'success');
    } catch (err) {
      setAuthFeedback((err && err.message) || 'Đồng bộ thất bại.', 'error');
    } finally {
      setButtonLoading('auth-sync-now-btn', false);
    }
  }

  async function refreshSharedContentFromNeon() {
    const client = getClient();
    if (!client || !client.getUser()) {
      if (typeof showToast === 'function') showToast('Hãy đăng nhập trước khi tải lại từ Neon.', 'warning');
      return;
    }
    setButtonLoading('admin-refresh-btn', true, 'Đang tải...');
    try {
      const content = await client.fetchSharedContent({ force: true });
      applySharedContent(content);
      refreshActiveTabUI();
      setSyncLabel(`Đã tải v${content.version} lúc ${formatTimeNow()}`);
      if (typeof showToast === 'function') showToast(`Đã tải dữ liệu mới nhất từ Neon (v${content.version}).`, 'success');
    } catch (err) {
      if (typeof showToast === 'function') showToast('Lỗi tải từ Neon: ' + (err.message || err), 'error');
    } finally {
      setButtonLoading('admin-refresh-btn', false);
    }
  }

  async function pushCustomContentToNeon() {
    const client = getClient();
    if (!client || !client.isAdmin()) {
      if (typeof showToast === 'function') showToast('Chỉ tài khoản ADMIN mới đẩy được dữ liệu chung.', 'error');
      return;
    }

    const totalCustom =
      (state.customLessons?.length || 0) +
      (state.customCards?.length || 0) +
      (state.customSpeaking?.length || 0) +
      (state.customShadowing?.length || 0) +
      (state.customReadings?.length || 0);

    if (totalCustom === 0) {
      if (typeof showToast === 'function') showToast('Không có mục tự thêm nào để đẩy lên Neon.', 'info');
      return;
    }

    setButtonLoading('admin-push-btn', true, 'Đang đẩy...');
    let pushed = 0;
    let skippedDupCards = 0;

    try {
      if (state.customLessons.length) {
        await client.upsertLessons(state.customLessons);
        pushed += state.customLessons.length;
        state.customLessons = [];
      }

      if (state.customCards.length) {
        const existingWords = new Set(
          (typeof DEFAULT_FLASHCARDS !== 'undefined' ? DEFAULT_FLASHCARDS : [])
            .map((c) => String(c.word || '').toLowerCase().trim())
        );
        const toPush = [];
        const keptDup = [];
        for (const fc of state.customCards) {
          const norm = String(fc.word || '').toLowerCase().trim();
          if (!norm || existingWords.has(norm)) {
            skippedDupCards++;
            keptDup.push(fc);
            continue;
          }
          existingWords.add(norm);
          toPush.push(fc);
        }
        if (toPush.length) {
          await client.upsertFlashcards(toPush);
          pushed += toPush.length;
        }
        state.customCards = keptDup;
      }

      if (state.customShadowing.length) {
        await client.upsertPracticeItems('shadowing', state.customShadowing);
        pushed += state.customShadowing.length;
        state.customShadowing = [];
      }

      if (state.customSpeaking.length) {
        await client.upsertPracticeItems('speaking', state.customSpeaking);
        pushed += state.customSpeaking.length;
        state.customSpeaking = [];
      }

      if (state.customReadings.length) {
        await client.upsertPracticeItems('reading', state.customReadings);
        pushed += state.customReadings.length;
        state.customReadings = [];
      }

      if (typeof saveState === 'function') saveState();
      await flushCloudSync();
      await refreshSharedContentFromNeon();

      const msg = skippedDupCards > 0
        ? `Đã đẩy ${pushed} mục lên Neon (bỏ qua ${skippedDupCards} từ đã trùng).`
        : `Đã xuất bản ${pushed} mục mới lên Neon cho tất cả học viên!`;
      if (typeof showToast === 'function') showToast(msg, 'success');
    } catch (err) {
      if (typeof showToast === 'function') showToast('Lỗi đẩy dữ liệu lên Neon: ' + (err.message || err), 'error');
    } finally {
      setButtonLoading('admin-push-btn', false);
    }
  }

  // -------------------- INIT --------------------
  async function initNeonIntegration() {
    const client = getClient();
    if (!client) {
      syncAuthGateState(false);
      return;
    }
    try {
      const sess = await client.refreshSession();
      if (sess && sess.user) {
        updateHeaderAuthUI();
        syncAuthGateState(true);
        await hydrateFromNeon(sess.user);
      } else {
        syncAuthGateState(false);
      }
    } catch (e) {
      console.warn('Chưa có phiên Neon:', e);
      syncAuthGateState(Boolean(client.getUser()));
    } finally {
      const params = new URLSearchParams(window.location.search);
      const resetToken = params.get('token');
      const authError = params.get('error');
      if (resetToken) {
        stripResetParamsFromUrl();
        openResetPasswordView({ token: resetToken });
      } else if (authError && /invalid|expired|token/i.test(authError)) {
        stripResetParamsFromUrl();
        openResetPasswordView({ errorCode: authError });
      } else if (params.get('openAuth') === '1') {
        openAuthModal('login');
      }
      updateView();
    }
  }

  function init() {
    const lockBtn = document.getElementById('admin-lock-btn');
    if (lockBtn && !lockBtn.dataset.bound) {
      lockBtn.addEventListener('click', handleSignOut);
      lockBtn.dataset.bound = '1';
    }
    if (!window.__neonVisibilityBound) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && cloudSyncTimer) flushCloudSync();
      });
      window.__neonVisibilityBound = true;
    }
    bindPasswordStrengthInputs();
    updateView();
  }

  // Exports cho HTML inline & core.js
  window.AdminLock = { init, lock: handleSignOut, isUnlocked, updateView };
  window.openAuthModal = openAuthModal;
  window.closeAuthModal = closeAuthModal;
  window.setAuthTab = setAuthTab;
  window.togglePasswordVisibility = togglePasswordVisibility;
  window.handleAuthLoginSubmit = handleAuthLoginSubmit;
  window.handleAuthSignupSubmit = handleAuthSignupSubmit;
  window.handleAuthOtpSubmit = handleAuthOtpSubmit;
  window.handleResendOtp = handleResendOtp;
  window.openForgotPasswordView = openForgotPasswordView;
  window.openResetPasswordView = openResetPasswordView;
  window.cancelResetPasswordView = cancelResetPasswordView;
  window.handleAuthForgotSubmit = handleAuthForgotSubmit;
  window.handleAuthResetSubmit = handleAuthResetSubmit;
  window.handleSignOut = handleSignOut;
  window.scheduleCloudSync = scheduleCloudSync;
  window.flushCloudSync = flushCloudSync;
  window.syncNowToCloud = syncNowToCloud;
  window.refreshSharedContentFromNeon = refreshSharedContentFromNeon;
  window.pushCustomContentToNeon = pushCustomContentToNeon;
  window.initNeonIntegration = initNeonIntegration;
})();