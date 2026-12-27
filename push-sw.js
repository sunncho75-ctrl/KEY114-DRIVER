/* KEY114 v17.8.21 신규 기사 앱(KEY114-DRIVER) 푸시 알림 받기 (sw.js가 불러 씀)
 * · Firebase 프로그램 없이 휴대폰 기본 기능으로 받음 → 백그라운드 파일이 가벼움 (앱 여는 속도 그대로)
 * · 앱이 꺼져 있어도 알림을 띄우고, 누르면 신규 기사 앱의 해당 화면(?j= · ?r= · ?d=)을 엶
 * · 알림 내용을 저장하지 않음 */
self.addEventListener('push', function (e) {
  var d = {};
  try { var j = e.data ? e.data.json() : {}; d = (j && j.data) || j || {}; } catch (x) { d = {}; }
  var q = typeof d.q === 'string' && /^\?[jrd]=[A-Za-z0-9_-]{1,128}(&[a-z]=[A-Za-z0-9_-]{1,40})*$/.test(d.q) ? d.q : '';
  e.waitUntil(self.registration.showNotification(String(d.title || 'KEY114').slice(0, 80), {
    body: String(d.body || '').slice(0, 180), icon: self.registration.scope + 'icon-192.png', badge: self.registration.scope + 'icon-192.png',
    tag: d.tag || undefined, renotify: !!d.tag && d.silent !== '1', silent: d.silent === '1', data: { q: q } }));
});
self.addEventListener('notificationclick', function (e) {
  var d = (e.notification && e.notification.data) || {};
  e.notification.close();
  var url = new URL(d.q || '', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (L) {
    for (var i = 0; i < L.length; i++) {
      var c = L[i];
      if (c.url.indexOf(self.registration.scope) === 0 && 'navigate' in c) return c.navigate(url).then(function (w) { return (w || c).focus(); }).catch(function () { return self.clients.openWindow(url); });
    }
    return self.clients.openWindow(url);
  }));
});
