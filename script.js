// 앱 시작점: 화면 전환, 상태, 첫 화면·소단원 화면
var App = (function () {
  var state = { user: null, unitId: null, mode: null };
  var currentId = null, previousId = null;
  var ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];

  function show(id) {
    if (id !== currentId) { previousId = currentId; currentId = id; }
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.toggle('on', s.id === id); });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function renderHome() {
    var box = document.getElementById('chapters');
    box.innerHTML = '';
    var chapters = [];
    UNITS.forEach(function (u) { if (chapters.indexOf(u.chapter) < 0) chapters.push(u.chapter); });
    chapters.forEach(function (ch, i) {
      var card = el('div', 'card chapter');
      var h = el('h2');
      h.appendChild(el('span', 'num', ROMAN[i]));
      h.appendChild(document.createTextNode(ch));
      card.appendChild(h);
      UNITS.filter(function (u) { return u.chapter === ch; }).forEach(function (u) {
        var b = el('button', 'unit ' + (u.available ? 'open' : 'locked'), u.title);
        b.appendChild(el('span', 'go', u.available ? '시작하기 →' : '준비 중'));
        if (u.available) b.addEventListener('click', function () { openUnit(u.id); });
        else b.disabled = true;
        card.appendChild(b);
      });
      box.appendChild(card);
    });
    renderUser();
  }

  // 로그인 자리 (8단계에서 실제 로그인 연결)
  function renderUser() {
    var box = document.getElementById('home-user');
    box.innerHTML = '';
    if (state.user) {
      box.appendChild(el('span', 'chip', state.user.nickname));
    } else {
      var b = el('button', 'btn small primary', 'G 구글 계정으로 시작');
      b.title = '로그인은 다음 단계에서 연결됩니다';
      box.appendChild(b);
    }
  }

  function openUnit(unitId) {
    state.unitId = unitId;
    var u = UNITS.filter(function (x) { return x.id === unitId; })[0];
    document.getElementById('unit-title').textContent = u.title;
    show('screen-unit');
  }

  function go(where) {
    if (where === 'home') show('screen-home');
    else if (where === 'unit') show('screen-unit');
    else if (where === 'ranking') show('screen-ranking');
    else if (where === 'back') show(previousId || 'screen-home');
  }

  function startMode(mode) {
    state.mode = mode;
    if (mode === 'concept') show('screen-concept');
    else Play.start(state.unitId, mode);
  }

  // 게임이 끝나면 play.js가 부른다. 저장은 8단계에서 연결.
  function onGameFinished(result) {
    if (result.mode === 'practice') return { saved: false, reason: 'practice' };
    if (!state.user) return { saved: false, reason: 'login' };
    return { saved: false, reason: 'notYet' };
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go], [data-start]');
    if (!t) return;
    if (t.hasAttribute('data-go')) go(t.getAttribute('data-go'));
    else startMode(t.getAttribute('data-start'));
  });

  window.addEventListener('DOMContentLoaded', function () {
    renderHome();
    show('screen-home');
  });

  return { state: state, show: show, go: go, onGameFinished: onGameFinished };
})();
