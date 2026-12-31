/* LanguagePark AI Learning Assistant — only appears beside a wrong learning answer. */
(function (global, document) {
  'use strict';

  const COURSE_LOGIN_TARGET = {
    en: 'index.html',
    zh: 'zh.html',
    jp: 'jp.html'
  };
  const ALLOWED_COURSES = new Set(['en', 'zh', 'jp']);
  const ALLOWED_ACTIVITIES = new Set(['quiz', 'reading', 'listening', 'grammar']);
  let dailyQuotaBlocked = false;
  let usageCheckStarted = false;

  function trim(value, max) {
    return String(value == null ? '' : value).replace(/\u0000/g, '').trim().slice(0, max);
  }

  function safeContext(input) {
    const course = String(input.course || '').toLowerCase();
    const activity = String(input.activity || 'quiz').toLowerCase();
    if (!ALLOWED_COURSES.has(course) || !ALLOWED_ACTIVITIES.has(activity)) return null;
    return {
      course,
      activity,
      question: trim(input.question, 700),
      selectedAnswer: trim(input.selectedAnswer, 350),
      correctAnswer: trim(input.correctAnswer, 350),
      lessonExplanation: trim(input.lessonExplanation, 800),
      sourceText: trim(input.sourceText, 1100),
      relatedContent: trim(input.relatedContent, 500)
    };
  }

  function setAllButtonsBlocked(message) {
    dailyQuotaBlocked = true;
    document.querySelectorAll('.lp-ai-explain-button').forEach((button) => {
      button.disabled = true;
      button.textContent = 'AI đã tạm khóa hôm nay';
      button.setAttribute('aria-label', message);
    });
  }

  function refreshDailyQuota() {
    if (usageCheckStarted || !global.LanguageParkAIClient || typeof global.LanguageParkAIClient.getUsage !== 'function') return;
    usageCheckStarted = true;
    global.LanguageParkAIClient.getUsage().then((usage) => {
      const remaining = Number(usage && usage.remaining);
      const limit = Number(usage && usage.limit);
      if (Number.isFinite(remaining) && Number.isFinite(limit) && remaining <= 0) {
        setAllButtonsBlocked('Bạn đã dùng hết lượt AI hỗ trợ hôm nay.');
      } else if (Number.isFinite(remaining) && Number.isFinite(limit)) {
        document.querySelectorAll('.lp-ai-explain-button').forEach((button) => {
          button.title = `Hôm nay còn ${remaining}/${limit} lượt AI hỗ trợ.`;
        });
      }
    }).catch(() => {
      // Không ảnh hưởng bài học nếu không đọc được quota; Backend vẫn kiểm tra trước mọi lần gọi AI.
    });
  }

  function appendLoginLink(host, course) {
    const note = document.createElement('p');
    note.className = 'lp-ai-inline-login';
    note.textContent = 'Đăng nhập để dùng lượt trợ giảng AI của tài khoản.';
    const link = document.createElement('a');
    const page = COURSE_LOGIN_TARGET[course] || 'index.html';
    link.href = `index.html?app=1&openAuth=1&next=${encodeURIComponent(page)}`;
    link.textContent = 'Đăng nhập LanguagePark';
    note.appendChild(document.createTextNode(' '));
    note.appendChild(link);
    host.appendChild(note);
  }

  function mountExplainButton(target, inputContext) {
    if (!target || !global.LanguageParkAIClient) return;
    if (target.querySelector(':scope > .lp-ai-explain-button, :scope > .lp-ai-explain-result')) return;

    const context = safeContext(inputContext || {});
    if (!context || !context.question || !context.selectedAnswer || !context.correctAnswer) return;
    if (context.selectedAnswer === context.correctAnswer) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lp-ai-explain-button';
    button.textContent = '✦ AI giải thích lỗi sai này';
    button.setAttribute('aria-expanded', 'false');

    const result = document.createElement('div');
    result.className = 'lp-ai-explain-result';
    result.hidden = true;
    result.setAttribute('role', 'status');
    result.setAttribute('aria-live', 'polite');

    target.append(button, result);
    if (dailyQuotaBlocked) {
      button.disabled = true;
      button.textContent = 'AI đã tạm khóa hôm nay';
    } else {
      refreshDailyQuota();
    }

    button.addEventListener('click', async () => {
      if (dailyQuotaBlocked) {
        result.hidden = false;
        result.textContent = 'Bạn đã dùng hết lượt trợ giảng AI hôm nay. Hãy quay lại vào ngày mai.';
        return;
      }
      if (button.disabled) return;

      button.disabled = true;
      button.textContent = '✦ Đang phân tích câu trả lời…';
      button.setAttribute('aria-expanded', 'true');
      result.hidden = false;
      result.textContent = 'AI đang xem câu hỏi, đáp án bạn chọn và lời giải của bài học.';

      try {
        const payload = await global.LanguageParkAIClient.explainMistake(context);
        result.replaceChildren();
        const answer = document.createElement('div');
        answer.className = 'lp-ai-explain-answer';
        answer.textContent = String(payload.answer || 'AI chưa trả về lời giải.');
        result.appendChild(answer);

        const usage = payload.usage;
        if (usage && Number.isFinite(Number(usage.remaining)) && Number.isFinite(Number(usage.limit))) {
          const quota = document.createElement('div');
          quota.className = 'lp-ai-explain-quota';
          quota.textContent = `Hôm nay còn ${usage.remaining}/${usage.limit} lượt AI hỗ trợ.`;
          result.appendChild(quota);
          if (Number(usage.remaining) <= 0) setAllButtonsBlocked('Bạn đã dùng hết lượt AI hỗ trợ hôm nay.');
          else button.textContent = '✓ Đã giải thích';
        } else {
          button.textContent = '✓ Đã giải thích';
        }
      } catch (error) {
        result.replaceChildren();
        const message = document.createElement('div');
        message.className = 'lp-ai-explain-error';
        message.textContent = error.message || 'Chưa kết nối được trợ giảng AI.';
        result.appendChild(message);

        if (error.status === 401 || /cần đăng nhập|đăng nhập LanguagePark/i.test(error.message || '')) {
          appendLoginLink(result, context.course);
          button.disabled = false;
          button.textContent = '✦ Thử lại sau khi đăng nhập';
        } else if (error.code === 'daily_limit_reached' || error.code === 'system_daily_limit_reached') {
          setAllButtonsBlocked(error.message);
        } else {
          button.disabled = false;
          button.textContent = '↻ Thử lại';
        }
      }
    });
  }

  global.LanguageParkAI = Object.freeze({ mountExplainButton });
})(window, document);
