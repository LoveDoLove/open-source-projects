# AGENTS.md — Open Source Projects

AI coding agent instructions and project guidelines for `open-source-projects`.

This repository is an edge-native, dual-mode showcase for open source repositories by LoveDoLove. It serves an accessible vanilla HTML/CSS/JS frontend to web browsers, and structured Markdown to AI coding agents requesting `Accept: text/markdown`.

Repo language: English. Package manager: pnpm. Deployment platform: Cloudflare Workers with Static Assets.

## Quick reference

- **Dev server:** `pnpm dev` (wraps `wrangler dev` on `http://localhost:8787`).
- **Production deploy:** `pnpm run deploy` (runs `wrangler deploy`). Routine deploys are automatic via Cloudflare Workers Git integration on push to `main`.
- **Metadata sync:** `node scripts/fetchRepoMetadata.js` (fetches repository statistics from GitHub REST API).
- **Data flow:** `data/projects.json` (source of truth) -> `scripts/fetchRepoMetadata.js` -> `public/data/projects.json` -> rendered by the HTML/Markdown Worker from the same deployed snapshot; browser hydrates interactive cards.
- **Live URL:** https://lovedolove.qzz.io
- **Agent Markdown test:** `curl -H "Accept: text/markdown" https://lovedolove.qzz.io`

## Documentation index

Detailed technical specifications live in the `docs/` directory. Consult them for deep dives:

- [System architecture](docs/architecture.md): Cloudflare Workers runtime, Static Assets binding (`env.ASSETS`), `run_worker_first` routing, content negotiation, server-rendered cards, and client hydration.
- [Metadata pipeline and automation](docs/metadata-pipeline.md): Source schema, GitHub API rate limits, error fallbacks, and the atomic commit-folding CI workflow in `.github/workflows/fetch-repo-metadata.yml`.
- [Deployment and observability](docs/deployment.md): Cloudflare Workers Git integration, Wrangler configuration, and observability metrics.
- [Contributing guide](docs/contributing.md): Adding repositories, local development setup, code formatting, and pull request workflow.
- [Whitepaper (English)](docs/whitepaper.md) / [白皮书 (简体中文)](docs/whitepaper.zh-CN.md): System vision, design philosophy, edge architecture, token economics, and technical roadmap.

## Key invariants and rules

1. **Source of truth:** Configure account-level public discovery in `data/projects.json`. Do not maintain an individual list when discovery is enabled. Never hand-edit `public/data/projects.json`; CI regenerates it after a successful complete scan.
2. **Edge content negotiation:** The configuration `run_worker_first: ["/", "/index.html"]` in `wrangler.jsonc` is load-bearing. Without it, Cloudflare edge serves the unrendered shell directly and `src/index.js` never executes for root requests. Do not remove or change it without testing `Accept: text/markdown`.
3. **Dual frontend files:** The repository maintains unminified source files (`public/index.js`, `public/style.css`) and minified files (`public/index.min.js`, `public/style.min.css`). Bundle the browser JS with `public/catalog.mjs` when generating the minified JS. After editing JavaScript or CSS, run `pnpm build:assets` and `pnpm test`.
4. **Pnpm workspace configuration:** `pnpm-workspace.yaml` specifies `packages: ['.']`. Cloudflare Workers CI runs pnpm 10.11.1, which fails without this file.
5. **Ignored build dependencies:** `package.json` and `pnpm-workspace.yaml` define `ignoredBuiltDependencies: [esbuild, sharp, workerd]` to keep pnpm builds deterministic across versions.

## Gotchas and lessons

- **PowerShell line encoding:** In PowerShell, `git show REF:file > out` encodes files as UTF-16 LE with a byte-order mark (BOM). Wrangler rejects files with UTF-16 LE BOM. Use `[IO.File]::WriteAllText` or native tools for byte-safe file writes.
- **Wrangler entry point errors:** If Cloudflare CI reports `Missing entry-point`, the Git integration root directory in the Cloudflare dashboard is incorrect. The root must be `/`.
- **Silent metadata fetch fallbacks:** When `scripts/fetchRepoMetadata.js` encounters GitHub API rate limits or network issues, it retains a previously verified snapshot or marks missing metadata unavailable and never fabricates zero statistics. Total transient failure stops the refresh without changing the public snapshot; check workflow logs.
- **Git history rewrites:** Commit history is periodically squashed and force-pushed. Do not rely on persistent commit SHAs across long intervals.
