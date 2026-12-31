/* LanguagePark AI Client — bearer JWT from Neon Auth, SSE stream to AI Service. */
(function (global) {
  'use strict';

  // Render Web Service name phải là languagepark-ai-tutor.
  // Có thể ghi đè bằng window.LP_AI_API_BASE trước file này nếu sau này đổi URL.
  const API_BASE = String(global.LP_AI_API_BASE || 'https://languagepark-ai-tutor.onrender.com').replace(/\/+$/, '');

  async function getToken(forceRefresh) {
    const client = global.NeonClient;
    if (!client || typeof client.getAccessToken !== 'function') {
      throw new Error('Không tìm thấy Neon Auth client. Hãy tải lại trang.');
    }
    const token = await client.getAccessToken(Boolean(forceRefresh));
    if (!token) throw new Error('Bạn cần đăng nhập LanguagePark để sử dụng AI Tutor.');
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

  async function readError(response) {
    let payload = null;
    try { payload = await response.json(); } catch (_) {}
    const messages = {
      401: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại rồi thử tiếp.',
      403: 'Origin hiện tại chưa được cho phép trên máy chủ AI.',
      429: 'Bạn đã dùng hết lượt AI hôm nay hoặc đang gửi quá nhanh.',
      502: 'Nhà cung cấp AI tạm thời chưa phản hồi. Hãy thử lại sau.',
      503: 'Máy chủ AI chưa được cấu hình xong. Hãy kiểm tra Render Web Service.'
    };
    return (payload && payload.message) || messages[response.status] || `Yêu cầu thất bại (${response.status}).`;
  }

  async function loadHistory({ course, sessionId }) {
    const query = new URLSearchParams({ course, sessionId });
    const response = await authorizedFetch(`/api/ai/history?${query.toString()}`, { method: 'GET' });
    if (!response.ok) throw new Error(await readError(response));
    return response.json();
  }

  async function loadUsage() {
    const response = await authorizedFetch('/api/ai/usage', { method: 'GET' });
    if (!response.ok) throw new Error(await readError(response));
    return response.json();
  }

  async function clearHistory({ course, sessionId }) {
    const response = await authorizedFetch('/api/ai/history', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ course, sessionId })
    });
    if (!response.ok) throw new Error(await readError(response));
    return response.json();
  }

  function parseSseFrame(frame, onDelta) {
    const line = frame.split(/\r?\n/).find((part) => part.startsWith('data:'));
    if (!line) return null;
    let payload;
    try { payload = JSON.parse(line.slice(5).trim()); } catch (_) { return null; }
    if (payload.type === 'delta' && typeof payload.text === 'string') onDelta(payload.text);
    if (payload.type === 'error') throw new Error(payload.message || 'AI Tutor gặp lỗi khi tạo câu trả lời.');
    return payload.type === 'done' ? payload : null;
  }

  async function streamChat({ course, sessionId, message, includeRomaji, onDelta }) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? global.setTimeout(() => controller.abort(), 100000) : null;
    try {
      const response = await authorizedFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
        body: JSON.stringify({ course, sessionId, message, includeRomaji: Boolean(includeRomaji) }),
        signal: controller ? controller.signal : undefined
      });
      if (!response.ok) throw new Error(await readError(response));
      if (!response.body || typeof response.body.getReader !== 'function') {
        throw new Error('Trình duyệt này không hỗ trợ nhận câu trả lời dạng streaming.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalPayload = null;

      while (true) {
        const chunk = await reader.read();
        buffer += decoder.decode(chunk.value || new Uint8Array(), { stream: !chunk.done });
        let boundary;
        while ((boundary = buffer.search(/\r?\n\r?\n/)) >= 0) {
          const frame = buffer.slice(0, boundary);
          const delimiter = buffer.slice(boundary).match(/^\r?\n\r?\n/)[0];
          buffer = buffer.slice(boundary + delimiter.length);
          const parsed = parseSseFrame(frame, onDelta);
          if (parsed) finalPayload = parsed;
        }
        if (chunk.done) break;
      }
      if (buffer.trim()) {
        const parsed = parseSseFrame(buffer, onDelta);
        if (parsed) finalPayload = parsed;
      }
      if (!finalPayload) throw new Error('Kết nối AI bị ngắt trước khi hoàn thành câu trả lời.');
      return finalPayload;
    } catch (error) {
      if (error && error.name === 'AbortError') {
        throw new Error('AI phản hồi quá lâu nên kết nối đã tạm dừng. Bạn hãy gửi lại câu hỏi.');
      }
      throw error;
    } finally {
      if (timeoutId) global.clearTimeout(timeoutId);
    }
  }

  global.LanguageParkAIClient = {
    API_BASE,
    loadHistory,
    loadUsage,
    clearHistory,
    streamChat
  };
})(window);
