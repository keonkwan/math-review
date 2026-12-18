// 게임 진행 규칙: 연습(10문제, 문항마다 [다음]) · 스피드(60초, 오답 1초 잠금) · 타임어택(10문제, 오답 +5초)
// 시각(now)은 밖에서 넘겨받는다 → 화면 없이도 테스트할 수 있다.
var GameEngine = (function () {
  var SPEED_MS = 60000, SPEED_LOCK_MS = 1000, ATTACK_COUNT = 10, ATTACK_PENALTY_MS = 5000, PRACTICE_COUNT = 10;

  function create(opts) {
    var g = {
      mode: opts.mode, unitId: opts.unitId, generate: opts.generate, rng: opts.rng,
      startedAt: opts.now, finishedAt: null, lockedUntil: 0,
      question: null, answered: false, count: 0, correct: 0, wrong: 0, wrongItems: []
    };
    g.question = g.generate(g.rng);
    return g;
  }

  function current(g) { return g.question; }

  function limitCount(g) { return g.mode === 'attack' ? ATTACK_COUNT : PRACTICE_COUNT; }

  function isOver(g, now) {
    if (g.mode === 'speed') return now - g.startedAt >= SPEED_MS;
    return g.finishedAt !== null;
  }

  function isLocked(g, now) { return now < g.lockedUntil; }

  function remainingMs(g, now) { return Math.max(0, SPEED_MS - (now - g.startedAt)); }

  function answer(g, choiceIndex, now) {
    var q = g.question;
    var no = { accepted: false, correct: false, correctIndex: q.answerIndex, done: isOver(g, now) };
    if (isOver(g, now) || isLocked(g, now) || (g.mode === 'practice' && g.answered)) return no;

    var correct = choiceIndex === q.answerIndex;
    g.count++;
    if (correct) g.correct++;
    else {
      g.wrong++;
      g.wrongItems.push({ question: q, chosenIndex: choiceIndex });
      if (g.mode === 'speed') g.lockedUntil = now + SPEED_LOCK_MS;
    }

    var done = false;
    if (g.mode !== 'speed' && g.count >= limitCount(g)) { g.finishedAt = now; done = true; }

    if (g.mode === 'practice') g.answered = true;
    else if (!done) g.question = g.generate(g.rng);

    return { accepted: true, correct: correct, correctIndex: q.answerIndex, done: done };
  }

  // 연습모드: 피드백을 본 뒤 다음 문제로
  function next(g) {
    if (g.mode !== 'practice' || !g.answered || g.finishedAt !== null) return;
    g.answered = false;
    g.question = g.generate(g.rng);
  }

  function result(g, now) {
    var end = g.mode === 'speed' ? g.startedAt + SPEED_MS : (g.finishedAt !== null ? g.finishedAt : now);
    var elapsedMs = Math.min(now, end) - g.startedAt;
    var timeMs = g.mode === 'speed' ? SPEED_MS : elapsedMs + ATTACK_PENALTY_MS * g.wrong;
    return { unitId: g.unitId, mode: g.mode, correct: g.correct, wrong: g.wrong,
      elapsedMs: elapsedMs, timeMs: timeMs, wrongItems: g.wrongItems.slice() };
  }

  return { SPEED_MS: SPEED_MS, SPEED_LOCK_MS: SPEED_LOCK_MS, ATTACK_COUNT: ATTACK_COUNT,
    ATTACK_PENALTY_MS: ATTACK_PENALTY_MS, PRACTICE_COUNT: PRACTICE_COUNT,
    create: create, current: current, answer: answer, next: next,
    isLocked: isLocked, remainingMs: remainingMs, isOver: isOver, result: result };
})();
