# 校园障碍点模拟接口

服务直接读取 `data/mock.js` 导出的 `mockBarriers`。列表和详情均使用已有的模拟点位。默认启动 App 使用原有页面；配置 `EXPO_PUBLIC_BARRIER_API_URL` 后，首页和详情页才会请求接口。

## 在 iPhone 上查看

1. 让 iPhone 和电脑连上同一个 Wi-Fi。在 VS Code 打开本仓库根目录，选择「终端 → 新建终端」。下面的命令适用于 PowerShell，服务已用 Node.js 24 验证。
2. 在第一个终端运行 `ipconfig`，记下 WLAN 下的 IPv4 地址。然后运行以下命令，保持终端打开。

   ```powershell
   node barrier-api/server.mjs
   ```

3. 在 iPhone 的 Safari 输入 `http://电脑的IPv4地址:3001/barriers`，将「电脑的IPv4地址」替换为上一步的数字。能看到点位名称就说明手机已连到服务。
4. 点终端区域的「+」打开第二个终端。首次使用先运行 `npm.cmd ci` 安装 App 依赖。把下面示例中的 `192.168.1.23` 替换为电脑地址，再逐行运行。

   ```powershell
   $env:EXPO_PUBLIC_BARRIER_API_URL = 'http://192.168.1.23:3001'
   npm.cmd run web -- --clear
   ```

5. 在 iPhone 的 Safari 打开 `http://电脑的IPv4地址:8081`（端口以第二个终端实际显示的为准）。点一个标记，再点「More details and reviews」，检查详情中的名称和说明。

在已配置的模式下，停掉服务再刷新页面会显示重试按钮。重新启动服务并点「Retry」即可恢复。要切回原有演示，先用 Ctrl+C 停止 Expo，然后在第二个终端运行：

```powershell
Remove-Item Env:EXPO_PUBLIC_BARRIER_API_URL -ErrorAction SilentlyContinue
npm.cmd run web -- --clear
```

## 接口约定

| 请求 | 成功结果 |
| --- | --- |
| `GET /barriers` | 全部模拟点位的 JSON 数组 |
| `GET /barriers/library-east-entrance` | 指定点位的 JSON 对象；不存在的 ID 返回 404 |

点位字段见仓库的 [Barrier Data Contract](../docs/data-contract.md)。新增的 Web 和原生平台入口位于 `screens/`，接入逻辑在 `BarrierScreens.js`。通过接口获取数据时，首页沿用原组件，详情沿用已有的 `BarrierContent` 组件。
