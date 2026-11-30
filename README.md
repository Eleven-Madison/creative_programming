# Windows 小白手册（VS Code 全程版 · 代理通用）

> 原则：**除了装软件，其余操作都在 VS Code 里点**。不管你用什么梯子（Clash、v2rayN、SakuraCat、小飞机……），代理只认一件事——**你软件里的本地端口号**。

---

## 一、先装 Git（系统里装一次，VS Code 本身不带 Git）

1. 打开 <https://git-scm.com/download/win> 下载并安装
2. 安装选项基本一路 **Next**，两个画面保持默认即可：
   - 默认编辑器选 **Use Visual Studio Code**
   - PATH 选 **Git from the command line and also from 3rd-party software**
   - 换行符保持默认 **Checkout Windows-style...**
3. 装完**重启 VS Code**

---

## 二、在 VS Code 里登录 GitHub

1. 打开 VS Code，左侧扩展图标，搜索安装 **GitHub Pull Requests and Issues**（官方）
2. 点左下角**账户图标 → Sign in with GitHub**
3. 浏览器弹出后点 **Authorize Visual-Studio-Code**
4. 左下角出现你的 GitHub 头像 = 登录成功
5. 然后按 `` Ctrl+` `` 打开终端，把下面两条里的名字和邮箱换成你自己的 GitHub 用户名和注册邮箱，逐条回车：

```bash
git config --global user.name "你的GitHub用户名"
git config --global user.email "你的GitHub注册邮箱"
```

**确认：**
- 输入 `git --version` 能看到 `git version 2.xx`，说明 Git 装好了。
- 输入 `git config --global --list` 能看到你刚填的 `user.name` 和 `user.email`，说明身份配置成功。

---

## 三、代理通用设置（重点：每个人先找自己的端口）

### 第 1 步：打开你的梯子并连接

- 选节点 → 连接 → 打开「**系统代理 / Set as system proxy**」开关
- 保持梯子一直开着

### 第 2 步：找到你这款梯子的本地端口

在梯子的 **设置 / Settings** 里，找带这些词的数字：**端口 / Port / HTTP / Mixed / 本地 / Local**，记下 `127.0.0.1:` 后面的 4 位数字。

常见默认端口对照（仅供参考，**以你软件实际显示为准**）：

| 梯子软件 | 常见本地端口 |
|---|---|
| Clash / Clash Verge / Mihomo 系列 | `7890` |
| v2rayN | `10809` |
| SakuraCat 及其它机场客户端 | 设置里查看，不固定 |
| 其它客户端 | 设置里查看，不固定 |

### 第 3 步：在 VS Code 终端告诉 Git 这个端口

1. VS Code 按 **`Ctrl + ` `** 打开内置终端（右上角 `⌄` 可选 **Git Bash**）
2. 执行两条（把 `XXXX` 换成你自己的端口）：

```bash
git config --global http.proxy http://127.0.0.1:XXXX
git config --global https.proxy http://127.0.0.1:XXXX
```

3. 验证（能显示出地址就对了）：

```bash
git config --global --get http.proxy
```

> 换了梯子或端口变了：直接重新执行上面两条 set 即可（会自动覆盖）；想彻底取消就用：
>
> ```bash
> git config --global --unset http.proxy
> git config --global --unset https.proxy
> ```

---

## 四、在 VS Code 里克隆仓库（纯界面，不用敲命令）

1. 按 **`Ctrl + Shift + P`** 打开命令面板
2. 输入并点选 **Git: Clone（克隆）**
3. 粘贴仓库地址，回车：

```
https://github.com/Eleven-Madison/creative_programming.git
```

4. 选择你想存放的文件夹（如桌面），点选择
5. 右下角弹出提示，点 **Open（打开）**，仓库就在 VS Code 里打开了

> 克隆自带 `.git`，**不要再 `git init`**。

---

## 五、在 VS Code 里提交（commit，鼠标点）

1. 点左侧**源代码管理图标**（或 `Ctrl + Shift + G`）
2. 在消息框写这次改动说明，例如：

```
first commit
```

3. 点 **✓ Commit（提交）**；若弹出「没有暂存改动」，点 **Yes / Always**
4. Changes 列表清空 = 本地提交成功

---

## 六、在 VS Code 里推送（push，才真正上传）

1. 确认梯子开着、端口配置正确
2. 点源代码管理面板里的 **Sync Changes（同步更改）**，或分支名旁的**推送图标**；也可用命令面板 **Git: Push**
3. 第一次若弹窗让你登录 GitHub，浏览器授权即可（之后会记住）
4. 右下角提示成功，刷新 GitHub 网页能看到文件，就完成了

---

## 七、以后每次写代码的固定流程（全在 VS Code）

1. 打开项目，先点 **Sync Changes** 或命令面板 **Git: Pull** 拉最新代码
2. 改代码、保存
3. 源代码管理 → 写说明 → **✓ Commit**
4. 点 **Sync Changes / Push** 推送

> 记住：**commit 存本地，push 才上网**；推送时梯子要开着。

---

## 八、通用报错排查

| 现象 | 原因 | 解决 |
|---|---|---|
| 推送/克隆卡住、超时、`Failure when receiving data` | 端口不对或梯子没开 | 确认梯子已连接，重新核对端口并 set |
| `Failed to connect 127.0.0.1:xxxx` | 配置的端口没有程序在跑 | 端口号填错，或梯子没开系统代理 |
| `command not found: git` | Git 没装好/没重启 | 重装 Git，重启 VS Code |
| `Permission ... denied` | 没登录或没权限 | 重新 Sign in with GitHub |
| `non-fast-forward / rejected` | 远端有别人新提交 | 先 Pull 同步，不要随便 force |
| 终端卡住没反应 | 网络干等 | `Ctrl + C` 中断，查代理后重试 |
