<div align="center">
  <img src="images/icon.png" width="88" height="88" alt="Open Source Projects logo">
  <h1>Open Source Projects</h1>
  <p><strong>An automatic GitHub repository showcase for developers, portfolios, and coding agents.</strong></p>
  <p>Automatically discover public repositories under a GitHub account, then browse a responsive project catalog or consume structured Markdown.</p>
  <p>
    <a href="https://lovedolove.qzz.io/"><strong>Explore the live showcase →</strong></a>
    · <a href="README.zh-CN.md">简体中文</a>
    · <a href="https://github.com/LoveDoLove/open-source-projects/issues">Report an issue</a>
  </p>
  <p>
    <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white">
    <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black">
    <a href="https://github.com/LoveDoLove/open-source-projects/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/LoveDoLove/open-source-projects?style=flat"></a>
    <a href="https://github.com/LoveDoLove/open-source-projects/forks"><img alt="GitHub forks" src="https://img.shields.io/github/forks/LoveDoLove/open-source-projects?style=flat"></a>
    <img alt="Metadata workflow" src="https://github.com/LoveDoLove/open-source-projects/actions/workflows/fetch-repo-metadata.yml/badge.svg">
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-70e6cd"></a>
  </p>
</div>

<div align="center">
  <img src="images/showcase.webp" alt="Open Source Projects catalog with search, filters and repository cards" width="1000">
  <p><sub>Preview of the project catalog (saved snapshot; counts may change).</sub></p>
</div>

## What this project does

Open Source Projects automatically discovers public repositories owned by a configured GitHub account, with optional fork inclusion and archived-project labels. It helps developers publish a living portfolio without maintaining individual repository names. This deployment showcases LoveDoLove’s original public projects only; forks and private repositories are excluded.

- **Discover:** search names, descriptions, topics, and languages; filter by repository type, language, or topic; sort automatically with active originals first, or choose stars, update date, or name.
- **Explore:** open the source repository or the project resource, see repository languages, licenses, and saved GitHub metadata.
- **Accessible and responsive:** semantic controls, keyboard focus, empty and error states, light/dark themes, and reduced-motion support.
- **Agent-friendly:** the same catalog is available as plain Markdown using HTTP content negotiation. No browser rendering is required.
- **Resilient data:** scheduled account discovery paginates GitHub’s public repository API. A failed or incomplete scan preserves the previously verified snapshot instead of dropping repositories or fabricating zero stars.

The catalog intentionally displays saved metadata. Counts are not live GitHub metrics, and unavailable values remain unknown.

## Human and agent interfaces

Browse [the live website](https://lovedolove.qzz.io/) or fetch Markdown directly:

```bash
# Normal browser HTML
curl -I https://lovedolove.qzz.io/

# Structured Markdown (also available from Copy Markdown on the website)
curl -H 'Accept: text/markdown' https://lovedolove.qzz.io/

# Underlying generated catalog
curl https://lovedolove.qzz.io/data/projects.json
```

The Worker negotiates HTML or Markdown at `/` and `/index.html`. Both representations vary by `Accept`. Markdown responses include `x-markdown-tokens`, a rough character-based estimate, **not an exact model-token count**. This project does not claim a measured latency or token-saving percentage.

## Architecture

```mermaid
flowchart LR
    A["GitHub account config"] --> B["GitHub Actions · paginated discovery"]
    G["GitHub REST API"] --> B
    B --> C["public/data/projects.json"]
    C --> D["Browser · HTML / CSS / JS"]
    C --> E["Worker · Markdown"]
    F["Cloudflare Workers + Static Assets"] --> D
    F --> E
```

The frontend uses semantic HTML, CSS, and vanilla JavaScript. Cloudflare Workers serves static assets and generates Markdown from the same public data. There is no database, login, or runtime SPA framework.

## Local development

Requirements: Node.js 22+ and pnpm.

```bash
git clone https://github.com/LoveDoLove/open-source-projects.git
cd open-source-projects
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:8787`. For local checks:

```bash
pnpm test
pnpm run deploy --dry-run
```

The website serves checked-in minified assets. After editing JS or CSS, run `pnpm build:assets` to regenerate them (see [contributing](docs/contributing.md)).

## Configure automatic discovery

Set the account in [`data/projects.json`](data/projects.json). No individual repository names are needed.

```json
[
  {
    "github": [
      { "username": "LoveDoLove", "discover": "public", "includeForks": false }
    ]
  }
]
```

The default `includeForks: false` shows originals only. Set it to `true` if you want to include public forks. New public repositories appear on the next scheduled or manually dispatched metadata refresh; removed and private repositories are omitted after a successful full scan.

```bash
node scripts/fetchRepoMetadata.js
```

The daily GitHub Actions refresh uses its built-in token. The script requests all result pages and writes a generated public snapshot only after discovery succeeds. No API key is needed by the browser or Worker. See [metadata pipeline](docs/metadata-pipeline.md) for failure and privacy handling.

## Deployment and docs

The existing Cloudflare Git integration deploys the `main` branch. The canonical site is [lovedolove.qzz.io](https://lovedolove.qzz.io/); the workers.dev and version-preview URLs are disabled by configuration. For an explicitly configured local Cloudflare account, `pnpm run deploy` is also available.

- [Documentation index](docs/README.md)
- [Architecture](docs/architecture.md)
- [Metadata pipeline](docs/metadata-pipeline.md)
- [Discovery and repository visibility](docs/discovery.md)
- [Deployment](docs/deployment.md)
- [Contributing](docs/contributing.md)
- [Whitepaper](docs/whitepaper.md) · [中文白皮书](docs/whitepaper.zh-CN.md)

For GitHub and [Trendshift](https://trendshift.io/) discovery, the repository uses a concise search-friendly description, actual features and source evidence. See the [discoverability checklist](docs/discovery.md). A Trendshift listing or ranking is not claimed unless verified.

Issues and pull requests are welcome. Please avoid exposing private repositories, credentials, or customer data in project metadata.

## License

[MIT](LICENSE). Individual listed repositories retain their own licenses.
