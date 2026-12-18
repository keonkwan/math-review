// 가짜 문제: 정답은 항상 0번, 문제마다 번호가 달라 바뀐 것을 알 수 있다
var __fakeNo = 0;
function fakeGen() {
  __fakeNo++;
  return { type: 'fake', tex: 'Q' + __fakeNo, choices: [{}, {}, {}, {}], answerIndex: 0 };
}
function newGame(mode) {
  return GameEngine.create({ mode: mode, unitId: 'mul', generate: fakeGen, rng: MathKit.rng(1), now: 0 });
}

test('game: 상수', function () {
  eq([GameEngine.SPEED_MS, GameEngine.SPEED_LOCK_MS, GameEngine.ATTACK_COUNT, GameEngine.ATTACK_PENALTY_MS, GameEngine.PRACTICE_COUNT],
    [60000, 1000, 10, 5000, 10]);
});

test('speed: 오답 후 1초 잠금, 잠금 중 답 무시', function () {
  var g = newGame('speed');
  eq(GameEngine.answer(g, 1, 100).correct, false);
  ok(GameEngine.isLocked(g, 900));
  eq(GameEngine.answer(g, 0, 900).accepted, false);
  ok(!GameEngine.isLocked(g, 1101));
  eq(GameEngine.answer(g, 0, 1101).correct, true);
});

test('speed: 오답이어도 다음 문제로 넘어감', function () {
  var g = newGame('speed');
  var before = GameEngine.current(g).tex;
  GameEngine.answer(g, 2, 100);
  ok(GameEngine.current(g).tex !== before);
});

test('speed: 남은 시간과 시간 종료 후 답 무시', function () {
  var g = newGame('speed');
  eq(GameEngine.remainingMs(g, 15000), 45000);
  GameEngine.answer(g, 0, 59000);
  ok(!GameEngine.isOver(g, 59999));
  ok(GameEngine.isOver(g, 60000));
  eq(GameEngine.answer(g, 0, 60001).accepted, false);
  eq(GameEngine.remainingMs(g, 70000), 0);
  var res = GameEngine.result(g, 60001);
  eq([res.correct, res.wrong, res.timeMs], [1, 0, 60000]);
});

test('attack: 10문제 후 종료, 벌점 반영', function () {
  var g = newGame('attack');
  var r;
  for (var i = 0; i < 10; i++) r = GameEngine.answer(g, i < 2 ? 1 : 0, (i + 1) * 1000);
  eq(r.done, true);
  ok(GameEngine.isOver(g, 10000));
  eq(GameEngine.answer(g, 0, 11000).accepted, false);
  var res = GameEngine.result(g, 99999);
  eq([res.correct, res.wrong, res.elapsedMs, res.timeMs], [8, 2, 10000, 20000]);
  eq(res.wrongItems.length, 2);
  eq(res.wrongItems[0].chosenIndex, 1);
});

test('attack: 오답 후 잠금 없음, 바로 다음 문제', function () {
  var g = newGame('attack');
  GameEngine.answer(g, 3, 100);
  ok(!GameEngine.isLocked(g, 101));
  eq(GameEngine.answer(g, 0, 200).accepted, true);
});

test('practice: 답한 뒤 next 전에는 같은 문제, 두 번 답할 수 없음', function () {
  var g = newGame('practice');
  var q = GameEngine.current(g);
  var r = GameEngine.answer(g, 2, 100);
  eq([r.accepted, r.correct, r.correctIndex, r.done], [true, false, 0, false]);
  ok(GameEngine.current(g) === q);
  eq(GameEngine.answer(g, 0, 200).accepted, false);
  GameEngine.next(g);
  ok(GameEngine.current(g) !== q);
});

test('practice: 10문제 후 done, 결과에 맞힌 수·틀린 문제', function () {
  var g = newGame('practice');
  var r;
  for (var i = 0; i < 10; i++) {
    r = GameEngine.answer(g, i === 4 ? 1 : 0, i * 1000);
    if (!r.done) GameEngine.next(g);
  }
  eq(r.done, true);
  ok(GameEngine.isOver(g, 99999));
  var res = GameEngine.result(g, 99999);
  eq([res.mode, res.unitId, res.correct, res.wrong, res.wrongItems.length], ['practice', 'mul', 9, 1, 1]);
});
