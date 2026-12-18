// 아주 작은 테스트 도구: test(이름, 함수), eq(실제, 기대), ok(조건, 메시지)
var __tests = [];

function test(name, fn) { __tests.push({ name: name, fn: fn }); }

function eq(actual, expected) {
  var a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error('기대: ' + e + '\n실제: ' + a);
}

function ok(cond, msg) {
  if (!cond) throw new Error('조건 실패' + (msg ? ': ' + msg : ''));
}

window.addEventListener('load', function () {
  var pass = 0, fails = [];
  var chain = Promise.resolve();
  __tests.forEach(function (t) {
    chain = chain.then(function () {
      return Promise.resolve().then(t.fn).then(
        function () { pass++; },
        function (err) { fails.push({ name: t.name, err: err }); }
      );
    });
  });
  chain.then(function () {
    var out = document.getElementById('out');
    var lines = ['통과 ' + pass + ' / 실패 ' + fails.length];
    fails.forEach(function (f) { lines.push('✗ ' + f.name + '\n  ' + String(f.err && f.err.message || f.err).replace(/\n/g, '\n  ')); });
    out.textContent = lines.join('\n');
    out.className = fails.length ? 'bad' : 'good';
  });
});
