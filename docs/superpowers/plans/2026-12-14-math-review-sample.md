# 중1 학년말 복습 — 곱셈 샘플 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. (교사 요청: 서브에이전트·worktree 없이 이 폴더에서 직접 진행)

**Goal:** '정수와 유리수의 곱셈' 소단원 하나를 개념확인 · 연습 · 랭킹(스피드/타임어택)까지 완성하고, 구글 로그인 · 시트 저장 · 랭킹판 · 관리자/시즌 기능을 실제로 연동한다.

**Architecture:** GitHub Pages에 올리는 정적 사이트(클래식 `<script src>`만 사용)와, 교사 구글 계정의 Apps Script 웹 앱 + 스프레드시트 서버로 구성한다. 계산·채점·랭킹 규칙은 DOM과 분리된 순수 함수로 만들어 브라우저 테스트 페이지로 검증한다. 서버 순수 로직(`server/logic.js`)은 브라우저 테스트와 Apps Script가 같은 파일을 쓴다.

**Tech Stack:** HTML/CSS/바닐라 JS(ES 모듈 없음), KaTeX(CDN), Google Identity Services, Google Apps Script + Google Sheets.

**Spec:** `docs/superpowers/specs/2026-12-14-math-review-design.md`

## Global Constraints

- 첫 화면 파일: `index.html`. 기본 구성: `index.html` / `style.css` / `script.js`, 추가 로직은 `js/*.js` 클래식 스크립트.
- ES 모듈(`type="module"`, `import`/`export`) 금지, 로컬 `fetch` 금지.
- 모든 문제는 4지선다, 선택지 4개는 값이 서로 달라야 한다.
- 수: 정수 −9~9, 분모 2~6. 거듭제곱 지수 2~3.
- 수식은 KaTeX, 분수는 가로줄 분수(`\frac`), 식 맨 앞이 아닌 음수는 괄호: `3 \times (-2)`.
- 스피드: 60초, 오답 시 버튼 1초 잠금. 타임어택: 10문제, 오답 1개당 +5초. 연습: 10문제 세트.
- 랭킹 게임 중 문항별 풀이 없음(빨간 표시 약 0.5초). 끝나면 결과 → 틀린 문제 돌아보기 → 랭킹판.
- 랭킹: 학생·랭킹판마다 최고 기록 1개. 순위 기준은 스피드 맞힌 개수↓·오답↑, 타임어택 (시간+벌점)↑. 기준이 같으면 **공동 순위**(1,2,2,4 방식)이고, 공동 순위 안에서는 **최근 기록(recordedAt 큰 쪽)이 위**. 표시: **50위까지(50위 공동 순위는 모두) + 내 순위**, 랭킹판 기본 모드는 **타임어택**.
- 첫 화면 제목: "중학교 1학년 수학 복습", 안내: "[개념확인] → [연습] → [랭킹 도전] 순서로 해 보세요!"
- 랭킹판은 학생 도메인 로그인 계정과 관리자만 열람.
- 기록 저장은 '참여 계정 앞부분'(예: `sr261`)과 일치하는 계정만.
- 별명: 2~10자, 한글·영문·숫자만, 중복 불가, 금칙어 거부. 기록은 이메일에 연결.
- 화면: 크롬북 실사용 높이 약 600px(1366×600)에서 문제+보기 4개가 스크롤 없이 보여야 한다.
- 모든 화면 문구는 한국어.
- **커밋은 매 Task마다 묻지 않는다.** 의미 있는 묶음(교사 확인 지점 등)에서 필요하다고 판단될 때 교사에게 물어보고 커밋한다. 아래 "커밋" 단계는 그 시점의 후보다. 푸시·파일 삭제는 항상 먼저 묻는다.
- 개발 중 시험은 **교사 개인 구글 계정**으로 한다: 설정 `studentDomain = gmail.com`, `accountPrefix = ''`(빈칸 = 도메인 안의 모든 계정 기록 허용), `adminEmail` = 같은 개인 계정. 학생 계정 차단 여부는 Task 10에서 실제 학생 계정으로 확인한다.

## Review Focus

1. **함정 오답이 정답과 같은 값이 되는 경우**(예: 0이 섞인 곱, (−1)²) → 선택지 4개가 반드시 서로 다른 값이어야 한다. → Task 3 테스트 `mul: 1000개 생성 모두 선택지 값 4개 서로 다름`.
2. **분수 결과가 기약분수가 아니거나 분모가 음수로 표시되는 경우** → 항상 기약, 분모 양수, 정수는 분수 없이 표시. → Task 2 테스트 `Frac 정규화`, `tex 표기`.
3. **스피드 60초가 끝난 뒤 들어온 클릭 / 잠금 중 클릭** → 무시되고 점수에 반영되지 않아야 한다. → Task 4 테스트 `speed: 시간 종료 후 답 무시`, `speed: 잠금 중 답 무시`.
4. **저장 중 네트워크 실패 · 토큰 만료로 기록이 사라지는 경우** → 기기에 임시 보관 후 재로그인/재시도 시 저장. → Task 8 테스트 `pending: 저장 전 보관, 성공 시 제거`.
5. **삭제된 기록이 차순위 복구로 되살아나는 경우** → '삭제됨' 기록은 최고 기록 계산에서 제외. → Task 7 테스트 `bestOf: 삭제됨 제외`.

---

## 파일 구조

| 파일 | 책임 |
|---|---|
| `index.html` | 모든 화면(section) 마크업, 스크립트 로드 순서 |
| `style.css` | 전체 스타일(크롬북 1366×600 기준) |
| `script.js` | 앱 시작점: 화면 전환, 상태, 각 모듈 연결 |
| `js/config.js` | `APP_CONFIG = { apiUrl, googleClientId }` — 교사가 채우는 값 |
| `js/mathkit.js` | 분수 `Frac`, KaTeX용 TeX 문자열, 시드 난수 |
| `js/units.js` | 9개 소단원 목록(곱셈만 `available: true`) |
| `js/unit-mul.js` | 곱셈 문제 생성기, 함정, 함정 피드백, 개념확인 카드 정의 |
| `js/game.js` | 연습/스피드/타임어택 게임 엔진(순수 로직) |
| `js/concept.js` | 개념확인 카드 렌더링과 상호작용 |
| `js/play.js` | 문제 풀이 화면 · 결과 · 틀린 문제 돌아보기 렌더링 |
| `js/auth.js` | Google Identity Services 로그인, 토큰 보관 |
| `js/api.js` | Apps Script 호출, 재시도, 임시 보관(pending) |
| `js/ranking.js` | 랭킹판 렌더링 |
| `js/admin.js` | 관리 화면 |
| `server/logic.js` | 서버 순수 로직(토큰 claim 검사, 계정 판별, 별명, 기록 비교·검증) — Apps Script에 `logic.gs`로 붙여 넣음 |
| `server/Code.js` | Apps Script 진입점 `doPost`, 시트 읽기·쓰기 — Apps Script에 `Code.gs`로 붙여 넣음 |
| `login-test.html`, `login-test.js` | 1단계 학생 로그인 시험 페이지 |
| `docs/setup-guide.md` | 교사 설정 안내서(한국어, 단계별) |
| `tests/tests.html`, `tests/harness.js`, `tests/*.test.js` | 브라우저 테스트 페이지 |
| `mockups/*.html` | 화면 미리보기(확정 후 교사 동의를 받아 삭제) |

**테스트 실행 방법(모든 Task 공통):** 로컬 서버(`scratchpad/serve.ps1`, PowerShell HttpListener)를 띄우고 내장 브라우저로 `http://localhost:8765/tests/tests.html`을 열어 페이지 텍스트를 읽는다. 통과 기준: 맨 위 줄 `통과 N / 실패 0`. (내장 브라우저에서 스크립트가 실행되지 않으면 교사에게 이 파일을 더블클릭해 결과 줄을 알려 달라고 요청한다.)

---

### Task 1: 로그인 시험 페이지 + 안내서(로그인 부분)

**목표:** 교사 개인 계정으로 구글 로그인 → Apps Script 토큰 검증 → 응답까지 한 바퀴가 실제로 도는지 확인한다(GitHub Pages · OAuth 클라이언트 ID · Apps Script 배포 설정 검증). 학생 계정 차단 여부는 학생 계정이 생긴 뒤 Task 10에서 같은 페이지로 확인한다.

**Files:**
- Create: `login-test.html`, `login-test.js`, `js/config.js`, `server/Code.js`(임시: `whoami`만), `docs/setup-guide.md`(1~4장)

**Interfaces:**
- Produces: `APP_CONFIG.apiUrl`, `APP_CONFIG.googleClientId` (js/config.js). 서버 요청 형식: `POST apiUrl`, `Content-Type: text/plain;charset=utf-8`, 본문 `{"action": string, "idToken": string, ...payload}`, 응답 `{"ok": true, ...}` 또는 `{"ok": false, "error": string}`.

- [ ] **Step 1:** `js/config.js` 작성: `var APP_CONFIG = { apiUrl: '', googleClientId: '' };` 와 "교사가 안내서 3·4장에서 받은 값을 넣는 곳" 주석.
- [ ] **Step 2:** `login-test.html`/`login-test.js` 작성. GIS 스크립트(`https://accounts.google.com/gsi/client`)로 로그인 버튼 렌더 → 받은 credential(JWT)의 payload를 디코드해 `이메일 도메인`, `hd` 값을 화면에 표시(전체 이메일은 앞 4글자만 보이고 나머지는 `***`) → [서버 확인] 버튼이 `{action:'whoami', idToken}`을 POST해 응답을 표시. 설정값이 비어 있거나 `file://`이면 "GitHub Pages 주소에서 열어 주세요" 안내.
- [ ] **Step 3:** `server/Code.js`에 `doPost(e)` 작성: 본문 JSON 파싱 → `UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + token, {muteHttpExceptions:true})` → `aud === CLIENT_ID`(스크립트 속성 `CLIENT_ID`), `exp > 현재초`, `email_verified === 'true'` 확인 → `{ok:true, email}` 반환. `ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON)`.
- [ ] **Step 4:** `docs/setup-guide.md` 1~4장 작성: ① GitHub 저장소·Pages 켜기 ② 스프레드시트 만들고 Apps Script에 `Code.gs` 붙여넣기·웹 앱 배포(실행: 나, 액세스: 모든 사용자) ③ Google Cloud에서 OAuth 클라이언트 ID 발급(승인된 자바스크립트 원본 = GitHub Pages 주소) ④ `js/config.js`와 스크립트 속성 `CLIENT_ID` 채우기 ⑤ 개인 계정으로 시험 ⑥ (학생 계정이 생기면) 학생 계정으로 시험 → 막히면 "학교 Google 관리자에게 이 클라이언트 ID를 신뢰 앱으로 등록 요청" 문구 예시. 안내서 맨 앞에 "지금 정보부에 문의할 것"(학생 계정의 외부 앱 구글 로그인 허용 여부, 시험용 학생 계정 발급 가능 여부) 상자를 둔다.
- [ ] **Step 5 (교사 확인 지점):** 교사가 안내서대로 설정 → 개인 계정으로 `login-test.html` 확인. (a) 로그인·서버 확인 모두 성공 → Task 2로 (b) 실패 → 원인(클라이언트 ID 원본 주소, 배포 액세스 권한, 스크립트 속성) 디버깅.
- [ ] **Step 6: 커밋(승인 후)** `git add login-test.html login-test.js js/config.js server/Code.js docs/setup-guide.md` → `git commit -m "로그인 시험 페이지와 설정 안내서(로그인)"`

---

### Task 2: 화면 미리보기 확정 + 테스트 하네스 + 분수 도구

**Files:**
- Create: `mockups/home.html`, `mockups/play.html`, `mockups/concept.html`, `mockups/ranking.html` (공통 `mockups/mock.css`)
- Create: `tests/tests.html`, `tests/harness.js`, `tests/mathkit.test.js`, `js/mathkit.js`

**Interfaces:**
- Produces (`js/mathkit.js`, 전역 `MathKit`):
  - `MathKit.frac(n, d=1) -> {n, d}` (기약, `d > 0`)
  - `MathKit.mul(a, b)`, `MathKit.add(a, b)`, `MathKit.neg(a)`, `MathKit.eq(a, b) -> boolean`, `MathKit.pow(a, k)`
  - `MathKit.tex(f) -> string` (정수면 `"-3"`, 분수면 `"-\\frac{2}{3}"`)
  - `MathKit.texOperand(f) -> string` (음수면 괄호: `"(-3)"`, `"\\left(-\\frac{2}{3}\\right)"`)
  - `MathKit.rng(seed) -> () => number` (0 이상 1 미만, 같은 seed면 같은 수열), `MathKit.randInt(rng, lo, hi)`, `MathKit.shuffle(rng, arr)`
- Produces (`tests/harness.js`): `test(name, fn)`(fn이 Promise를 반환하면 기다림), `eq(actual, expected)`(JSON 비교), `ok(cond, msg)`; 모든 테스트가 끝난 뒤 결과 첫 줄 `통과 N / 실패 M`, 실패 항목은 이름과 값 표시.

- [ ] **Step 1 (교사 확인 지점):** 미리보기 4장 작성 — 1366×600 틀 안에 첫 화면(로그인·랭킹 보기·소단원 목록), 문제 풀이(가로줄 분수 보기 4개 2×2, 타이머·점수), 개념확인 카드 1장(수직선, 좌우 2단: 왼쪽 읽기·조작 / 오른쪽 확인 문제), 랭킹판(내 줄 강조). 교사에게 보여 주고 수정 의견 반영 후 확정. 확정된 색·크기·배치를 이후 `style.css`의 기준으로 쓴다.
- [ ] **Step 2: 실패하는 테스트 작성** (`tests/mathkit.test.js`)

```js
test('Frac 정규화', () => {
  eq(MathKit.frac(6, -8), {n: -3, d: 4});
  eq(MathKit.frac(0, 5), {n: 0, d: 1});
});
test('곱셈', () => eq(MathKit.mul(MathKit.frac(-2, 3), MathKit.frac(3, 4)), {n: -1, d: 2}));
test('거듭제곱', () => eq(MathKit.pow(MathKit.frac(-2), 3), {n: -8, d: 1}));
test('tex 표기', () => {
  eq(MathKit.tex(MathKit.frac(-3)), '-3');
  eq(MathKit.tex(MathKit.frac(-2, 3)), '-\\frac{2}{3}');
  eq(MathKit.texOperand(MathKit.frac(-3)), '(-3)');
  eq(MathKit.texOperand(MathKit.frac(4)), '4');
  eq(MathKit.texOperand(MathKit.frac(-2, 3)), '\\left(-\\frac{2}{3}\\right)');
});
test('rng 재현성', () => {
  const a = MathKit.rng(7), b = MathKit.rng(7);
  eq([a(), a()], [b(), b()]);
});
```

- [ ] **Step 3:** 테스트 페이지를 열어 실패 확인(`MathKit is not defined`).
- [ ] **Step 4:** `js/mathkit.js` 구현(유클리드 호제법으로 약분, rng는 mulberry32).
- [ ] **Step 5:** 테스트 페이지에서 `실패 0` 확인.
- [ ] **Step 6: 커밋(승인 후)** `git add tests js/mathkit.js mockups` → `git commit -m "분수 도구와 테스트 페이지, 화면 미리보기"`

---

### Task 3: 곱셈 문제 생성기 · 함정 · 피드백 + 소단원 목록

**Files:**
- Create: `js/units.js`, `js/unit-mul.js`, `tests/unit-mul.test.js`

**Interfaces:**
- Consumes: `MathKit` 전부.
- Produces:
  - `UNITS`: `[{id, chapter, title, available}]` 9개. id 순서: `add, sub, mul, div, mix, expr, linexpr, eqprop, eqsolve`. 곱셈만 `available: true`, 그 외 "준비 중".
  - `UNIT_IMPL = { mul: MulUnit }` — 소단원 구현을 id로 찾는 표.
  - `MulUnit.generate(rng) -> Question`
  - `Question = { type: 'intInt'|'three'|'frac'|'power', tex: string, factors: Frac[], choices: [{tex, value: Frac, trap: string|null}] (4개), answerIndex: number, solutionTex: string }`
  - `MulUnit.trapLabel[trap] -> string` (요약용 짧은 이름, 예: `sign` → "부호 실수")
  - `MulUnit.feedback[trap] -> string` (함정 피드백 한국어 문장)
  - `MulUnit.concept` — 개념확인 카드 정의(Task 6에서 사용)

**문제 유형과 함정(생성 규칙):**

| type | 문제 | 함정 trap id → 오답 값 |
|---|---|---|
| intInt | a×b, a,b ∈ [−9,9]\{0,1,−1}, 하나 이상 음수 | `sign` → −정답, `add` → a+b, `countOff` → 정답±(|a| 또는 |b|) (한 번 더/덜 더한 실수) |
| three | a×b×c, 각 ∈ [−5,5]\{0, 1, −1}, 음수 1~3개 | `sign` → −정답, `twoOnly` → 앞 두 수의 곱, `add` → a+b+c |
| frac | p×q, 분수 분모 2~6, 약분이 생기는 쌍을 우선 | `sign` → −정답, `addParts` → (분자합)/(분모합), `cross` → (a·d)/(b·c) (나눗셈 역수 혼동 — 학년말 복습이라 유지, 교사 결정) |
| power, n=2 | (−a)² 또는 −a², a 3~5 (a=2 제외) | `paren` → −정답, `timesExp` → a×2, `timesExpNeg` → −(a×2) |
| power, n=3 | (−a)³ 또는 −a³, a 2~4 | `sign` → −정답, `timesExp` → 정답의 부호 × (a×3), `missOne` → 같은 밑을 두 번만 곱한 값 |

- 지수 3에서는 (−a)³ = −a³이므로 `paren` 함정을 쓰지 않는다.
- 오답 값이 정답이나 다른 오답과 같으면 `slip`(정답±1, ±2 …, 피드백은 일반적인 "계산 실수" 문장)으로 대체. (예: `addParts`의 분자 합이 0이 되는 경우)
- 약분하지 않은 분수(예: −6/12)는 값이 정답과 같으므로 오답으로 쓰지 않는다(교사 확인 완료).
- `solutionTex` 예: `(-3)\times(-4)=+(3\times4)=12`.

- [ ] **Step 1: 실패하는 테스트 작성** (`tests/unit-mul.test.js`)

```js
test('mul: 1000개 생성 모두 선택지 값 4개 서로 다름', () => {
  const rng = MathKit.rng(1);
  for (let i = 0; i < 1000; i++) {
    const q = MulUnit.generate(rng);
    eq(q.choices.length, 4);
    for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++)
      ok(!MathKit.eq(q.choices[x].value, q.choices[y].value), q.tex);
  }
});
test('mul: 정답 선택지는 trap null, 정답 값과 일치', () => {
  const rng = MathKit.rng(2);
  for (let i = 0; i < 300; i++) {
    const q = MulUnit.generate(rng);
    eq(q.choices[q.answerIndex].trap, null);
    eq(q.choices.filter(c => c.trap === null).length, 1);
  }
});
test('mul: 네 유형 모두 출제', () => {
  const rng = MathKit.rng(3), seen = {};
  for (let i = 0; i < 200; i++) seen[MulUnit.generate(rng).type] = true;
  eq(Object.keys(seen).sort(), ['frac', 'intInt', 'power', 'three']);
});
test('mul: 수 범위', () => { /* intInt 정답 |값| ≤ 81, frac 분모 ≤ 36, power |값| ≤ 125 */ });
test('mul: 모든 오답 trap에 피드백 문장이 있다', () => {
  const rng = MathKit.rng(4);
  for (let i = 0; i < 300; i++)
    MulUnit.generate(rng).choices.forEach(c => { if (c.trap) ok(MulUnit.feedback[c.trap], c.trap); });
});
test('mul: 식 중간의 음수는 괄호', () => {
  const rng = MathKit.rng(5);
  for (let i = 0; i < 300; i++) ok(!/\\times\s*-/.test(MulUnit.generate(rng).tex));
});
test('mul: 지수 3에는 paren 함정 없음, (−2)²·−2² 출제 안 함', () => {
  const rng = MathKit.rng(6);
  for (let i = 0; i < 1000; i++) {
    const q = MulUnit.generate(rng);
    if (q.type !== 'power') continue;
    ok(!/\^\{?3/.test(q.tex) || q.choices.every(c => c.trap !== 'paren'), q.tex);
    ok(!/^-?\(?-?2\)?\^\{?2/.test(q.tex), q.tex);
  }
});
test('mul: three 유형에 ±1 없음', () => { /* type==='three'인 문제의 세 인수 절댓값 모두 ≥ 2 (q.factors로 확인) */ });
test('mul: 함정 대체(slip) 비율 5% 이하', () => { /* 1000문제의 오답 3000개 중 trap==='slip' ≤ 150 */ });
test('UNITS: 9개, 곱셈만 available', () => {
  eq(UNITS.length, 9);
  eq(UNITS.filter(u => u.available).map(u => u.id), ['mul']);
});
```

- [ ] **Step 2:** 테스트 실패 확인.
- [ ] **Step 3:** `js/units.js`, `js/unit-mul.js` 구현(피드백 문장은 설계 문서 5.4 표의 요지를 학생 말투 1~2문장으로).
- [ ] **Step 4:** `실패 0` 확인.
- [ ] **Step 5: 커밋(승인 후)** `git commit -m "곱셈 문제 생성기와 함정 피드백"`

---

### Task 4: 게임 엔진(연습 · 스피드 · 타임어택)

**Files:**
- Create: `js/game.js`, `tests/game.test.js`

**Interfaces:**
- Consumes: `Question` 형식, `MathKit.rng`.
- Produces (전역 `GameEngine`):
  - 상수 `GameEngine.SPEED_MS = 60000`, `SPEED_LOCK_MS = 1000`, `ATTACK_COUNT = 10`, `ATTACK_PENALTY_MS = 5000`, `PRACTICE_COUNT = 10`
  - `GameEngine.create({mode: 'practice'|'speed'|'attack', unitId, generate: (rng)=>Question, rng, now: number}) -> Game`
  - `GameEngine.current(game) -> Question`
  - `GameEngine.answer(game, choiceIndex, now) -> {accepted: boolean, correct: boolean, correctIndex: number, done: boolean}`
  - `GameEngine.next(game)` — 연습모드에서 피드백 확인 후 다음 문제로(다른 모드는 `answer`가 자동 진행)
  - `GameEngine.isLocked(game, now) -> boolean`, `GameEngine.remainingMs(game, now) -> number`(스피드), `GameEngine.isOver(game, now) -> boolean`
  - `GameEngine.result(game, now) -> {unitId, mode, correct, wrong, elapsedMs, timeMs, wrongItems: [{question, chosenIndex}]}` — `timeMs`는 타임어택에서 `elapsedMs + 5000 × wrong`, 스피드에서는 60000.

- [ ] **Step 1: 실패하는 테스트 작성** (`tests/game.test.js`) — 가짜 `generate`(정답 인덱스 0 고정)로:

```js
test('speed: 오답 후 1초 잠금, 잠금 중 답 무시', () => {
  const g = GameEngine.create({mode: 'speed', unitId: 'mul', generate: fakeGen, rng: MathKit.rng(1), now: 0});
  eq(GameEngine.answer(g, 1, 100).correct, false);
  eq(GameEngine.answer(g, 0, 900).accepted, false);
  eq(GameEngine.answer(g, 0, 1101).correct, true);
});
test('speed: 시간 종료 후 답 무시', () => {
  const g = GameEngine.create({mode: 'speed', unitId: 'mul', generate: fakeGen, rng: MathKit.rng(1), now: 0});
  GameEngine.answer(g, 0, 59000);
  eq(GameEngine.answer(g, 0, 60001).accepted, false);
  eq(GameEngine.result(g, 60001).correct, 1);
});
test('attack: 10문제 후 종료, 벌점 반영', () => {
  const g = GameEngine.create({mode: 'attack', unitId: 'mul', generate: fakeGen, rng: MathKit.rng(1), now: 0});
  let r;
  for (let i = 0; i < 10; i++) r = GameEngine.answer(g, i < 2 ? 1 : 0, (i + 1) * 1000);
  eq(r.done, true);
  const res = GameEngine.result(g, 10000);
  eq([res.correct, res.wrong, res.elapsedMs, res.timeMs], [8, 2, 10000, 20000]);
  eq(res.wrongItems.length, 2);
});
test('practice: 오답이어도 next 전에는 같은 문제', () => { /* answer 후 current 동일, next 후 바뀜, 10문제 후 done */ });
```

- [ ] **Step 2:** 실패 확인. **Step 3:** 구현. **Step 4:** `실패 0` 확인.
- [ ] **Step 5: 커밋(승인 후)** `git commit -m "게임 엔진"`

---

### Task 5: 화면 골격 · 연습모드 · 랭킹 게임 화면(서버 없이)

**Files:**
- Create: `index.html`, `style.css`, `script.js`, `js/play.js`

**Interfaces:**
- Consumes: `UNITS`, `UNIT_IMPL`, `GameEngine`, `MathKit`, KaTeX(`katex.render`).
- Produces:
  - 화면 id: `screen-home`, `screen-unit`, `screen-concept`, `screen-play`, `screen-result`, `screen-ranking`, `screen-nickname`, `screen-admin`
  - `App.show(screenId)`, `App.state = { user: null|{nickname, canRank, isAdmin}, unitId, mode }` (script.js)
  - `Play.start(unitId, mode)`, 종료 시 `App.onGameFinished(result)` 호출 (Task 8에서 저장 연결)
  - 수식 렌더 공통 함수 `Play.renderTex(el, tex)` (KaTeX 없으면 원문 + "인터넷 연결 필요" 표시)

- [ ] **Step 1:** `index.html` — 확정된 미리보기대로 화면 section 8개, KaTeX CDN `<link>`/`<script>`(defer 없이 클래식), 스크립트 로드 순서: config → mathkit → units → unit-mul → game → concept → play → auth → api → ranking → admin → script.
- [ ] **Step 2:** 첫 화면: 단원별 소단원 목록(곱셈만 누를 수 있음), [구글 계정으로 시작], [랭킹 보기] 자리. 소단원 화면: [📖 개념확인] [✏️ 연습] [⚡ 스피드] [🏁 타임어택] [🏆 랭킹 보기].
- [ ] **Step 3:** `js/play.js` 연습모드: 문제 + 보기 2×2 → 선택 시 정오 표시, 오답이면 `feedback[trap]`과 `solutionTex` 표시 → [다음] → 10문제 후 맞힌 개수.
- [ ] **Step 4:** 스피드/타임어택: 3·2·1 준비 → 남은 시간(스피드) 또는 경과 시간·문항 번호(타임어택) 표시 → 오답 시 빨간 표시 0.5초, 스피드는 버튼 1초 비활성 → 종료 시 결과 화면 → [틀린 문제 돌아보기](맨 위에 함정 유형 요약 — `trapLabel`별 개수, 많은 순 / 그 아래 문항·고른 답·피드백·풀이) → [랭킹 보기].
- [ ] **Step 5:** 로그인 전·`file://`에서 랭킹 게임을 끝내면 결과 화면에 "로그인하지 않아 기록이 저장되지 않았어요" 표시.
- [ ] **Step 6: 확인:** 내장 브라우저를 1366×600으로 맞추고 `index.html`을 연다 → 연습 1세트, 스피드 1판, 타임어택 1판을 끝까지 진행하며 스크린샷으로 스크롤 없음·분수 표시·잠금·벌점을 확인. 테스트 페이지 `실패 0` 유지.
- [ ] **Step 7: 커밋(승인 후)** `git commit -m "화면 골격과 연습·랭킹 게임 화면"`

---

### Task 6: 곱셈 개념확인 카드 5장

**Files:**
- Create: `js/concept.js`, `tests/concept.test.js`
- Modify: `js/unit-mul.js`(`MulUnit.concept` 내용), `style.css`

**Interfaces:**
- Consumes: `MulUnit.concept = [{id, title, readHtml, widget: 'numberline'|'pattern'|'signs'|'fracSteps'|'powerExpand', check: Question}]`
- Produces: `Concept.open(unitId)`, 순수 함수 `Concept.signOfProduct(numbers) -> 1|-1|0`, `Concept.patternRows(a, fromB, toB) -> [{b, value}]`, `Concept.jumps(a, b) -> [{from, to}]`(수직선 점프 목록, b<0이면 방향 반대)

| 카드 | widget 동작 |
|---|---|
| 1 수직선 | 읽기에 "0에서 출발" 명시. a, b(−4~4) 선택 → [이동] → `jumps(a,b)` 순서대로 화살표 애니메이션, 도착점 = a×b |
| 2 규칙(귀납적 외삽) | (−3)×2, ×1, ×0 표시 → 학생이 (−3)×(−1), ×(−2) 입력 → 맞으면 "곱하는 수가 1 줄 때마다 3씩 커져요" 강조 → (−)×(−)=(+) 정리 |
| 3 부호 결정 | 수 카드 4장, 카드를 누르면 부호 토글 → 음수 개수와 결과 부호 즉시 표시 |
| 4 유리수 곱셈 | ① 결과 부호 +/− 버튼 선택(맞으면 다음) → ② 절댓값의 곱(약분 전) 표시 확인 → ③ 기약분수 보기 3개 중 선택. 단계마다 정오 즉시 표시 |
| 5 거듭제곱 | (−2)²과 −2²을 각각 눌러 `(−2)×(−2)` / `−(2×2)`로 펼치기 |

각 카드: 좌우 2단(왼쪽 읽기·조작, 오른쪽 확인 1문제 — 4지선다, 연습모드와 같은 피드백 방식), 1366×600에서 스크롤 없음. 카드 넘김 [이전]/[다음].

- [ ] **Step 1: 실패하는 테스트 작성**

```js
test('signOfProduct', () => {
  eq(Concept.signOfProduct([-2, 3, -1]), 1);
  eq(Concept.signOfProduct([-2, -3, -1]), -1);
  eq(Concept.signOfProduct([0, -3]), 0);
});
test('patternRows', () => eq(Concept.patternRows(-3, 2, -2).map(r => r.value), [-6, -3, 0, 3, 6]));
test('jumps: 음수를 곱하면 왼쪽 방향 반대', () => {
  eq(Concept.jumps(3, 2), [{from: 0, to: 3}, {from: 3, to: 6}]);
  eq(Concept.jumps(3, -2), [{from: 0, to: -3}, {from: -3, to: -6}]);
  eq(Concept.jumps(-3, -2), [{from: 0, to: 3}, {from: 3, to: 6}]);
});
```

- [ ] **Step 2:** 실패 확인. **Step 3:** 구현(읽기 문장은 설계 문서 5.4 표 기준, 교과서 말투). **Step 4:** `실패 0` + 1366×600에서 5장 모두 조작해 보며 스크린샷 확인.
- [ ] **Step 5 (교사 확인 지점 — 콘텐츠 검토):** 교사에게 콘텐츠 완성 보고 + 다른 AI 검토 요청 프롬프트(수학 내용·피드백 문장·함정 중심, 첨부: `index.html`, `style.css`, `script.js`, `js/unit-mul.js`, `js/concept.js`, `js/play.js`, `js/game.js`). 반영 후 다음 Task.
- [ ] **Step 6: 커밋(승인 후)** `git commit -m "곱셈 개념확인 카드"`

---

### Task 7: 서버 순수 로직

**Files:**
- Create: `server/logic.js`, `tests/logic.test.js` (tests.html에 `../server/logic.js` 추가)

**Interfaces:**
- Produces (전역 `ServerLogic`, Apps Script에서도 동일):
  - `checkClaims(claims, clientId, nowSec) -> {ok, email, reason}` — `aud`, `exp`, `email_verified` 검사. reason: `'aud'|'expired'|'unverified'`
  - `classifyAccount(email, settings) -> {inDomain, canRank, isAdmin}` — settings: `{studentDomain, accountPrefix, adminEmail}`. 대소문자 무시. 관리자는 도메인과 무관.
  - `normalizeForBan(s) -> string` — 소문자, 공백·숫자·특수문자 제거
  - `validateNickname(name, bannedWords, takenLower) -> {ok, reason}` — reason: `'length'|'chars'|'banned'|'taken'`. `takenLower`는 다른 학생 별명(소문자) Set.
  - `randomNickname(rng, takenLower) -> string` — 형용사+동물(각 20개 이상), 겹치면 두 자리 숫자 붙임
  - `rankKeyCompare(mode, a, b) -> number` — 순위 기준만 비교(스피드: score↓, wrong↑ / 타임어택: timeMs↑). 0이면 공동 순위.
  - `compareRecords(mode, a, b) -> number` — 정렬용: `rankKeyCompare`가 0이면 recordedAt이 큰(최근) 쪽이 앞. 음수면 a가 앞. 기록 형식 `{score, wrong, timeMs, recordedAt}`
    - 칸 의미 고정: `score` = 맞힌 개수(두 모드 공통), `wrong` = 틀린 개수, `timeMs` = 스피드는 60000, 타임어택은 경과 시간 + 5000×wrong(벌점 포함 기록), `recordedAt` = **숫자(Unix ms)**. 시트에도 숫자로 저장하고 화면 표시 때만 날짜로 바꾼다.
  - `isPlausible(mode, rec) -> boolean` — 임시 기준 `LIMITS = {speedMaxScore: 50, attackMinMs: 8000}`, 타임어택은 **벌점 포함 `timeMs`** 기준 (설계: 기준값은 교사와 나중에 확정)
  - `bestOf(mode, records) -> record|null` — `status !== '삭제됨'`만 대상
  - `buildRanking(mode, bestRows, nicknameByEmail, meEmail, limit = 50) -> {rows: [{rank, nickname, score, wrong, timeMs, recordedAt, isMe}], me: row|null, total}` — 공동 순위(1,2,2,4), `rank <= limit`인 줄만 `rows`에, 내 줄이 `rows`에 없으면 `me`에 따로. 이메일은 결과에 넣지 않는다.

- [ ] **Step 1: 실패하는 테스트 작성** — 핵심 assertion:

```js
test('checkClaims', () => {
  const c = {aud: 'CID', exp: '2000', email: 'sr261101@school.kr', email_verified: 'true'};
  eq(ServerLogic.checkClaims(c, 'CID', 1000).ok, true);
  eq(ServerLogic.checkClaims(c, 'OTHER', 1000).reason, 'aud');
  eq(ServerLogic.checkClaims(c, 'CID', 3000).reason, 'expired');
});
test('classifyAccount', () => {
  const s = {studentDomain: 'school.kr', accountPrefix: 'sr261', adminEmail: 'teacher@other.kr'};
  eq(ServerLogic.classifyAccount('SR261101@school.kr', s), {inDomain: true, canRank: true, isAdmin: false});
  eq(ServerLogic.classifyAccount('sr252101@school.kr', s), {inDomain: true, canRank: false, isAdmin: false});
  eq(ServerLogic.classifyAccount('kid@gmail.com', s).inDomain, false);
  eq(ServerLogic.classifyAccount('teacher@other.kr', s).isAdmin, true);
});
test('classifyAccount: 앞부분 빈칸 = 도메인 전체 허용, 관리자도 기록 가능', () => {
  const s = {studentDomain: 'gmail.com', accountPrefix: '', adminEmail: 'me@gmail.com'};
  eq(ServerLogic.classifyAccount('me@gmail.com', s), {inDomain: true, canRank: true, isAdmin: true});
  eq(ServerLogic.classifyAccount('other@gmail.com', s).canRank, true);
});
test('validateNickname', () => {
  const banned = ['나쁜말'], taken = new Set(['별빛고래']);
  eq(ServerLogic.validateNickname('김민수', banned, taken).ok, true);
  eq(ServerLogic.validateNickname('1101', banned, taken).ok, true);
  eq(ServerLogic.validateNickname('a', banned, taken).reason, 'length');
  eq(ServerLogic.validateNickname('별 빛', banned, taken).reason, 'chars');
  eq(ServerLogic.validateNickname('나1쁜말', banned, taken).reason, 'banned');
  eq(ServerLogic.validateNickname('별빛고래', banned, taken).reason, 'taken');
});
test('compareRecords', () => {
  ok(ServerLogic.compareRecords('speed', {score: 20, wrong: 3, recordedAt: 5}, {score: 19, wrong: 0, recordedAt: 1}) < 0);
  ok(ServerLogic.compareRecords('speed', {score: 20, wrong: 1, recordedAt: 5}, {score: 20, wrong: 2, recordedAt: 1}) < 0);
  ok(ServerLogic.compareRecords('speed', {score: 20, wrong: 1, recordedAt: 9}, {score: 20, wrong: 1, recordedAt: 2}) < 0); // 동점이면 최근이 앞
  ok(ServerLogic.compareRecords('attack', {timeMs: 30000, recordedAt: 9}, {timeMs: 30000, recordedAt: 2}) < 0);
  eq(ServerLogic.rankKeyCompare('speed', {score: 20, wrong: 1, recordedAt: 9}, {score: 20, wrong: 1, recordedAt: 2}), 0);
});
test('buildRanking: 공동 순위 + 최신순, 50위 제한, 50위 밖 내 순위', () => {
  // 점수 30,25,25,25,20 (25점 셋은 recordedAt 1,3,2) → rank [1,2,2,2,5], 25점 줄 순서는 recordedAt 3,2,1
  // 60명 서로 다른 점수에서 limit 50 → rows 50줄, 55위인 내 기록은 me로 따로
  // 50위에 공동 3명이면 rows는 52줄
});
test('bestOf: 삭제됨 제외', () => {
  const recs = [{score: 40, wrong: 0, recordedAt: 1, status: '삭제됨'}, {score: 25, wrong: 1, recordedAt: 2, status: '정상'}];
  eq(ServerLogic.bestOf('speed', recs).score, 25);
});
test('buildRanking: 이메일 미노출, 내 줄 표시', () => { /* 결과 객체에 email 키 없음, isMe 정확 */ });
test('isPlausible', () => { eq(ServerLogic.isPlausible('speed', {score: 51}), false); eq(ServerLogic.isPlausible('attack', {timeMs: 7999}), false); });
```

- [ ] **Step 2:** 실패 확인. **Step 3:** 구현(Apps Script에서도 돌도록 `Set`, 화살표 함수 등 V8 문법만, DOM·`window` 사용 금지, 전역 `var ServerLogic = {...}` 하나로만 노출하고 `module.exports` 등 Node용 코드는 넣지 않는다). 금칙어 기본 목록은 `ServerLogic.DEFAULT_BANNED`(욕설·비하·성적 표현, 초성 형태 포함). **Step 4:** `실패 0`.
- [ ] **Step 5: 커밋(승인 후)** `git commit -m "서버 순수 로직"`

---

### Task 8: Apps Script 서버 + 로그인 · 저장 · 랭킹판 · 별명 변경 연동

**Files:**
- Modify: `server/Code.js`(전체 구현), `index.html`, `script.js`
- Create: `js/auth.js`, `js/api.js`, `js/ranking.js`, `tests/api.test.js`

**Interfaces:**
- Consumes: `ServerLogic`, `APP_CONFIG`, `GameEngine.result` 형식.
- 시트 탭(`doPost`가 매 요청 시작에 탭 존재를 확인하고, 없으면 `setup()`을 자동 실행해 탭 · 기본 설정값 · `ServerLogic.DEFAULT_BANNED` 금칙어를 만든다 — 교사가 `setup()`을 직접 실행할 필요 없음):
  - `설정`(key, value): `studentDomain`, `accountPrefix`, `adminEmail`, `currentSeason`, `rankingOpen`(TRUE/FALSE). `CLIENT_ID`는 스크립트 속성.
  - `학생`: email, nickname, locked, firstSeen
  - `최고기록`: season, unitId, mode, email, score, wrong, timeMs, recordedAt, recordId
  - `전체기록`: recordId, season, unitId, mode, email, score, wrong, timeMs, recordedAt, status(정상/삭제됨)
  - `시즌`: name, startedAt, endedAt
  - `금칙어`: word
- 서버 action(모두 idToken 필요):
  - `me` → `{nickname, canRank, isAdmin, season, rankingOpen}` (처음이면 학생 행 생성 + 랜덤 별명)
  - `setNickname {nickname}` → `{ok, nickname}` 또는 `{ok:false, error:'length'|'chars'|'banned'|'taken'|'locked'}`
  - `submit {unitId, mode, correct, wrong, timeMs}` → `{saved: boolean, reason?: 'notRankable'|'implausible', isBest, rank}`
  - `ranking {unitId, mode}` → `{open: boolean, rows}` (`rankingOpen`이 FALSE이고 관리자가 아니면 `open:false`)
  - 오류 코드: `'token_expired'`, `'not_allowed'`(학생 도메인 밖이고 관리자도 아님 — 모든 action 거부), `'server'`
- 쓰기 action은 `LockService.getScriptLock().waitLock(15000)` 안에서 실행.
- Produces (클라이언트):
  - `Auth.init(onLogin)`, `Auth.renderButton(el)`, `Auth.idToken() -> string|null`, `Auth.isExpired(nowSec) -> boolean` (sessionStorage 보관)
  - `Api.call(action, payload) -> Promise<object>` — 실패 시 최대 2회 재시도(1초, 2초 간격). `token_expired`면 재시도 없이 reject.
  - `Api.submitResult(result) -> Promise` — 보내기 전에 localStorage `pendingResults`에 넣고, 저장 성공 시 제거. `Api.flushPending()`은 로그인 직후 호출.
  - `Ranking.open(unitId, mode)` — 모드 탭(타임어택 먼저·기본), 소단원 선택, 50위까지 목록(공동 순위 표시), 내 줄 강조 / 50위 밖이면 맨 아래 내 줄만 따로.

- [ ] **Step 1: 실패하는 테스트 작성** (`tests/api.test.js`, 가짜 전송 함수 주입: `Api._setTransport(fn)`)

```js
test('pending: 저장 전 보관, 성공 시 제거', async () => {
  localStorage.removeItem('pendingResults');
  Api._setTransport(async () => ({ok: true, saved: true}));
  await Api.submitResult({unitId: 'mul', mode: 'speed', correct: 10, wrong: 1, timeMs: 60000});
  eq(JSON.parse(localStorage.getItem('pendingResults') || '[]').length, 0);
});
test('pending: 실패하면 남아 있고 flush로 저장', async () => { /* transport가 3번 실패 → 1개 남음 → 성공 transport로 flushPending → 0개 */ });
test('retry: 2번 실패 후 3번째 성공', async () => { /* 호출 횟수 3 */ });
test('token_expired는 재시도하지 않음', async () => { /* 호출 횟수 1, reject error === 'token_expired' */ });
```

- [ ] **Step 2:** 실패 확인. **Step 3:** `js/api.js`, `js/auth.js`, `js/ranking.js` 구현. **Step 4:** `실패 0`.
- [ ] **Step 5:** `server/Code.js` 구현(`doPost` 라우터, `setup()`, 시트 읽기·쓰기 도우미, 위 action). `submit`: 전체기록에 append → `isPlausible` 거부 시 status '삭제됨'으로 저장하고 `saved:false, reason:'implausible'` → 최고기록 비교 후 덮어쓰기.
- [ ] **Step 6:** `script.js` 연결: 로그인 → `me` → 첫 화면에 별명 표시, [내 별명 바꾸기] 화면(`screen-nickname`: 입력값 앞뒤 공백 자동 제거, 입력창 아래에 "한글·영문·숫자 2~10자, 띄어쓰기 불가" 상시 표시, 오류 코드별 안내 문구), 저장이 `token_expired`로 실패하면 결과 화면에 "로그인 시간이 끝났어요. 다시 로그인하면 방금 기록이 저장돼요" + **[다시 로그인하고 기록 저장]** 버튼(로그인 성공 → `flushPending` → 저장 결과 표시), `App.onGameFinished`에서 `Api.submitResult` + "기록 저장 중…" 표시, 로그인 전 [랭킹 보기]는 로그인 안내, `canRank:false`면 "이 계정은 이번 시즌 랭킹 대상이 아니어서 기록이 저장되지 않아요".
- [ ] **Step 7 (교사 확인 지점):** 교사가 새 `Code.gs`·`logic.gs`를 붙여 넣고 재배포 → GitHub Pages에서 개인 계정(가능하면 2개)으로 스피드 각 1판 → 랭킹판에 별명 표시, 별명 변경 반영 확인. 참여 계정 앞부분을 일부러 맞지 않는 값으로 바꿔 "기록 안 됨" 안내가 뜨는지 확인 후 빈칸으로 되돌림.
- [ ] **Step 8: 커밋(승인 후)** `git commit -m "로그인·기록 저장·랭킹판 연동"`

---

### Task 9: 관리 화면 · 시즌

**Files:**
- Create: `js/admin.js`
- Modify: `server/Code.js`, `index.html`, `script.js`, `style.css`

**Interfaces:**
- 서버 action(관리자만, 아니면 `error:'forbidden'`):
  - `adminState` → `{settings, seasons, students: [{email, nickname, locked}]}`
  - `adminSaveSettings {studentDomain, accountPrefix, rankingOpen}`
  - `adminNewSeason {confirmCurrent, newName}` — `confirmCurrent`가 현재 시즌 이름과 정확히 같을 때만 실행. 시즌 탭에 종료 시각 기록, `currentSeason` 변경(기록 행은 그대로 두고 시즌 열로 구분)
  - `adminRanking {season, unitId, mode}` — 지난 시즌 포함 조회
  - `adminRecords {unitId, mode, email?}` → 전체기록 목록(최근순)
  - `adminDeleteRecord {recordId}` → 전체기록 status '삭제됨' → 그 학생·랭킹판 최고기록을 `bestOf`로 다시 계산(없으면 행 제거)
  - `adminRestoreRecord {recordId}` → status '정상' 후 재계산
  - `adminResetNickname {email}` → `randomNickname`, `adminLockNickname {email, locked}`
- Produces: `Admin.open()` — 관리자 로그인 시 첫 화면에 [관리] 버튼.

- [ ] **Step 1:** `server/Code.js`에 위 action 구현(쓰기는 잠금 안에서). 재계산은 `ServerLogic.bestOf` 사용.
- [ ] **Step 2:** `js/admin.js` 화면: 현재 시즌·설정 편집, [새 시즌 시작](현재 시즌 이름 입력 확인), 지난 시즌 랭킹, 학생 목록(별명·학번·잠금, 초기화/잠금 버튼), 기록 목록(삭제/되돌리기), 랭킹 공개 토글.
- [ ] **Step 3 (교사 확인 지점):** 교사 계정으로: 시험 시즌 만들기 → 기록 삭제 시 차순위 복구 확인 → 되돌리기 → 별명 초기화·잠금 → 랭킹 공개 끄기 시 학생 화면 안내 확인 → 원래 시즌으로 복구.
- [ ] **Step 4: 커밋(승인 후)** `git commit -m "관리 화면과 시즌 기능"`

---

### Task 10: 안내서 완성 · 배포 · 최종 점검

**Files:**
- Modify: `docs/setup-guide.md`(5장 이후: 관리 화면 사용법, 새 시즌 시작, 학교를 옮길 때(도메인·앞부분 변경 + 신뢰 앱 재요청), 인터넷 연결 필요 안내, 금칙어 추가법)
- Delete(교사 승인 후): `mockups/`

- [ ] **Step 1:** 안내서 완성.
- [ ] **Step 2:** 최종 점검: 테스트 페이지 `실패 0`, 1366×600에서 전체 흐름(로그인 → 개념확인 5장 → 연습 → 스피드 → 타임어택 → 틀린 문제 → 랭킹 → 별명 변경 → 관리) 스크린샷.
- [ ] **Step 3 (교사 확인 지점):** 구현 결과 보고 + 다른 AI 검토 요청 프롬프트(첨부 파일 목록 포함). 검토 반영.
- [ ] **Step 4:** GitHub Pages 배포는 교사가 안내서 1장대로 진행(푸시는 교사 승인 후).
- [ ] **Step 5 (교사 확인 지점 — 학생 계정):** 학생 계정이 생기면 설정을 학교 값(`studentDomain`, `accountPrefix` 예: `sr261`)으로 바꾸고 학생 계정으로 `login-test.html` → 본 화면 순서로 확인. 차단되면 정보부에 신뢰 앱 등록 요청, 해제가 어려우면 코드 카드 방식으로 식별 방식 변경을 논의한다.
