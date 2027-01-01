<div align="center">
  <img src="images/icon.png" width="88" height="88" alt="Open Source Projects logo">
  <h1>Open Source Projects</h1>
  <p><strong>A discoverable catalog of developer tools, infrastructure projects, and automation by LoveDoLove.</strong></p>
  <p>One source of truth, two representations: a responsive web catalog for people and structured Markdown for coding agents.</p>
  <p>
    <a href="https://open-source-projects.lovedolove.workers.dev/"><strong>Explore the live showcase →</strong></a>
    · <a href="README.zh-CN.md">简体中文</a>
    · <a href="https://github.com/LoveDoLove/open-source-projects/issues">Report an issue</a>
  </p>
  <p>
    <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white">
    <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black">
    <img alt="Metadata workflow" src="https://github.com/LoveDoLove/open-source-projects/actions/workflows/fetch-repo-metadata.yml/badge.svg">
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-70e6cd"></a>
  </p>
</div>

<div align="center">
  <img src="images/showcase.webp" alt="Open Source Projects catalog with search, filters and repository cards" width="1000">
  <p><sub>Preview of the project catalog (saved snapshot; counts may change).</sub></p>
</div>

## What this project does

Open Source Projects is a curated catalog, not a marketplace or an exhaustive list of GitHub repositories. It helps visitors discover the owner's public projects across coding-agent tooling, Cloudflare utilities, native FreeBSD release pipelines, and GitHub automation.

- **Discover:** search names, descriptions, topics, and languages; filter by language or topic; sort by curated order, stars, update date, or name.
- **Explore:** open the source repository or the project resource, see repository languages, licenses, and saved GitHub metadata.
- **Accessible and responsive:** semantic controls, keyboard focus, empty and error states, light/dark themes, and reduced-motion support.
- **Agent-friendly:** the same catalog is available as plain Markdown using HTTP content negotiation. No browser rendering is required.
- **Resilient data:** scheduled GitHub metadata refreshes retain a previously verified snapshot on transient failures instead of falsely replacing stars/forks with zero.

The catalog intentionally displays saved metadata. Counts are not live GitHub metrics, and unavailable values remain unknown.

## Human and agent interfaces

Browse [the live website](https://open-source-projects.lovedolove.workers.dev/) or fetch Markdown directly:

```bash
# Normal browser HTML
curl -I https://open-source-projects.lovedolove.workers.dev/

# Structured Markdown (also available from Copy Markdown on the website)
curl -H 'Accept: text/markdown' https://open-source-projects.lovedolove.workers.dev/

# Underlying generated catalog
curl https://open-source-projects.lovedolove.workers.dev/data/projects.json
```

The Worker negotiates HTML or Markdown at `/` and `/index.html`. Both representations vary by `Accept`. Markdown responses include `x-markdown-tokens`, a rough character-based estimate, **not an exact model-token count**. This project does not claim a measured latency or token-saving percentage.

## Architecture

```mermaid
flowchart LR
    A["data/projects.json"] --> B["GitHub Actions metadata refresh"]
    G["GitHub REST API"] --> B
    B --> C["public/data/projects.json"]
    C --> D["Browser · HTML / CSS / JS"]
    C --> E["Worker · Markdown"]
    F["Cloudflare Workers + Static Assets"] --> D
    F --> E
```

The frontend uses semantic HTML, CSS, and vanilla JavaScript. Cloudflare Workers serves static assets and generates Markdown from the same public data. There is no database, login, or runtime SPA framework.

## Local development

Requirements: Node.js 20+ and pnpm.

```bash
git clone https://github.com/LoveDoLove/open-source-projects.git
cd open-source-projects
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:8787`. For local checks:

```bash
pnpm test
pnpm deploy --dry-run
```

The website serves checked-in minified assets. When editing `public/index.js` or `public/style.css`, rebuild the matching minified output with esbuild (see [contributing](docs/contributing.md)).

## Add a repository

Edit [`data/projects.json`](data/projects.json), the source of truth. Add the repository name to its GitHub account's `projects` array. Only add projects intended for public discovery.

```bash
# Optional: authenticate using an existing environment token; never commit a token.
node scripts/fetchRepoMetadata.js
```

This refreshes `public/data/projects.json` from GitHub. The public snapshot is generated, not hand-maintained. The scheduled workflow uses GitHub's provided token to reduce anonymous rate-limit failures; if every request fails transiently, it stops and leaves the existing snapshot untouched. Known cached metadata is marked stale after partial failures. Missing or private repositories are omitted.

## Deployment and docs

The existing Cloudflare Git integration deploys the `main` branch. For an explicitly configured local Cloudflare account, `pnpm deploy` is also available.

- [Architecture](docs/architecture.md)
- [Deployment](docs/deployment.md)
- [Contributing](docs/contributing.md)
- [Whitepaper](docs/whitepaper.md) · [中文白皮书](docs/whitepaper.zh-CN.md)

Issues and pull requests are welcome. Please avoid exposing private repositories, credentials, or customer data in project metadata.

## License

[MIT](LICENSE). Individual listed repositories retain their own licenses.
