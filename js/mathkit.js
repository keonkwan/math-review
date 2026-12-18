// 분수 계산, KaTeX 표기, 시드 난수
var MathKit = (function () {
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }

  // 항상 기약분수, 분모는 양수
  function frac(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Error('분모가 0');
    if (d < 0) { n = -n; d = -d; }
    if (n === 0) return { n: 0, d: 1 };
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  function mul(a, b) { return frac(a.n * b.n, a.d * b.d); }
  function add(a, b) { return frac(a.n * b.d + b.n * a.d, a.d * b.d); }
  function neg(a) { return frac(-a.n, a.d); }
  function eq(a, b) { return a.n * b.d === b.n * a.d; }
  function pow(a, k) {
    var r = frac(1);
    for (var i = 0; i < k; i++) r = mul(r, a);
    return r;
  }

  function tex(f) {
    var sign = f.n < 0 ? '-' : '';
    var n = Math.abs(f.n);
    return f.d === 1 ? sign + n : sign + '\\frac{' + n + '}{' + f.d + '}';
  }

  // 식 중간에 들어갈 때: 음수면 괄호
  function texOperand(f) {
    if (f.n >= 0) return tex(f);
    return f.d === 1 ? '(' + tex(f) + ')' : '\\left(' + tex(f) + '\\right)';
  }

  // mulberry32
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }

  function shuffle(r, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  return { frac: frac, mul: mul, add: add, neg: neg, eq: eq, pow: pow, tex: tex, texOperand: texOperand,
    rng: rng, randInt: randInt, shuffle: shuffle };
})();
