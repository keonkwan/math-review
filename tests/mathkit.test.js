test('Frac 정규화', function () {
  eq(MathKit.frac(6, -8), { n: -3, d: 4 });
  eq(MathKit.frac(0, 5), { n: 0, d: 1 });
  eq(MathKit.frac(-4), { n: -4, d: 1 });
});
test('곱셈', function () {
  eq(MathKit.mul(MathKit.frac(-2, 3), MathKit.frac(3, 4)), { n: -1, d: 2 });
});
test('덧셈·부호 바꾸기·같은지', function () {
  eq(MathKit.add(MathKit.frac(1, 2), MathKit.frac(1, 3)), { n: 5, d: 6 });
  eq(MathKit.neg(MathKit.frac(2, 3)), { n: -2, d: 3 });
  ok(MathKit.eq(MathKit.frac(2, 4), MathKit.frac(1, 2)));
  ok(!MathKit.eq(MathKit.frac(1, 2), MathKit.frac(-1, 2)));
});
test('거듭제곱', function () {
  eq(MathKit.pow(MathKit.frac(-2), 3), { n: -8, d: 1 });
  eq(MathKit.pow(MathKit.frac(-3), 2), { n: 9, d: 1 });
});
test('tex 표기', function () {
  eq(MathKit.tex(MathKit.frac(-3)), '-3');
  eq(MathKit.tex(MathKit.frac(-2, 3)), '-\\frac{2}{3}');
  eq(MathKit.texOperand(MathKit.frac(-3)), '(-3)');
  eq(MathKit.texOperand(MathKit.frac(4)), '4');
  eq(MathKit.texOperand(MathKit.frac(-2, 3)), '\\left(-\\frac{2}{3}\\right)');
});
test('rng 재현성과 범위', function () {
  var a = MathKit.rng(7), b = MathKit.rng(7);
  eq([a(), a()], [b(), b()]);
  var r = MathKit.rng(1);
  for (var i = 0; i < 500; i++) {
    var k = MathKit.randInt(r, -3, 3);
    ok(k >= -3 && k <= 3 && k === Math.floor(k), String(k));
  }
});
test('shuffle은 원소를 바꾸지 않고 순서만 섞음', function () {
  var s = MathKit.shuffle(MathKit.rng(3), [1, 2, 3, 4]);
  eq(s.slice().sort(), [1, 2, 3, 4]);
});
