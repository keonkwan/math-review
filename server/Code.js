// Apps Script 서버 (1단계: 로그인 확인용 whoami만 있음)
// Apps Script 편집기에 'Code.gs'라는 이름으로 이 내용 전체를 붙여 넣습니다.
// 스크립트 속성 CLIENT_ID 에 구글 로그인 클라이언트 ID를 넣어야 합니다. (설정 안내서 4장)

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var v = verifyIdToken_(req.idToken);
    if (!v.ok) {
      out = { ok: false, error: v.reason };
    } else if (req.action === 'whoami') {
      out = { ok: true, email: v.email };
    } else {
      out = { ok: false, error: 'unknown_action' };
    }
  } catch (err) {
    out = { ok: false, error: 'server', detail: String(err) };
  }
  return json_(out);
}

// 브라우저 주소창에 웹 앱 주소를 넣었을 때 배포가 살아 있는지 확인하는 용도
function doGet() {
  return json_({ ok: true, message: '서버가 동작 중입니다' });
}

// 구글 로그인 토큰을 구글에 물어 확인한다: 우리 앱용인지(aud), 유효기간(exp), 이메일 인증 여부
function verifyIdToken_(idToken) {
  var clientId = PropertiesService.getScriptProperties().getProperty('CLIENT_ID');
  if (!clientId) return { ok: false, reason: 'no_client_id' };
  if (!idToken) return { ok: false, reason: 'invalid' };
  var res = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true }
  );
  if (res.getResponseCode() !== 200) return { ok: false, reason: 'invalid' };
  var c = JSON.parse(res.getContentText());
  if (c.aud !== clientId) return { ok: false, reason: 'aud' };
  if (Number(c.exp) <= Math.floor(Date.now() / 1000)) return { ok: false, reason: 'expired' };
  if (String(c.email_verified) !== 'true') return { ok: false, reason: 'unverified' };
  return { ok: true, email: String(c.email).toLowerCase() };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
