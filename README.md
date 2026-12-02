# 小白手册（Windows + VS Code）

这份手册适合第一次给 `creative_programming` 仓库交代码的同学。平时在 VS Code 里改文件、提交和上传，最后去 GitHub 网页发起合并请求。

> **主分支 `main` 已开启合并保护。** 每个人都在自己的分支上改文件和上传，再向 `main` 发起合并请求（Pull Request，简称 PR），由有合并权限的人按仓库规则审核并合并。
>
> 每次交作业或做一个新任务：**更新 `main` → 建自己的分支 → 改文件 → 提交 → 上传自己的分支 → 开 PR。**

## 一、第一次准备

1. [下载并安装 Windows 版 Git](https://git-scm.com/download/win)。大部分选项保留默认即可。看到 PATH 设置时，选 **Git from the command line and also from 3rd-party software**。装好后重启 VS Code。
2. 在浏览器登录 GitHub。如果仓库管理员发了协作者邀请，先接受邀请，这样才有权限把自己的分支上传到这个仓库。
3. 在 VS Code 顶部菜单选 **终端 → 新建终端**，逐条输入下面的命令，每输一行按一次回车。第二、三行的名字和邮箱换成你自己的。邮箱可以填 GitHub 已验证的邮箱，或者 [GitHub 邮箱设置](https://github.com/settings/emails) 里显示的 `noreply` 地址。

```bash
git --version
git config --global user.name "你的 GitHub 用户名"
git config --global user.email "你的提交邮箱"
```

看到 `git version` 就说明 Git 装好了。名字和邮箱会记在提交记录里。第一次克隆或推送时，如果 VS Code 弹出 GitHub 登录窗口，按提示在浏览器授权，再回到 VS Code。

## 二、把仓库下载到电脑（克隆）

1. 在 VS Code 按 **Ctrl + Shift + P** 打开命令面板，搜索并选择 **Git: Clone（克隆）**。
2. 粘贴仓库地址并回车。

   ```text
   https://github.com/Eleven-Madison/creative_programming.git
   ```

3. 选一个存放项目的位置。克隆完成后点 **Open（打开）**。以后直接用 VS Code 打开这个项目文件夹即可。

如果克隆时报超时或连不上服务器，先看第六节。

## 三、从最新的主分支建自己的分支

1. 先保存手头的文件。如果左侧 **源代码管理** 还有未提交的修改，先在原分支处理好，再切换分支。
2. 点 VS Code **左下角的分支名**，选择本地的 `main`。
3. 按 **Ctrl + Shift + P**，选择 **Git: Pull（拉取）**，等主分支更新完成。
4. 再点左下角的 `main`，选择 **Create new branch（创建新分支）**。输入自己的分支名，例如 `xiaoming/week-01`，把 `xiaoming` 换成自己的名字或 GitHub 用户名。新任务可以换一个后缀，例如 `xiaoming/week-02`。
5. 确认左下角已经显示你的分支名，再开始改文件。如果还显示 `main`，先切换到自己的分支。

## 四、提交改动并上传自己的分支

1. 改完后保存文件，打开左侧 **源代码管理**。点击文件名可以查看改了哪里。
2. 在 **Changes（更改）** 里，把鼠标移到要提交的文件上，点旁边的 **＋**。文件会移到 **Staged Changes（暂存的更改）**。这一步是在选这次要交哪些文件。
3. 在消息框写一句改动说明，比如 `完成第一周绘图练习`，再点 **Commit（提交）**。这时改动已经存进本地 Git 记录。
4. 再确认左下角是**自己的分支**。第一次上传，点 **Publish Branch（发布分支）**。如果出现远程仓库选择，选 `origin`，也就是克隆时用的仓库。已经发布过这个分支时，按 **Ctrl + Shift + P**，选择 **Git: Push（推送）**。
5. 打开 GitHub 仓库，在分支下拉菜单选自己的分支，确认刚才提交的文件能看到。

## 五、在 GitHub 发起合并请求（PR）

1. 打开 [仓库的 Pull requests 页面](https://github.com/Eleven-Madison/creative_programming/pulls)，点 **New pull request**。如果仓库首页已经出现 **Compare & pull request**，也可以直接点它。
2. 检查顶部的两个分支。**`base: main`** 是要合入的目标，**`compare: xiaoming/week-01`** 是你上传的分支。右边换成你自己的实际分支名。

   | GitHub 上的选项 | 要选什么 |
   | --- | --- |
   | `base`（合入哪里） | `main` |
   | `compare`（从哪里来） | 你自己的分支，例如 `xiaoming/week-01` |

3. 看一眼页面下面列出的文件和改动，确认是这次要交的内容。点 **Create pull request**，填写标题和说明，例如标题写「小明：第一周绘图练习」，说明写做了什么、可以怎么检查。最后点 **Create pull request** 提交。
4. 等待审核。如果有人请你修改，回 VS Code 切到**同一个分支**，改完后再提交并推送，原来的 PR 会自动更新。
5. PR 显示 **Merged（已合并）**，这次改动就进了 `main`。下次做新任务时，从「更新 `main`」开始，再建一个新分支。

## 六、连不上 GitHub 时再看这里

**先确认是连接问题还是权限问题。** 在浏览器登录 GitHub，打开这个仓库。如果 GitHub 首页也打不开，先检查网络。如果首页能打开，但仓库页面显示 404，先核对仓库地址和登录账号，请管理员确认你的访问权限。浏览器能打开仓库时，仍可以用下面的命令单独检查 Git，因为两者用的代理设置可能不同。

在 VS Code 选 **终端 → 新建终端**，运行下面的命令。它只读取仓库信息。看到一串提交编号和 `HEAD`，说明 Git 已经能访问这个仓库，可以继续克隆。能读取仓库后如果只有推送失败，优先检查账号的写入权限和当前分支。

```bash
git ls-remote https://github.com/Eleven-Madison/creative_programming.git HEAD
```

### Git 超时，而且你已经在用本地代理

1. 打开代理客户端，从设置里找到它实际显示的 **HTTP** 或 **Mixed（混合）** 端口，并保持客户端运行。如果只有 SOCKS 端口，下面的 HTTP 写法不适用。
2. 在 VS Code 终端运行这一行，把 `xxxx` 换成自己的端口。这个例子适用于代理地址是 `127.0.0.1` 的情况。设置只影响 Git 通过 HTTPS 访问 `github.com`；Git 的配置项名是 `http.proxy`，HTTPS 仓库也用它。

```bash
git config --global http.https://github.com.proxy http://127.0.0.1:xxxx
```

3. 再运行一次上面的 `git ls-remote`。如果报 `Failed to connect to 127.0.0.1`，检查客户端是否正在运行，以及端口是否填对。换端口后，用新数字重新执行第 2 步。

### 不再用代理，或怀疑 Git 还在用旧端口

用下面这行查看 Git 配置里与这个仓库地址匹配的代理。输出为空时，如果报错仍指向代理，也可能是终端环境变量或这个仓库的远程配置设了代理。

```bash
git config --get-urlmatch http.proxy https://github.com/Eleven-Madison/creative_programming.git
```

如果你已经不再用代理，可以撤销本节添加的 GitHub 专用设置，再运行 `git ls-remote`。

```bash
git config --global --unset http.https://github.com.proxy
```

如果撤销后，上面的查询仍显示旧端口，检查是否曾按旧教程设置过通用的 `http.proxy`。确认它是你之前设置的、其他仓库也不再需要它时，可以运行 `git config --global --unset http.proxy`。然后再用 `git ls-remote` 测一次。

## 七、其他常见报错

| 遇到的情况 | 怎么处理 |
| --- | --- |
| 提示找不到 `git` | 确认 Windows 已安装 Git，再重启 VS Code。 |
| 提示 `Permission denied`、`403`，或私有仓库显示找不到 | 核对登录的 GitHub 账号和仓库地址，确认已接受协作者邀请并有写入权限。 |
| 推送时提示主分支受保护 | 如果已经在本地 `main` 提交，直接从当前位置创建自己的新分支，提交会跟过来。发布新分支，再按第五节开 PR。如果本地 `main` 后续提示分支已分叉，请找组员一起把它和远端 `main` 对齐。 |
| 推送自己的分支时显示 `non-fast-forward` | 远端分支有本地没有的提交。先确认远端分支是自己的，再在这个分支上拉取。出现冲突时请找组员一起处理，避免强制推送。 |
| GitHub 找不到自己的分支 | 回到 VS Code 确认左下角是自己的分支，并且已经提交并成功点过 **Publish Branch**。 |
| PR 显示 `There isn’t anything to compare` 或没有你的改动 | 检查 `base` 是 `main`，`compare` 是自己的分支，再确认最新提交已推送。 |

## 校园障碍点模拟 API

在一个终端运行 `npm run backend`。数据来自 `data/barriers.json`，仅用于演示。修改数据后重启服务，再切回首页或返回首页重新进入详情页。

在另一个终端设置 API 地址，再启动 Expo：

```powershell
$env:EXPO_PUBLIC_BARRIER_API_URL = 'http://localhost:3001'
npm run web
```

Android 模拟器使用 `http://10.0.2.2:3001`。真机使用电脑的局域网 IP 代替 `localhost`，并和电脑连接同一个网络。启动 Expo 后再修改环境变量时，需要重启 Expo。

- `GET /barriers` 返回列表。
- `GET /barriers/:id` 返回指定点位，未知 ID 返回 404。
- 未设置 API 地址时，App 使用内置示例数据。设置地址后，请求失败会显示重试入口。
