# Documentation

Start with the [live catalog](https://lovedolove.qzz.io/) or the [English README](../README.md) / [简体中文版](../README.zh-CN.md).

| Guide | What it covers |
|---|---|
| [Architecture](architecture.md) | Static assets, browser controls, shared catalog model, Markdown content negotiation |
| [Metadata pipeline](metadata-pipeline.md) | Account-level public discovery, pagination, snapshot safety, failure modes |
| [Deployment](deployment.md) | Cloudflare Git integration, canonical domain, local dry-run, rollback |
| [Contributing](contributing.md) | Toolchain, source files, minification, local tests |
| [Discoverability](discovery.md) | Repository metadata and authentic Trendshift visibility |
| [Whitepaper](whitepaper.md) · [中文](whitepaper.zh-CN.md) | Design background and roadmap |

## Verify the essentials

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm run deploy --dry-run
curl -H 'Accept: text/markdown' https://lovedolove.qzz.io/
```
