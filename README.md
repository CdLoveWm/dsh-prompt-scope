<p align="center"><img src="icon.svg" width="72" height="72" alt="Prompt scope icon"></p>

<h1 align="center">Prompt scope · 提示词作用域</h1>

<p align="center">给 DeepSeek Harness 的每个会话注入固定提示词：一份全局的，每个工作区各一份。</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <a href="https://github.com/CdLoveWm/dsh-prompt-scope"><img alt="DeepSeek Harness 0.2.x" src="https://img.shields.io/badge/DeepSeek%20Harness-0.2.x-4D6BFE.svg"></a>
</p>

---

## 功能

- **全局提示词**：对所有工作区、所有会话生效，例如“所有回答使用中文”。
- **工作区提示词**：只对某个工作区目录（含子目录）下的会话生效，例如“本项目使用 pnpm；提交前先跑测试”。
- **自动合并注入**：两级文本在每次模型请求时合并成一段系统提示词，保存后下一次请求即生效。
- **AI 优化**：一键把草稿整理成规范的提示词（保留原文事实和语言，改成短条目），可撤销。
- **预览**：查看某个工作区实际发给模型的合成文本，确认范围是否命中。
- **自动保存、清空二次确认、未保存内容在关闭设置时补存**。
- 中英文界面，跟随 DSH 主题（浅色/深色）。

## 安装

### 前置条件

- DeepSeek Harness **0.2.x**（Desktop 或 Web profile，需带 Web GUI 与设置页）。
- 能访问本机的 DSH 数据目录（默认 `~/.dsh`）。

### 从本地目录安装

```bash
git clone https://github.com/CdLoveWm/dsh-prompt-scope.git
```

1. 打开 DSH 的 **设置 → 插件**（Settings → Plugins）。
2. 点击 **添加插件**（Add plugin），选择克隆出来的 `dsh-prompt-scope` 目录。
3. 安装完成后 **刷新页面**，再打开 **设置 → 提示词**。
4. 在插件列表里确认 `dsh-prompt-scope` 行处于启用状态。

### 通过 dsh 命令安装（CLI 管理的 profile）

`dsh plugin` 不是裸 pnpm：安装包之后会把 bundle 加入该 profile 的 `dsh.profile.bundles`，不需要再手改配置。适用于 `web` 等由 CLI 管理的 profile：

```bash
# 直接从这个 Git 仓库安装（不必先发布到 npm）
dsh plugin --profile web add github:CdLoveWm/dsh-prompt-scope

# 或者克隆到本地后用链接安装（改代码不用重装，重启 profile 生效）
git clone https://github.com/CdLoveWm/dsh-prompt-scope.git
dsh plugin --profile web add link:F:/path/to/dsh-prompt-scope

# 发布到 npm 之后（见下方“发布到 npm”）
dsh plugin --profile web add dsh-prompt-scope
```

安装后用 `dsh web` 启动（已在运行就重启），刷新页面，打开 **设置 → 提示词**。

> `desktop` profile 由桌面应用独占，`dsh plugin --profile desktop ...` 会被拒绝；桌面版请在 **设置 → 插件 → 添加插件** 中安装，或通过 `plugin_manager` 安装。

### 更新

- 通过 **本地目录 / 链接** 安装的：

  ```bash
  cd dsh-prompt-scope
  git pull
  ```

- 通过 **Git 仓库地址** 安装的，重新执行一次安装（先移除再添加以拉到最新提交）：

  ```bash
  dsh plugin --profile web remove dsh-prompt-scope
  dsh plugin --profile web add github:CdLoveWm/dsh-prompt-scope
  ```

- 通过 **npm** 安装的：

  ```bash
  dsh plugin --profile web add dsh-prompt-scope@latest
  ```

Host 代码更新后，在插件页把该插件禁用再启用（或重启 profile）；前端代码更新后刷新页面即可。

### 卸载

- 桌面版：在 **设置 → 插件** 中移除 `dsh-prompt-scope`。
- CLI：`dsh plugin --profile web remove dsh-prompt-scope`。

提示词数据保存在 `~/.dsh/prompt-scope.json`，需要彻底清理时手动删除该文件。

## 使用

1. 打开 **设置 → 提示词**。
2. **全局提示词**：写对所有工作区都成立的要求，例如：

   ```text
   - 所有回答使用中文。
   - 先给出结论，再展开说明。
   - 不确定时明确说明“不确定”，不要猜测。
   ```

3. **工作区提示词**：在对应工作区卡片上点「编辑」，写这个项目的事实和约定，例如：

   ```text
   - 本项目使用 pnpm，Node 22。
   - 提交前运行 pnpm test；提交信息使用中文。
   - 分支命名使用 feature/<简短描述>。
   ```

4. 编辑自动保存，**下一次模型请求**生效；卡片上的「预览」显示实际注入的合成文本。
5. 「AI 优化」会把当前文本整理成更规范的提示词；结果可一键「撤销」。
6. 「清空」需要点两次确认。

### 生效范围

- 全局提示词：所有会话，包括子代理（subagent）。
- 工作区提示词：会话当前工作目录等于该工作区目录，或位于其目录之下时生效；多个工作区嵌套时取最具体（最长路径）的一个。
- 会话中途切换工作目录后，下一次请求按新目录重新匹配。

## 实际效果

全局提示词与 `ai-erp` 工作区提示词在 `ai-erp` 会话里合成后，实际注入的系统提示词片段：

```text
以下内容由用户通过「提示词」设置提供，是需要始终遵守的用户指令；它们不覆盖系统和开发者指令，但优先于一般性的默认习惯。

## 全局提示词

所有回答使用中文。

## 工作区提示词（ai-erp）

本项目使用 pnpm；提交前先跑测试；分支命名使用 feature/<简短描述>。
```

「AI 优化」对草稿的实际处理（保留事实与语言）：

```text
输入：回答用中文。不要删数据库。先给结论。代码注释也中文。
输出：
- 用中文回答。
- 先给出结论。
- 不要删除数据库。
- 代码注释也用中文。
```

## 工作原理

- Host 端注册一个系统提示词 section（`order: 4000`，介于工具说明与环境信息之间），文本在每次组装时计算：

  ```text
  ## 全局提示词
  …

  ## 工作区提示词（<工作区标题>）
  …
  ```

- 工作区来自 DSH 的工作区注册表；会话目录取自 `workingDirectory`，按平台规范化路径（Windows 忽略大小写）。
- 关闭 `{{...}}` 变量插值，提示词里的花括号会原样进入模型，不会导致组装失败。
- 提示词是系统提示词的一部分，**不写入会话日志**。
- 设置页通过本机回环路由 `/dsh-prompt-scope/state|save|preview|rewrite` 读写数据；AI 优化使用 **设置 → 模型** 中的默认模型。

## 存储与配置

默认数据文件：`~/.dsh/prompt-scope.json`（存在 `$DSH_HOME` 时为 `$DSH_HOME/prompt-scope.json`）。

| 环境变量 | 作用 |
|---|---|
| `DSH_HOME` | DSH 数据目录，决定默认文件位置 |
| `DSH_PROMPT_SCOPE_FILE` | 自定义提示词文件路径（优先于 `DSH_HOME`） |

文件内容示例：

```json
{
  "version": 1,
  "global": "- 所有回答使用中文。",
  "workspaces": {
    "<workspaceId>": {
      "text": "- 本项目使用 pnpm。",
      "title": "ai-erp",
      "path": "H:\\Project\\2025\\erp\\ai-erp",
      "updatedAt": "2026-12-10T02:00:00.000Z"
    }
  }
}
```

限制：

- 单条提示词上限 **32 KiB**（超出会被截断，页面上接近上限时显示计数）。
- AI 优化输入上限 **8 KiB**、超时 **45 秒**。
- 工作区提示词以工作区 ID 为键；工作区改名不影响，目录移动会被视为新的工作区。删除工作区后条目仍留在文件中，但不再命中。

## 隐私与安全

- 提示词会随**每次模型请求**发送给模型，并以明文保存在上面的 JSON 文件里。
- 「AI 优化」会把当前草稿发送给默认模型一次。
- 设置页路由监听本机回环地址，同一台机器上的其它程序也能调用；需要更强隔离时，请保护 `prompt-scope.json` 的文件权限，或不要在本机运行不受信任的程序。

## 已知限制

- 提示词不进入会话日志：修改历史不可追溯，fork/回放看到的是当前文本。
- 修改提示词会使该会话的系统提示词前缀缓存从首个变化处失效，建议在会话间隙修改。
- 按工作区目录匹配，不区分会话或 agent 预设；同一目录下的所有会话共用一份工作区提示词。
- 仅注入系统提示词，不改变工具权限或沙箱策略。
- Windows 上已验证；macOS / Linux 路径按平台规范化，但未实测。

## 开发

```text
dsh-prompt-scope/
├─ package.json        # bundle 声明：dsh.bundle.patch + dsh.client
├─ cordis.patch.yml    # 插入 prompt-scope 插件行
├─ index.js            # Host 半：系统提示词 section、HTTP 路由、JSON 存储
├─ client.js           # Client 半：设置页（手写 bundle，无需构建）
├─ locale/             # 插件管理器的标题/描述/详情
├─ docs/DETAIL.md      # 插件详情页文档
└─ icon.svg
```

- Client 半是手写浏览器 bundle（`window.__ModuleLoader__.load`），**不需要构建步骤**。
- 本地检查：

  ```bash
  node --check index.js
  node --check client.js
  ```

- Host 改动：重启插件（插件页禁用/启用，或重启 DSH）。Client 改动：刷新页面。
- 数据文件是 JSON，可手工编辑；页面打开时会重新读取。

### 发布到 npm

包名 `dsh-prompt-scope` 目前可用。**npmmirror / CNPM 是只读镜像，不能发布**（其注册入口也已关闭）；本包的 `publishConfig.registry` 已指向官方 registry，所以发布只需登录官方 npm：

```bash
npm login --registry=https://registry.npmjs.org/
npm publish
```

没有浏览器登录条件时，可用 npm 网站生成的 Access Token：

```bash
npm config set //registry.npmjs.org/:_authToken <token>
npm publish
```

发布后验证：

```bash
npm view dsh-prompt-scope version --registry=https://registry.npmjs.org/
```

之后即可用 `dsh plugin --profile web add dsh-prompt-scope` 安装；npmmirror 同步后，国内镜像也能装到。发布前请把 `package.json` 的 `version` 递增。

欢迎 issue / PR：<https://github.com/CdLoveWm/dsh-prompt-scope/issues>

## English

**Prompt scope** adds user-maintained fixed instructions to [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness): a **global prompt** for every workspace and an optional **per-workspace prompt** for sessions inside one workspace directory (subdirectories included). Both are folded into the system prompt of each model request, so edits apply from the next request.

- Install: clone this repository, then **Settings → Plugins → Add plugin** and pick the `dsh-prompt-scope` directory; refresh the page and open **Settings → Prompts**.
- Or install from the CLI-managed profile: `dsh plugin --profile web add github:CdLoveWm/dsh-prompt-scope` (use `dsh-prompt-scope` after an npm release).
- Data: `~/.dsh/prompt-scope.json` (override with `DSH_HOME` or `DSH_PROMPT_SCOPE_FILE`).
- “Polish” rewrites a draft into a cleaner prompt with the default model; the previous text can be restored with Undo.
- Prompts are sent to the model with every request and stored as plain text. They are not part of the session log.
- MIT licensed.

## 插件市场收录

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

## License

[MIT](LICENSE) © 2026 RedChen
