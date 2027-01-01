import { normalizeCatalog, filterProjects } from '../public/catalog.mjs';
import { isFiltered, renderCatalogPage, renderCatalogError } from './seo.mjs';

export function acceptsMarkdown(accept = '') {
  let markdown = -1, html = -1;
  for (const range of accept.split(',')) {
    const [type, ...params] = range.trim().toLowerCase().split(';');
    const qParam = params.find(p => p.trim().startsWith('q='));
    const q = qParam ? Number(qParam.trim().slice(2)) : 1;
    if (!Number.isFinite(q) || q <= 0 || q > 1) continue;
    if (type.trim() === 'text/markdown') markdown = Math.max(markdown, q);
    if (type.trim() === 'text/html' || type.trim() === 'application/xhtml+xml') html = Math.max(html, q);
  }
  return markdown > 0 && markdown >= html;
}
const mdText = value => String(value || '').replace(/[\\`*_{}\[\]<>#|]/g, '\\$&').replace(/\r?\n/g, ' ');
const mdLink = url => url.replace(/[()<>]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export function renderMarkdown(accounts) {
  const projects = filterProjects(normalizeCatalog(accounts));
  const lines = ['# Open Source Projects', '', 'An automatically discovered catalog of public repositories owned by LoveDoLove. Repository provenance and archived status are identified.', ''];
  for (const p of projects) {
    lines.push(p.repository ? `## [${mdText(p.name)}](${mdLink(p.repository)})` : `## ${mdText(p.name)}`, '');
    if (p.description) lines.push(mdText(p.description), '');
    if (p.status !== 'current') lines.push(p.status === 'stale' ? 'Metadata: last known snapshot.' : 'Metadata unavailable; statistics are unknown.', '');
    const fields = [p.fork ? 'Fork' : 'Original', p.archived && 'Archived', p.language && `Language: ${mdText(p.language)}`, p.license && `License: ${mdText(p.license)}`,
      p.stars !== null && `Stars: ${p.stars}`, p.forks !== null && `Forks: ${p.forks}`,
      p.updatedAt && `Updated: ${mdText(p.updatedAt.slice(0, 10))}`].filter(Boolean);
    if (fields.length) lines.push(fields.join(' · '), '');
    if (p.topics.length) lines.push('Topics: ' + p.topics.map(mdText).join(', '), '');
    if (p.homepage) lines.push(`Project resource: <${mdLink(p.homepage)}>`, '');
  }
  return lines.join('\n');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const root = url.pathname === '/' || url.pathname === '/index.html';
    if (!root) return env.ASSETS.fetch(request);
    const readMethod = ['GET', 'HEAD'].includes(request.method);
    if (!readMethod) return env.ASSETS.fetch(request);
    if (url.pathname === '/index.html') {
      const canonical = new URL('/', url);
      canonical.search = url.search;
      return Response.redirect(canonical, 308);
    }
    if (acceptsMarkdown(request.headers.get('accept') || '')) {
      try {
        const res = await env.ASSETS.fetch(new URL('/data/projects.json', url));
        if (!res.ok) throw Error('Catalog unavailable');
        const md = renderMarkdown(await res.json());
        return new Response(request.method === 'HEAD' ? null : md, {headers: {
          'content-type':'text/markdown; charset=utf-8', 'vary':'Accept',
          'cache-control':'public, max-age=3600', 'x-markdown-tokens':String(Math.ceil(md.length / 4)),
        }});
      } catch {
        return new Response(request.method === 'HEAD' ? null : 'The repository catalog is temporarily unavailable.\n', {status:503,headers:{'content-type':'text/markdown; charset=utf-8','vary':'Accept','cache-control':'no-store'}});
      }
    }
    // Both humans and crawlers receive the same complete, rendered catalog.
    // Pull the immutable deployed snapshot and shell from the local asset binding.
    const response = await env.ASSETS.fetch(new URL('/', url));
    const headers = new Headers(response.headers);
    const vary = headers.get('vary') || '';
    if (!vary.split(',').some(v => ['accept','*'].includes(v.trim().toLowerCase()))) headers.append('vary', 'Accept');
    if (!response.ok) return new Response(request.method === 'HEAD' ? null : response.body,{status:response.status,headers});
    const template = await response.text();
    // Asset shell validators/content length do not describe the rendered HTML.
    for (const key of ['etag','last-modified','content-length','content-encoding']) headers.delete(key);
    headers.set('content-type','text/html; charset=utf-8');
    headers.set('cache-control','public, max-age=0, must-revalidate');
    if (isFiltered(url)) headers.set('x-robots-tag','noindex, follow');
    try {
      const snapshot = await env.ASSETS.fetch(new URL('/data/projects.json', url));
      if (!snapshot.ok) throw Error('Catalog unavailable');
      const html = renderCatalogPage(template,await snapshot.json(),url);
      return new Response(request.method === 'HEAD' ? null : html,{headers});
    } catch {
      headers.set('cache-control','no-store');
      headers.set('retry-after','60');
      return new Response(request.method === 'HEAD' ? null : renderCatalogError(template),{status:503,headers});
    }
  }
};
