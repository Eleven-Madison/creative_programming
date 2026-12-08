# 校园路线联调

在项目根目录运行 `npm run web`。首次启动前先运行 `npm ci`。默认预览使用 App 内的校园路网算路。

进入首页，在搜索框输入 `Hanying Building` 并按回车。进入路线页后，在起点输入 `Milan Building`，点 **Find routes**。地图会画出计算结果并显示距离。起点和终点可以使用地图上的标注名、简称或数据里的中文原名。例如 `Reading Center` 到 `Museum` 约 423 米。

当前版本以步行路线作预览。如需联调 HTTP 接口，先运行 `node route-api/server.mjs`，再将前端的环境变量 `EXPO_PUBLIC_ROUTE_API_URL` 设为 `http://127.0.0.1:3002` 并重启 Expo。两种方式共用同一套算路算法。服务默认仅监听电脑本机。

`GET /routes?origin=Milan%20Building&destination=Hanying%20Building` 返回路线坐标和距离。接口也接受经度、纬度坐标。名称来自本地地图数据，暂不支持校外地址。楼名匹配到楼体附近的路网节点，实际入口和通行条件尚未核实。
