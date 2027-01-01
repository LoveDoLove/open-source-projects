// Shared HTML rendering, used by both the Worker and the browser.
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e = escapeHtml;
const number = new Intl.NumberFormat('en');
const dates = new Intl.DateTimeFormat('en', {year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
export function formatDate(value) {
  const time = Date.parse(value);
  return Number.isFinite(time) ? dates.format(time) : '';
}
export const formatCount = value => value === null ? '—' : number.format(value);
export function catalogStats(projects) {
  const dated = projects.map(p => Date.parse(p.fetchedAt)).filter(Number.isFinite);
  const last = dated.length ? formatDate(new Date(Math.max(...dated)).toISOString()) : '';
  const unavailable = projects.filter(p => p.status !== 'current' || p.stars === null || p.forks === null).length;
  return {
    projects: formatCount(projects.length),
    originals: formatCount(projects.filter(p => !p.fork).length),
    forks: formatCount(projects.filter(p => p.fork).length),
    stars: formatCount(projects.some(p => p.stars !== null) ? projects.reduce((s,p) => s + (p.stars ?? 0),0) : null),
    snapshot: last ? `Latest metadata snapshot · ${last}. Counts are not live.` : 'Saved metadata snapshot. Counts are not live.',
    warning: unavailable ? `${unavailable} project${unavailable === 1 ? ' has' : 's have'} unavailable or cached metadata. Unknown counts are shown as —, never zero.` : ''
  };
}
function link(url, label, className, name) {
  return `<a href="${e(url)}" class="${className}" target="_blank" rel="noopener noreferrer"${name ? ` aria-label="${e(label + ': ' + name + ' (opens in new tab)')}"` : ''}>${e(label)}</a>`;
}
function metric(label, value, glyph) {
  return `<span class="metric" title="${e(value === null ? label + ' not available' : label)}"><span class="metric-icon" aria-hidden="true">${glyph}</span><span>${e(formatCount(value))}</span><span class="sr-only"> ${label}</span></span>`;
}
function topicChip(name, interactive) {
  return interactive
    ? `<button type="button" data-topic="${e(name)}" class="topic-chip" title="${e('Filter projects by ' + name)}">${e(name)}</button>`
    : `<span class="topic-chip">${e(name)}</span>`;
}
export function renderCardHtml(p, {interactive = true, hidden = false} = {}) {
  const chips = p.topics.slice(0,4).map(t => topicChip(t,interactive)).join('');
  const overflow = p.topics.length > 4 ? `<details class="more-topics"><summary class="topic-chip" aria-label="${e('Show ' + (p.topics.length-4) + ' more topics for ' + p.name)}">+${p.topics.length-4}</summary><div class="topic-overflow">${p.topics.slice(4).map(t => topicChip(t,interactive)).join('')}</div></details>` : '';
  const info = [p.language && `<span class="language">${e(p.language)}</span>`, p.license && `<span class="licence">${e(p.license)}</span>`, formatDate(p.updatedAt) && `<span class="updated">Updated ${e(formatDate(p.updatedAt))}</span>`].filter(Boolean).join('');
  return `<article class="project-card"${hidden ? ' hidden' : ''}>
<div class="card-top"><span class="repo-glyph" aria-hidden="true">⌘</span><span class="provider">${e(p.provider === 'github' ? 'GitHub' : p.provider)}</span>${p.archived ? '<span class="status-chip">Archived</span>' : ''}${p.fork ? '<span class="status-chip">Fork</span>' : ''}${p.status !== 'current' ? `<span class="status-chip warning">${p.status === 'stale' ? 'Cached' : 'Unavailable'}</span>` : ''}</div>
<h3 class="project-title">${p.repository ? link(p.repository,p.name,'title-link') : `<span>${e(p.name)}</span>`}</h3>
<p class="description">${e(p.description || 'Repository description unavailable.')}</p>
${p.topics.length ? `<div class="topics">${chips}${overflow}</div>` : ''}
${info ? `<div class="project-info">${info}</div>` : ''}
<div class="card-bottom"><div class="counts">${metric('stars',p.stars,'☆')}${metric('forks',p.forks,'⑂')}</div><div class="card-actions">${p.repository ? link(p.repository,'Source ↗','button source',p.name) : ''}${p.homepage ? link(p.homepage,'Website ↗','button website',p.name) : ''}</div></div>
</article>`;
}
