<div align="center">
  <img src="images/icon.png" width="88" height="88" alt="Open Source Projects 标志">
  <h1>Open Source Projects</h1>
  <p><strong>自动发现 GitHub 公开仓库的项目展示站，适用于开发者、个人作品集及编码 Agent。</strong></p>
  <p>同一份项目数据，两种访问方式：面向人的响应式网站，以及面向编码 Agent 的结构化 Markdown。</p>
  <p><a href="https://lovedolove.qzz.io/"><strong>体验网站 →</strong></a> · <a href="README.md">English</a> · <a href="https://github.com/LoveDoLove/open-source-projects/issues">反馈问题</a></p>
  <p><img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white"> <img alt="JavaScript ESM" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black"> <img alt="元数据工作流" src="https://github.com/LoveDoLove/open-source-projects/actions/workflows/fetch-repo-metadata.yml/badge.svg"> <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/license-MIT-70e6cd"></a></p>
</div>

<div align="center">
  <img src="images/showcase.webp" alt="Open Source Projects catalog with search, filters and repository cards" width="1000">
  <p><sub>项目索引界面预览（快照统计会变化）。</sub></p>
</div>

## 项目定位

网站自动发现指定 GitHub 账号拥有的公开仓库，支持选择是否包含 Fork 并标注归档项目，无需逐个维护仓库名。当前仅展示 LoveDoLove 的原创公开仓库，不发布 Fork 或私有仓库。

- **项目发现**：通过名称、简介、语言与主题搜索筛选，支持仓库类型筛选；默认活跃原创优先，亦可按 Stars、更新时间和名称排序。
- **仓库详情**：直接访问源代码和项目资源，查看语言、许可证与已保存的 GitHub 元数据。
- **响应式体验**：支持手机、桌面、深浅主题、键盘操作、空状态、错误重试及减少动态效果偏好。
- **Agent 友好**：同一目录可通过 HTTP 内容协商返回 Markdown，无需渲染浏览器页面。
- **数据可靠性**：定时分页扫描 GitHub 全部公开仓库，扫描失败或不完整时保留已验证快照，不把未知 Stars 或 Forks 错误显示成零。

网站展示的是已保存的元数据快照，不是 GitHub 实时统计。

## 网站与 Agent 接口

[打开线上网站](https://lovedolove.qzz.io/)，或通过下列方式获取内容：

```bash
curl -I https://lovedolove.qzz.io/
curl -H 'Accept: text/markdown' https://lovedolove.qzz.io/
curl https://lovedolove.qzz.io/data/projects.json
```

Worker 在 `/` 与 `/index.html` 依据 `Accept` 返回 HTML 或 Markdown。两种格式均使用 `Vary: Accept`。Markdown 中的 `x-markdown-tokens` 是按字符数计算的粗略估算，不是精确的模型 Token 计数。网站也提供 Copy Markdown 按钮。

## 架构

```mermaid
flowchart LR
    A["配置 GitHub 账号"] --> B["GitHub Actions 同步"]
    G["GitHub REST API"] --> B
    B --> C["公开 JSON 快照"]
    C --> D["浏览器 · HTML / CSS / JS"]
    C --> E["Worker · Markdown"]
    F["Cloudflare Workers + Static Assets"] --> D
    F --> E
```

网站使用原生 HTML、CSS 和 JavaScript。Cloudflare Workers 提供静态资产及 Markdown 内容协商。无需数据库、登录或运行时 SPA 框架。

## 本地开发

需要 Node.js 22+ 和 pnpm：

```bash
git clone https://github.com/LoveDoLove/open-source-projects.git
cd open-source-projects
pnpm install --frozen-lockfile
pnpm dev
```

浏览 `http://localhost:8787`，运行：

```bash
pnpm test
pnpm run deploy --dry-run
```

修改 JS 或 CSS 源文件后，运行 `pnpm build:assets` 同步更新对应压缩文件，详见[贡献指南](docs/contributing.md)。

## 自动发现与部署

在 [`data/projects.json`](data/projects.json) 配置 GitHub 账号：

```json
[
  {
    "github": [
      { "username": "LoveDoLove", "discover": "public", "includeForks": false }
    ]
  }
]
```

无需逐个添加仓库名。默认 `includeForks: false` 仅展示原创仓库；如需包含公开 Fork，可设为 `true`。新公开仓库会在下一次定时或手动同步后出现；已删除或转为私有的仓库在成功扫描后移除。

```bash
node scripts/fetchRepoMetadata.js
```

每天的 GitHub Actions 使用内置 Token 完成分页，全部发现成功后才更新快照。不在浏览器或 Worker 中放置 API Token。详见[元数据流水线](docs/metadata-pipeline.md)。

现有 Cloudflare Git 集成自动部署 `main` 分支。正式网站为 [lovedolove.qzz.io](https://lovedolove.qzz.io/)，Workers.dev 与版本预览地址由配置关闭；授权本地环境也可使用 `pnpm run deploy`。

## 相关文档

- [文档索引](docs/README.md)
- [架构](docs/architecture.md)
- [元数据流水线](docs/metadata-pipeline.md)
- [GitHub 与 Trendshift 可发现性](docs/discovery.md)
- [部署](docs/deployment.md)
- [贡献指南](docs/contributing.md)
- [白皮书](docs/whitepaper.zh-CN.md)

README、项目描述和主题使用准确的关键词，便于 GitHub 与 [Trendshift](https://trendshift.io/) 用户发现；不会声称未验证的排名或热度。

欢迎提交 Issue 和 Pull Request。请勿在元数据中公开凭据、客户数据或私有仓库。

## 许可证

[MIT](LICENSE)。各被收录仓库仍遵循自己的许可证。
