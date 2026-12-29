// 京东京豆签到 Loon 适配层
// 原脚本: weiyongling/weiyongling.github.io qx/jd_jjg (Quantumult X)
// 把 QX 的 $task/$prefs/$notify 映射到 Loon 接口，再加载原脚本执行。
// 请求模式(家居馆活动页抓 Cookie)加载 jd_jjg_cookie.js，定时/手动模式加载 jd_bean_sign.js。

(function () {
  var COOKIE_URL = "https://raw.githubusercontent.com/weiyongling/weiyongling.github.io/main/qx/jd_jjg/jd_jjg_cookie.js";
  var SIGN_URL = "https://raw.githubusercontent.com/weiyongling/weiyongling.github.io/main/qx/jd_jjg/jd_bean_sign.js";
  var isRequest = typeof $request !== "undefined" && $request && $request.url;
  var CACHE_KEY = isRequest ? "jd_bean_cookie_code_cache_v1" : "jd_bean_sign_code_cache_v1";
  var CODE_URL = isRequest ? COOKIE_URL : SIGN_URL;

  if (typeof $prefs === "undefined") {
    globalThis.$prefs = {
      valueForKey: function (key) { return $persistentStore.read(key); },
      setValueForKey: function (value, key) { return $persistentStore.write(value, key); }
    };
  }
  if (typeof $notify === "undefined") {
    globalThis.$notify = function (title, subtitle, content) {
      $notification.post(title || "京东京豆签到", subtitle || "", content || "");
    };
  }
  if (typeof $task === "undefined") {
    globalThis.$task = {
      fetch: function (opts) {
        return new Promise(function (resolve, reject) {
          var method = String(opts.method || "GET").toLowerCase();
          var params = { url: opts.url, headers: opts.headers || {}, timeout: 20000 };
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

  if (isRequest && $request.headers) {
    var h = $request.headers;
    Object.keys(h).forEach(function (k) {
      var lower = k.toLowerCase();
      if (!(lower in h)) h[lower] = h[k];
      var titled = lower.replace(/(^|-)([a-z])/g, function (m, p1, p2) { return p1 + p2.toUpperCase(); });
      if (!(titled in h)) h[titled] = h[k];
    });
  }

  function patch(code) {
    // 抓 Cookie 成功时弹通知确认（原脚本默认关）
    if (isRequest) return code.replace("const NOTIFY = false;", "const NOTIFY = true;");
    return code;
  }

  function run(code) { (0, eval)(patch(code)); }
  function fail(msg) {
    console.log("京豆签到 Loon 适配层: " + msg);
    if (!isRequest) $notification.post("京东京豆签到", "脚本加载失败", msg);
    $done(isRequest ? {} : undefined);
  }
  function fetchCode(cb) {
    $httpClient.get({ url: CODE_URL, timeout: 20000 }, function (err, resp, data) {
      if (err || !data || data.indexOf("jd_jjg_cookie_v1") === -1) { cb(null); return; }
      try { $persistentStore.write(data, CACHE_KEY); } catch (e) {}
      cb(data);
    });
  }

  var cache = null;
  try { cache = $persistentStore.read(CACHE_KEY); } catch (e) {}

  if (isRequest) {
    if (cache) { run(cache); return; }
    fetchCode(function (code) { code ? run(code) : fail("原脚本下载失败"); });
  } else {
    fetchCode(function (code) {
      if (code) { run(code); return; }
      if (cache) { run(cache); return; }
      fail("原脚本下载失败且无缓存");
    });
  }
})();
