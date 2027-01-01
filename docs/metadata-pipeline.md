# Automatic metadata discovery

The source of truth is `data/projects.json`. Configure a GitHub account once with `discover: "public"`; set `includeForks: false` for original repositories only. The default deployment includes original public repositories owned by LoveDoLove, including archived originals; forked repositories are excluded.

## Data flow

1. Scheduled or manually dispatched [GitHub Actions](../.github/workflows/fetch-repo-metadata.yml) runs `node scripts/fetchRepoMetadata.js`. GitHub supplies the workflow token; no PAT is required.
2. The script calls the [GitHub public-repository listing endpoint](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) with `type=owner`, `sort=full_name`, and 100 items per page, following pagination through all pages. It checks that the repository is public and its owner matches the configured account.
3. The generated snapshot contains only display fields (name, description, regular public URLs, stars/forks, language, license, topics, archived/fork flags and timestamps). No secrets, source code or private repository information is published.
4. The generated `public/data/projects.json` changes only after a complete discovery. Actions retains its lease-safe metadata-only commit workflow. Cloudflare Git integration publishes the updated snapshot on main.
5. The browser and Markdown interface consume the same generated snapshot. The default sort puts active originals first, then stars, recent updates, and a stable name tie-break. Users can search and select repository type, language, topic or another sort.

## Safety and failure handling

- When a page fails, the whole discovery fails before writing an incomplete snapshot.
- Successfully scanning an account removes repositories that are no longer public, removed or not owned by that account.
- The optional explicit-project mode in the script retains known cached metadata during transient per-repository failures and shows unknown statistics as null, rather than fabricated zeroes. A total transient failure never replaces the previous snapshot.
- Never put PATs, tokens or private project names in the source configuration. The discovery endpoint returns public data; publication still checks visibility and ownership defensively.
- Metadata is a saved snapshot, not continuous uptime or real-time GitHub data. The website shows its latest snapshot date.

## Refresh and diagnose

```bash
pnpm test
node scripts/fetchRepoMetadata.js
```

For an authenticated local refresh, supply an existing permitted `GITHUB_TOKEN` through the environment without writing it into source. An anonymous refresh may hit a shared IP limit. On failure, check the workflow's job logs for the exact HTTP status. Do not clear the generated JSON or commit a fake empty dataset to recover.
