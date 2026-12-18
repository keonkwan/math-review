function mulMany(fs) {
  return fs.reduce(function (acc, f) { return MathKit.mul(acc, f); }, MathKit.frac(1));
}
function genMany(seed, count) {
  var r = MathKit.rng(seed), out = [];
  for (var i = 0; i < count; i++) out.push(MulUnit.generate(r));
  return out;
}

test('mul: 1000개 생성 모두 선택지 4개, 값이 서로 다름', function () {
  genMany(1, 1000).forEach(function (q) {
    eq(q.choices.length, 4);
    for (var x = 0; x < 4; x++) for (var y = x + 1; y < 4; y++)
      ok(!MathKit.eq(q.choices[x].value, q.choices[y].value), q.tex);
  });
});

test('mul: 정답 선택지는 하나이고 trap이 null', function () {
  genMany(2, 300).forEach(function (q) {
    eq(q.choices[q.answerIndex].trap, null);
    eq(q.choices.filter(function (c) { return c.trap === null; }).length, 1);
  });
});

test('mul: 정답 값이 실제 계산 결과와 같음', function () {
  genMany(3, 500).forEach(function (q) {
    var expected;
    if (q.type === 'power') {
      var base = MathKit.frac(q.meta.a);
      expected = q.meta.form === 'paren' ? MathKit.pow(MathKit.neg(base), q.meta.n) : MathKit.neg(MathKit.pow(base, q.meta.n));
    } else {
      expected = mulMany(q.factors);
    }
    ok(MathKit.eq(q.choices[q.answerIndex].value, expected), q.tex);
  });
});

test('mul: 네 유형 모두 출제', function () {
  var seen = {};
  genMany(4, 200).forEach(function (q) { seen[q.type] = true; });
  eq(Object.keys(seen).sort(), ['frac', 'intInt', 'power', 'three']);
});

test('mul: 수 범위', function () {
  genMany(5, 1000).forEach(function (q) {
    var ans = q.choices[q.answerIndex].value;
    if (q.type === 'intInt') {
      q.factors.forEach(function (f) { ok(f.d === 1 && Math.abs(f.n) >= 2 && Math.abs(f.n) <= 9, q.tex); });
      ok(q.factors.some(function (f) { return f.n < 0; }), '음수 하나 이상: ' + q.tex);
    }
    if (q.type === 'frac') {
      q.factors.forEach(function (f) { ok(f.d >= 2 && f.d <= 6, q.tex); });
      ok(ans.d <= 36, q.tex);
    }
    if (q.type === 'power') ok(Math.abs(ans.n) <= 125, q.tex);
  });
});

test('mul: three 유형은 ±1 없음, 각 인수 절댓값 2~5', function () {
  genMany(6, 1000).forEach(function (q) {
    if (q.type !== 'three') return;
    eq(q.factors.length, 3);
    q.factors.forEach(function (f) { ok(f.d === 1 && Math.abs(f.n) >= 2 && Math.abs(f.n) <= 5, q.tex); });
  });
});

test('mul: 거듭제곱 — 지수 3에는 paren 함정 없음, (−2)²·−2² 출제 안 함', function () {
  genMany(7, 1000).forEach(function (q) {
    if (q.type !== 'power') return;
    ok(q.meta.n === 2 || q.meta.n === 3, q.tex);
    if (q.meta.n === 3) ok(q.choices.every(function (c) { return c.trap !== 'paren'; }), q.tex);
    if (q.meta.n === 2) ok(q.meta.a !== 2, q.tex);
  });
});

test('mul: 분수 함정 — 엇갈려 곱하기(cross)와 분자·분모 더하기(addParts) 값', function () {
  // (−2/3)×(3/4): cross → −8/9, addParts → −5/7
  var q = MulUnit.makeFrac(MathKit.frac(-2, 3), MathKit.frac(3, 4), MathKit.rng(1));
  var byTrap = {};
  q.choices.forEach(function (c) { byTrap[c.trap] = c.value; });
  eq(byTrap['null'], { n: -1, d: 2 });
  eq(byTrap.cross, { n: -8, d: 9 });
  eq(byTrap.addParts, { n: -5, d: 7 });
  eq(byTrap.sign, { n: 1, d: 2 });
});

test('mul: 거듭제곱 함정 값 — (−3)², (−2)³', function () {
  var q2 = MulUnit.makePower(3, 2, 'paren', MathKit.rng(1)), t2 = {};
  q2.choices.forEach(function (c) { t2[c.trap] = c.value.n; });
  eq([t2['null'], t2.paren, t2.timesExp, t2.timesExpNeg], [9, -9, 6, -6]);
  var q3 = MulUnit.makePower(2, 3, 'paren', MathKit.rng(1)), t3 = {};
  q3.choices.forEach(function (c) { t3[c.trap] = c.value.n; });
  eq([t3['null'], t3.sign, t3.timesExp, t3.missOne], [-8, 8, -6, 4]);
});

test('mul: 함정 대체(slip) 비율 5% 이하', function () {
  var slips = 0;
  genMany(8, 1000).forEach(function (q) {
    q.choices.forEach(function (c) { if (c.trap === 'slip') slips++; });
  });
  ok(slips <= 150, 'slip ' + slips + '개');
});

test('mul: 모든 오답 trap에 피드백 문장과 요약 이름이 있다', function () {
  genMany(9, 500).forEach(function (q) {
    q.choices.forEach(function (c) {
      if (!c.trap) return;
      ok(MulUnit.feedback[c.trap], '피드백 없음: ' + c.trap);
      ok(MulUnit.trapLabel[c.trap], '요약 이름 없음: ' + c.trap);
    });
  });
});

test('mul: 식 중간의 음수는 괄호, 풀이 문자열 있음', function () {
  genMany(10, 500).forEach(function (q) {
    ok(!/\\times\s*-/.test(q.tex), q.tex);
    ok(typeof q.solutionTex === 'string' && q.solutionTex.length > 0, q.tex);
  });
});

test('UNITS: 9개, 순서·이름, 곱셈만 available', function () {
  eq(UNITS.map(function (u) { return u.id; }), ['add', 'sub', 'mul', 'div', 'mix', 'expr', 'linexpr', 'eqprop', 'eqsolve']);
  eq(UNITS.filter(function (u) { return u.available; }).map(function (u) { return u.id; }), ['mul']);
  eq(UNITS[5].title, '문자를 사용한 식의 표현');
  ok(UNIT_IMPL.mul === MulUnit);
});
