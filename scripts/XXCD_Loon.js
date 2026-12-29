// 星星充电签到 Loon 适配层
// 原脚本: ZenmoFeiShi/Qx XXCD.js (Quantumult X)
// 本文件把 QX 的 $task/$prefs/$notify 接口映射到 Loon 的
// $httpClient/$persistentStore/$notification，再加载原脚本执行。
// 保存位置: iCloud Drive/Loon/Script/XXCD_Loon.js

(function () {
  var CODE_URL = "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/XXCD.js";
  var CACHE_KEY = "xxcd_loon_code_cache_v1";
  var isRequest = typeof $request !== "undefined" && $request && $request.url;

  // ---- QX 接口映射 ----
  if (typeof $prefs === "undefined") {
    globalThis.$prefs = {
      valueForKey: function (key) { return $persistentStore.read(key); },
      setValueForKey: function (value, key) { return $persistentStore.write(value, key); }
    };
  }
  if (typeof $notify === "undefined") {
    globalThis.$notify = function (title, subtitle, content) {
      $notification.post(title || "星星充电", subtitle || "", content || "");
    };
  }
  if (typeof $task === "undefined") {
    globalThis.$task = {
      fetch: function (opts) {
        return new Promise(function (resolve, reject) {
          var method = String(opts.method || "GET").toLowerCase();
          var params = { url: opts.url, headers: opts.headers || {}, timeout: 15000 };
          if (opts.body !== undefined && opts.body !== null) params.body = opts.body;
          var fn = $httpClient[method] || $httpClient.get;
          fn.call($httpClient, params, function (err, resp, data) {
            if (err) { reject(new Error(String(err))); return; }
            resolve({
              statusCode: resp ? (resp.status || resp.statusCode || 0) : 0,
              headers: resp ? (resp.headers || {}) : {},
              body: data || ""
            });
          });
        });
      }
    };
  }

  // 请求头大小写兼容: 给原脚本补齐不同大小写的键名
  if (isRequest && $request.headers) {
    var h = $request.headers;
    Object.keys(h).forEach(function (k) {
      var lower = k.toLowerCase();
      if (!(lower in h)) h[lower] = h[k];
      var titled = lower.replace(/(^|-)([a-z])/g, function (m, p1, p2) { return p1 + p2.toUpperCase(); });
      if (!(titled in h)) h[titled] = h[k];
    });
  }

  function run(code) {
    (0, eval)(code);
  }
  function fail(msg) {
    console.log("星星充电 Loon 适配层: " + msg);
    if (!isRequest) $notification.post("星星充电", "脚本加载失败", msg);
    $done(isRequest ? {} : undefined);
  }
  function fetchCode(cb) {
    $httpClient.get({ url: CODE_URL, timeout: 20000 }, function (err, resp, data) {
      if (err || !data || data.indexOf("XXCD_NAME") === -1) { cb(null); return; }
      try { $persistentStore.write(data, CACHE_KEY); } catch (e) {}
      cb(data);
    });
  }

  var cache = null;
  try { cache = $persistentStore.read(CACHE_KEY); } catch (e) {}

  if (isRequest) {
    // 抓 CK 时优先用缓存，避免拖慢小程序请求
    if (cache) { run(cache); return; }
    fetchCode(function (code) { code ? run(code) : fail("原脚本下载失败"); });
  } else {
    // 定时/手动签到时先拉最新版，失败再用缓存
    fetchCode(function (code) {
      if (code) { run(code); return; }
      if (cache) { run(cache); return; }
      fail("原脚本下载失败且无缓存");
    });
  }
})();
