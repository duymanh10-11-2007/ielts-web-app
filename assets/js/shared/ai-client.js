/* LanguagePark contextual AI client — one authenticated, structured explanation request. */
(function (global) {
  'use strict';

  const API_BASE = String(global.LP_AI_API_BASE || 'https://languagepark-ai-tutor.onrender.com').replace(/\/+$/, '');

  async function getToken(forceRefresh) {
    const client = global.NeonClient;
    if (!client || typeof client.getAccessToken !== 'function') {
      throw new Error('Không tìm thấy Neon Auth client. Hãy tải lại trang.');
    }
    const token = await client.getAccessToken(Boolean(forceRefresh));
    if (!token) throw new Error('Bạn cần đăng nhập LanguagePark để sử dụng trợ giảng AI.');
    return token;
  }

  async function authorizedFetch(path, options, retry = true) {
    let token = await getToken(false);
    let response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...(options && options.headers ? options.headers : {}), Authorization: `Bearer ${token}` }
    });

    if (response.status === 401 && retry) {
      token = await getToken(true);
      response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: { ...(options && options.headers ? options.headers : {}), Authorization: `Bearer ${token}` }
      });
    }
    return response;
  }

  async function requestJson(path, options) {
    const response = await authorizedFetch(path, options);
    let payload = {};
    try { payload = await response.json(); } catch (_) {}
    if (!response.ok) {
      const error = new Error(payload.message || `Yêu cầu thất bại (${response.status}).`);
      error.status = response.status;
      error.code = payload.error || 'request_failed';
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  async function getUsage() {
    return requestJson('/api/ai/usage', {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
  }

  async function explainMistake(context) {
    return requestJson('/api/ai/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(context)
    });
  }

  global.LanguageParkAIClient = Object.freeze({ getUsage, explainMistake });
})(window);
