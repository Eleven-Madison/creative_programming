# 校园路线联调

在仓库根目录打开两个终端。第一个终端运行 `node route-api/server.mjs`。首次运行前端时，在第二个终端运行 `npm.cmd ci`，然后运行 `npm.cmd run web`。

进入首页，在搜索框输入任意目的地并按回车，进入路线页。用两个预设路口分别设置起点和终点，点 **Find routes**，地图会画出接口返回的路线并显示距离。

电脑本地默认使用 http://localhost:3002。可用环境变量 `EXPO_PUBLIC_ROUTE_API_URL` 指定其他后端地址。服务默认仅监听电脑本机。当前版本以步行路线作预览。

`GET /routes?origin=108.6483622,34.2556733&destination=108.6525388,34.2577804` 返回路线坐标和距离。加上 `mode=avoid-known-steps` 可以排除地图中已标记的台阶。坐标按经度、纬度排列。道路通行条件尚未实地核实。
