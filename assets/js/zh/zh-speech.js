(function (global) {
  'use strict';

  const PUNCT_RE = /[\s.,!?;:'"()\-–—…。，！？、；：“”‘’（）【】《》·~`]/g;

  function getVoices() {
    if (!('speechSynthesis' in global)) return [];
    return global.speechSynthesis.getVoices() || [];
  }

  function pickChineseVoice() {
    const voices = getVoices();
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase().replace('_', '-') === 'zh-cn') ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('zh')) ||
      null
    );
  }

  function checkSupport() {
    const hasTts = 'speechSynthesis' in global;
    const hasRec = 'SpeechRecognition' in global || 'webkitSpeechRecognition' in global;
    const voices = getVoices();
    const zhVoice = pickChineseVoice();
    return {
      hasTts,
      hasRec,
      voicesLoaded: voices.length > 0,
      hasChineseVoice: !!zhVoice,
      voiceName: zhVoice ? `${zhVoice.name} (${zhVoice.lang})` : ''
    };
  }

  function speak(text, rate = 1.0) {
    if (!('speechSynthesis' in global) || !text) return false;
    try {
      global.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(String(text));
      utt.lang = 'zh-CN';
      utt.rate = rate;
      const v = pickChineseVoice();
      if (v) utt.voice = v;
      global.speechSynthesis.speak(utt);
      return true;
    } catch {
      return false;
    }
  }

  function createRecognizer({ onResult, onError, onEnd }) {
    const Rec = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!Rec) return null;
    const rec = new Rec();
    rec.lang = 'zh-CN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const txt = e.results?.[0]?.[0]?.transcript || '';
      if (onResult) onResult(txt);
    };
    rec.onerror = (e) => { if (onError) onError(e.error || 'error'); };
    rec.onend = () => { if (onEnd) onEnd(); };
    return rec;
  }

  function cleanHanzi(str) {
    return String(str || '').replace(PUNCT_RE, '').toLowerCase();
  }

  function diffHanzi(target, spoken) {
    const a = Array.from(cleanHanzi(target));
    const b = Array.from(cleanHanzi(spoken));
    const n = a.length;
    const m = b.length;
    if (n === 0) return { score: 0, chars: [], extra: '' };

    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const matchedA = new Array(n).fill(false);
    const matchedB = new Array(m).fill(false);
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        matchedA[i] = true;
        matchedB[j] = true;
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        i++;
      } else {
        j++;
      }
    }

    const chars = a.map((ch, idx) => ({ ch, ok: matchedA[idx] }));
    const extra = b.filter((_, idx) => !matchedB[idx]).join('');
    const okCount = matchedA.filter(Boolean).length;
    const score = Math.round((okCount / n) * 100);
    return { score, chars, extra };
  }

  global.ZhSpeech = { checkSupport, speak, createRecognizer, diffHanzi };
})(window);