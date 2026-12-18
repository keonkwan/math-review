// 9개 소단원 목록. 샘플 단계에서는 곱셈만 열려 있다.
var UNITS = [
  { id: 'add', chapter: '정수와 유리수의 사칙계산', title: '덧셈', available: false },
  { id: 'sub', chapter: '정수와 유리수의 사칙계산', title: '뺄셈', available: false },
  { id: 'mul', chapter: '정수와 유리수의 사칙계산', title: '곱셈', available: true },
  { id: 'div', chapter: '정수와 유리수의 사칙계산', title: '나눗셈', available: false },
  { id: 'mix', chapter: '정수와 유리수의 사칙계산', title: '혼합계산', available: false },
  { id: 'expr', chapter: '문자를 사용한 식', title: '문자를 사용한 식의 표현', available: false },
  { id: 'linexpr', chapter: '문자를 사용한 식', title: '일차식의 덧셈과 뺄셈', available: false },
  { id: 'eqprop', chapter: '일차방정식', title: '등식의 성질과 이항', available: false },
  { id: 'eqsolve', chapter: '일차방정식', title: '일차방정식의 풀이', available: false }
];

// 소단원 구현을 id로 찾는 표 (각 unit-*.js 파일이 자기 자신을 등록)
var UNIT_IMPL = {};
