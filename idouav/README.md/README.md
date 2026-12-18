# idouav 外置 Spider（最小详情 / 播放版）

本目录提供 WebHTV 可导入的 JS Spider 和站点配置，不修改 WebHTV 主程序、播放器、Media3、MPV、native 或 APK。

## 导入

在 WebHTV 站点配置管理中导入 config.json。Spider 通过公开 Raw HTTPS 地址加载：`https://raw.githubusercontent.com/duwei0997/tbsource/main/idouav/idouav.js`。仓库目录：[duwei0997/tbsource/idouav](https://github.com/duwei0997/tbsource/tree/main/idouav)。Spider 配置为 type 3。

当前交付范围为已取证影片的详情和播放链路。配置暂时关闭搜索入口；Spider 接收详情 ID 后即可调用详情：

- 影片：206113 / 《我靠驭女飞升》
- 分类 slug：ai-dj
- 详情 slug：wo-kao-yu-nv-fei
- Spider detail ID：206113|ai-dj|wo-kao-yu-nv-fei

后续补首页、搜索和分类列表时，可从真实列表卡片生成同一格式的详情 ID。

## 接口证据（2026-12-18 Asia/Shanghai）

### 首页

浏览器首页请求 GET https://api.idouav.com/api/v1/public/vod/home 成功，JSON envelope 为 {code:0,message:"ok",data:{recommended,hot_list,hot_card_style,sections}}。卡片记录含 id、title、subtitle、slug、cover、type_id、type_name、type_slug、primary_category_slug、remark、year、area、score、douban_score、views、updated_at。本最小版本未接首页方法。

### 详情

前端 bundle 的详情 helper 确认路径为 /api/v1/public/vod/movies/{categorySlug}/{slug}。样本请求：

GET https://api.idouav.com/api/v1/public/vod/movies/ai-dj/wo-kao-yu-nv-fei

返回 HTTP 200，响应包含 data.video、data.playlists、data.related_videos。视频字段包含 id、title、slug、cover、subtitle、remark、content、year、area、category_name、type_name、actor、director。线路字段为 from、label、episode_count、list；单集字段为 name、url。实测详情响应中的各集 url 为空，因此 Spider 仅保存稳定的影片 ID、线路 from 和集名。

无效路径对照：

- /movies/206113/wo-kao-yu-nv-fei 返回 404，提示分类路径不匹配。
- /movies/206113/ai-dj/wo-kao-yu-nv-fei 返回 404，提示接口不存在。
- /movies/ai-dj/wo-kao-yu-nv-fei 返回 HTTP 200。

### 动态播放地址

样本请求：

GET https://api.idouav.com/api/v1/app/vod/play-url?movie_id=206113&from=jpm3u8&name=%E7%AC%AC13%E9%9B%86

返回 HTTP 200，data 包含 ad_free、all_movies、play_session、reason、url；data.url 是带临时 token 的 source-playlist.m3u8 地址。样本 reason 为 guest_allowed。每次调用可能更新 token，因此代码每次在 play() 中重新请求，详情和仓库文件均不缓存该地址。实测该 HLS 地址返回 HTTP 200、Content-Type: application/vnd.apple.mpegurl，内容以 #EXTM3U 开头。

Spider 请求携带 Origin: https://www.idouav.com 和 Referer: https://www.idouav.com/。浏览器同源页 fetch 未显式添加 Cookie 也获得了样本响应；WebHTV 设备端是否依赖特定 Cookie、签名剩余有效期和分片请求头需在原生验收时确认。不要把响应 token 复制到配置或仓库。

## WebHTV 接口结构检查

- JS Spider 默认导出对象，提供 init(ext)、detail(id)、play(flag,id,flags)。
- detail(id) 返回 {list:[vod]}；字段符合 vod_id、vod_name、vod_pic、vod_remarks、vod_play_from、vod_play_url 约定。
- 单线路选集格式为 集名$episodeId，以 # 分隔；episodeId 是 URI 编码的 movieId|from|name。
- play() 返回 {parse:0,jx:0,url,format:"application/x-mpegURL"}，URL 来自本次 play-url 响应。
- 配置 type:3，api 指向 GitHub Raw HTTPS Spider 文件，符合 WebHTV JS Spider 站点入口。

参考：webhome-devkit/skills/webhome-homepage-builder/references/webhome-app-guide.md（Spider 运行时和 vod 字段）；webhome-devkit/docs/应用完整开发文档.md（站点配置 type）。

## WebHTV 原生 HLS 验证清单

导入后在设备 WebHTV 中分别切换 Exo 与 MPV 播放内核验证并记录：

- [ ] 打开样本影片详情；标题、海报、简介和 23 集线路显示正常。
- [ ] 播放第 13 集；确认 play-url 返回新鲜签名地址，原生播放器起播。
- [ ] 确认 master/media playlist、子清单及 TS/fMP4 分片请求成功。
- [ ] 拖动进度条前后 seek；暂停后恢复播放。
- [ ] 切换集数后能播放目标集。
- [ ] 同一集退出后重播，确认 play-url 再次调用并刷新签名。
- [ ] 区分 play-url HTTP/API 错误、签名过期/403、playlist 错误、分片/网络错误。
- [ ] 检查 HLS 画面是否存在内容内广告；网页 DOM 倒计时遮罩不会随原生 HLS 播放进入播放器。
- [ ] 对比 Exo 与 MPV 的起播、seek、切集表现；记录 WebHTV 播放日志和内核版本。

尚未执行设备/Exo/MPV 播放验收；该清单供真机验收时使用。
