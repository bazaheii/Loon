// 淘金币签到 Loon 适配层
// 原脚本: weiyongling/weiyongling.github.io qx/taojinbi (Quantumult X)
// 把 QX 的 $task/$prefs/$notify 映射到 Loon 接口，再加载原脚本执行。
// 请求模式(抓 Cookie)加载 tb_cookie.js，定时/手动模式加载 tb_task.js。
// 插件参数 tasks=false 时只签到不做任务(默认)，tasks=true 时签到+任务。

(function () {
  var COOKIE_URL = "https://raw.githubusercontent.com/weiyongling/weiyongling.github.io/main/qx/taojinbi/tb_cookie.js";
  var TASK_URL = "https://raw.githubusercontent.com/weiyongling/weiyongling.github.io/main/qx/taojinbi/tb_task.js";
  var isRequest = typeof $request !== "undefined" && $request && $request.url;
  var doTasks = (typeof $argument !== "undefined" && ($argument === true || $argument === "true"));
  var CACHE_KEY = isRequest ? "taojinbi_cookie_code_cache_v1" : "taojinbi_task_code_cache_v1";
  var CODE_URL = isRequest ? COOKIE_URL : TASK_URL;

  if (typeof $prefs === "undefined") {
    globalThis.$prefs = {
      valueForKey: function (key) { return $persistentStore.read(key); },
      setValueForKey: function (value, key) { return $persistentStore.write(value, key); }
    };
  }
  if (typeof $notify === "undefined") {
    globalThis.$notify = function (title, subtitle, content) {
      $notification.post(title || "淘金币", subtitle || "", content || "");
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
            var headers = resp ? (resp.headers || {}) : {};
            // 原脚本读 headers["Set-Cookie"]，补齐大小写
            Object.keys(headers).forEach(function (k) {
              if (k.toLowerCase() === "set-cookie" && !headers["Set-Cookie"]) headers["Set-Cookie"] = headers[k];
            });
            resolve({
              statusCode: resp ? (resp.status || resp.statusCode || 0) : 0,
              headers: headers,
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
    if (isRequest || doTasks) return code;
    // 只签到: 在 signFlow 之后提前结束，跳过任务面板
    var anchor = "await signFlow(lines);";
    var idx = code.indexOf(anchor);
    if (idx < 0) return code;
    var insert = anchor + "\n    $notify(\"淘金币签到\", \"完成✅\", lines.join(\"\\n\")); $done(); return;";
    return code.slice(0, idx) + insert + code.slice(idx + anchor.length);
  }

  function run(code) { (0, eval)(patch(code)); }
  function fail(msg) {
    console.log("淘金币 Loon 适配层: " + msg);
    if (!isRequest) $notification.post("淘金币", "脚本加载失败", msg);
    $done(isRequest ? {} : undefined);
  }
  function fetchCode(cb) {
    $httpClient.get({ url: CODE_URL, timeout: 20000 }, function (err, resp, data) {
      if (err || !data || data.indexOf("tb_taojinbi_cookie_v1") === -1) { cb(null); return; }
      try { $persistentStore.write(data, CACHE_KEY); } catch (e) {}
      cb(data);
    });
  }

  var cache = null;
  try { cache = $persistentStore.read(CACHE_KEY); } catch (e) {}

  // Safari 抓到的 Cookie 可能没有 _m_h5_tk，先发一次无签名 mtop 请求换取 token 并存回
  function ensureToken(cb) {
    var KEY = "tb_taojinbi_cookie_v1";
    var cookie = "";
    try { cookie = $persistentStore.read(KEY) || ""; } catch (e) {}
    if (!cookie || cookie.indexOf("_m_h5_tk=") >= 0) { cb(); return; }
    var url = "https://h5api.m.taobao.com/h5/mtop.coingame.sign.calendar.pure.pc/1.0/?jsv=2.5.1&appKey=12574478&t=" + Date.now() +
      "&api=mtop.coingame.sign.calendar.pure.pc&v=1.0&dataType=jsonp&callback=mtopjsonp1&data=" +
      encodeURIComponent(JSON.stringify({ bizCode: "taoCoin", subBizCode: "coinTown" }));
    $httpClient.get({
      url: url, timeout: 20000,
      headers: { Cookie: cookie, referer: "https://huodong.taobao.com/", "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }
    }, function (err, resp, data) {
      try {
        var headers = (resp && resp.headers) || {};
        var sc = Object.keys(headers).filter(function (k) { return k.toLowerCase() === "set-cookie"; })
          .map(function (k) { return headers[k]; }).join(" ; ");
        var tk = (sc.match(/_m_h5_tk=([^;]+)/) || [])[1];
        var te = (sc.match(/_m_h5_tk_enc=([^;]+)/) || [])[1];
        if (tk) {
          cookie = cookie.replace(/;?\s*_m_h5_tk(_enc)?=[^;]*/g, "") + "; _m_h5_tk=" + tk + (te ? "; _m_h5_tk_enc=" + te : "");
          $persistentStore.write(cookie, KEY);
          console.log("[tb-loon] 已换取 _m_h5_tk");
        }
      } catch (e) {}
      cb();
    });
  }

  if (isRequest) {
    if (cache) { run(cache); return; }
    fetchCode(function (code) { code ? run(code) : fail("原脚本下载失败"); });
  } else {
    ensureToken(function () {
      fetchCode(function (code) {
        if (code) { run(code); return; }
        if (cache) { run(cache); return; }
        fail("原脚本下载失败且无缓存");
      });
    });
  }
})();
