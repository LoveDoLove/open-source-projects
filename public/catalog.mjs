const PROVIDERS = ['github', 'gitlab', 'gitee', 'bitbucket'];
const string = value => typeof value === 'string' ? value.trim() : '';
export function safeUrl(value) {
  try {
    const url = new URL(string(value));
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
const count = value => Number.isInteger(value) && value >= 0 ? value : null;
export function normalizeCatalog(groups = []) {
  const projects = [], seen = new Set();
  for (const group of Array.isArray(groups) ? groups : []) for (const provider of PROVIDERS) {
    for (const account of Array.isArray(group?.[provider]) ? group[provider] : []) {
      for (const entry of Array.isArray(account?.metadata) ? account.metadata : []) {
        const name = string(entry.name) || string(entry.repo);
        if (!name) continue;
        const repository = safeUrl(entry.html_url);
        const homepage = safeUrl(entry.homepage);
        const id = [provider, string(account.username), string(entry.repo) || name].join('/').toLowerCase();
        if (seen.has(id)) continue;
        seen.add(id);
        const status = entry.metadata_status === 'stale' ? 'stale' : entry.metadata_status === 'unavailable' || !repository ? 'unavailable' : 'current';
        projects.push({ id, provider, owner: string(account.username), name, description: string(entry.description),
          repository, homepage: homepage === repository ? '' : homepage,
          stars: status === 'unavailable' ? null : count(entry.stargazers_count),
          forks: status === 'unavailable' ? null : count(entry.forks_count),
          topics: [...new Set((Array.isArray(entry.topics) ? entry.topics : []).map(string).filter(Boolean))],
          language: string(entry.language), license: string(entry.license) === 'NOASSERTION' ? '' : string(entry.license),
          archived: entry.archived === true, fork: entry.fork === true,
          updatedAt: string(entry.updated_at), fetchedAt: string(entry.fetched_at), status });
      }
    }
  }
  return projects;
}

export function filterProjects(projects, { query = '', language = '', topic = '', sort = 'recommended', type = '' } = {}) {
  const needle = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const result = projects.filter(p => {
    const haystack = [p.name, p.description, p.owner, p.language, p.license, p.provider, ...p.topics].join(' ').toLowerCase();
    return needle.every(w => haystack.includes(w)) && (!language || p.language === language)
      && (!topic || p.topics.includes(topic))
      && (type === 'original' ? !p.fork : type === 'fork' ? p.fork : type === 'archived' ? p.archived : true);
  });
  if (sort === 'recommended' || sort === 'curated') result.sort((a,b) => Number(a.archived) - Number(b.archived) || Number(a.fork) - Number(b.fork) || (b.stars ?? -1) - (a.stars ?? -1) || (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) || a.name.localeCompare(b.name));
  if (sort === 'stars') result.sort((a,b) => (b.stars ?? -1) - (a.stars ?? -1) || a.name.localeCompare(b.name));
  if (sort === 'updated') result.sort((a,b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) || a.name.localeCompare(b.name));
  if (sort === 'name') result.sort((a,b) => a.name.localeCompare(b.name));
  return result;
}

// Interpret shared filter URLs consistently before and after hydration.
export function readCatalogFilters(projects, params) {
  const allowed = {
    type: new Set(['original','fork','archived']),
    language: new Set(projects.map(p => p.language).filter(Boolean)),
    topic: new Set(projects.flatMap(p => p.topics)),
    sort: new Set(['recommended','stars','updated','name'])
  };
  const value = key => allowed[key].has(params.get(key)) ? params.get(key) : '';
  return { query: params.get('q') || '', type:value('type'), language:value('language'), topic:value('topic'), sort:value('sort') || 'recommended' };
}
