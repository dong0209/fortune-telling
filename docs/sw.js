/* 萬象羅盤 Service Worker：核心檔案預先快取，其他同網域檔案用「先給快取、背景更新」。
 * 會員與排盤 API（Supabase）一律走網路，不快取。改版時把 VERSION 加一。 */
var VERSION = "wanxiang-v3";
var CORE = [
  "./", "index.html", "manifest.webmanifest",
  "assets/style.css", "assets/hub/hub.css", "assets/config.js", "assets/api.js", "assets/sky.js",
  "assets/vendor/lunar.js", "assets/vendor/lunar-tw.js",
  "assets/lib/core.js", "assets/lib/iching.js", "assets/lib/fengshui.js", "assets/lib/numbers.js", "assets/lib/birth.js",
  "assets/lib/almanac.js", "assets/lib/bazi.js", "assets/lib/astro.js", "assets/lib/draw.js",
  "assets/hub/app.js", "assets/hub/mods-calendar.js", "assets/hub/mods-charts.js", "assets/hub/mods-divine.js", "assets/hub/mods-life.js", "assets/hub/boot.js",
  "assets/icons/icon.svg", "assets/icons/icon-192.png",
  "assets/lib/liuren.js", "assets/lib/qimen.js", "assets/lib/qizheng.js", "assets/lib/humandesign.js", "assets/lib/astro2.js", "assets/lib/ziwei-ext.js", "assets/lib/shensha.js", "assets/hub/cases.css", "assets/hub/shushu.css", "assets/hub/west.css", "assets/hub/astro2.css", "assets/hub/ziwei.css", "assets/hub/divine.css", "assets/hub/life.css", "assets/hub/ui.css", "assets/hub/cases-store.js", "assets/hub/settings.js", "assets/hub/mods-bazi.js", "assets/hub/mods-ziwei.js", "assets/hub/mods-astro.js", "assets/hub/mods-cases.js", "assets/hub/mods-research.js", "assets/hub/mods-crm.js", "assets/hub/mods-shushu.js", "assets/hub/mods-west2.js", "assets/hub/mods-wiki.js", "assets/hub/tools-ui.js",
  "assets/lib/cases-util.js", "assets/vendor/html2canvas.min.js", "assets/vendor/zh-chars.js",
  "assets/data/geju.js", "assets/data/zhouyi.js", "assets/data/wiki.js", "assets/data/hd.js",
  "assets/data/chenggu.js", "assets/vendor/strokes.js"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  var sameOrigin = url.origin === self.location.origin;
  var fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || url.hostname === "cdn.jsdelivr.net";
  if (!sameOrigin && !fonts) return;
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: sameOrigin && url.pathname.endsWith(".html") }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
        return res;
      }).catch(function () { return hit || (req.mode === "navigate" ? cache.match("index.html") : undefined); });
      return hit || net;
    });
  }));
});
