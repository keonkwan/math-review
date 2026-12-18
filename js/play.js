// 문제 풀이 화면 · 결과 · 틀린 문제 돌아보기
var Play = (function () {
  var MODE_NAME = { practice: '✏️ 연습', speed: '⚡ 스피드', attack: '🏁 타임어택' };
  var FLASH_MS = 500;

  var game = null, impl = null, unitId = null, mode = null;
  var busy = false, finished = true, timerId = null, waits = [];

  function $(id) { return document.getElementById(id); }
  function now() { return performance.now(); }
  function later(fn, ms) { waits.push(setTimeout(fn, ms)); }
  function stopAll() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    waits.forEach(clearTimeout);
    waits = [];
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // KaTeX가 없으면(인터넷 끊김) 원문을 보여 준다
  function renderTex(el, tex) {
    if (window.katex) {
      katex.render(tex, el, { throwOnError: false });
    } else {
      el.innerHTML = '<span class="tex-fallback">' + escapeHtml(tex) +
        '<small>수식을 보려면 인터넷 연결이 필요해요</small></span>';
    }
  }

  function unitTitle() {
    return UNITS.filter(function (u) { return u.id === unitId; })[0].title;
  }

  function fmtSec(ms) { return (ms / 1000).toFixed(1); }
  function fmtClock(ms) {
    var s = Math.ceil(ms / 1000);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  // ---------- 시작 ----------
  function start(uid, m) {
    stopAll();
    unitId = uid; mode = m; impl = UNIT_IMPL[uid];
    game = null; busy = false; finished = false;
    $('play-chip').textContent = MODE_NAME[m] + ' · ' + unitTitle();
    $('play-question').innerHTML = '';
    $('play-choices').innerHTML = '';
    $('play-status').innerHTML = '';
    $('play-score').innerHTML = '';
    hideFeedback();
    App.show('screen-play');
    if (m === 'practice') begin();
    else countdown(3);
  }

  function countdown(n) {
    var box = $('play-countdown');
    box.classList.add('on');
    box.textContent = n;
    later(function () {
      if (n > 1) countdown(n - 1);
      else { box.classList.remove('on'); begin(); }
    }, 1000);
  }

  function begin() {
    var seed = Math.floor(Math.random() * 2147483647);
    game = GameEngine.create({ mode: mode, unitId: unitId, generate: impl.generate, rng: MathKit.rng(seed), now: now() });
    renderQuestion();
    if (mode !== 'practice') timerId = setInterval(tick, 100);
    tick();
  }

  // ---------- 그리기 ----------
  function renderQuestion() {
    var q = GameEngine.current(game);
    var qEl = $('play-question');
    renderTex(qEl, q.tex);
    qEl.classList.remove('pop'); void qEl.offsetWidth; qEl.classList.add('pop');

    var box = $('play-choices');
    box.innerHTML = '';
    box.classList.remove('locked');
    q.choices.forEach(function (c, i) {
      var b = document.createElement('button');
      b.className = 'choice';
      b.innerHTML = '<span class="key">' + (i + 1) + '</span><span class="tex"></span>';
      renderTex(b.querySelector('.tex'), c.tex);
      b.addEventListener('click', function () { choose(i); });
      box.appendChild(b);
    });
    hideFeedback();
    updateLock();
    renderScore();
  }

  function renderScore() {
    if (!game) return;
    if (mode === 'practice') {
      var n = Math.min(game.count + (game.answered ? 0 : 1), GameEngine.PRACTICE_COUNT);
      $('play-score').innerHTML = n + ' / ' + GameEngine.PRACTICE_COUNT + '번째 문제 · 맞힌 수 <b>' + game.correct + '</b>';
    } else {
      $('play-score').innerHTML = '맞힌 수 <b>' + game.correct + '</b> · 틀린 수 ' + game.wrong;
    }
  }

  function tick() {
    if (!game || finished) return;
    var t = now();
    var st = $('play-status');
    if (mode === 'speed') {
      var left = GameEngine.remainingMs(game, t);
      st.innerHTML = '<div class="bar"><i style="width:' + (left / GameEngine.SPEED_MS * 100) + '%"></i></div>' +
        '<div class="time">' + fmtClock(left) + '</div>';
      if (GameEngine.isOver(game, t)) finish();
    } else if (mode === 'attack') {
      var no = Math.min(game.count + 1, GameEngine.ATTACK_COUNT);
      var pen = game.wrong ? ' <span class="penalty">(+벌점 ' + (game.wrong * GameEngine.ATTACK_PENALTY_MS / 1000) + '초)</span>' : '';
      st.innerHTML = '<span>' + no + ' / ' + GameEngine.ATTACK_COUNT + '번째 문제</span><span class="spacer"></span>' +
        '<span class="time">' + fmtSec(t - game.startedAt) + '초</span>' + pen;
    } else {
      st.innerHTML = '';
    }
  }

  function updateLock() {
    var box = $('play-choices');
    if (mode !== 'speed' || !game) return;
    var t = now();
    if (GameEngine.isLocked(game, t)) {
      box.classList.add('locked');
      later(function () { box.classList.remove('locked'); }, game.lockedUntil - t);
    } else {
      box.classList.remove('locked');
    }
  }

  // ---------- 답 고르기 ----------
  function choose(i) {
    if (!game || busy || finished) return;
    var res = GameEngine.answer(game, i, now());
    if (!res.accepted) return;
    var buttons = $('play-choices').children;

    if (mode === 'practice') {
      Array.prototype.forEach.call(buttons, function (b) { b.disabled = true; });
      buttons[res.correctIndex].classList.add('right');
      if (!res.correct) buttons[i].classList.add('wrong');
      showFeedback(res, i);
      renderScore();
      return;
    }

    renderScore();
    if (res.correct) {
      if (res.done) finish(); else renderQuestion();
      return;
    }
    // 랭킹 게임 오답: 빨간 표시 0.5초 후 진행
    buttons[i].classList.add('wrong');
    busy = true;
    later(function () {
      busy = false;
      if (finished) return;
      if (res.done) finish(); else renderQuestion();
    }, FLASH_MS);
  }

  function showFeedback(res, chosen) {
    var q = GameEngine.current(game);
    var fb = $('play-feedback');
    fb.className = 'feedback on ' + (res.correct ? 'good' : 'bad');
    var trap = q.choices[chosen].trap;
    var msg = res.correct ? '<b>정답이에요! 👍</b>' : '<b>아쉬워요.</b> ' + escapeHtml(impl.feedback[trap] || '');
    fb.innerHTML = '<div class="msg">' + msg + '<div class="sol"></div></div>' +
      '<button class="btn primary" id="play-next">' + (res.done ? '결과 보기' : '다음 →') + '</button>';
    renderTex(fb.querySelector('.sol'), q.solutionTex);
    $('play-next').addEventListener('click', function () { nextPractice(res.done); });
    $('play-next').focus();
  }

  function hideFeedback() {
    var fb = $('play-feedback');
    fb.className = 'feedback';
    fb.innerHTML = '';
  }

  function nextPractice(done) {
    if (done) { finish(); return; }
    GameEngine.next(game);
    renderQuestion();
  }

  // ---------- 끝 ----------
  function finish() {
    if (finished) return;
    finished = true;
    stopAll();
    var result = GameEngine.result(game, now());
    var info = App.onGameFinished(result) || {};
    renderResult(result, info);
    App.show('screen-result');
  }

  function quit() {
    finished = true;
    stopAll();
    App.show('screen-unit');
  }

  function renderResult(r, info) {
    $('result-title').textContent = MODE_NAME[r.mode] + ' 결과 · ' + unitTitle();
    var s = $('result-summary');
    var html;
    if (r.mode === 'practice') {
      html = '<div class="muted">10문제 중</div><div class="big">' + r.correct + '개 맞혔어요</div>';
    } else if (r.mode === 'speed') {
      html = '<div class="muted">60초 동안</div><div class="big">' + r.correct + '개 맞힘</div>' +
        '<div class="muted">틀린 수 ' + r.wrong + '</div>';
    } else {
      html = '<div class="muted">내 기록</div><div class="big">' + fmtSec(r.timeMs) + '초</div>' +
        '<div class="muted">걸린 시간 ' + fmtSec(r.elapsedMs) + '초 + 벌점 ' + (r.wrong * 5) + '초 (오답 ' + r.wrong + ')</div>';
    }
    if (r.mode !== 'practice' && !info.saved) {
      html += '<div class="warn">' + (info.reason === 'login'
        ? '로그인하지 않아 기록이 저장되지 않았어요.'
        : '기록이 아직 저장되지 않았어요.') + '</div>';
    }
    html += '<div class="btns">' +
      '<button class="btn primary" id="result-again">' + (r.mode === 'practice' ? '한 세트 더' : '다시 도전') + '</button>' +
      (r.mode !== 'practice' ? '<button class="btn" data-go="ranking">🏆 랭킹 보기</button>' : '') +
      '<button class="btn ghost" data-go="unit">소단원으로</button></div>';
    s.innerHTML = html;
    $('result-again').addEventListener('click', function () { start(unitId, r.mode); });
    renderReview(r);
  }

  // 틀린 문제 돌아보기: 맨 위 함정 요약 → 문항별 내 답·피드백·풀이
  function renderReview(r) {
    var box = $('result-review');
    box.innerHTML = '';
    if (!r.wrongItems.length) {
      box.innerHTML = '<div class="card empty">틀린 문제가 없어요. 멋져요! 🎉</div>';
      return;
    }
    var counts = {}, order = [];
    r.wrongItems.forEach(function (w) {
      var label = impl.trapLabel[w.question.choices[w.chosenIndex].trap] || '계산 실수';
      if (!counts[label]) { counts[label] = 0; order.push(label); }
      counts[label]++;
    });
    order.sort(function (a, b) { return counts[b] - counts[a]; });
    var traps = document.createElement('div');
    traps.className = 'card traps';
    traps.innerHTML = '틀린 문제 돌아보기 · ' + order.map(function (l) {
      return escapeHtml(l) + ' <b>' + counts[l] + '번</b>';
    }).join(', ');
    box.appendChild(traps);

    r.wrongItems.forEach(function (w) {
      var q = w.question, c = q.choices[w.chosenIndex];
      var item = document.createElement('div');
      item.className = 'card item';
      item.innerHTML = '<div class="q"></div><div class="mine">내가 고른 답: <span class="t"></span></div>' +
        '<div class="fb">' + escapeHtml(impl.feedback[c.trap] || '') + '</div><div class="sol"></div>';
      renderTex(item.querySelector('.q'), q.tex);
      renderTex(item.querySelector('.t'), c.tex);
      renderTex(item.querySelector('.sol'), q.solutionTex);
      box.appendChild(item);
    });
  }

  // 키보드 1~4로 고르기, Enter로 다음
  document.addEventListener('keydown', function (e) {
    if (!document.getElementById('screen-play').classList.contains('on') || !game || finished) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= 4) { var b = $('play-choices').children[n - 1]; if (b && !b.disabled) choose(n - 1); }
  });

  window.addEventListener('DOMContentLoaded', function () {
    $('play-quit').addEventListener('click', quit);
  });

  return { start: start, renderTex: renderTex };
})();
