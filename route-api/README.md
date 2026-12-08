# 校园路线联调

在仓库根目录打开两个终端。第一个终端运行 `node route-api/server.mjs`。首次运行前端时，在第二个终端运行 `npm.cmd ci`，然后运行 `npm.cmd run web`。

进入首页，在搜索框输入 `Hanying Building` 并按回车。进入路线页后，在起点输入 `Milan Building`，点 **Find routes**。地图会画出接口返回的路线并显示距离。起点和终点可以使用地图上的标注名、简称或数据里的中文原名。例如 `Reading Center` 到 `Museum` 约 423 米。

电脑本地默认使用 http://localhost:3002。可用环境变量 `EXPO_PUBLIC_ROUTE_API_URL` 指定其他后端地址。服务默认仅监听电脑本机。当前版本以步行路线作预览。

`GET /routes?origin=Milan%20Building&destination=Hanying%20Building` 返回路线坐标和距离。接口也接受经度、纬度坐标。名称来自本地地图数据，暂不支持校外地址。楼名匹配到楼体附近的路网节点，实际入口和通行条件尚未核实。
