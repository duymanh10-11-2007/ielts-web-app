/* assets/js/en/cd-ielts-mode.js — CD-IELTS Mode (Highlight, Notes, Timer, Font, Listening Typing + Auth-gated Draggable FAB) */
(() => {
  'use strict';
  if (window.__cdIeltsModeLoaded) return;
  window.__cdIeltsModeLoaded = true;

  const ANNOT_KEY = 'cd_ielts_annotations_v1';
  const SCALE_KEY = 'cd_ielts_font_scale_v1';
  const ERROR_KEY = 'app_error_notebook_v1';
  const ACT_KEY = 'app_study_activity_v1';
  const FAB_POS_KEY = 'cd_ielts_fab_pos_v2';

  const state = {
    authVisible: false,
    open: false,
    hlMode: false,
    scale: Math.min(1.35, Math.max(0.85, parseFloat(localStorage.getItem(SCALE_KEY) || '1') || 1)),
    timerTotal: 1200,
    timerLeft: 1200,
    timerRunning: false,
    timerId: null,
    listenTyping: false,
    lastSelection: null,
    lastListenTerm: ''
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const isDark = () => {
    const de = document.documentElement;
    return de.classList.contains('dark')
      || document.body.classList.contains('dark')
      || localStorage.getItem('app_dark_mode') === 'true'
      || localStorage.getItem('app_dark_mode') === '1';
  };

  const localDateKey = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const loadAnnotations = () => {
    try { return JSON.parse(localStorage.getItem(ANNOT_KEY) || '[]') || []; }
    catch { return []; }
  };
  const saveAnnotations = (list) => {
    try { localStorage.setItem(ANNOT_KEY, JSON.stringify(list)); } catch {}
  };

  /* ---------- Auth / Workspace Visibility Gate (Fail-Closed) ---------- */
  const isElVisible = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.closest('#sh-root, #cdm-root')) return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    let cur = el;
    while (cur && cur !== document.documentElement) {
      if (cur.hasAttribute('hidden') || cur.getAttribute('aria-hidden') === 'true') return false;
      const cs = window.getComputedStyle(cur);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (parseFloat(cs.opacity) === 0 && cs.pointerEvents === 'none') return false;
      cur = cur.parentElement;
    }
    return true;
  };

  const isInModalOverlay = (el) => {
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.getAttribute('role') === 'dialog' || cur.getAttribute('aria-modal') === 'true') return true;
      if (window.getComputedStyle(cur).position === 'fixed') return true;
      cur = cur.parentElement;
    }
    return false;
  };

  const NAV_KEYS = [
    'lộ trình', 'nghe & ipa', 'từ vựng', 'speaking', 'đọc & viết', 'dữ liệu',
    'pinyin', 'thanh điệu', 'hsk', 'hán tự', 'chữ hán', 'flashcard', 'ôn tập',
    'ngữ pháp', 'giao tiếp'
  ];
  const KPI_KEYS = ['từ đã thuộc', 'bài hoàn thành', 'chuỗi ngày', 'mục tiêu hôm nay'];

  const isWorkspaceActive = () => {
    if (typeof window.__IP_TOOLS_AUTH__ === 'boolean') return window.__IP_TOOLS_AUTH__;

    const pwInputs = document.querySelectorAll('input[type="password"]');
    for (const pw of pwInputs) {
      if (isElVisible(pw) && isInModalOverlay(pw)) return false;
    }

    const guestGates = document.querySelectorAll(
      '#landing-view, #guest-view, #auth-gate, #guest-gate, [data-auth-gate], [data-view="landing"]'
    );
    for (const g of guestGates) {
      if (isElVisible(g)) return false;
    }

    let hasLoginBtn = false;
    let hasRegisterBtn = false;
    let hasLogoutBtn = false;
    const navHits = new Set();
    let kpiHits = 0;

    const nodes = document.querySelectorAll('h1, h2, h3, h4, p, button, a, label, [role="tab"], div, span');
    for (const el of nodes) {
      if (el.closest('#sh-root, #cdm-root')) continue;
      const tag = el.tagName;
      const isCandidateLeaf = (tag === 'DIV' || tag === 'SPAN') ? el.children.length === 0 : el.children.length <= 2;
      if (!isCandidateLeaf && tag !== 'BUTTON' && tag !== 'A') continue;

      const raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!raw || raw.length > 90) continue;
      const low = raw.toLowerCase();

      if (
        low.includes('tài khoản & đồng bộ') ||
        low.includes('nội dung dành cho thành viên') ||
        low.includes('đăng nhập để mở khóa')
      ) {
        if (isElVisible(el)) return false;
      }

      if (tag === 'BUTTON' || tag === 'A') {
        if (low === 'đăng nhập') {
          if (isElVisible(el)) hasLoginBtn = true;
        } else if (low === 'đăng ký') {
          if (isElVisible(el)) hasRegisterBtn = true;
        } else if (/^(đăng xuất|log\s*out|sign\s*out)$/i.test(low)) {
          if (isElVisible(el)) hasLogoutBtn = true;
        }
        if (el.closest('header, nav, [role="tablist"]')) {
          for (const kw of NAV_KEYS) {
            if (low.includes(kw) && isElVisible(el)) navHits.add(kw);
          }
        }
      } else if (KPI_KEYS.includes(low)) {
        if (isElVisible(el)) kpiHits += 1;
      }
    }

    if (hasLoginBtn && hasRegisterBtn) return false;
    if (hasLogoutBtn) return true;

    const mobileNav = document.querySelector('nav[aria-label="Điều hướng di động"]');
    if (mobileNav && isElVisible(mobileNav)) return true;
    if (navHits.size >= 2) return true;
    if (kpiHits >= 2) return true;
    if (isElVisible(document.getElementById('study-heatmap-slot'))) return true;
    if (isElVisible(document.getElementById('shadow-subpanel-listening'))) return true;

    return false;
  };

  const getHeaderH = () => {
    const hdr = document.querySelector('header');
    if (!hdr) return 0;
    const cs = window.getComputedStyle(hdr);
    if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
    if (cs.position !== 'fixed' && cs.position !== 'sticky') return 0;
    const r = hdr.getBoundingClientRect();
    if (r.top > 10 || r.bottom <= 0) return 0;
    return Math.ceil(r.bottom);
  };

  /* ---------- Draggable Helper (Pointer Events, Header & Mobile Nav Safe) ---------- */
  const bindDraggable = (btn, posKey, { onResetToggle, onMove, onDragEnd } = {}) => {
    let activeId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;
    let moved = false;
    let lastDragAt = 0;

    const readPos = () => {
      try { return JSON.parse(localStorage.getItem(posKey) || 'null'); }
      catch { return null; }
    };

    const getNavH = () => {
      const nav = document.querySelector('nav[aria-label="Điều hướng di động"]');
      if (!nav) return 0;
      const cs = window.getComputedStyle(nav);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      return Math.ceil(nav.getBoundingClientRect().height);
    };

    const getBounds = () => {
      const margin = 8;
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const navH = getNavH();
      const hdrH = getHeaderH();
      const maxLeft = Math.max(margin, vw - r.width - margin);
      const maxTop = Math.max(margin, vh - navH - r.height - margin);
      const minTop = Math.min(maxTop, hdrH > 0 ? hdrH + 8 : margin);
      return { margin, minTop, maxLeft, maxTop };
    };

    const setPx = (left, top) => {
      const b = getBounds();
      if (!b) return null;
      const x = Math.max(b.margin, Math.min(b.maxLeft, left));
      const y = Math.max(b.minTop, Math.min(b.maxTop, top));
      btn.style.left = `${Math.round(x)}px`;
      btn.style.top = `${Math.round(y)}px`;
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
      btn.classList.add('is-pos-custom');
      return { x, y, b };
    };

    const saveFromPx = (x, y, b) => {
      const availX = Math.max(1, b.maxLeft - b.margin);
      const availY = Math.max(1, b.maxTop - b.minTop);
      const rx = Math.max(0, Math.min(1, (x - b.margin) / availX));
      const ry = Math.max(0, Math.min(1, (y - b.minTop) / availY));
      try { localStorage.setItem(posKey, JSON.stringify({ rx, ry })); } catch {}
      if (onResetToggle) onResetToggle(true);
    };

    const hasSaved = () => {
      const raw = readPos();
      return !!(raw && Number.isFinite(raw.rx) && Number.isFinite(raw.ry));
    };

    const applySaved = () => {
      const raw = readPos();
      if (!raw || !Number.isFinite(raw.rx) || !Number.isFinite(raw.ry)) {
        btn.classList.remove('is-pos-custom');
        if (onResetToggle) onResetToggle(false);
        return false;
      }
      const b = getBounds();
      if (!b) return false;
      const x = b.margin + raw.rx * Math.max(0, b.maxLeft - b.margin);
      const y = b.minTop + raw.ry * Math.max(0, b.maxTop - b.minTop);
      setPx(x, y);
      if (onResetToggle) onResetToggle(true);
      return true;
    };

    const reset = () => {
      try { localStorage.removeItem(posKey); } catch {}
      btn.style.left = '';
      btn.style.top = '';
      btn.style.right = '';
      btn.style.bottom = '';
      btn.classList.remove('is-pos-custom');
      if (onResetToggle) onResetToggle(false);
      if (onMove) onMove();
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      activeId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      originLeft = r.left;
      originTop = r.top;
      moved = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (activeId === null || e.pointerId !== activeId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) >= 8) {
        moved = true;
        btn.classList.add('is-dragging');
        window.getSelection()?.removeAllRanges();
        try { btn.setPointerCapture(activeId); } catch {}
      }
      if (moved) {
        e.preventDefault();
        setPx(originLeft + dx, originTop + dy);
        if (onMove) onMove();
      }
    }, { passive: false });

    const finishPointer = (e) => {
      if (activeId === null || e.pointerId !== activeId) return;
      const pid = activeId;
      activeId = null;
      if (moved) {
        btn.classList.remove('is-dragging');
        try { btn.releasePointerCapture(pid); } catch {}
        const r = btn.getBoundingClientRect();
        const res = setPx(r.left, r.top);
        if (res) saveFromPx(res.x, res.y, res.b);
        lastDragAt = Date.now();
        if (onDragEnd) onDragEnd();
      }
    };
    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', finishPointer);

    btn.addEventListener('click', (e) => {
      if (lastDragAt && Date.now() - lastDragAt < 350) {
        e.preventDefault();
        e.stopImmediatePropagation();
        lastDragAt = 0;
      }
    }, true);

    applySaved();
    return { applySaved, reset, hasSaved };
  };

  const recordActivity = (amount = 1) => {
    if (window.AppStudyActivity && typeof window.AppStudyActivity.log === 'function') {
      window.AppStudyActivity.log('en', amount);
      return;
    }
    try {
      const db = JSON.parse(localStorage.getItem(ACT_KEY) || '{}') || {};
      const k = localDateKey();
      const cur = db[k] || { en: 0, zh: 0, total: 0 };
      cur.en = (cur.en || 0) + amount;
      cur.total = (cur.total || 0) + amount;
      db[k] = cur;
      localStorage.setItem(ACT_KEY, JSON.stringify(db));
      window.dispatchEvent(new CustomEvent('app:activity-updated'));
    } catch {}
  };

  const pushMistake = (entry) => {
    if (window.AppErrorNotebook && typeof window.AppErrorNotebook.add === 'function') {
      window.AppErrorNotebook.add(entry);
      return;
    }
    try {
      const list = JSON.parse(localStorage.getItem(ERROR_KEY) || '[]') || [];
      const item = {
        id: 'err_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        lang: entry.lang || 'en',
        prompt: String(entry.prompt || '').trim(),
        userAnswer: String(entry.userAnswer || '').trim(),
        correctAnswer: String(entry.correctAnswer || '').trim(),
        source: entry.source || 'CD-IELTS Listening',
        note: String(entry.note || '').trim(),
        count: 1,
        resolved: false,
        createdAt: new Date().toISOString()
      };
      if (!item.prompt && !item.correctAnswer) return;
      list.unshift(item);
      localStorage.setItem(ERROR_KEY, JSON.stringify(list.slice(0, 500)));
      window.dispatchEvent(new CustomEvent('app:mistake-updated'));
    } catch {}
  };

  const fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  const beep = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [0, 0.28, 0.56].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 784;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + delay + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.24);
      });
    } catch {}
  };

  const injectStyles = () => {
    if (document.getElementById('cdm-styles')) return;
    const style = document.createElement('style');
    style.id = 'cdm-styles';
    style.textContent = `
      .cdm-root{--cdm-bg:#ffffff;--cdm-bg2:#f3f4f6;--cdm-fg:#111827;--cdm-muted:#6b7280;--cdm-bd:#e5e7eb;--cdm-acc:#4f46e5;--cdm-acc2:#6366f1;font-family:system-ui,-apple-system,sans-serif;color:var(--cdm-fg)}
      .cdm-root.cdm-dark{--cdm-bg:#111827;--cdm-bg2:#1f2937;--cdm-fg:#f3f4f6;--cdm-muted:#9ca3af;--cdm-bd:#374151;--cdm-acc:#6366f1;--cdm-acc2:#818cf8}
      .cdm-root.cdm-auth-hidden,.cdm-root.cdm-auth-hidden .cdm-fab,.cdm-root.cdm-auth-hidden .cdm-panel,.cdm-root.cdm-auth-hidden .cdm-pop,.cdm-root.cdm-auth-hidden .cdm-note-pop{display:none !important}
      .cdm-fab{position:fixed;right:16px;bottom:16px;z-index:35;display:flex;align-items:center;gap:7px;padding:9px 14px;border-radius:999px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);color:var(--cdm-fg);box-shadow:0 8px 24px rgba(0,0,0,.22);cursor:grab;font-size:13px;font-weight:600;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
      .cdm-fab.is-dragging{cursor:grabbing;z-index:36;transform:scale(1.04);opacity:.92;box-shadow:0 12px 28px rgba(0,0,0,.32)}
      .cdm-fab-grip{opacity:.5;font-size:12px;line-height:1;letter-spacing:-1px;flex-shrink:0}
      .cdm-fab .cdm-dot{width:8px;height:8px;border-radius:50%;background:var(--cdm-acc);flex-shrink:0}
      .cdm-fab.hl-on .cdm-dot{background:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,.25)}
      .cdm-fab .cdm-tbadge{font-variant-numeric:tabular-nums;padding:1px 6px;border-radius:6px;background:var(--cdm-bg2);font-size:12px;flex-shrink:0}
      .cdm-fab .cdm-tbadge.warn{background:#f59e0b22;color:#f59e0b}
      .cdm-fab .cdm-tbadge.crit{background:#ef444422;color:#ef4444}
      .cdm-panel{position:fixed;right:16px;bottom:66px;z-index:9990;width:min(350px,calc(100vw - 32px));max-height:min(76vh,560px);display:none;flex-direction:column;border-radius:16px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);color:var(--cdm-fg);box-shadow:0 16px 40px rgba(0,0,0,.35);overflow:hidden}
      .cdm-panel.open{display:flex}
      .cdm-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:12px 14px;border-bottom:1px solid var(--cdm-bd);font-weight:700;font-size:14px}
      .cdm-body{padding:12px 14px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;font-size:13px}
      .cdm-sec{padding:10px;border:1px solid var(--cdm-bd);border-radius:12px;background:var(--cdm-bg2);display:flex;flex-direction:column;gap:8px}
      .cdm-sec-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--cdm-muted)}
      .cdm-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
      .cdm-btn{padding:6px 10px;border-radius:8px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);color:var(--cdm-fg);font-size:12px;font-weight:600;cursor:pointer}
      .cdm-btn:hover{border-color:var(--cdm-acc)}
      .cdm-btn.primary{background:var(--cdm-acc);border-color:var(--cdm-acc);color:#fff}
      .cdm-btn.active{background:#f59e0b;border-color:#f59e0b;color:#111827}
      .cdm-btn.danger{color:#ef4444;border-color:#ef444444}
      .cdm-timer-disp{font-size:28px;font-weight:800;font-variant-numeric:tabular-nums;text-align:center;letter-spacing:.04em}
      .cdm-timer-disp.warn{color:#f59e0b}.cdm-timer-disp.crit{color:#ef4444}
      .cdm-input{padding:6px 8px;border-radius:8px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);color:var(--cdm-fg);font-size:12px;outline:none}
      .cdm-input:focus{border-color:var(--cdm-acc)}
      .cdm-note-list{display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto}
      .cdm-note-item{padding:8px;border-radius:8px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);display:flex;flex-direction:column;gap:4px;font-size:12px}
      .cdm-note-quote{border-left:3px solid #f59e0b;padding-left:6px;font-style:italic;color:var(--cdm-fg);word-break:break-word}
      .cdm-note-quote.green{border-left-color:#10b981}
      .cdm-pop{position:fixed;z-index:9996;display:none;align-items:center;gap:6px;padding:6px 8px;border-radius:10px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);box-shadow:0 10px 26px rgba(0,0,0,.35)}
      .cdm-pop.show{display:flex}
      .cdm-note-pop{position:fixed;z-index:9997;display:none;flex-direction:column;gap:6px;padding:10px;width:260px;border-radius:12px;border:1px solid var(--cdm-bd);background:var(--cdm-bg);box-shadow:0 14px 32px rgba(0,0,0,.4)}
      .cdm-note-pop.show{display:flex}
      mark.cdm-hl{border-radius:3px;padding:0 1px;cursor:pointer;color:inherit}
      mark.cdm-hl-yellow{background:rgba(250,204,21,.45)}
      mark.cdm-hl-green{background:rgba(52,211,153,.4)}
      mark.cdm-hl-has-note{border-bottom:2px dotted #f59e0b}
      .cdm-listen-bar{margin-bottom:10px;padding:10px;border-radius:12px;border:1px solid #6366f144;background:#6366f10f;display:flex;flex-direction:column;gap:8px;font-size:13px}
      .cdm-listen-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .cdm-masked-opt{position:relative;color:transparent !important;user-select:none !important;filter:blur(4px);transition:filter .15s}
      .cdm-masked-opt:hover{filter:blur(2px)}
      body.cdm-scaled main p,body.cdm-scaled main li,body.cdm-scaled [data-cdm-scalable],body.cdm-scaled #shadow-subpanel-listening{font-size:calc(1em * var(--cdm-scale,1)) !important;line-height:1.65}
      @media(max-width:767.98px){
        .cdm-fab{right:12px;bottom:calc(var(--ip-mobile-nav-h,calc(72px + env(safe-area-inset-bottom,0px))) + 12px);padding:7px 10px;font-size:12px;gap:5px;max-width:calc(50vw - 16px);white-space:nowrap;overflow:hidden}
        .cdm-fab.is-pos-custom{max-width:calc(100vw - 16px)}
        .cdm-panel{left:12px;right:12px;bottom:calc(var(--ip-mobile-nav-h,calc(72px + env(safe-area-inset-bottom,0px))) + 12px);width:auto;max-height:calc(100dvh - var(--ip-mobile-nav-h,72px) - 36px)}
      }
    `;
    document.head.appendChild(style);
  };

  const applyScale = () => {
    document.documentElement.style.setProperty('--cdm-scale', String(state.scale));
    document.body.classList.toggle('cdm-scaled', state.authVisible && Math.abs(state.scale - 1) > 0.01);
    const lbl = document.getElementById('cdm-scale-val');
    if (lbl) lbl.textContent = `${Math.round(state.scale * 100)}%`;
  };

  let syncAuthVisibilityRef = () => state.authVisible;

  const buildUI = () => {
    injectStyles();
    const root = document.createElement('div');
    root.className = 'cdm-root cdm-auth-hidden' + (isDark() ? ' cdm-dark' : '');
    root.id = 'cdm-root';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = `
      <button type="button" class="cdm-fab" id="cdm-fab" title="Chạm để mở CD-IELTS · Kéo để di chuyển vị trí">
        <span class="cdm-fab-grip" aria-hidden="true">⠿</span>
        <span class="cdm-dot"></span>
        <span>CD-IELTS</span>
        <span class="cdm-tbadge" id="cdm-fab-timer" style="display:none">20:00</span>
      </button>

      <div class="cdm-panel" id="cdm-panel" role="dialog" aria-label="Bảng điều khiển CD-IELTS">
        <div class="cdm-head">
          <span>🎧 CD-IELTS Mode</span>
          <div class="cdm-row">
            <button type="button" class="cdm-btn" id="cdm-fab-reset" title="Đưa nút CD-IELTS về góc mặc định" style="display:none">↺ Vị trí</button>
            <button type="button" class="cdm-btn" id="cdm-close">Đóng</button>
          </div>
        </div>
        <div class="cdm-body">
          <div class="cdm-sec">
            <div class="cdm-sec-title">Highlight &amp; Cỡ chữ</div>
            <div class="cdm-row">
              <button type="button" class="cdm-btn" id="cdm-hl-toggle">🖍 Bật Highlight</button>
              <span style="margin-left:auto;font-size:12px;color:var(--cdm-muted)" id="cdm-scale-val">100%</span>
              <button type="button" class="cdm-btn" id="cdm-font-dec" title="Giảm cỡ chữ">A-</button>
              <button type="button" class="cdm-btn" id="cdm-font-rst" title="Mặc định">A</button>
              <button type="button" class="cdm-btn" id="cdm-font-inc" title="Tăng cỡ chữ">A+</button>
            </div>
            <div style="font-size:11px;color:var(--cdm-muted)">Khi bật Highlight, hãy bôi đen đoạn văn trên bài đọc/đề để tô màu hoặc gắn ghi chú.</div>
          </div>

          <div class="cdm-sec">
            <div class="cdm-sec-title">Đồng hồ làm bài (Exam Timer)</div>
            <div class="cdm-timer-disp" id="cdm-timer-disp">20:00</div>
            <div class="cdm-row" style="justify-content:center">
              <button type="button" class="cdm-btn primary" id="cdm-t-start">Bắt đầu</button>
              <button type="button" class="cdm-btn" id="cdm-t-reset">Đặt lại</button>
            </div>
            <div class="cdm-row" style="justify-content:center">
              <button type="button" class="cdm-btn" data-cdm-preset="20">20p</button>
              <button type="button" class="cdm-btn" data-cdm-preset="30">30p</button>
              <button type="button" class="cdm-btn" data-cdm-preset="40">40p</button>
              <button type="button" class="cdm-btn" data-cdm-preset="60">60p</button>
              <input type="number" min="1" max="180" placeholder="phút" class="cdm-input" id="cdm-t-custom" style="width:58px">
              <button type="button" class="cdm-btn" id="cdm-t-set">Đặt</button>
            </div>
          </div>

          <div class="cdm-sec">
            <div class="cdm-row" style="justify-content:space-between">
              <span class="cdm-sec-title">Sổ ghi chú &amp; Highlight (<span id="cdm-note-count">0</span>)</span>
              <button type="button" class="cdm-btn danger" id="cdm-note-clear">Xóa hết</button>
            </div>
            <div class="cdm-note-list" id="cdm-note-list"></div>
          </div>
        </div>
      </div>

      <div class="cdm-pop" id="cdm-sel-pop">
        <button type="button" class="cdm-btn" id="cdm-act-yellow" style="background:#fde047;color:#111827;border-color:#eab308">Vàng</button>
        <button type="button" class="cdm-btn" id="cdm-act-green" style="background:#6ee7b7;color:#111827;border-color:#10b981">Xanh</button>
        <button type="button" class="cdm-btn primary" id="cdm-act-note">+ Ghi chú</button>
      </div>

      <div class="cdm-note-pop" id="cdm-note-pop">
        <div style="font-size:12px;font-weight:700">Ghi chú cho đoạn đã chọn</div>
        <textarea id="cdm-note-input" rows="3" class="cdm-input" placeholder="Nhập ghi chú, từ đồng nghĩa, bẫy đề..."></textarea>
        <div class="cdm-row" style="justify-content:flex-end">
          <button type="button" class="cdm-btn" id="cdm-note-cancel">Hủy</button>
          <button type="button" class="cdm-btn primary" id="cdm-note-save">Lưu</button>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const fab = document.getElementById('cdm-fab');
    const panel = document.getElementById('cdm-panel');
    const resetBtn = document.getElementById('cdm-fab-reset');
    const fabTimer = document.getElementById('cdm-fab-timer');
    const timerDisp = document.getElementById('cdm-timer-disp');
    const hlBtn = document.getElementById('cdm-hl-toggle');
    const selPop = document.getElementById('cdm-sel-pop');
    const notePop = document.getElementById('cdm-note-pop');
    const noteInput = document.getElementById('cdm-note-input');

    let fabDrag = null;
    const positionPanel = () => {
      if (window.innerWidth < 768 || !fabDrag || !fabDrag.hasSaved()) {
        panel.style.left = '';
        panel.style.top = '';
        panel.style.right = '';
        panel.style.bottom = '';
        return;
      }
      if (!state.open || !state.authVisible) return;
      const fr = fab.getBoundingClientRect();
      const pr = panel.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const margin = 8;
      const hdrH = getHeaderH();
      const minTop = hdrH > 0 ? hdrH + 8 : margin;
      let left = (fr.left + fr.width / 2 > vw / 2) ? (fr.right - pr.width) : fr.left;
      left = Math.max(margin, Math.min(vw - pr.width - margin, left));
      let top = (fr.top + fr.height / 2 > vh / 2) ? (fr.top - pr.height - 8) : (fr.bottom + 8);
      top = Math.max(minTop, Math.min(vh - pr.height - margin, top));
      panel.style.left = `${Math.round(left)}px`;
      panel.style.top = `${Math.round(top)}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    };

    fabDrag = bindDraggable(fab, FAB_POS_KEY, {
      onResetToggle: (show) => { resetBtn.style.display = show ? 'inline-block' : 'none'; },
      onMove: positionPanel,
      onDragEnd: positionPanel
    });
    resetBtn.addEventListener('click', () => {
      fabDrag.reset();
      positionPanel();
    });

    let observedNav = null;
    const navResizeObserver = ('ResizeObserver' in window)
      ? new ResizeObserver(() => syncMobileNavOffset())
      : null;

    const syncMobileNavOffset = () => {
      const nav = document.querySelector('nav[aria-label="Điều hướng di động"]');
      if (nav && navResizeObserver && nav !== observedNav) {
        if (observedNav) navResizeObserver.unobserve(observedNav);
        navResizeObserver.observe(nav);
        observedNav = nav;
      }
      let h = 0;
      if (nav) {
        const cs = window.getComputedStyle(nav);
        if (cs.display !== 'none' && cs.visibility !== 'hidden') {
          h = Math.ceil(nav.getBoundingClientRect().height);
        }
      }
      if (h > 0) document.documentElement.style.setProperty('--ip-mobile-nav-h', `${h}px`);
      else document.documentElement.style.removeProperty('--ip-mobile-nav-h');
      if (fabDrag.hasSaved()) fabDrag.applySaved();
      positionPanel();
    };

    if ('ResizeObserver' in window) {
      let lastFabW = 0;
      let lastFabH = 0;
      new ResizeObserver(() => {
        const r = fab.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (Math.abs(r.width - lastFabW) < 1 && Math.abs(r.height - lastFabH) < 1) return;
        lastFabW = r.width;
        lastFabH = r.height;
        if (fabDrag.hasSaved()) fabDrag.applySaved();
        positionPanel();
      }).observe(fab);
    }

    const syncAuthVisibility = () => {
      const next = isWorkspaceActive();
      if (next !== state.authVisible) {
        state.authVisible = next;
        root.classList.toggle('cdm-auth-hidden', !next);
        root.setAttribute('aria-hidden', next ? 'false' : 'true');
        if (!next) {
          state.open = false;
          panel.classList.remove('open');
          selPop.classList.remove('show');
          notePop.classList.remove('show');
          state.lastSelection = null;
        } else {
          syncMobileNavOffset();
          renderNotes();
          enhanceListening();
        }
        applyScale();
      }
      return state.authVisible;
    };
    syncAuthVisibilityRef = syncAuthVisibility;

    window.addEventListener('resize', () => {
      syncAuthVisibility();
      if (state.authVisible) syncMobileNavOffset();
    }, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => {
      syncAuthVisibility();
      if (state.authVisible) syncMobileNavOffset();
    }, 150), { passive: true });
    window.addEventListener('load', () => { syncAuthVisibility(); if (state.authVisible) syncMobileNavOffset(); }, { once: true });
    window.addEventListener('pageshow', () => syncAuthVisibility());
    window.addEventListener('popstate', () => syncAuthVisibility());
    window.addEventListener('hashchange', () => syncAuthVisibility());
    window.addEventListener('focus', () => syncAuthVisibility());
    window.addEventListener('app:auth-changed', () => syncAuthVisibility());

    const syncTheme = () => root.classList.toggle('cdm-dark', isDark());
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('storage', (e) => {
      if (e.key === 'app_dark_mode' || e.key === 'zh_dark_mode') syncTheme();
      if (e.key === ANNOT_KEY) renderNotes();
      if (e.key === FAB_POS_KEY && state.authVisible) { fabDrag.applySaved(); positionPanel(); }
    });

    const updateTimerUI = () => {
      const txt = fmtTime(state.timerLeft);
      timerDisp.textContent = txt;
      fabTimer.textContent = txt;
      fabTimer.style.display = state.timerRunning || state.timerLeft !== state.timerTotal ? 'inline-block' : 'none';
      const cls = state.timerLeft <= 60 ? 'crit' : state.timerLeft <= 300 ? 'warn' : '';
      timerDisp.className = 'cdm-timer-disp ' + cls;
      fabTimer.className = 'cdm-tbadge ' + cls;
      document.getElementById('cdm-t-start').textContent = state.timerRunning ? 'Tạm dừng' : 'Bắt đầu';
    };

    const stopTimer = () => {
      if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
      state.timerRunning = false;
      updateTimerUI();
    };

    const startTimer = () => {
      if (state.timerLeft <= 0) state.timerLeft = state.timerTotal;
      state.timerRunning = true;
      updateTimerUI();
      state.timerId = setInterval(() => {
        state.timerLeft -= 1;
        if (state.timerLeft <= 0) {
          state.timerLeft = 0;
          stopTimer();
          beep();
          recordActivity(2);
          alert('Hết giờ làm bài CD-IELTS!');
        } else {
          updateTimerUI();
        }
      }, 1000);
    };

    fab.addEventListener('click', () => {
      if (!syncAuthVisibility()) return;
      state.open = !state.open;
      panel.classList.toggle('open', state.open);
      if (state.open) positionPanel();
    });
    document.getElementById('cdm-close').addEventListener('click', () => {
      state.open = false;
      panel.classList.remove('open');
    });

    hlBtn.addEventListener('click', () => {
      state.hlMode = !state.hlMode;
      hlBtn.classList.toggle('active', state.hlMode);
      hlBtn.textContent = state.hlMode ? '🖍 Đang bật Highlight' : '🖍 Bật Highlight';
      fab.classList.toggle('hl-on', state.hlMode);
      if (!state.hlMode) selPop.classList.remove('show');
    });

    const changeScale = (next) => {
      state.scale = Math.round(Math.min(1.35, Math.max(0.85, next)) * 100) / 100;
      localStorage.setItem(SCALE_KEY, String(state.scale));
      applyScale();
    };
    document.getElementById('cdm-font-dec').addEventListener('click', () => changeScale(state.scale - 0.05));
    document.getElementById('cdm-font-rst').addEventListener('click', () => changeScale(1));
    document.getElementById('cdm-font-inc').addEventListener('click', () => changeScale(state.scale + 0.05));

    document.getElementById('cdm-t-start').addEventListener('click', () => {
      if (state.timerRunning) stopTimer(); else startTimer();
    });
    document.getElementById('cdm-t-reset').addEventListener('click', () => {
      stopTimer();
      state.timerLeft = state.timerTotal;
      updateTimerUI();
    });
    root.querySelectorAll('[data-cdm-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        stopTimer();
        state.timerTotal = Number(b.dataset.cdmPreset) * 60;
        state.timerLeft = state.timerTotal;
        updateTimerUI();
      });
    });
    document.getElementById('cdm-t-set').addEventListener('click', () => {
      const m = parseInt(document.getElementById('cdm-t-custom').value, 10);
      if (!m || m < 1 || m > 180) return;
      stopTimer();
      state.timerTotal = m * 60;
      state.timerLeft = state.timerTotal;
      updateTimerUI();
    });

    const renderNotes = () => {
      const list = loadAnnotations().filter((x) => x.page === location.pathname);
      document.getElementById('cdm-note-count').textContent = String(list.length);
      const box = document.getElementById('cdm-note-list');
      if (!list.length) {
        box.innerHTML = `<div style="color:var(--cdm-muted);font-size:12px">Chưa có highlight hoặc ghi chú nào trên trang này.</div>`;
        return;
      }
      box.innerHTML = list.map((n) => `
        <div class="cdm-note-item">
          <div class="cdm-note-quote ${n.color === 'green' ? 'green' : ''}">${esc(n.quote)}</div>
          ${n.note ? `<div>${esc(n.note)}</div>` : ''}
          <div class="cdm-row" style="justify-content:flex-end">
            <button type="button" class="cdm-btn" data-cdm-copy="${esc(n.id)}">Chép</button>
            <button type="button" class="cdm-btn danger" data-cdm-del="${esc(n.id)}">Xóa</button>
          </div>
        </div>
      `).join('');
      box.querySelectorAll('[data-cdm-del]').forEach((btn) => {
        btn.addEventListener('click', () => removeAnnotation(btn.dataset.cdmDel));
      });
      box.querySelectorAll('[data-cdm-copy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = loadAnnotations().find((x) => x.id === btn.dataset.cdmCopy);
          if (!item) return;
          const text = item.note ? `"${item.quote}" — ${item.note}` : item.quote;
          navigator.clipboard?.writeText(text).catch(() => {});
          btn.textContent = 'Đã chép';
          setTimeout(() => { btn.textContent = 'Chép'; }, 1000);
        });
      });
    };

    const removeAnnotation = (id) => {
      const next = loadAnnotations().filter((x) => x.id !== id);
      saveAnnotations(next);
      document.querySelectorAll(`mark.cdm-hl[data-cdm-id="${id}"]`).forEach((m) => {
        const p = m.parentNode;
        if (!p) return;
        while (m.firstChild) p.insertBefore(m.firstChild, m);
        p.removeChild(m);
        p.normalize();
      });
      renderNotes();
    };

    document.getElementById('cdm-note-clear').addEventListener('click', () => {
      if (!confirm('Xóa toàn bộ highlight & ghi chú của trang này?')) return;
      const keep = loadAnnotations().filter((x) => x.page !== location.pathname);
      saveAnnotations(keep);
      document.querySelectorAll('mark.cdm-hl').forEach((m) => {
        const p = m.parentNode;
        if (!p) return;
        while (m.firstChild) p.insertBefore(m.firstChild, m);
        p.removeChild(m);
        p.normalize();
      });
      renderNotes();
    });

    const applyHighlight = (color, noteText = '') => {
      if (!state.authVisible) return;
      const selInfo = state.lastSelection;
      if (!selInfo || !selInfo.quote) return;
      const id = 'hl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      try {
        const range = selInfo.range;
        const mark = document.createElement('mark');
        mark.className = `cdm-hl cdm-hl-${color}${noteText ? ' cdm-hl-has-note' : ''}`;
        mark.dataset.cdmId = id;
        if (noteText) mark.title = noteText;
        try {
          range.surroundContents(mark);
        } catch {
          try {
            const frag = range.extractContents();
            mark.appendChild(frag);
            range.insertNode(mark);
          } catch {}
        }
        mark.addEventListener('click', (e) => {
          if (!state.hlMode && !noteText) return;
          e.stopPropagation();
          const msg = noteText ? `Ghi chú: ${noteText}\n\nBạn có muốn xóa highlight này?` : 'Xóa highlight này?';
          if (confirm(msg)) removeAnnotation(id);
        });
      } catch {}
      const list = loadAnnotations();
      list.unshift({ id, page: location.pathname, color, quote: selInfo.quote.slice(0, 300), note: noteText.slice(0, 500), createdAt: new Date().toISOString() });
      saveAnnotations(list.slice(0, 300));
      recordActivity(1);
      window.getSelection()?.removeAllRanges();
      selPop.classList.remove('show');
      notePop.classList.remove('show');
      state.lastSelection = null;
      renderNotes();
    };

    const handleSelection = () => {
      if (!state.authVisible || !state.hlMode) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) { selPop.classList.remove('show'); return; }
      const text = sel.toString().trim();
      if (!text || text.length < 2) { selPop.classList.remove('show'); return; }
      const range = sel.getRangeAt(0);
      const anc = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
      if (!anc || anc.closest('#cdm-root, #sh-root, input, textarea, select, button')) return;
      const rect = range.getBoundingClientRect();
      state.lastSelection = { range: range.cloneRange(), quote: text, rect };
      selPop.style.left = `${Math.max(8, Math.min(window.innerWidth - 220, rect.left + rect.width / 2 - 100))}px`;
      selPop.style.top = `${Math.max(8, rect.top - 46)}px`;
      selPop.classList.add('show');
    };

    document.addEventListener('mouseup', () => setTimeout(handleSelection, 20));
    document.addEventListener('touchend', () => setTimeout(handleSelection, 60));
    document.addEventListener('mousedown', (e) => {
      if (!e.target.closest('#cdm-sel-pop, #cdm-note-pop')) {
        selPop.classList.remove('show');
      }
    });

    document.getElementById('cdm-act-yellow').addEventListener('click', () => applyHighlight('yellow', ''));
    document.getElementById('cdm-act-green').addEventListener('click', () => applyHighlight('green', ''));
    document.getElementById('cdm-act-note').addEventListener('click', () => {
      if (!state.lastSelection || !state.authVisible) return;
      const r = state.lastSelection.rect;
      selPop.classList.remove('show');
      notePop.style.left = `${Math.max(8, Math.min(window.innerWidth - 270, r.left))}px`;
      notePop.style.top = `${Math.max(8, Math.min(window.innerHeight - 160, r.bottom + 8))}px`;
      noteInput.value = '';
      notePop.classList.add('show');
      noteInput.focus();
    });
    document.getElementById('cdm-note-cancel').addEventListener('click', () => notePop.classList.remove('show'));
    document.getElementById('cdm-note-save').addEventListener('click', () => applyHighlight('yellow', noteInput.value.trim()));

    applyScale();
    updateTimerUI();
    renderNotes();
    syncAuthVisibility();
  };

  /* Nâng cấp gõ đáp án trực tiếp trong #shadow-subpanel-listening */
  const CTRL_RE = /^(nghe|phát|play|pause|tạm dừng|replay|nghe lại|next|tiếp|câu tiếp|trước|prev|câu trước|làm lại|reset|kiểm tra|check|nộp|submit|0\.75x|1\.0x|1x|tốc độ|gợi ý|hint|ẩn|hiện|lưu|xóa|đóng|bỏ qua|skip|←|→|▶|⏸|🔊|↻)/i;
  const normAns = (s) => String(s || '')
    .toLowerCase()
    .replace(/^[a-d]\s*[.):\-]\s*/i, '')
    .replace(/[.,!?;:"'()\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const getOptionButtons = (panel) => {
    return Array.from(panel.querySelectorAll('button')).filter((btn) => {
      if (btn.closest('.cdm-listen-bar') || btn.disabled) return false;
      const txt = btn.textContent.trim();
      if (!txt || txt.length > 80) return false;
      if (CTRL_RE.test(txt)) return false;
      return true;
    });
  };

  const applyListenMask = (panel) => {
    const btns = getOptionButtons(panel);
    if (btns.length < 2) return;
    btns.forEach((b) => b.classList.toggle('cdm-masked-opt', state.listenTyping));
  };

  const enhanceListening = () => {
    if (!state.authVisible) return;
    const panel = document.getElementById('shadow-subpanel-listening');
    if (!panel) return;
    if (!panel.querySelector('.cdm-listen-bar')) {
      const bar = document.createElement('div');
      bar.className = 'cdm-listen-bar';
      bar.innerHTML = `
        <div class="cdm-listen-row">
          <label style="display:flex;align-items:center;gap:6px;font-weight:700;cursor:pointer">
            <input type="checkbox" id="cdm-listen-toggle"> Chế độ gõ đáp án (CD-IELTS)
          </label>
          <button type="button" class="cdm-btn" id="cdm-listen-reveal" style="display:none">Hiện lựa chọn</button>
        </div>
        <div class="cdm-listen-row" id="cdm-listen-inputs" style="display:none">
          <input type="text" class="cdm-input" id="cdm-listen-text" placeholder="Nghe rồi gõ đáp án vào đây..." style="flex:1;min-width:180px">
          <button type="button" class="cdm-btn primary" id="cdm-listen-check">Kiểm tra</button>
          <button type="button" class="cdm-btn" id="cdm-listen-log-err" style="display:none">+ Sổ tay lỗi sai</button>
        </div>
        <div id="cdm-listen-msg" style="font-size:12px;display:none"></div>
      `;
      panel.prepend(bar);

      const toggle = bar.querySelector('#cdm-listen-toggle');
      const inputs = bar.querySelector('#cdm-listen-inputs');
      const reveal = bar.querySelector('#cdm-listen-reveal');
      const txtEl = bar.querySelector('#cdm-listen-text');
      const msgEl = bar.querySelector('#cdm-listen-msg');
      const logBtn = bar.querySelector('#cdm-listen-log-err');

      const showMsg = (text, color) => {
        msgEl.textContent = text;
        msgEl.style.color = color;
        msgEl.style.display = 'block';
      };

      const checkTyped = () => {
        const val = normAns(txtEl.value);
        if (!val) return;
        const btns = getOptionButtons(panel);
        const matched = btns.find((b) => {
          const bt = normAns(b.textContent);
          return bt === val || (val.length >= 3 && bt.includes(val));
        });
        if (matched) {
          state.listenTyping = false;
          applyListenMask(panel);
          state.listenTyping = toggle.checked;
          showMsg(`Đã khớp với lựa chọn "${matched.textContent.trim()}" — đang gửi đáp án để chấm...`, '#10b981');
          logBtn.style.display = 'none';
          state.lastListenTerm = matched.textContent.trim();
          matched.click();
          recordActivity(1);
          setTimeout(() => {
            logBtn.style.display = 'inline-block';
          }, 200);
        } else {
          showMsg('Chưa khớp lựa chọn nào — nghe lại hoặc bấm "Hiện lựa chọn" để đối chiếu.', '#f59e0b');
          logBtn.style.display = 'inline-block';
        }
      };

      toggle.addEventListener('change', () => {
        state.listenTyping = toggle.checked;
        inputs.style.display = state.listenTyping ? 'flex' : 'none';
        reveal.style.display = state.listenTyping ? 'inline-block' : 'none';
        msgEl.style.display = 'none';
        logBtn.style.display = 'none';
        applyListenMask(panel);
        if (state.listenTyping) txtEl.focus();
      });

      reveal.addEventListener('click', () => {
        panel.querySelectorAll('.cdm-masked-opt').forEach((b) => b.classList.remove('cdm-masked-opt'));
      });

      bar.querySelector('#cdm-listen-check').addEventListener('click', checkTyped);
      txtEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkTyped(); });

      logBtn.addEventListener('click', () => {
        pushMistake({
          lang: 'en',
          prompt: 'Listening (CD-IELTS)',
          userAnswer: txtEl.value.trim(),
          correctAnswer: state.lastListenTerm || '(điền từ đúng sau khi xem)',
          source: 'CD-IELTS Listening',
          note: 'Cần nghe lại kỹ âm nối / chính tả.'
        });
        showMsg('Đã lưu vào Sổ tay lỗi sai.', '#6366f1');
        logBtn.style.display = 'none';
      });
    }
    if (state.listenTyping) applyListenMask(panel);
  };

  const boot = () => {
    buildUI();
    let timer = null;
    new MutationObserver((mutations) => {
      const onlyInternal = mutations.every((m) => {
        const t = m.target && m.target.nodeType === 1 ? m.target : m.target?.parentElement;
        return !!(t && t.closest('#sh-root, #cdm-root'));
      });
      if (onlyInternal) return;
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        if (syncAuthVisibilityRef()) enhanceListening();
      }, 90);
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
    });
    setTimeout(() => syncAuthVisibilityRef(), 300);
    setTimeout(() => syncAuthVisibilityRef(), 1000);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();