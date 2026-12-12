/* مسح جلسة المتدرب بالكامل، ومسحها عند دخول أي موظف على نفس المتصفح */
(function () {
  'use strict';
  var KEYS = ['quizora-code-v1', 'quizora-course-name-v1', 'quizora-course-state-v1', 'quizora-course-settings-v1'];
  function clearTrainee() {
    KEYS.forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
      try { sessionStorage.removeItem(k); } catch (e) {}
    });
    try { sessionStorage.removeItem('quizora-unlocked'); } catch (e) {}
  }
  window.QZ_SESSION = { clearTrainee: clearTrainee };
})();
