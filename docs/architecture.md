# System architecture

This document explains the runtime architecture and edge content delivery model of Open Source Projects.

## Overview

The application runs on Cloudflare Workers using the Static Assets feature. It serves two distinct client types from a single edge endpoint:

1. Web browsers and crawlers receive a complete, accessible HTML catalog rendered from the deployed metadata snapshot; JavaScript adds filtering, sorting and pagination.
2. AI agents and HTTP clients requesting Markdown receive structured, token-efficient Markdown without HTML boilerplate.

```
GET / or HEAD / -> Cloudflare Worker
  ├─ Accept: text/markdown -> ASSETS /data/projects.json -> Markdown
  └─ HTML -> ASSETS /index.html + /data/projects.json
            -> rendered cards, metadata and embedded snapshot
            -> browser hydrates filters and Show more
GET /index.html -> permanent redirect to /
Other paths -> Cloudflare Static Assets
```

## Edge runtime and routing

Cloudflare Workers routes traffic using the configuration in `wrangler.jsonc`.

### Asset binding and worker execution

The worker configuration specifies:

```jsonc
{
  "name": "open-source-projects",
  "main": "src/index.js",
  "compatibility_date": "2025-08-28",
  "assets": {
    "directory": "./public",
    "binding": "ASSETS",
    "run_worker_first": ["/", "/index.html"]
  }
}
```

The `run_worker_first` array is essential. By default, Cloudflare Workers serves matching files from the static asset directory before executing worker code. Specifying `["/", "/index.html"]` forces Cloudflare to run `src/index.js` first when a client requests the root path. Without this rule, the static asset layer serves `public/index.html` directly, and content negotiation never executes.

### Content negotiation for AI agents

AI coding assistants and LLM crawlers frequently consume web pages to gather context. Scraping raw HTML consumes thousands of tokens on navigation, scripts, and markup wrappers.

When a client sends an HTTP request with `Accept: text/markdown` to `/`, `src/index.js` intercepts the request. The legacy `/index.html` URL redirects to `/` with query parameters preserved:

1. It reads `/data/projects.json` directly from the internal `env.ASSETS` binding.
2. It parses the JSON payload containing repository metadata.
3. It converts the project records into clean Markdown. Each entry includes project name, repository link, description, star count, fork count, update date, topics, and homepage.
4. It computes an estimated token count as `ceil(markdown.length / 4)`.
5. It returns the response with dedicated metadata headers:
   - `content-type: text/markdown; charset=utf-8`
   - `vary: Accept` (ensures edge caches do not serve Markdown to browsers or HTML to agents)
   - `cache-control: public, max-age=3600`
   - `x-markdown-tokens: <token_count>`

### Static asset pass-through

For assets outside the root routes, including images, scripts, styles and JSON, the worker calls:

```javascript
return env.ASSETS.fetch(request);
```

Root HTML is rendered via `src/seo.mjs` from the template and snapshot in the local asset binding. It adds `Vary: Accept` to keep negotiated representations distinct, returns a temporary 503 when the snapshot is unavailable, and marks filter-specific URLs noindex. No live external API call is made during a visit.

## Client-side architecture

The browser experience uses plain web standards without a frontend framework. The checked-in bundled/minified assets are regenerated from their source files when edited.

### Entry points

- `public/index.html`: semantic HTML shell with an accessible project-list container and render markers.
- `public/style.css` and `public/style.min.css`: modern card layout with CSS grid, custom properties, and responsive breakpoints.
- `public/index.js` and `public/index.min.js`: client script that hydrates the embedded snapshot.
- `public/render.mjs`: shared safe card markup and statistics rendering for both HTML and JavaScript.

### Hydration sequence

1. The Worker renders every matching repository card using the same normalized, sorted metadata that powers Markdown and safe public links. The initial HTML includes name, description and crawlable repository links without JavaScript.
2. The browser parses the embedded JSON snapshot, avoiding a duplicate initial asset fetch, and enables all filters.
3. The browser renders the same shared card markup and keeps pagination-hidden cards in the DOM; Show more reveals additional cards. Without JavaScript, all matching repository links remain accessible.
4. A failed later refresh preserves already-rendered cards and links where possible; the raw JSON endpoint remains an explicit retry fallback.

## Catalog reliability and interaction

The browser and Worker share `public/catalog.mjs` for normalization, safe HTTP(S) links and unknown statistics. The browser supports query, language, topic, sort, theme and responsive cards. The metadata refresh uses the GitHub-provided token in CI, preserves prior verified metadata on transient failures, omits inaccessible repositories and aborts on total transient failure. No provider statistics are fetched during a visitor request.

Account discovery now lists all public repositories owned by a configured GitHub account via paginated API requests, not a manually curated list. The frontend supports repository-type filtering and progressively displays the catalog in 18-card groups.
