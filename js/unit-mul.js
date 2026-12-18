// 정수와 유리수의 곱셈: 문제 생성기, 함정 오답, 함정 피드백
var MulUnit = (function () {
  var M = MathKit;

  var feedback = {
    sign: '부호를 다시 확인해요. 곱하는 음수가 짝수 개면 +, 홀수 개면 −예요.',
    add: '곱하지 않고 더한 값이에요. 곱셈은 절댓값끼리 곱한 뒤 부호를 정해요.',
    countOff: '한 번 더(또는 덜) 더한 값이에요. 곱하는 횟수를 다시 세어 봐요.',
    twoOnly: '앞의 두 수만 곱했어요. 세 수를 모두 곱해야 해요.',
    addParts: '분자끼리, 분모끼리 더했어요. 분수의 곱셈은 분자는 분자끼리, 분모는 분모끼리 곱해요.',
    cross: '엇갈려 곱하는 건 나눗셈(역수를 곱할 때)이에요. 곱셈은 분자끼리, 분모끼리 곱해요.',
    paren: '괄호가 무엇을 감싸는지 봐요. (−3)²은 (−3)×(−3)=9, −3²은 −(3×3)=−9예요.',
    timesExp: '지수는 곱하는 횟수예요. 3²은 3×2가 아니라 3×3, 2³은 2×3이 아니라 2×2×2예요.',
    timesExpNeg: '지수는 곱하는 횟수예요. 3²은 3×2가 아니라 3×3, 2³은 2×3이 아니라 2×2×2예요.',
    missOne: '지수가 3이면 세 번 곱해야 해요. 한 번 덜 곱했어요.',
    slip: '계산을 한 번 더 확인해 봐요.'
  };

  var trapLabel = {
    sign: '부호 실수', add: '덧셈과 혼동', countOff: '곱셈 계산 실수', twoOnly: '곱하다 빠뜨림',
    addParts: '분자·분모를 더함', cross: '나눗셈과 혼동', paren: '거듭제곱 괄호',
    timesExp: '지수를 곱으로', timesExpNeg: '지수를 곱으로', missOne: '곱한 횟수 부족', slip: '계산 실수'
  };

  function nonUnit(r, maxAbs) {
    var k;
    do { k = M.randInt(r, -maxAbs, maxAbs); } while (Math.abs(k) < 2);
    return k;
  }

  function absF(f) { return M.frac(Math.abs(f.n), f.d); }

  // 정답 + 함정 3개 → 값이 겹치면 slip으로 대체 → 섞기
  function buildChoices(answer, traps, r) {
    var used = [answer], choices = [{ value: answer, trap: null }];
    traps.forEach(function (t) {
      var v = t.value;
      var clash = used.some(function (u) { return M.eq(u, v); });
      if (clash) {
        v = null;
        for (var k = 1; v === null; k++) {
          [k, -k].forEach(function (d) {
            var cand = M.add(answer, M.frac(d));
            if (v === null && !used.some(function (u) { return M.eq(u, cand); })) v = cand;
          });
        }
        t = { value: v, trap: 'slip' };
      }
      used.push(v);
      choices.push({ value: v, trap: t.trap });
    });
    choices = M.shuffle(r, choices).map(function (c) {
      return { tex: M.tex(c.value), value: c.value, trap: c.trap };
    });
    var answerIndex = 0;
    choices.forEach(function (c, i) { if (c.trap === null) answerIndex = i; });
    return { choices: choices, answerIndex: answerIndex };
  }

  function product(fs) {
    return fs.reduce(function (acc, f) { return M.mul(acc, f); }, M.frac(1));
  }

  function joinTimes(fs) { return fs.map(M.texOperand).join('\\times '); }

  function signedAbsProductTex(fs, ans) {
    var inner = fs.map(function (f) { return M.tex(absF(f)); }).join('\\times ');
    return (ans.n < 0 ? '-' : '+') + '(' + inner + ')';
  }

  function makeIntInt(r) {
    var a, b;
    do { a = nonUnit(r, 9); b = nonUnit(r, 9); } while (a > 0 && b > 0);
    var fs = [M.frac(a), M.frac(b)], ans = product(fs);
    var off = M.randInt(r, 0, 1) ? Math.abs(a) : Math.abs(b);
    var traps = [
      { value: M.neg(ans), trap: 'sign' },
      { value: M.frac(a + b), trap: 'add' },
      { value: M.add(ans, M.frac(M.randInt(r, 0, 1) ? off : -off)), trap: 'countOff' }
    ];
    var c = buildChoices(ans, traps, r);
    return { type: 'intInt', tex: joinTimes(fs), factors: fs, choices: c.choices, answerIndex: c.answerIndex,
      solutionTex: joinTimes(fs) + '=' + signedAbsProductTex(fs, ans) + '=' + M.tex(ans) };
  }

  function makeThree(r) {
    var ns;
    do { ns = [nonUnit(r, 5), nonUnit(r, 5), nonUnit(r, 5)]; } while (ns.every(function (x) { return x > 0; }));
    var fs = ns.map(function (x) { return M.frac(x); }), ans = product(fs);
    var traps = [
      { value: M.neg(ans), trap: 'sign' },
      { value: M.mul(fs[0], fs[1]), trap: 'twoOnly' },
      { value: M.frac(ns[0] + ns[1] + ns[2]), trap: 'add' }
    ];
    var c = buildChoices(ans, traps, r);
    var negCount = ns.filter(function (x) { return x < 0; }).length;
    return { type: 'three', tex: joinTimes(fs), factors: fs, choices: c.choices, answerIndex: c.answerIndex,
      solutionTex: joinTimes(fs) + '=' + signedAbsProductTex(fs, ans) + '=' + M.tex(ans) +
        '\\quad(\\text{음수 ' + negCount + '개})' };
  }

  // p×q 분수 곱셈 (테스트에서 직접 부르기 위해 공개)
  function makeFrac(p, q, r) {
    var fs = [p, q], ans = product(fs);
    var s = ans.n < 0 ? -1 : 1;
    var traps = [
      { value: M.neg(ans), trap: 'sign' },
      { value: M.frac(s * (Math.abs(p.n) + Math.abs(q.n)), p.d + q.d), trap: 'addParts' },
      { value: M.frac(s * Math.abs(p.n) * q.d, p.d * Math.abs(q.n)), trap: 'cross' }
    ];
    var c = buildChoices(ans, traps, r);
    var sign = s < 0 ? '-' : '';
    return { type: 'frac', tex: joinTimes(fs), factors: fs, choices: c.choices, answerIndex: c.answerIndex,
      solutionTex: joinTimes(fs) + '=' + sign + '\\frac{' + Math.abs(p.n) + '\\times ' + Math.abs(q.n) + '}{' +
        p.d + '\\times ' + q.d + '}=' + M.tex(ans) };
  }

  function randomFrac(r) {
    var d = M.randInt(r, 2, 6), n = M.randInt(r, 1, d - 1);
    return M.frac(M.randInt(r, 0, 1) ? n : -n, d);
  }

  function makeFracRandom(r) {
    var p, q, best = null;
    // 약분이 생기는 쌍을 우선 (최대 20번 시도)
    for (var i = 0; i < 20; i++) {
      p = randomFrac(r); q = randomFrac(r);
      if (p.n > 0 && q.n > 0) continue;
      if (!best) best = [p, q];
      var ans = M.mul(p, q);
      if (ans.d < p.d * q.d) { best = [p, q]; break; }
    }
    if (!best) best = [M.frac(-2, 3), M.frac(3, 4)];
    return makeFrac(best[0], best[1], r);
  }

  // 거듭제곱: form 'paren' = (−a)ⁿ, 'neg' = −aⁿ
  function makePower(a, n, form, r) {
    var base = M.frac(a);
    var ans = form === 'paren' ? M.pow(M.neg(base), n) : M.neg(M.pow(base, n));
    var traps;
    if (n === 2) {
      traps = [
        { value: M.neg(ans), trap: 'paren' },
        { value: M.frac(a * 2), trap: 'timesExp' },
        { value: M.frac(-a * 2), trap: 'timesExpNeg' }
      ];
    } else {
      var two = form === 'paren' ? M.pow(M.neg(base), 2) : M.neg(M.pow(base, 2));
      traps = [
        { value: M.neg(ans), trap: 'sign' },
        { value: M.frac((ans.n < 0 ? -1 : 1) * a * 3), trap: 'timesExp' },
        { value: two, trap: 'missOne' }
      ];
    }
    var c = buildChoices(ans, traps, r);
    var tex = form === 'paren' ? '(-' + a + ')^{' + n + '}' : '-' + a + '^{' + n + '}';
    var reps = [];
    for (var i = 0; i < n; i++) reps.push(form === 'paren' ? '(-' + a + ')' : String(a));
    var expanded = form === 'paren' ? reps.join('\\times ') : '-(' + reps.join('\\times ') + ')';
    return { type: 'power', tex: tex, factors: [], meta: { a: a, n: n, form: form },
      choices: c.choices, answerIndex: c.answerIndex, solutionTex: tex + '=' + expanded + '=' + M.tex(ans) };
  }

  function makePowerRandom(r) {
    var n = M.randInt(r, 2, 3);
    var a = n === 2 ? M.randInt(r, 3, 5) : M.randInt(r, 2, 4);
    return makePower(a, n, M.randInt(r, 0, 1) ? 'paren' : 'neg', r);
  }

  function generate(r) {
    switch (M.randInt(r, 0, 3)) {
      case 0: return makeIntInt(r);
      case 1: return makeThree(r);
      case 2: return makeFracRandom(r);
      default: return makePowerRandom(r);
    }
  }

  return { generate: generate, makeFrac: makeFrac, makePower: makePower, feedback: feedback, trapLabel: trapLabel,
    concept: [] };
})();

UNIT_IMPL.mul = MulUnit;
