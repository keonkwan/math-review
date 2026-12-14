// 로그인 시험 페이지: 구글 로그인 → Apps Script 서버 확인
var LoginTest = (function () {
  var idToken = null;

  function $(id) { return document.getElementById(id); }

  function setHtml(id, html) { $(id).innerHTML = html; }

  // 이메일은 앞 4글자만 보이고 나머지는 가린다. 예: sr26***@school.kr
  function maskEmail(email) {
    if (!email) return '(없음)';
    var at = email.indexOf('@');
    if (at < 0) return '***';
    var local = email.slice(0, at);
    return local.slice(0, 4) + '***' + email.slice(at);
  }

  // JWT(credential)의 가운데 부분을 읽는다. 검증은 서버가 한다.
  function decodeJwtPayload(token) {
    var part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    while (part.length % 4) part += '=';
    var bytes = atob(part);
    var utf8 = decodeURIComponent(Array.prototype.map.call(bytes, function (c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(utf8);
  }

  function checkEnvironment() {
    var problems = [];
    if (location.protocol === 'file:') {
      problems.push('파일을 더블클릭해서 열었습니다. 구글 로그인은 <b>GitHub Pages 주소</b>에서만 됩니다.');
    }
    if (!APP_CONFIG.googleClientId) problems.push('<code>js/config.js</code>의 <b>googleClientId</b>가 비어 있습니다. (안내서 3·4장)');
    if (!APP_CONFIG.apiUrl) problems.push('<code>js/config.js</code>의 <b>apiUrl</b>이 비어 있습니다. (안내서 2·4장)');
    if (problems.length) {
      setHtml('env-result', '<span class="bad">준비가 덜 되었습니다.</span><ul><li>' + problems.join('</li><li>') + '</li></ul>');
    } else {
      setHtml('env-result', '<span class="ok">설정값이 모두 들어 있습니다.</span> 주소: ' + location.origin);
    }
    return problems.length === 0;
  }

  function onCredential(response) {
    idToken = response.credential;
    try {
      var p = decodeJwtPayload(idToken);
      var domain = p.email ? p.email.split('@')[1] : '(없음)';
      setHtml('login-result',
        '<span class="ok">로그인 성공</span><br>' +
        '계정: ' + maskEmail(p.email) + '<br>' +
        '도메인: ' + domain + (p.hd ? ' (학교·기관 계정 표시 hd = ' + p.hd + ')' : ' (개인 계정)') + '<br>' +
        '로그인 유효 시간: ' + new Date(p.exp * 1000).toLocaleTimeString('ko-KR') + '까지');
    } catch (e) {
      setHtml('login-result', '<span class="ok">로그인 성공</span> (계정 정보를 읽지 못했습니다)');
    }
    $('server-check').disabled = !APP_CONFIG.apiUrl;
  }

  function checkServer() {
    $('server-check').disabled = true;
    setHtml('server-result', '서버에 확인하는 중… (몇 초 걸릴 수 있어요)');
    fetch(APP_CONFIG.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'whoami', idToken: idToken })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok) {
          setHtml('server-result', '<span class="ok">서버 확인 성공</span><br>서버가 확인한 계정: ' + maskEmail(data.email) +
            '<br><b>1단계 통과입니다.</b>');
        } else {
          setHtml('server-result', '<span class="bad">서버가 거부했습니다.</span> 이유: <code>' + data.error + '</code>' +
            (data.detail ? '<pre>' + data.detail + '</pre>' : '') + explain(data.error));
        }
      })
      .catch(function (err) {
        setHtml('server-result', '<span class="bad">서버에 연결하지 못했습니다.</span><pre>' + err + '</pre>' +
          '안내서 2장의 배포 설정(실행: 나, 액세스: 모든 사용자)과 apiUrl을 확인해 주세요.');
      })
      .then(function () { $('server-check').disabled = false; });
  }

  function explain(code) {
    var map = {
      no_client_id: '<br>Apps Script의 스크립트 속성 <b>CLIENT_ID</b>가 비어 있습니다. (안내서 4장)',
      aud: '<br>스크립트 속성 <b>CLIENT_ID</b>와 <code>js/config.js</code>의 googleClientId가 서로 다릅니다.',
      expired: '<br>로그인 시간이 지났습니다. 페이지를 새로고침하고 다시 로그인해 주세요.',
      invalid: '<br>구글이 로그인 정보를 확인해 주지 않았습니다. 다시 로그인해 보세요.',
      unverified: '<br>이메일 인증이 안 된 계정입니다.'
    };
    return map[code] || '';
  }

  function onGoogleLoaded() {
    var ready = checkEnvironment();
    if (!ready || !APP_CONFIG.googleClientId) return;
    google.accounts.id.initialize({ client_id: APP_CONFIG.googleClientId, callback: onCredential });
    google.accounts.id.renderButton($('google-button'), { theme: 'outline', size: 'large', text: 'signin_with', locale: 'ko' });
  }

  document.addEventListener('DOMContentLoaded', function () {
    checkEnvironment();
    $('server-check').addEventListener('click', checkServer);
  });

  return { onGoogleLoaded: onGoogleLoaded };
})();
