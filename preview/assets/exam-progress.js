/* حفظ إجابات الاختبار على السيرفر سؤالًا بسؤال */
(function () {
  'use strict';
  var cfg = window.QUIZORA_CONFIG || {};
  var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  var anon = String(cfg.supabaseAnonKey || '');

  function trainee() {
    var t = window.QUIZORA_TRAINEE;
    if (t && t.code) return t;
    try {
      var raw = sessionStorage.getItem('quizora-code-v1') || localStorage.getItem('quizora-code-v1');
      var o = raw ? JSON.parse(raw) : null;
      return o && o.code ? o : null;
    } catch (e) { return null; }
  }
  function rpc(name, body) {
    if (!base || !anon) return Promise.reject(new Error('no config'));
    return fetch(base + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: anon, Authorization: 'Bearer ' + anon, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }
  window.QZ_PROGRESS = {
    get: function (sessionId) {
      var t = trainee();
      if (!t) return Promise.resolve(null);
      return rpc('qz_draft_get', { p_code: t.code, p_session: Number(sessionId), p_name: t.full_name || null })
        .then(function (r) { return r && r.ok ? r : null; })
        .catch(function () { return null; });
    },
    save: function (sessionId, index, answer, remaining, questionId) {
      var t = trainee();
      if (!t) return Promise.resolve(null);
      return rpc('qz_draft_save', {
        p_code: t.code, p_session: Number(sessionId), p_name: t.full_name || null,
        p_index: (index === null || index === undefined) ? null : Number(index),
        p_answer: (answer === undefined ? null : answer), p_remaining: (remaining === null || remaining === undefined) ? null : Math.max(0, Math.round(remaining)),
        /* رقم السؤال مع إجابته: التصحيح وكشف الإجابة يعتمدان عليه بعد السحب العشوائي */
        p_qid: (questionId === null || questionId === undefined) ? null : Number(questionId)
      }).catch(function () { return null; });
    },
    finish: function (sessionId) {
      var t = trainee();
      if (!t) return Promise.resolve(null);
      return rpc('qz_draft_finish', { p_code: t.code, p_session: Number(sessionId) }).catch(function () { return null; });
    }
  };
})();
