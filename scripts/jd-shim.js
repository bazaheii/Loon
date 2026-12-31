// jd-shim.js（源自 YuanNBB/loon-plugins jd_qx_shim6.js，改动：jd.com 请求强制 DIRECT 直连） — 在 Loon 中运行 Quantumult X 京东脚本的兼容层
// 上游脚本来自 xiaotaiye88/qx-jd-scripts（jdpro 的 QX 打包版，含 Node 兼容 prelude）。
// prelude 的 got/axios 基于 QX 的 $task.fetch，存储用 $prefs，通知用 $notify；
// Loon 没有这三个 API，这里用 $httpClient / $persistentStore / $notification 垫上，
// 然后拉取上游脚本原文 eval 执行，上游更新自动跟随。
// 用法：插件 cron 行 argument="url=<上游脚本URL编码后>"
(function () {
  var scriptUrl = "";
  try {
    if (typeof $argument === "object" && $argument && $argument.url) scriptUrl = $argument.url;
    else if (typeof $argument === "string") {
      var m = $argument.match(/(?:^|&)url=([^&]*)/);
      if (m) scriptUrl = decodeURIComponent(m[1]);
    }
  } catch (e) {}
  if (!scriptUrl) { console.log("[jd-shim] 缺少 url 参数"); $done({}); return; }
  // 包装 $httpClient：统一 30 秒超时 + 记录请求域名
  ["get", "post", "put", "delete", "head", "options", "patch"].forEach(function (m) {
    if (typeof $httpClient[m] !== "function") return;
    var orig = $httpClient[m].bind($httpClient);
    $httpClient[m] = function (opts, cb) {
      if (typeof opts === "string") opts = { url: opts };
      opts = opts || {};
      if (!opts.timeout || opts.timeout < 1000) opts.timeout = 30000;
      if (/(jd\.com|jd\.hk|360buyimg\.com|jdpay\.com)/.test(opts.url || "")) opts.node = "DIRECT";
      var host = (opts.url || "").replace(/^https?:\/\//, "").split("/")[0];
      console.log("[qx-shim] 请求 " + m.toUpperCase() + " " + host);
      return orig(opts, function (err, resp, data) {
        if (err) console.log("[qx-shim] 请求失败 " + host + ": " + err);
        if (cb) cb(err, resp, data);
      });
    };
  });


  // $prefs -> $persistentStore
  if (typeof $prefs === "undefined") {
    globalThis.$prefs = {
      valueForKey: function (k) { return $persistentStore.read(k); },
      setValueForKey: function (v, k) { return $persistentStore.write(v, k); },
      removeValueForKey: function (k) { return $persistentStore.write(null, k); }
    };
  }
  // $notify -> $notification.post
  if (typeof $notify === "undefined") {
    globalThis.$notify = function (title, subtitle, body) {
      $notification.post(title || "", subtitle || "", body || "");
    };
  }
  // $task.fetch -> $httpClient
  if (typeof $task === "undefined") {
    globalThis.$task = {
      fetch: function (opts) {
        return new Promise(function (resolve, reject) {
          var method = (opts.method || "GET").toUpperCase();
          var req = { url: opts.url, headers: opts.headers || {}, timeout: 30000 };
          if (opts.body !== undefined) req.body = opts.body;
          var cb = function (err, resp, data) {
            if (err) return reject({ error: String(err) });
            resolve({
              statusCode: resp ? resp.status : 0,
              headers: resp ? resp.headers : {},
              body: data || ""
            });
          };
          if (method === "POST") $httpClient.post(req, cb);
          else if (method === "PUT") $httpClient.put(req, cb);
          else if (method === "DELETE") $httpClient.delete(req, cb);
          else $httpClient.get(req, cb);
        });
      }
    };
  }

  $httpClient.get({ url: scriptUrl }, function (err, resp, data) {
    if (err || !data) {
      console.log("[jd-shim] 拉取上游脚本失败: " + err);
      $notification.post("京东签到", "", "拉取上游脚本失败");
      $done({});
      return;
    }
    try {
      // 上游脚本自带 $done 调用，这里只负责执行
      eval(data);
    } catch (e) {
      console.log("[jd-shim] 执行出错: " + (e && e.stack ? e.stack : e));
      $notification.post("京东签到", "", "脚本执行出错: " + (e && e.message ? e.message : e));
      $done({});
    }
  });
})();
