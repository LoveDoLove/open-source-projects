# Contributing

Contributions to the catalog's implementation and documentation are welcome. This deployment discovers LoveDoLove's public repositories automatically; it is not an open submission marketplace. To host a catalog of your own, fork this repository and configure your own public GitHub account in `data/projects.json`.

## Development

Use Node.js 22+ and pnpm with the existing lockfile.

```bash
git clone https://github.com/LoveDoLove/open-source-projects.git
cd open-source-projects
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:8787`. For browser changes, regenerate assets before committing:

```bash
pnpm build:assets
pnpm test
pnpm run deploy --dry-run
```

Inspect the desktop and narrow/mobile layouts, keyboard controls, filters, sorting, paging, theme persistence and failure states. The browser entry imports `public/catalog.mjs`, also used by the Worker. Both minified assets are checked in so deployments need no frontend build step.

## Configuration and data

Configure account-level discovery with `discover: "public"`. `includeForks` controls whether forks are included. New public repositories are picked up by the next refresh; do not hand-edit generated metadata or add repository names individually.

```bash
node scripts/fetchRepoMetadata.js
```

See [metadata pipeline](metadata-pipeline.md) for API authentication, privacy and failure handling. Never write tokens or private repository information into source.

## Changes and documentation

- Use a focused branch or pull request and clear commit messages.
- Keep English and simplified Chinese READMEs and the actual live site consistent.
- Prefer links to focused guides in [docs](README.md).
- Do not claim unmeasured performance or unverified rankings.
- Report defects with a minimal reproduction through the [issue templates](https://github.com/LoveDoLove/open-source-projects/issues/new/choose).
