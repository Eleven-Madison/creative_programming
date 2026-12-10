# 工具栏后端：收藏、偏好设置、点位上报

为现有 `FloatingMapToolbar`、Settings 页准备的独立课程演示服务。仅新增本目录，不修改 App.js、前端组件、mock.js、现有路线服务或依赖文件。基于 main e135a8f；无新增依赖，使用 Node.js 内置模块（本次验证版本 24）。

## 当前能做什么

- 收藏地点：新增、读取、删除；有稳定 placeId 时重复收藏返回已有记录。
- 保存设置：图标大小、对比度、语音开关/语言/音量及振动偏好。服务重启后保留。
- 上报障碍或通行辅助设施：坐标、多个类型、描述、四类人群通行状态；均为 `pending_review`，不会自动加入正式地图或路线计算。
- 每个访客使用独立随机凭证，只能读取/删除自己的收藏和上报。

前端尚未调用这些接口，所以启动本服务不会自动让 App 的工具栏按钮生效。语音播放、蓝牙配对、手环振动、评论、审核后台、图片上传和云部署均不在本次实现中。

## 电脑上运行与验证

在仓库根目录打开 PowerShell：

```powershell
node campus-tools-api/server.mjs
```

看到 `Campus tools API: http://127.0.0.1:3003` 后保留此终端。浏览器打开 `http://127.0.0.1:3003/health` 应显示 `ok: true`。

另开终端，进入同一个仓库目录：

```powershell
node campus-tools-api/demo.mjs
node --test campus-tools-api/server.test.mjs
```

demo 会创建独立测试访客，收藏示例地点，将标记改为大号/高对比度并保存 50% 音量，然后提交一条明确标为 DEMO 的盲道上报。它会打印读取结果，并删除测试收藏和上报，保留该测试访客与偏好。不会改动正式实拍数据。自动化测试使用临时目录，不写入演示服务的数据文件。

运行数据默认在本目录的 `runtime/store.json`（已忽略，不提交 Git）。本实现用于单进程小规模课程演示；同一个数据文件只运行一个服务实例。它不是已部署的多人生产服务，正式公网使用需要增加账户管理、请求限流和数据库等支持。

同组同学从自己的手机/电脑访问时，`127.0.0.1` 指的是他们自己的设备。局域网联调可在启动前设置：

```powershell
$env:HOST = '0.0.0.0'
node campus-tools-api/server.mjs
```

前端使用运行服务的电脑局域网 IP，例如 `http://192.168.1.20:3003`；设备须能互相访问，电脑防火墙须允许该端口。默认仅绑定本机。`PORT` 可换端口，`DATA_FILE` 可指定数据文件，`ALLOWED_ORIGIN` 可指定允许的网页来源（默认 `*`，仅为开发联调）。公开 HTTPS 页面不能直接请求被浏览器拦截的 HTTP 接口，需要相应 HTTPS 服务。

## 接口约定

先 `POST /visitors`，JSON 请求体 `{}`，返回 `visitorId` 和随机 `token`。后续请求传 `Authorization: Bearer <token>`。前端保存 token 后重用，不要每次启动都创建访客。token 是访问自己数据的凭证；丢失后本版本没有找回机制，不用全组共享一个 token。

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | /health | 服务检查，无需凭证 |
| GET | /point-types | 9 类类型定义，无需凭证 |
| POST | /visitors | 创建匿名访客，无需凭证 |
| GET / PATCH | /preferences | 读取／部分更新自己的设置 |
| GET / POST | /bookmarks | 读取／新增自己的收藏 |
| GET / DELETE | /bookmarks/:id | 读取／删除自己的一条收藏 |
| GET / POST | /reports | 读取／提交自己的上报 |
| GET / DELETE | /reports/:id | 读取／撤回自己的上报 |

写入请求使用 `Content-Type: application/json`，最大 16 KiB；集合读取返回 `{ items: [...] }`。创建返回 201，重复 placeId 收藏返回 200，删除返回 204。错误返回 `{ error: "说明" }`，包括 400 无效字段、401 无效凭证、404 无资源、405 方法错误、413 过大、415 格式不符。不会把其他访客的数据作为公开地图数据返回。

### 收藏请求示例

```json
{
  "name": "涵英楼示例收藏",
  "placeId": "hanying-building",
  "coordinate": [108.6505, 34.2575],
  "note": "集合地点"
}
```

坐标为十进制度 `[经度, 纬度]`。示例坐标用于测试，不代表实拍入口。name 和 coordinate 必填，placeId、note 可选。

### 设置请求示例

```json
{ "markerSize": "large", "markerContrast": "high", "volume": 50 }
```

支持 `voiceEnabled`（布尔）、`voiceLanguage`（en-US/en-GB）、`markerSize`（standard/large）、`markerContrast`（standard/high），以及 `volume`、`vibrationStrength`、`vibrationFrequency`（0–100 整数）。默认值与当前 App.js 一致。

`wristbandConnected` 不作为可保存偏好：真实连接状态必须由手机端蓝牙得到。保存音量或振动值也不等于已播放语音或驱动设备。

### 点位上报请求示例

```json
{
  "name": "示例入口",
  "coordinate": [108.6505, 34.2575],
  "types": ["outdoor_steps", "accessible_ramp"],
  "description": "正面有台阶，侧面有可用坡道。仅作接口示例。",
  "locationDescription": "入口右侧",
  "passability": {
    "wheelchair": "passable",
    "heavy_load": "passable",
    "cycling": "unknown",
    "blind": "unknown"
  }
}
```

name、coordinate、types、description 必填。passability 可省略，未提供的对象一律为 unknown。可另传带时区的 `observedAt`，例如 `2026-12-09T14:30:00+08:00`；不传则不编造观察时间，只记录服务接收的 createdAt。提交者不能指定 status 为已核实。

| 人群键 | 含义 |
|---|---|
| wheelchair | 轮椅使用者 |
| heavy_load | 携带大件重物者 |
| cycling | 骑单车者 |
| blind | 盲人 |

通行状态：`passable` 可通行、`difficult` 困难、`blocked` 阻断、`unknown` 未知。停车区不等于自行车专用道，能停车不代表可以骑行穿过楼梯。

| 类型键 | 图标含义 | 性质 |
|---|---|---|
| outdoor_steps | 室外台阶 | barrier |
| steep_slope | 室外陡坡 | barrier |
| narrow_passage | 通道狭窄 | barrier |
| uneven_surface | 路面不平 | barrier |
| tactile_path_blocked | 盲道中断或被杂物堵塞 | barrier |
| other_barrier | 其他障碍 | barrier |
| accessible_ramp | 室外无障碍通道或坡道 | assistance |
| cycle_lane | 自行车专用道 | assistance |
| tactile_path | 室外盲道 | assistance |

类型键不是图标文件名。`categories` 根据 types 自动生成，可同时包含 barrier 和 assistance；它也不代表审核状态。关闭的入口可用 other_barrier 并在描述、通行状态中明确写明。实拍点位的最终字段需与前端确认后衔接，本服务不会擅自读取/修改采集表。

## 给前端同学的接入方式

新增的 `client.mjs` 是不含 UI 的 fetch 封装，可由前端同学在现有事件中调用：

```js
import { createToolsClient } from './campus-tools-api/client.mjs';

// 首次访问创建访客，然后用项目已有的 AsyncStorage 保存 token。
const visitor = await createToolsClient({ baseUrl: API_URL }).createVisitor();
// 之后启动读取已保存的 token；这里仅演示首次创建后的调用。
const api = createToolsClient({ baseUrl: API_URL, token: visitor.token });
await api.savePreferences({ markerSize: 'large' });
const preferences = await api.getPreferences();
const { items: bookmarks } = await api.listBookmarks();
```

- “收藏地点”接 listBookmarks/saveBookmark/removeBookmark。
- “标记地点”按用户确认的含义，接 submitReport；该入口用于上报新障碍或通行辅助设施。
- Settings 进入时读取，修改后保存；根据请求成功/失败更新现有状态。服务端持久化不等于前端已接入。
- 工具栏展开、关闭、拖动及地图缩放仍属于前端交互，不需要相应后端接口。
- 连接手环由设备端实现；本次只提供振动偏好的保存。
- 图片上传/访问字段等照片接口确定后再扩展，当前不接收照片，不能据此宣称照片已接入。

建议前端联调验收：同一访客收藏地点和改变设置后重新打开，仍能读回；另一访客看不到这些收藏；提交上报后能读到 pending_review。页面的成功提示应基于接口结果。
