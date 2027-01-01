// Refresh public repository metadata without replacing known data with fake zeroes.
const fs = require('node:fs');
const path = require('node:path');
const SOURCE = path.join(__dirname, '../data/projects.json');
const OUTPUT = path.join(__dirname, '../public/data/projects.json');

function publishedFields(repo, meta, timestamp) {
  return {
    repo, name: meta.name || repo, description: meta.description || '',
    html_url: meta.html_url || '', homepage: meta.homepage || '',
    stargazers_count: Number.isInteger(meta.stargazers_count) ? meta.stargazers_count : null,
    forks_count: Number.isInteger(meta.forks_count) ? meta.forks_count : null,
    topics: Array.isArray(meta.topics) ? meta.topics : [],
    updated_at: meta.updated_at || '', language: meta.language || null,
    license: typeof meta.license === 'string' ? meta.license : meta.license?.spdx_id || null,
    archived: Boolean(meta.archived), fork: Boolean(meta.fork),
    metadata_status: 'current', fetched_at: timestamp,
  };
}

async function fetchGitHubRepo(username, repo, fetcher = global.fetch, token = process.env.GITHUB_TOKEN) {
  const url = `https://api.github.com/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`;
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'open-source-projects' };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetcher(url, { headers, signal: AbortSignal.timeout(15000) });
    if (res.status === 404 || res.status === 410) return { kind: 'missing' };
    if (!res.ok) {
      console.warn(`Metadata unavailable for ${username}/${repo}: HTTP ${res.status}`);
      return { kind: 'transient' };
    }
    const meta = await res.json();
    if (meta.private === true || (meta.visibility && meta.visibility !== 'public')) return { kind: 'missing' };
    if (!meta.name || !meta.html_url) return { kind: 'transient' };
    return { kind: 'public', meta };
  } catch (err) {
    console.warn(`Metadata unavailable for ${username}/${repo}: ${err.message}`);
    return { kind: 'transient' };
  }
}


function isOwnedPublic(meta, username) {
  return meta && meta.private === false && (!meta.visibility || meta.visibility === 'public')
    && typeof meta.owner?.login === 'string' && meta.owner.login.toLowerCase() === username.toLowerCase()
    && typeof meta.name === 'string' && typeof meta.html_url === 'string';
}

async function fetchPublicOwnerRepositories(username, fetcher = global.fetch, token = process.env.GITHUB_TOKEN) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'open-source-projects' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const repos = new Map();
  for (let page = 1; page <= 100; page++) {
    const url = new URL(`https://api.github.com/users/${encodeURIComponent(username)}/repos`);
    url.search = new URLSearchParams({ type: 'owner', sort: 'full_name', direction: 'asc', per_page: '100', page: String(page) });
    const res = await fetcher(url, { headers, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Public discovery failed for ${username} page ${page}: HTTP ${res.status}. Existing snapshot preserved.`);
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error('Invalid GitHub public repository list; existing snapshot preserved.');
    for (const meta of rows) if (isOwnedPublic(meta, username)) repos.set(meta.name.toLowerCase(), meta);
    const next = /rel="next"/i.test(res.headers.get('link') || '');
    if (!next && rows.length < 100) return [...repos.values()];
  }
  throw new Error('Public discovery pagination limit reached; existing snapshot preserved instead of publishing an incomplete list.');
}

async function syncCatalog(source, previous, fetchRepo = fetchGitHubRepo, timestamp = new Date().toISOString(), discover = fetchPublicOwnerRepositories) {
  const accounts = new Map();
  for (const group of previous) for (const acc of group.github || []) {
    for (const repo of acc.metadata || []) accounts.set(`${acc.username}/${repo.repo}`.toLowerCase(), repo);
  }
  const output = structuredClone(source);
  let successes = 0, transient = 0, missing = 0;
  for (const group of output) for (const account of group.github || []) {
    if (!account.username) continue;
    if (account.discover === 'public') {
      const repos = (await discover(account.username))
        .filter(meta => isOwnedPublic(meta, account.username) && (account.includeForks !== false || !meta.fork))
        .sort((a, b) => a.name.localeCompare(b.name));
      account.projects = repos.map(meta => meta.name);
      account.metadata = repos.map(meta => publishedFields(meta.name, meta, timestamp));
      successes += repos.length;
      continue;
    }
    if (!Array.isArray(account.projects)) continue;
    account.metadata = [];
    for (const repo of account.projects) {
      const result = await fetchRepo(account.username, repo);
      if (result.kind === 'public') {
        account.metadata.push(publishedFields(repo, result.meta, timestamp));
        successes++;
      } else if (result.kind === 'missing') {
        // A private, deleted, or inaccessible repository must not have cached data republished.
        missing++;
      } else {
        transient++;
        const cached = accounts.get(`${account.username}/${repo}`.toLowerCase());
        if (cached?.html_url) {
          account.metadata.push({ ...cached, metadata_status: 'stale' });
        } else {
          account.metadata.push({ repo, name: repo, description: '', html_url: '', homepage: '',
            stargazers_count: null, forks_count: null, topics: [], metadata_status: 'unavailable', fetched_at: null });
        }
      }
    }
  }
  if (transient && !successes && !missing) throw new Error('All repository metadata requests failed; the existing public snapshot was preserved.');
  return { output, successes, transient, missing };
}

async function main() {
  const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  const previous = fs.existsSync(OUTPUT) ? JSON.parse(fs.readFileSync(OUTPUT, 'utf8')) : [];
  const result = await syncCatalog(source, previous);
  fs.writeFileSync(OUTPUT + '.tmp', JSON.stringify(result.output, null, 2) + '\n');
  fs.renameSync(OUTPUT + '.tmp', OUTPUT);
  console.log(`Metadata saved: ${result.successes} refreshed, ${result.transient} unavailable/stale, ${result.missing} omitted.`);
}
if (require.main === module) main().catch(err => { console.error(err.message); process.exitCode = 1; });
module.exports = { fetchGitHubRepo, fetchPublicOwnerRepositories, isOwnedPublic, syncCatalog };
