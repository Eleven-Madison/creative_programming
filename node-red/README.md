# Ableway：Node-RED 障碍列表

这个流程向 App 返回现有的 25 个实拍点位（包含原本标为地图范围外的点位；这些点不会被强行移入地图）。App 根据点位 ID 使用打包在手机里的照片。照片和个人资料不经过此接口。

## 1. 启动你自己的 Node-RED

打开终端，输入：

    node-red

终端保持打开。在电脑浏览器打开 http://127.0.0.1:1880 。

如果 1880 已被占用，先打开该网址，通常已有 Node-RED 在运行，不需要再启动一次。

## 2. 导入流程

右上角菜单 → Import / 导入 → select a file to import / 选择文件 → 本文件旁的 ableway-barriers.flow.json → Import。

出现一个新标签页 Ableway · Campus data。原来的灯泡流程保留。
点击右上角 Deploy / 部署。

核心连线：

    HTTP In → Function（25 个点的数据）→ HTTP Response
                          └→ Debug（请求收到后显示 25）

HTTP In：收到 App 的 GET /ableway/barriers 请求。
Function：把点位数组放进 msg.payload，设置 JSON 和跨域响应头。
HTTP Response：把 msg.payload 返回给发出请求的 App。
Debug：在右侧调试栏显示数据数量，用来确认真的收到请求。

这版数据直接写在 Function 节点中，不需要数据库，也不需要配置照片文件夹。

## 3. 先在电脑验证

打开 http://127.0.0.1:1880/ableway/barriers 。

应看到 JSON，其中 schemaVersion 为 1、count 为 25、barriers 是点位列表。
这里看到 JSON 是成功结果，不是地图。

## 4. 手机和电脑连同一个 Wi-Fi

Mac 系统设置 → Wi-Fi → 当前网络“详细信息” → TCP/IP → IPv4 地址。
地址可能在切换 Wi-Fi 后变化，请用当时显示的地址。

2026-12-11 准备这份流程时，本机地址是 10.64.107.93，仅供当时参考。

用手机浏览器先打开：

    http://电脑的IPv4地址:1880/ableway/barriers

看到同样的 JSON 才继续。如果电脑能打开、手机不行，通常是校园网络隔离、不同网络或系统防火墙。让电脑连手机热点，再查电脑的新 IP 重试；如系统询问，允许 Node.js 接收入站连接。

手机中的 127.0.0.1 指手机自身，不能用来找电脑。

## 5. 在新版 App 连接

安装 Ableway-CampusWatch-v8.apk。v7 还没有这个连接入口。
首页头像 → Settings → Campus data。
填 http://电脑的IPv4地址:1880 ，只填到端口，不带 /ableway/barriers。
点 Connect / refresh。

出现 Loaded 25 campus points from the server. 表示成功读取。
回到首页，点位详情会使用后端返回的名称和说明；收藏详情和之后重新计算的本地路线也使用这批数据。

已开始的导航不会因后台数据变化自动重新规划。
如果使用独立的 EXPO_PUBLIC_ROUTE_API_URL 路由服务器，该服务器仍需自己更新其数据；常规 APK 默认使用 App 内算路。

## 6. 演示一个真实的数据更新

在 Node-RED 双击 Campus points (25)。
找到 H004 的 description，改成例如：
The footpath and tactile paving are obstructed. Updated from Node-RED.
只改说明，保留 id、坐标和其他字段。Done → Deploy。
App 设置页再点 Connect / refresh，然后回地图打开 H004，查看新说明。

随后恢复原说明并部署、刷新即可。若被其他图标遮住，可以缩放地图或切换出行模式。

## 7. 断网时

请求失败、超时或返回格式不正确，App 自动使用内置数据，并在 Campus data 显示提示。
点击 Use offline data 可清除连接地址，之后启动不会连接服务器。

## 同步评论和地点

1. 在 Node-RED 的用户设置文件（通常是 `~/.node-red/settings.js`）里配置以下存储。如果已有 `contextStorage`，只把 `ablewayCommunity` 加进现有配置，再重启 Node-RED。

   ```js
   contextStorage: {
     default: { module: 'memory' },
     ablewayCommunity: { module: 'localfilesystem', config: { flushInterval: 1 } },
   },
   ```

2. 导入旁边的 [ableway-community.flow.json](ableway-community.flow.json)，点击 Deploy。两个流程共用同一个 Node-RED 地址。
3. 更新 App 后，两部手机都在 **Settings → Campus data** 填同一个地址。看到 **Sharing comments and markers with people on this server** 后，一部手机点 **Share marker** 或 **Share comment**，另一部手机数秒后就能看到。共享数据保存在 Node-RED 主机，适用于同一可信网络内的课堂演示。

新标记会共享名称、类型、描述和所选坐标，评论会共享内容和发布者的昵称。已附加的照片和之前保存的个人记录保存在本机。断开后端地址后也可以继续保存个人记录。

更新流程所用的地图范围或点位列表后，运行 `node node-red/generate-community-flow.mjs` 重新生成共享流程文件。

## 更新初始数据

重新生成导入文件：

    node node-red/generate-flow.mjs

该命令读取项目已有点位和英文说明。它会覆盖导入 JSON 文件中的手动修改，运行前先备份需要保留的改动。
