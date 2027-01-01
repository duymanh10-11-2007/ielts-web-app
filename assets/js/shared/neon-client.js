/* =====================================================================
   NEON CLIENT (Vanilla JS) — Better Auth + Data API + Smart Cache
   Không chứa mật khẩu DB hay secret key. Bảo mật bằng JWT + RLS Postgres.
===================================================================== */
(function (global) {
  'use strict';

  const AUTH_URL = 'https://ep-weathered-flower-brho3sjp.neonauth.c-6.ap-southeast-1.aws.neon.tech/neondb/auth';
  const DATA_API_URL = 'https://ep-weathered-flower-brho3sjp.apirest.c-6.ap-southeast-1.aws.neon.tech/neondb/rest/v1';

  const CACHE_VERSION_KEY = 'ielts_neon_content_version';
  const CACHE_DATA_KEY = 'ielts_neon_content_cache';

  let cachedJwt = null;
  let cachedJwtExp = 0;
  let currentUser = null;    // { id, email, name, emailVerified }
  let currentProfile = null; // { email, display_name, role }

  function normalizeLanguage(lang) {
    const page = global.location && global.location.pathname
      ? global.location.pathname.split('/').pop().toLowerCase()
      : '';
    const pageCourse = page === 'zh.html' ? 'zh' : page === 'jp.html' ? 'jp' : 'en';
    const raw = (lang !== undefined && lang !== null && String(lang).trim() !== '')
      ? lang
      : (global.ACTIVE_COURSE || pageCourse);
    return String(raw).toLowerCase().trim() || 'en';
  }

  function getCacheKeys(language) {
    const lang = normalizeLanguage(language);
    return {
      lang,
      versionKey: lang === 'en' ? CACHE_VERSION_KEY : `${CACHE_VERSION_KEY}_${lang}`,
      dataKey: lang === 'en' ? CACHE_DATA_KEY : `${CACHE_DATA_KEY}_${lang}`
    };
  }

  function decodeJwtExp(token) {
    try {
      const part = token.split('.')[1];
      if (!part) return 0;
      const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
      const payload = JSON.parse(atob(b64));
      return (payload.exp || 0) * 1000;
    } catch {
      return 0;
    }
  }

  async function parseJsonSafe(res) {
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  function extractError(data, fallback) {
    if (!data) return fallback;
    if (typeof data === 'string') return data;
    return data.message || data.error_description || data.error || data.hint || fallback;
  }

  function setToken(token) {
    if (!token) return;
    cachedJwt = token;
    cachedJwtExp = decodeJwtExp(token);
  }

  function clearSessionCache() {
    cachedJwt = null;
    cachedJwtExp = 0;
    currentUser = null;
    currentProfile = null;
  }

  async function authFetch(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const res = await fetch(`${AUTH_URL}${path}`, Object.assign({}, options, {
      headers,
      credentials: 'include'
    }));
    const headerJwt = res.headers.get('set-auth-jwt');
    if (headerJwt) setToken(headerJwt);
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      const err = new Error(extractError(data, `Auth lỗi (${res.status})`));
      err.status = res.status;
      err.code = (data && typeof data === 'object' && data.code) ? String(data.code) : '';
      throw err;
    }
    return { res, data };
  }

  async function getJwt(forceRefresh = false) {
    if (!forceRefresh && cachedJwt && cachedJwtExp > Date.now() + 60_000) {
      return cachedJwt;
    }
    // 1. Thử lấy session (Better Auth jwt plugin gắn header set-auth-jwt)
    const { data: sess } = await authFetch('/get-session', { method: 'GET' });
    if (sess && sess.user) {
      currentUser = sess.user;
    }
    if (cachedJwt && cachedJwtExp > Date.now() + 10_000) {
      return cachedJwt;
    }
    // 2. Fallback endpoint /token nếu header chưa có
    try {
      const { data: tokData } = await authFetch('/token', { method: 'GET' });
      if (tokData && tokData.token) {
        setToken(tokData.token);
        return cachedJwt;
      }
    } catch {
      // Bỏ qua nếu endpoint không bật
    }
    return cachedJwt;
  }

  async function apiFetch(path, options = {}, retried = false) {
    const jwt = await getJwt(retried);
    if (!jwt) {
      throw new Error('Bạn chưa đăng nhập hoặc phiên đã hết hạn.');
    }
    const headers = Object.assign({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${jwt}`
    }, options.headers || {});

    const res = await fetch(`${DATA_API_URL}${path}`, Object.assign({}, options, { headers }));
    if (res.status === 401 && !retried) {
      cachedJwt = null;
      return apiFetch(path, options, true);
    }
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(extractError(data, `API lỗi (${res.status})`));
    }
    return data;
  }

  // ---------------------- AUTH ----------------------
  async function signUp({ name, email, password }) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const { data } = await authFetch('/sign-up/email', {
      method: 'POST',
      body: JSON.stringify({ name: String(name || '').trim() || 'Học viên', email: cleanEmail, password })
    });
    return data;
  }

  async function verifyEmailOtp({ email, otp }) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const { data } = await authFetch('/email-otp/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail, otp: String(otp || '').trim() })
    });
    await refreshSession();
    return data;
  }

  async function resendOtp(email) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const { data } = await authFetch('/email-otp/send-verification-otp', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail, type: 'email-verification' })
    });
    return data;
  }

  async function signIn({ email, password }) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const { data } = await authFetch('/sign-in/email', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail, password })
    });
    if (data && data.user) currentUser = data.user;
    await getJwt(true);
    await ensureProfile(currentUser?.name);
    return { user: currentUser, profile: currentProfile };
  }

  async function requestPasswordReset({ email, redirectTo }) {
    const cleanEmail = String(email || '').toLowerCase().trim();
    const payload = { email: cleanEmail };
    if (redirectTo) payload.redirectTo = String(redirectTo).trim();
    const { data } = await authFetch('/request-password-reset', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data;
  }

  async function resetPassword({ newPassword, token }) {
    const { data } = await authFetch('/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        newPassword: String(newPassword || ''),
        token: String(token || '').trim()
      })
    });
    return data;
  }

  async function signOut() {
    try {
      await authFetch('/sign-out', { method: 'POST', body: '{}' });
    } finally {
      clearSessionCache();
    }
  }

  async function refreshSession() {
    try {
      const { data } = await authFetch('/get-session', { method: 'GET' });
      if (!data || !data.user) {
        clearSessionCache();
        return null;
      }
      currentUser = data.user;
      await ensureProfile(currentUser.name);
      return { user: currentUser, profile: currentProfile };
    } catch {
      clearSessionCache();
      return null;
    }
  }

  // ---------------------- PROFILE & ROLE ----------------------
  async function ensureProfile(displayName) {
    if (!currentUser || !currentUser.email) return null;
    const email = currentUser.email.toLowerCase().trim();
    const rows = await apiFetch(`/user_profiles?email=eq.${encodeURIComponent(email)}&select=email,display_name,role`);
    if (Array.isArray(rows) && rows.length > 0) {
      currentProfile = rows[0];
      return currentProfile;
    }
    const created = await apiFetch('/user_profiles', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify({
        email,
        display_name: String(displayName || currentUser.name || 'Học viên').trim(),
        role: 'member'
      })
    });
    currentProfile = Array.isArray(created) ? created[0] : created;
    return currentProfile;
  }

  function isAdmin() {
    return currentProfile?.role === 'admin';
  }

  // ---------------------- MAPPING ----------------------
  function fromLessonRow(r) {
    return {
      id: r.id,
      language: r.language || 'en',
      stage: r.stage,
      duration: r.duration || '',
      tag: r.tag || '',
      title: r.title,
      summary: r.summary || '',
      keyPoints: r.key_points || [],
      examples: r.examples || [],
      quiz: r.quiz || []
    };
  }

  function toLessonRow(l, language) {
    return {
      id: l.id,
      language: normalizeLanguage(l.language || language),
      stage: Number(l.stage) || 1,
      duration: l.duration ?? null,
      tag: l.tag ?? null,
      title: l.title,
      summary: l.summary ?? null,
      key_points: l.keyPoints || [],
      examples: l.examples || [],
      quiz: l.quiz || [],
      updated_at: new Date().toISOString()
    };
  }

  function fromFlashcardRow(r) {
    return {
      id: r.id,
      language: r.language || 'en',
      stage: r.stage,
      band: r.band || '',
      word: r.word,
      ipa: r.ipa || '',
      meaning: r.meaning,
      example: r.example || '',
      exampleVi: r.example_vi || '',
      topic: r.topic || ''
    };
  }

  function toFlashcardRow(fc, language) {
    return {
      id: fc.id,
      language: normalizeLanguage(fc.language || language),
      stage: Number(fc.stage) || 4,
      band: fc.band ?? null,
      word: String(fc.word || '').trim(),
      ipa: fc.ipa ?? null,
      meaning: fc.meaning,
      example: fc.example ?? null,
      example_vi: fc.exampleVi ?? null,
      topic: fc.topic ?? null,
      updated_at: new Date().toISOString()
    };
  }

  function groupPracticeRows(rows) {
    const out = { shadowing: [], speaking: [], readings: [], writings: [], listenings: [] };
    for (const r of rows || []) {
      const p = r.payload || {};
      if (r.kind === 'shadowing') out.shadowing.push(p);
      else if (r.kind === 'speaking') out.speaking.push(p);
      else if (r.kind === 'reading') out.readings.push(p);
      else if (r.kind === 'writing') out.writings.push(p);
      else if (r.kind === 'listening') out.listenings.push(p);
    }
    return out;
  }

  // ---------------------- SHARED CONTENT (SMART CACHE) ----------------------
  async function fetchSharedContent({ force = false, language } = {}) {
    const { lang, versionKey, dataKey } = getCacheKeys(language);
    const langFilter = encodeURIComponent(lang);

    const metaRows = await apiFetch('/app_meta?id=eq.1&select=content_version,updated_at');
    const serverVersion = Number(metaRows?.[0]?.content_version ?? 1);
    const localVersion = Number(localStorage.getItem(versionKey) || 0);

    if (!force && localVersion === serverVersion) {
      try {
        const cached = JSON.parse(localStorage.getItem(dataKey) || 'null');
        if (cached) return { version: serverVersion, language: lang, fromCache: true, ...cached };
      } catch {
        // Nếu cache hỏng thì tải lại từ server
      }
    }

    const [lessonRows, cardRows, practiceRows] = await Promise.all([
      apiFetch(`/lessons?select=*&language=eq.${langFilter}&order=stage.asc,id.asc`),
      apiFetch(`/flashcards?select=*&language=eq.${langFilter}&order=stage.asc,id.asc`),
      apiFetch(`/practice_items?select=*&language=eq.${langFilter}&order=kind.asc,stage.asc.nullslast,id.asc`)
    ]);

    const grouped = groupPracticeRows(practiceRows);
    const payload = {
      lessons: (lessonRows || []).map(fromLessonRow),
      flashcards: (cardRows || []).map(fromFlashcardRow),
      shadowing: grouped.shadowing,
      speaking: grouped.speaking,
      readings: grouped.readings,
      writings: grouped.writings,
      listenings: grouped.listenings
    };

    try {
      localStorage.setItem(versionKey, String(serverVersion));
      localStorage.setItem(dataKey, JSON.stringify(payload));
    } catch {
      // Bỏ qua nếu localStorage đầy
    }
    return { version: serverVersion, language: lang, fromCache: false, ...payload };
  }

  // ---------------------- USER PROGRESS ----------------------
  async function loadProgress() {
    if (!currentUser?.email) return null;
    const email = currentUser.email.toLowerCase().trim();
    const rows = await apiFetch(`/user_progress?user_email=eq.${encodeURIComponent(email)}&select=*`);
    const r = rows?.[0];
    if (!r) return null;
    const extra = r.state_data || {};
    return {
      completedLessons: r.completed_lessons || [],
      cardMeta: r.srs_state || {},
      dailyGoal: r.daily_goals || { cards: 10, shadow: 3, practice: 1 },
      streak: r.streak || { count: 0, lastDate: '' },
      quizAnswers: extra.quizAnswers || {},
      customCards: extra.customCards || [],
      customLessons: extra.customLessons || [],
      customSpeaking: extra.customSpeaking || [],
      customShadowing: extra.customShadowing || [],
      customReadings: extra.customReadings || [],
      speakingNotes: extra.speakingNotes || {},
      shadowScores: extra.shadowScores || {},
      readingAnswers: extra.readingAnswers || {},
      writingDrafts: extra.writingDrafts || {},
      writingCompleted: extra.writingCompleted || {},
      listeningAnswers: extra.listeningAnswers || {},
      dailyLog: extra.dailyLog || { date: '', cards: 0, shadow: 0, practice: 0 },
      settings: extra.settings || { speechRate: 1.0, accent: 'en-US', darkMode: null, voiceName: '' }
    };
  }

  async function saveProgress(appState) {
    if (!currentProfile) await ensureProfile();
    if (!currentUser?.email) throw new Error('Chưa đăng nhập.');
    const email = currentUser.email.toLowerCase().trim();
    const body = {
      user_email: email,
      completed_lessons: appState.completedLessons || [],
      srs_state: appState.cardMeta || {},
      daily_goals: appState.dailyGoal || { cards: 10, shadow: 3, practice: 1 },
      streak: appState.streak || { count: 0, lastDate: '' },
      state_data: {
        quizAnswers: appState.quizAnswers || {},
        customCards: appState.customCards || [],
        customLessons: appState.customLessons || [],
        customSpeaking: appState.customSpeaking || [],
        customShadowing: appState.customShadowing || [],
        customReadings: appState.customReadings || [],
        speakingNotes: appState.speakingNotes || {},
        shadowScores: appState.shadowScores || {},
        readingAnswers: appState.readingAnswers || {},
        writingDrafts: appState.writingDrafts || {},
        writingCompleted: appState.writingCompleted || {},
        listeningAnswers: appState.listeningAnswers || {},
        dailyLog: appState.dailyLog || { date: '', cards: 0, shadow: 0, practice: 0 },
        settings: appState.settings || { speechRate: 1.0, accent: 'en-US', darkMode: null, voiceName: '' }
      },
      updated_at: new Date().toISOString()
    };
    await apiFetch('/user_progress?on_conflict=user_email', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(body)
    });
  }

  // ---------------------- ADMIN ONLY ----------------------
  async function bumpContentVersion() {
    const rows = await apiFetch('/app_meta?id=eq.1&select=content_version');
    const next = Number(rows?.[0]?.content_version || 1) + 1;
    await apiFetch('/app_meta?id=eq.1', {
      method: 'PATCH',
      body: JSON.stringify({ content_version: next, updated_at: new Date().toISOString() })
    });
    localStorage.removeItem(CACHE_VERSION_KEY);
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(`${CACHE_VERSION_KEY}_`)) localStorage.removeItem(k);
    });
    return next;
  }

  async function upsertLessons(lessons, language) {
    if (!lessons?.length) return;
    const lang = normalizeLanguage(language);
    await apiFetch('/lessons?on_conflict=id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(lessons.map(l => toLessonRow(l, lang)))
    });
    return bumpContentVersion();
  }

  async function upsertFlashcards(cards, language) {
    if (!cards?.length) return;
    const lang = normalizeLanguage(language);
    await apiFetch('/flashcards?on_conflict=id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(cards.map(fc => toFlashcardRow(fc, lang)))
    });
    return bumpContentVersion();
  }

  async function upsertPracticeItems(kind, items, language) {
    if (!items?.length) return;
    const lang = normalizeLanguage(language);
    const rows = items.map(item => ({
      id: item.id,
      kind,
      language: normalizeLanguage(item.language || lang),
      stage: Number.isInteger(Number(item.stage)) ? Number(item.stage) : null,
      title: kind === 'shadowing' ? (item.category ?? null) : (item.title ?? null),
      payload: item,
      updated_at: new Date().toISOString()
    }));
    await apiFetch('/practice_items?on_conflict=id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows)
    });
    return bumpContentVersion();
  }

  global.NeonClient = {
    AUTH_URL,
    DATA_API_URL,
    signUp,
    verifyEmailOtp,
    resendOtp,
    signIn,
    requestPasswordReset,
    resetPassword,
    signOut,
    refreshSession,
    // Trả JWT ngắn hạn do Neon Auth cấp để gọi các backend riêng.
    // Không lưu JWT vào localStorage và không gửi thông tin người dùng tự khai báo.
    getAccessToken: (forceRefresh = false) => getJwt(Boolean(forceRefresh)),
    getUser: () => currentUser,
    getProfile: () => currentProfile,
    isAdmin,
    fetchSharedContent,
    loadProgress,
    saveProgress,
    bumpContentVersion,
    upsertLessons,
    upsertFlashcards,
    upsertPracticeItems
  };
})(window);