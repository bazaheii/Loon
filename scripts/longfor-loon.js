// 龙湖签到 Loon 适配层:强制脚本请求直连(默认走代理节点出口会被顶象风控判活动火爆)
(function () {
  var orig = $httpClient;
  function wrap(method) {
    return function (opts, cb) {
      if (typeof opts === 'string') opts = { url: opts };
      opts = opts || {};
      if (!opts.node) opts.node = 'DIRECT';
      return orig[method](opts, cb);
    };
  }
  $httpClient = { get: wrap('get'), post: wrap('post'), head: wrap('head'), put: wrap('put'), delete: wrap('delete'), patch: wrap('patch') };
  var url = 'https://raw.githubusercontent.com/MaYIHEI/paperclip/refs/heads/main/app/lhtj/lhtj.js';
  orig.get({ url: url, node: 'DIRECT' }, function (err, resp, data) {
    if (err || !data) { console.log('龙湖脚本下载失败: ' + err); $done(); return; }
    try { eval(data); } catch (e) { console.log('龙湖脚本执行错误: ' + e); $done(); }
  });
})();
