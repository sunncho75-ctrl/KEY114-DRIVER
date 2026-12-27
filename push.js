/* KEY114 v17.8.21 신규 기사 앱(KEY114-DRIVER) 푸시 알림
 * · 예전 KEY114/push.js를 신규 앱용으로 옮김 (Firebase 앱 따로 · 예전 기사 앱 알림 등록과 안 부딪힘)
 * · 기사 화면이 보낸 신호는 감싸기 페이지(index.html)가 확인한 뒤에만 여기로 넘겨줌 (window.K114DrvPush.msg)
 * · 이 파일은 기사 화면이 다 뜬 뒤에 불러옴 · Firebase 프로그램은 알림을 허용한 휴대폰에서만 불러옴 → 앱 여는 속도에 영향 없음
 * · 알림 받을 곳 등록 정보(토큰)는 기사 화면에만 넘겨줌 (서버 저장은 기사 화면이 함) · 화면에 기록하지 않음 */
(function () {
  'use strict';
  var CFG = { apiKey: 'AIzaSyBGfFh4lEDfiPLaP-gccjJRSe-H9lGi0-w', authDomain: 'key114-push.firebaseapp.com', projectId: 'key114-push',
    storageBucket: 'key114-push.firebasestorage.app', messagingSenderId: '548951219470', appId: '1:548951219470:web:bc57a1d9a8c23fac04cb5f' };
  var VAPID = 'BP3raWcgdhOp5z76GKwqsvgtojqymN7a6RWmWfG8hLwaapBS24fBE7qU8kcm8sUZlzx_M2Eo49RUzYmMmQaaJFc';
  var FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var SCOPE = '/KEY114-DRIVER/', SW = SCOPE + 'sw.js?v=1764';
  var ok = ('serviceWorker' in navigator) && ('Notification' in window) && ('PushManager' in window);
  var PX = 'k114pushX:drv2', OFFK = 'k114pushOff:drv2';
  var appWin = null, appOrigin = '', fbP = null, msg = null, busy = false, lastErr = '';
  function lsG(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsS(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsD(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function post(m) { if (appWin && appOrigin) try { appWin.postMessage(m, appOrigin); } catch (e) {} }
  function loadFb() {
    if (fbP) return fbP;
    fbP = new Promise(function (res, rej) {
      if (window.firebase && firebase.messaging) return res();
      function add(src, cb) { var s = document.createElement('script'); s.src = src; s.onload = cb; s.onerror = function () { fbP = null; rej(new Error('Firebase를 불러오지 못함')); }; document.head.appendChild(s); }
      add(FB + 'firebase-app-compat.js', function () { add(FB + 'firebase-messaging-compat.js', res); });
    });
    return fbP;
  }
  function swReady() {   // 감싸기 페이지가 등록한 신규 기사 앱 서비스 워커를 그대로 씀
    return navigator.serviceWorker.getRegistration(SCOPE).then(function (r) { return r || navigator.serviceWorker.register(SW, { scope: SCOPE, updateViaCache: 'none' }); })
      .then(function () { return navigator.serviceWorker.ready; });
  }
  function token() {
    return loadFb().then(function () {
      var app = null; try { app = firebase.app('k114drv2'); } catch (e) { app = firebase.initializeApp(CFG, 'k114drv2'); }
      if (!msg) msg = firebase.messaging(app);   // 알림은 서비스 워커(push-sw.js)가 항상 띄움
      return swReady();
    }).then(function (reg) { return msg.getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg }); });
  }
  function state(s, err) { post({ k114pushState: s, perm: ('Notification' in window) ? Notification.permission : 'none', err: String(err || (s === 'err' ? lastErr : '') || '').slice(0, 200) }); }
  function run() {
    if (busy) return; busy = true;
    token().then(function (t) { busy = false; if (t) post({ k114push: t }); state(t ? 'on' : 'err'); })
      .catch(function (e) { busy = false; lastErr = (e && ((e.code || '') + ' ' + (e.message || e))) || '알 수 없는 오류'; state('err', lastErr); });
  }
  function ask(after) {
    var fin = false, tm = 0, done = function (p) { if (fin) return; fin = true; clearTimeout(tm); if (after) after();
      if (p === 'granted') run(); else if (p === 'denied') { state('blocked'); help(); } else { state('off'); lsS(PX, String(Date.now() + 7 * 864e5)); } };
    tm = setTimeout(function () { if (fin) return; if (Notification.permission === 'granted') return done('granted'); fin = true; if (after) after(); state(Notification.permission === 'denied' ? 'blocked' : 'off'); help(); }, 4000);
    try { var r = Notification.requestPermission(); if (r && r.then) r.then(done, function () { done('default'); }); }
    catch (e) { try { Notification.requestPermission(done); } catch (_) { done('default'); } }
  }
  function bar() {
    if (document.getElementById('pb') || Notification.permission !== 'default') return;
    var b = document.createElement('div'); b.id = 'pb';
    b.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:30;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;background:#fff;color:#0f2a5c;border:2px solid #f7c948;border-radius:14px;box-shadow:0 8px 28px #0007;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    b.innerHTML = '<div style="font-size:26px;line-height:1">🔔</div><div style="flex:1;font-size:14px;font-weight:700;line-height:1.35">출동요청을 알림으로 바로 받으세요'
      + '<small style="display:block;font-weight:500;opacity:.8;font-size:12px">문자보다 빨라요 · 고객 번호는 알림에 안 보여요</small></div>'
      + '<button id="pbGo" style="border:0;background:#f7c948;color:#0f2a5c;font-weight:800;font-size:14px;border-radius:10px;padding:9px 12px;white-space:nowrap">알림 켜기</button>'
      + '<button id="pbX" aria-label="나중에" style="border:0;background:none;color:#64748b;font-size:20px;padding:4px 6px">✕</button>';
    document.body.appendChild(b);
    document.getElementById('pbGo').onclick = function () { this.textContent = '확인 중…'; this.disabled = true; ask(function () { if (b.parentNode) b.parentNode.removeChild(b); }); };
    document.getElementById('pbX').onclick = function () { if (b.parentNode) b.parentNode.removeChild(b); lsS(PX, String(Date.now() + 7 * 864e5)); };
  }
  function help() {
    if (document.getElementById('ph')) return;
    var isI = /iphone|ipad|ipod/i.test(navigator.userAgent), h = document.createElement('div'); h.id = 'ph';
    h.style.cssText = 'position:fixed;inset:0;z-index:31;background:#0f172acc;display:flex;align-items:flex-end;justify-content:center;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    h.innerHTML = '<div style="background:#fff;color:#0f172a;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom))">'
      + '<h3 style="margin:0 0 10px;font-size:19px">🔔 알림을 켜 주세요</h3><p style="margin:0 0 8px;font-size:14px;color:#475569">허용 창이 뜨지 않았어요. 휴대폰 설정에서 직접 켜면 됩니다.</p>'
      + (isI ? '<ol style="margin:0;padding-left:22px;font-size:16px;line-height:1.9"><li>아이폰 <b>설정</b> → <b>알림</b></li><li>목록에서 <b>KEY114</b>를 누르세요</li><li><b>「알림 허용」</b>을 켜면 끝!</li></ol>'
        : '<ol style="margin:0;padding-left:22px;font-size:16px;line-height:1.9"><li>휴대폰 <b>설정</b> → <b>애플리케이션</b></li><li>목록에서 <b>KEY114</b>(앱이 없으면 <b>Chrome</b>)을 누르세요</li><li><b>알림</b> → <b>「알림 허용」</b>을 켜면 끝!</li></ol>')
      + '<p style="margin:10px 0 0;font-size:13px;color:#64748b">켜고 이 앱으로 돌아오면 자동으로 등록돼요.</p>'
      + '<button id="phOk" style="margin-top:14px;width:100%;border:0;background:#0f2a5c;color:#fff;font-weight:800;font-size:16px;border-radius:12px;padding:13px">알겠어요</button></div>';
    document.body.appendChild(h);
    document.getElementById('phOk').onclick = function () { if (h.parentNode) h.parentNode.removeChild(h); lsS(PX, String(Date.now() + 7 * 864e5)); };
  }
  document.addEventListener('visibilitychange', function () {   // 휴대폰 설정에서 알림을 켜고 돌아오면 바로 등록
    if (!document.hidden && ok && appWin && Notification.permission === 'granted' && lsG(OFFK) !== '1') { var pb = document.getElementById('pb'), ph = document.getElementById('ph'); if (pb) pb.parentNode.removeChild(pb); if (ph) ph.parentNode.removeChild(ph); run(); }
  });
  function inApp() {
    var mob = /android|iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var sa = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    return !mob || sa;
  }
  /* 감싸기 페이지가 확인한 기사 화면 신호만 받음 (src · origin은 감싸기 페이지가 확인한 값) */
  function onMsg(m, src, origin) {
    if (!m || typeof m !== 'object' || !src || typeof origin !== 'string') return;
    if (m.k114pushOffAsk) { appWin = src; appOrigin = origin; lsS(OFFK, '1');
      if (ok && Notification.permission === 'granted') token().then(function (t) { if (t) post({ k114pushOff: t }); }).catch(function () {});
      return state('mute'); }
    if (m.k114pushAsk) { appWin = src; appOrigin = origin; if (!ok || !inApp()) return state('app');
      lsD(OFFK); var pb = document.getElementById('pb'); if (pb) pb.parentNode.removeChild(pb);
      if (Notification.permission === 'granted') return run(); if (Notification.permission === 'denied') { state('blocked'); return help(); }
      return ask(); }
    if (!m.k114pushCtx) return;
    appWin = src; appOrigin = origin;
    if (!ok || !inApp()) return state('app');   // 휴대폰은 설치한 앱에서만 알림 등록 (크롬 탭에서는 「앱 설치」)
    var p = Notification.permission;
    if (p === 'granted') return lsG(OFFK) === '1' ? state('mute') : run();
    if (p === 'denied') return state('blocked');
    state('off');
    if (Number(lsG(PX) || 0) > Date.now() && !/[?&]push=1/.test(location.search)) return;
    setTimeout(bar, 2500);
  }
  window.K114DrvPush = { msg: onMsg };
})();
