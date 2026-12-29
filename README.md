# Loon 插件与脚本

自用 Loon 插件集合。在 Loon 里通过「插件 → 添加插件 → 从 URL 导入」粘贴下面的链接即可安装，之后可自动更新。

## 插件

| 插件 | 说明 | 安装链接 |
| --- | --- | --- |
| 美团去广告修复版 | 基于 ZenmoFeiShi/Qx MT.snippet，移除了会弄坏订单页的 httpdns 拦截，保留 IP 拦截。代价：美团搜索热搜保留 | `https://raw.githubusercontent.com/bazaheii/loon/main/plugins/MeituanFixed.lpx` |
| 网易云签到与云贝任务 | 从 MaYIHEI/paperclip 签到合集提取的独立版：云贝/VIP 签到、听歌/浏览/分享任务、红包雨、抽奖、预约领云贝。首次使用打开网易云音乐 App 进「云贝中心」抓 Cookie | `https://raw.githubusercontent.com/bazaheii/loon/main/plugins/netease-checkin.lpx` |
| 高德地图签到修复版 | 活动换期修复版：每天 9:10 打车签到 + 成长值。首次使用打开高德地图 App → 打车 →「福利中心」抓 Cookie | `https://raw.githubusercontent.com/bazaheii/loon/main/plugins/amap-fixed.lpx` |
| 京东每日签到 | YuanNBB 兼容层 + xiaotaiye88 京东脚本，核心版默认开天天领豆/刮京豆/权益中心签到/资产统计，其余开关自选；京东请求强制直连。打开京东 App 抓 Cookie | `https://raw.githubusercontent.com/bazaheii/loon/main/plugins/jd-checkin.lpx` |
| 淘金币签到 | QX 版转 Loon（原作者 weiyongling）：抓 h5api Cookie 后 H5 接口每日签到，任务开关默认关。首次使用打开手机淘宝进「淘金币」页面抓 Cookie | `https://raw.githubusercontent.com/bazaheii/loon/main/plugins/taojinbi.lpx` |
| 星星充电签到与任务 | Loon 适配 ZenmoFeiShi/Qx XXCD.js（小程序版）：星积分签到 + 任务奖励，CK 自动获取与刷新。首次使用打开星星充电小程序进「星积分」页面抓 CK | `https://raw.githubusercontent.com/bazaheii/loon/main/plugins/XXCD.lpx` |

## 脚本

`scripts/` 下是上面插件引用的脚本，插件里已写好远程地址，正常安装插件即可，不用单独处理。

## 说明

- 本仓库只放插件和脚本，不放 Loon 配置文件（配置含节点订阅链接，不要公开）。
- 插件不含任何 Cookie、Token，登录凭证都在各自设备本地抓取保存。
- 原作者：[ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx)、[MaYIHEI/paperclip](https://github.com/MaYIHEI/paperclip)，感谢。
