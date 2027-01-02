// 美团币中心签到 Loon 版
// 来源: zephyr-xiao/qinglong-script meituan_checkin (基于 Wzhuaboy), 仅币中心板块
// 抓取: 打开美团 App 进币中心页面, 自动保存 token/userid/uuid
// 定时: 每天 08:40 做浏览任务 + 领明日奖励, 请求强制直连
(function () {
  var KEY = "mt_coin_account";
  var APP_UA = "AiMeiTuan /OnePlus-15-PGP110-2257-1080-480-12.70.402-1200700402-0b8bcc285b3249c48654c61e404fc066a179651021161753811-Oppo1";
  var APP_VERSION = "12.70.402";
  var PRAGMA_OS = "MApi 1.1 com.sankuai.meituan 12.70.402 Oppo1 PGP110; Android 15";
  var YODA_VERSION = "1.18.0.394";
  var ACTIVITY_ID = 10082, GAME_TYPE = 10273;

  function notify(title, sub, body) { $notification.post(title, sub || "", body || ""); }

  // ---- 抓取模式 ----
  if (typeof $request !== "undefined" && $request && $request.url) {
    try {
      var headers = $request.headers || {};
      var lower = {};
      for (var k in headers) lower[k.toLowerCase()] = headers[k];
      var q = {};
      var qs = ($request.url.split("?")[1] || "").split("&");
      qs.forEach(function (p) { var i = p.indexOf("="); if (i > 0) q[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1)); });
      var token = lower["token"] || q["token"] || "";
      var uid = lower["userid"] || lower["csecuserid"] || q["userid"] || "";
      var uuid = lower["csecuuid"] || q["uuid"] || "";
      if (!token || !uid) {
        var seen = $persistentStore.read(KEY + "_diag");
        if (!seen) {
          $persistentStore.write("1", KEY + "_diag");
          notify("美团币抓取诊断", $request.url.split("?")[0].slice(0, 80), "header keys: " + Object.keys(lower).join(",").slice(0, 300));
        }
      }
      if (lower["cookie"]) $persistentStore.write(lower["cookie"], KEY + "_cookie");
      if (/cube\.meituan\.com|member\.meituan\.com/.test($request.url)) {
        var body = String($request.body || "").replace(/[A-Za-z0-9_\-]{24,}/g, "<redacted>").slice(0, 500);
        console.log("MTDIAG " + $request.url.split("?")[0] + " keys=" + Object.keys(lower).join(",") + " body=" + body);
        var diagKey = KEY + "_cube_diag";
        var prev = $persistentStore.read(diagKey) || "";
        if (prev.indexOf($request.url.split("?")[0]) < 0) {
          $persistentStore.write(prev + $request.url.split("?")[0] + "\n", diagKey);
          notify("成长值诊断", $request.url.split("?")[0].slice(0, 80), "keys: " + Object.keys(lower).join(",").slice(0, 200) + "\nbody: " + body.slice(0, 300));
        }
      }
      if (token && uid) {
        var old = null;
        try { old = JSON.parse($persistentStore.read(KEY) || "null"); } catch (e) {}
        if (!old || old.token !== token || String(old.uid) !== String(uid)) {
          $persistentStore.write(JSON.stringify({ token: token, uid: String(uid), uuid: uuid || (old && old.uuid) || "" }), KEY);
          notify("美团币签到", "凭证已保存", "每天 08:40 自动做币中心任务");
        }
      }
    } catch (e) { console.log("美团币抓取错误: " + e); }
    $done({});
    return;
  }

  // ---- 签到模式 ----
  var acct = null;
  try { acct = JSON.parse($persistentStore.read(KEY) || "null"); } catch (e) {}
  if (!acct || !acct.token || !acct.uid) {
    notify("美团币签到", "尚未获取凭证", "打开美团 App 进一次币中心页面");
    $done();
    return;
  }
  if (!acct.uuid) {
    // 按 uid 派生稳定 64 位 hex (与原脚本一致的思路, 避免指纹漂移)
    var h = "", seed = String(acct.uid);
    for (var i = 0; i < 64; i++) { seed = String((seed.split("").reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) >>> 0; }, i + 7))); h += "0123456789ABCDEF"[parseInt(seed.slice(-2), 10) % 16]; }
    acct.uuid = h;
  }

  var acToken = "";
  function headers() {
    return {
      "User-Agent": APP_UA, "userid": acct.uid, "csecuuid": acct.uuid,
      "token": acct.token, "yodaReady": "native", "yodaVersion": YODA_VERSION,
      "pragma-os": PRAGMA_OS, "csecuserid": acct.uid, "Content-Type": "application/json"
    };
  }
  function post(path, body) {
    return new Promise(function (resolve) {
      var url = "https://game.meituan.com/coin-home/" + path +
        "?cn_pt=RN&uuid=" + encodeURIComponent(acct.uuid) +
        "&token=" + encodeURIComponent(acct.token) +
        "&userid=" + encodeURIComponent(acct.uid) +
        "&p_appid=10&version_name=" + APP_VERSION;
      $httpClient.post({ url: url, headers: headers(), body: JSON.stringify(body), node: "DIRECT" },
        function (err, resp, data) {
          if (err) { resolve({ code: -1, msg: String(err) }); return; }
          try { resolve(JSON.parse(data)); } catch (e) { resolve({ code: -1, msg: "non-json http=" + (resp && resp.status) }); }
        });
    });
  }
  function nonce() {
    var s = "", chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    for (var i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }
  function msg(path, data) {
    return post("msg/" + path, {
      activityId: ACTIVITY_ID, clientType: 4, ci: 20, gameVersion: 91,
      versionName: "rush", innerSource: "-999", acToken: acToken, data: data || {}
    });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  (async function () {
    var lines = [];
    try {
      var login = await post("login/loginMgc", {
        gameType: GAME_TYPE, activityId: ACTIVITY_ID, mtDeviceId: acct.uuid,
        innerSource: "-999", mtUserId: parseInt(acct.uid, 10), nonceStr: nonce(), mtToken: acct.token
      });
      if (login && login.accessToken) acToken = login.accessToken;
      else lines.push("登录未返回 acToken, 继续尝试");

      var bal1 = await msg("mtb/info");
      var before = (bal1 && bal1.code === 0 && bal1.data) ? bal1.data.mtbNum : null;
      if (before === null) lines.push("余额查询失败 code=" + (bal1 && bal1.code) + " " + ((bal1 && bal1.msg) || ""));

      var front = await msg("task/front_config", { scenes: [3] });
      var tasks = (front && front.code === 0 && front.data && front.data.taskFrontConfigList) || [];
      var done = 0, gained = 0;
      for (var i = 0; i < tasks.length; i++) {
        var t = tasks[i];
        if (!t.taskId || t.type !== 103 || t.taskStatus === 4) continue;
        var r = (t.taskStatus === 3)
          ? await msg("task/reward", { taskId: t.taskId })
          : await msg("task/complete_and_reward", { taskId: t.taskId });
        if (r && r.code === 0) {
          var rewards = (r.data && r.data.rewardList) || [];
          var num = rewards.reduce(function (a, x) { return a + (parseInt(x.num, 10) || 0); }, 0);
          gained += num; done++;
        } else if (r && r.code === 3024) {
          lines.push("任务 " + t.taskId + " 今日已达上限");
        } else {
          lines.push("任务 " + t.taskId + " code=" + (r && r.code) + " " + ((r && r.msg) || ""));
        }
        await sleep(1000 + Math.random() * 1000);
      }
      if (done > 0) lines.push("浏览任务完成 " + done + " 个, +" + gained + " 币");
      else lines.push("无可做的浏览任务(可能今日已做满)");

      var info = await msg("tomorrow_reward/info");
      var rewards2 = (info && info.data && info.data.tomorrowRewardInfo && info.data.tomorrowRewardInfo.todayRewards) || [];
      if (rewards2.length && info.code === 0) {
        var recv = await msg("tomorrow_reward/receive");
        if (recv && recv.code === 0) lines.push("明日奖励已领取");
      }

      var bal2 = await msg("mtb/info");
      var after = (bal2 && bal2.code === 0 && bal2.data) ? bal2.data.mtbNum : null;
      if (before !== null && after !== null) lines.push("美团币 " + before + " → " + after);
      else if (after !== null) lines.push("美团币余额 " + after);
    } catch (e) {
      lines.push("异常: " + e);
    }
    console.log(lines.join("\n"));
    notify("美团币签到", "", lines.join("\n"));
    $done();
  })();
})();
