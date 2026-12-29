// jd_capture.js — 京东 Cookie 抓取（自用修改版）
// 原版 fmz_checkin_capture.js 有两个问题：
// 1. 依赖 $argument 为对象（$argument.key），当前 Loon 旧式 http-request 语法下
//    $argument 可能是字符串，导致 key 取不到、脚本静默退出。
// 2. 把原始 Cookie 字符串直接写入 CookiesJD，但签到脚本 JD_DailyBonus.js
//    要求 CookiesJD 是 JSON 数组：[{"cookie":"pt_key=xxx;pt_pin=yyy;"}]，
//    原始字符串会导致签到时 JSON Parse error。
// 本脚本写死 key、兼容两种 $argument 形式，并按签到脚本要求的 JSON 格式写入，
// 按 pt_pin 合并多账号，只保存带登录态的 Cookie。
(function () {
  var key = "CookiesJD";
  var title = "京东每日签到";

  try {
    if (typeof $argument !== "undefined" && $argument) {
      if (typeof $argument === "object" && $argument.key) {
        key = $argument.key;
        if ($argument.title) title = $argument.title;
      } else if (typeof $argument === "string") {
        var pairs = $argument.split("&");
        for (var i = 0; i < pairs.length; i++) {
          var kv = pairs[i].split("=");
          if (kv[0] === "key" && kv[1]) key = decodeURIComponent(kv[1]);
          if (kv[0] === "title" && kv[1]) title = decodeURIComponent(kv[1]);
        }
      }
    }
  } catch (e) {}

  if (typeof $request === "undefined" || !$request || $request.method === "OPTIONS") {
    $done({});
    return;
  }

  var cookie = "";
  var headers = $request.headers || {};
  for (var k in headers) {
    if (k.toLowerCase() === "cookie") { cookie = headers[k]; break; }
  }
  cookie = (cookie || "").trim();

  function pick(name) {
    var m = cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
    return m ? m[1] : "";
  }

  var ptKey = pick("pt_key");
  var ptPin = pick("pt_pin");
  if (!ptKey || !ptPin) { $done({}); return; }

  var value = "pt_key=" + ptKey + ";pt_pin=" + ptPin + ";";

  var list = [];
  try {
    var old = $persistentStore.read(key) || "";
    var parsed = JSON.parse(old);
    if (parsed && typeof parsed.length === "number") list = parsed;
  } catch (e) { list = []; }

  var found = false;
  for (var j = 0; j < list.length; j++) {
    if (list[j] && list[j].cookie && list[j].cookie.indexOf("pt_pin=" + ptPin + ";") !== -1) {
      if (list[j].cookie === value) { $done({}); return; }
      list[j].cookie = value;
      found = true;
      break;
    }
  }
  if (!found) list.push({ cookie: value });

  try { $persistentStore.write(JSON.stringify(list, null, 2), key); } catch (e) {}
  try { $notification.post("✅ " + title + " Cookie 获取成功", "", key + " 已保存"); } catch (e) {}
  $done({});
})();
