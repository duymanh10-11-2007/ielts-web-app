/* LanguagePark AI Tutor — shared drawer for English, Chinese and Japanese paths. */
(function (global, document) {
  'use strict';

  const COURSE_META = {
    en: { label: 'English · IELTS', badge: 'EN', welcome: 'Mình có thể giúp bạn học tiếng Anh, giải thích ngữ pháp, từ vựng và luyện IELTS.', suggestions: ['Khi nào dùng Present Perfect?', 'Giải thích cách dùng despite và although.', 'Cho mình 5 câu luyện từ vựng IELTS cơ bản.'] },
    zh: { label: '中文 · HSK', badge: '中', welcome: 'Mình có thể giúp bạn học Pinyin, thanh điệu, từ vựng, ngữ pháp và chữ Hán.', suggestions: ['Phân biệt 是 và 有.', 'Giải thích cách dùng 不 và 没有.', 'Tạo 5 câu luyện từ vựng HSK 1.'] },
    jp: { label: '日本語 · JLPT N5', badge: 'あ', welcome: 'Mình có thể giúp bạn học Hiragana, Katakana, từ vựng và ngữ pháp tiếng Nhật cơ bản.', suggestions: ['Phân biệt は và が.', 'Giải thích cách dùng です và ます.', 'Tạo 5 câu luyện từ vựng JLPT N5.'] }
  };

  const page = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const initialCourse = page === 'zh.html' ? 'zh' : page === 'jp.html' ? 'jp' : 'en';
  global.ACTIVE_COURSE = initialCourse;

  let activeCourse = initialCourse;
  let sessionId = getSessionId(activeCourse);
  let isOpen = false;
  let isSending = false;
  let hasLoaded = false;
  let usageLabel = '';
  let includeRomaji = false;

  function uuid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const random = Math.random() * 16 | 0;
      return (char === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
    });
  }

  function getSessionId(course) {
    const key = `lp_ai_tutor_session_v1_${course}`;
    try {
      let id = global.localStorage.getItem(key);
      if (!id) { id = uuid(); global.localStorage.setItem(key, id); }
      return id;
    } catch (_) {
      return uuid();
    }
  }

  function escapeText(value) { return String(value == null ? '' : value); }

  function renderShell() {
    const shell = document.createElement('div');
    shell.id = 'lp-ai-root';
    shell.innerHTML = `
      <button type="button" id="lp-ai-launch" class="lp-ai-launch" aria-label="Mở LanguagePark AI Tutor" aria-haspopup="dialog" aria-expanded="false">
        <span class="lp-ai-launch-spark" aria-hidden="true">✦</span><span>AI Tutor</span>
      </button>
      <div id="lp-ai-backdrop" class="lp-ai-backdrop" hidden></div>
      <aside id="lp-ai-drawer" class="lp-ai-drawer" role="dialog" aria-modal="true" aria-labelledby="lp-ai-title" aria-hidden="true">
        <header class="lp-ai-header">
          <div class="lp-ai-brand-mark" aria-hidden="true">✦</div>
          <div class="lp-ai-heading"><h2 id="lp-ai-title">LanguagePark AI</h2><p>Trợ lý đồng hành học ngoại ngữ</p></div>
          <button type="button" id="lp-ai-close" class="lp-ai-icon-btn" aria-label="Đóng trợ lý">×</button>
        </header>
        <div class="lp-ai-toolbar">
          <div class="lp-ai-course-tabs" role="group" aria-label="Chọn ngôn ngữ học">
            <button type="button" data-lp-ai-course="en">EN</button>
            <button type="button" data-lp-ai-course="zh">中文</button>
            <button type="button" data-lp-ai-course="jp">日本語</button>
          </div>
          <div class="lp-ai-toolbar-meta"><span id="lp-ai-course-label">English · IELTS</span><button type="button" id="lp-ai-clear" class="lp-ai-clear">Xóa chat</button></div>
          <label id="lp-ai-romaji-wrap" class="lp-ai-romaji" hidden><input id="lp-ai-romaji" type="checkbox"><span>Kèm Romaji</span></label>
        </div>
        <div id="lp-ai-usage" class="lp-ai-usage" aria-live="polite">Đang kiểm tra tài khoản…</div>
        <main id="lp-ai-messages" class="lp-ai-messages" aria-live="polite" aria-relevant="additions text">
          <div class="lp-ai-welcome"><div class="lp-ai-welcome-icon">✦</div><h3>Chào bạn! Mình là LanguagePark AI.</h3><p id="lp-ai-welcome-text"></p><div id="lp-ai-suggestions" class="lp-ai-suggestions"></div></div>
        </main>
        <div id="lp-ai-login-notice" class="lp-ai-login-notice" hidden>
          <strong>Đăng nhập để bắt đầu học cùng AI</strong><p>Mỗi học viên có lịch sử trò chuyện và hạn mức sử dụng riêng.</p><a id="lp-ai-login-link" href="index.html?app=1&amp;openAuth=1">Đăng nhập LanguagePark</a>
        </div>
        <form id="lp-ai-form" class="lp-ai-composer">
          <textarea id="lp-ai-input" rows="1" maxlength="3000" placeholder="Nhập câu hỏi của bạn…" aria-label="Nhập câu hỏi cho AI Tutor"></textarea>
          <button type="submit" id="lp-ai-send" aria-label="Gửi câu hỏi"><span aria-hidden="true">➤</span></button>
          <p class="lp-ai-composer-hint">Enter để gửi · Shift + Enter để xuống dòng</p>
        </form>
        <footer class="lp-ai-footer">Hội thoại được lưu riêng theo tài khoản và ngôn ngữ. Câu hỏi được gửi tới AI để tạo câu trả lời.</footer>
      </aside>`;
    document.body.appendChild(shell);
  }

  const $ = (selector) => document.querySelector(selector);
  const root = () => $('#lp-ai-root');

  function setCourse(course) {
    activeCourse = COURSE_META[course] ? course : 'en';
    global.ACTIVE_COURSE = activeCourse;
    sessionId = getSessionId(activeCourse);
    hasLoaded = false;
    document.querySelectorAll('[data-lp-ai-course]').forEach((button) => {
      const selected = button.getAttribute('data-lp-ai-course') === activeCourse;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    $('#lp-ai-course-label').textContent = COURSE_META[activeCourse].label;
    $('#lp-ai-welcome-text').textContent = COURSE_META[activeCourse].welcome;
    $('#lp-ai-romaji-wrap').hidden = activeCourse !== 'jp';
    $('#lp-ai-romaji').checked = includeRomaji;
    renderWelcomeSuggestions();
    if (isOpen) loadConversation();
  }

  function renderWelcomeSuggestions() {
    const host = $('#lp-ai-suggestions');
    host.replaceChildren();
    COURSE_META[activeCourse].suggestions.forEach((suggestion) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lp-ai-suggestion';
      button.textContent = suggestion;
      button.addEventListener('click', () => sendMessage(suggestion));
      host.appendChild(button);
    });
  }

  function addMessage(role, content, options = {}) {
    const host = $('#lp-ai-messages');
    const welcome = host.querySelector('.lp-ai-welcome');
    if (welcome) welcome.remove();
    const row = document.createElement('div');
    row.className = `lp-ai-message lp-ai-message-${role}`;
    if (options.typing) row.classList.add('is-typing');
    const bubble = document.createElement('div');
    bubble.className = 'lp-ai-bubble';
    bubble.textContent = escapeText(content);
    row.appendChild(bubble);
    host.appendChild(row);
    host.scrollTop = host.scrollHeight;
    return bubble;
  }

  function showWelcome() {
    const host = $('#lp-ai-messages');
    host.replaceChildren();
    const welcome = document.createElement('div');
    welcome.className = 'lp-ai-welcome';
    const icon = document.createElement('div'); icon.className = 'lp-ai-welcome-icon'; icon.textContent = '✦';
    const title = document.createElement('h3'); title.textContent = 'Chào bạn! Mình là LanguagePark AI.';
    const text = document.createElement('p'); text.id = 'lp-ai-welcome-text'; text.textContent = COURSE_META[activeCourse].welcome;
    const suggestions = document.createElement('div'); suggestions.id = 'lp-ai-suggestions'; suggestions.className = 'lp-ai-suggestions';
    welcome.append(icon, title, text, suggestions); host.appendChild(welcome);
    renderWelcomeSuggestions();
  }

  function showUsage(usage) {
    if (!usage) return;
    usageLabel = `Hôm nay còn ${usage.remaining}/${usage.limit} lượt hỏi`;
    $('#lp-ai-usage').textContent = usageLabel;
    $('#lp-ai-usage').classList.toggle('is-empty', usage.remaining <= 0);
  }

  function showLoggedOut() {
    $('#lp-ai-login-notice').hidden = false;
    $('#lp-ai-form').hidden = true;
    $('#lp-ai-usage').textContent = 'Cần đăng nhập để sử dụng AI Tutor.';
    const next = activeCourse === 'jp' ? 'jp.html' : activeCourse === 'zh' ? 'zh.html' : 'index.html';
    $('#lp-ai-login-link').href = `index.html?app=1&openAuth=1&next=${encodeURIComponent(next)}`;
  }

  function showLoggedIn() {
    $('#lp-ai-login-notice').hidden = true;
    $('#lp-ai-form').hidden = false;
  }

  async function loadConversation() {
    if (!$('#lp-ai-messages')) return;
    showWelcome();
    try {
      const [history, usage] = await Promise.all([
        global.LanguageParkAIClient.loadHistory({ course: activeCourse, sessionId }),
        global.LanguageParkAIClient.loadUsage()
      ]);
      showLoggedIn();
      showUsage(usage);
      const messages = Array.isArray(history.messages) ? history.messages : [];
      if (messages.length) {
        $('#lp-ai-messages').replaceChildren();
        messages.forEach((message) => addMessage(message.role === 'assistant' ? 'assistant' : 'user', message.content));
      }
      hasLoaded = true;
    } catch (error) {
      if (/đăng nhập|phiên đăng nhập|chưa đăng nhập/i.test(error.message)) {
        showLoggedOut();
      } else {
        showLoggedIn();
        $('#lp-ai-usage').textContent = error.message || 'Chưa kết nối được máy chủ AI.';
      }
    }
  }

  async function sendMessage(rawMessage) {
    const message = String(rawMessage || '').trim();
    if (!message || isSending) return;
    if (!hasLoaded) await loadConversation();
    if ($('#lp-ai-form').hidden) return;
    showLoggedIn();
    isSending = true;
    $('#lp-ai-input').value = '';
    $('#lp-ai-send').disabled = true;
    $('#lp-ai-input').disabled = true;
    addMessage('user', message);
    const assistantBubble = addMessage('assistant', 'Đang suy nghĩ…');
    assistantBubble.parentElement.classList.add('is-loading');
    let received = false;

    try {
      const result = await global.LanguageParkAIClient.streamChat({
        course: activeCourse,
        sessionId,
        message,
        includeRomaji,
        onDelta: (text) => {
          if (!received) { assistantBubble.textContent = ''; received = true; }
          assistantBubble.textContent += text;
          $('#lp-ai-messages').scrollTop = $('#lp-ai-messages').scrollHeight;
        }
      });
      assistantBubble.parentElement.classList.remove('is-loading');
      if (!received) assistantBubble.textContent = 'AI chưa trả về nội dung. Bạn thử gửi lại nhé.';
      if (Number.isFinite(result.remaining)) {
        $('#lp-ai-usage').textContent = `Hôm nay còn ${result.remaining}/${result.limit || '?'} lượt hỏi`;
      }
    } catch (error) {
      assistantBubble.parentElement.classList.remove('is-loading');
      assistantBubble.classList.add('is-error');
      assistantBubble.textContent = error.message || 'Có lỗi kết nối. Vui lòng thử lại.';
      if (/đăng nhập|phiên đăng nhập/i.test(error.message)) showLoggedOut();
      if (/hết .*lượt|quá nhanh/i.test(error.message)) $('#lp-ai-usage').textContent = error.message;
    } finally {
      isSending = false;
      $('#lp-ai-send').disabled = false;
      $('#lp-ai-input').disabled = false;
      $('#lp-ai-input').focus();
    }
  }

  function openDrawer() {
    isOpen = true;
    $('#lp-ai-backdrop').hidden = false;
    $('#lp-ai-drawer').classList.add('is-open');
    $('#lp-ai-drawer').setAttribute('aria-hidden', 'false');
    $('#lp-ai-launch').setAttribute('aria-expanded', 'true');
    document.body.classList.add('lp-ai-no-scroll');
    if (!hasLoaded) loadConversation();
    else $('#lp-ai-input').focus();
  }

  function closeDrawer() {
    isOpen = false;
    $('#lp-ai-backdrop').hidden = true;
    $('#lp-ai-drawer').classList.remove('is-open');
    $('#lp-ai-drawer').setAttribute('aria-hidden', 'true');
    $('#lp-ai-launch').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('lp-ai-no-scroll');
    $('#lp-ai-launch').focus();
  }

  async function clearConversation() {
    if (isSending) return;
    const confirmed = global.confirm('Xóa toàn bộ hội thoại AI của ngôn ngữ này?');
    if (!confirmed) return;
    try {
      await global.LanguageParkAIClient.clearHistory({ course: activeCourse, sessionId });
      showWelcome();
      await loadConversation();
    } catch (error) {
      $('#lp-ai-usage').textContent = error.message || 'Không xóa được hội thoại.';
    }
  }

  function bindEvents() {
    $('#lp-ai-launch').addEventListener('click', openDrawer);
    $('#lp-ai-close').addEventListener('click', closeDrawer);
    $('#lp-ai-backdrop').addEventListener('click', closeDrawer);
    $('#lp-ai-clear').addEventListener('click', clearConversation);
    document.querySelectorAll('[data-lp-ai-course]').forEach((button) => {
      button.addEventListener('click', () => setCourse(button.getAttribute('data-lp-ai-course')));
    });
    $('#lp-ai-romaji').addEventListener('change', (event) => { includeRomaji = event.target.checked; });
    $('#lp-ai-form').addEventListener('submit', (event) => {
      event.preventDefault();
      sendMessage($('#lp-ai-input').value);
    });
    $('#lp-ai-input').addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        $('#lp-ai-form').requestSubmit();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen) closeDrawer();
    });
  }

  function init() {
    if ($('#lp-ai-root') || !document.body || !global.LanguageParkAIClient) return;
    renderShell();
    bindEvents();
    setCourse(initialCourse);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window, document);
