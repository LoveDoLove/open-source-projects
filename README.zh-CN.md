<div align="center">
  <img src="images/icon.png" width="88" height="88" alt="Open Source Projects 标志">
  <h1>Open Source Projects</h1>
  <p><strong>LoveDoLove 的开源项目索引：开发工具、基础设施与自动化。</strong></p>
  <p>同一份项目数据，两种访问方式：面向人的响应式网站，以及面向编码 Agent 的结构化 Markdown。</p>
  <p><a href="https://open-source-projects.lovedolove.workers.dev/"><strong>体验网站 →</strong></a> · <a href="README.md">English</a> · <a href="https://github.com/LoveDoLove/open-source-projects/issues">反馈问题</a></p>
  <p><img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white"> <img alt="JavaScript ESM" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black"> <img alt="元数据工作流" src="https://github.com/LoveDoLove/open-source-projects/actions/workflows/fetch-repo-metadata.yml/badge.svg"> <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/license-MIT-70e6cd"></a></p>
</div>

<div align="center">
  <img src="images/showcase.webp" alt="Open Source Projects catalog with search, filters and repository cards" width="1000">
  <p><sub>项目索引界面预览（快照统计会变化）。</sub></p>
</div>

## 项目定位

这是一个精选的公开开源仓库索引，而不是应用商店，也不等同于全部 GitHub 仓库。收录方向包括编码 Agent 工具、Cloudflare 工具、FreeBSD 原生构建发布流水线，以及 GitHub 自动化。

- **项目发现**：通过名称、简介、语言与主题搜索筛选，支持精选顺序、Stars、更新时间和名称排序。
- **仓库详情**：直接访问源代码和项目资源，查看语言、许可证与已保存的 GitHub 元数据。
- **响应式体验**：支持手机、桌面、深浅主题、键盘操作、空状态、错误重试及减少动态效果偏好。
- **Agent 友好**：同一目录可通过 HTTP 内容协商返回 Markdown，无需渲染浏览器页面。
- **数据可靠性**：定期同步 GitHub 数据，暂时失败时保留已验证快照，不把未知 Stars 或 Forks 错误显示成零。

网站展示的是已保存的元数据快照，不是 GitHub 实时统计。

## 网站与 Agent 接口

[打开线上网站](https://open-source-projects.lovedolove.workers.dev/)，或通过下列方式获取内容：

```bash
curl -I https://open-source-projects.lovedolove.workers.dev/
curl -H 'Accept: text/markdown' https://open-source-projects.lovedolove.workers.dev/
curl https://open-source-projects.lovedolove.workers.dev/data/projects.json
```

Worker 在 `/` 与 `/index.html` 依据 `Accept` 返回 HTML 或 Markdown。两种格式均使用 `Vary: Accept`。Markdown 中的 `x-markdown-tokens` 是按字符数计算的粗略估算，不是精确的模型 Token 计数。网站也提供 Copy Markdown 按钮。

## 架构

```mermaid
flowchart LR
    A["维护项目清单"] --> B["GitHub Actions 同步"]
    G["GitHub REST API"] --> B
    B --> C["公开 JSON 快照"]
    C --> D["浏览器 · HTML / CSS / JS"]
    C --> E["Worker · Markdown"]
    F["Cloudflare Workers + Static Assets"] --> D
    F --> E
```

网站使用原生 HTML、CSS 和 JavaScript。Cloudflare Workers 提供静态资产及 Markdown 内容协商。无需数据库、登录或运行时 SPA 框架。

## 本地开发

需要 Node.js 20+ 和 pnpm：

```bash
git clone https://github.com/LoveDoLove/open-source-projects.git
cd open-source-projects
pnpm install --frozen-lockfile
pnpm dev
```

浏览 `http://localhost:8787`，运行：

```bash
pnpm test
pnpm deploy --dry-run
```

修改 JS 或 CSS 源文件后，使用 esbuild 同步更新对应压缩文件，详见[贡献指南](docs/contributing.md)。

## 添加项目及部署

编辑 [`data/projects.json`](data/projects.json) 中 GitHub 账户的 `projects` 数组，仅添加计划公开展示的仓库。随后运行：

```bash
node scripts/fetchRepoMetadata.js
```

脚本从 GitHub 生成公开快照，不手动编辑生成文件。定时工作流使用 GitHub 自动提供的 Token；全部请求暂时失败时保留已有快照，部分失败的数据标记为缓存或未知，私有或不存在的仓库不发布。不得提交 Token。

现有 Cloudflare Git 集成部署 `main` 分支；已配置授权的本地环境也可使用 `pnpm deploy`。

## 相关文档

- [架构](docs/architecture.md)
- [部署](docs/deployment.md)
- [贡献指南](docs/contributing.md)
- [白皮书](docs/whitepaper.zh-CN.md)

欢迎提交 Issue 和 Pull Request。请勿在元数据中公开凭据、客户数据或私有仓库。

## 许可证

[MIT](LICENSE)。各被收录仓库仍遵循自己的许可证。
