import { normalizeCatalog, filterProjects, readCatalogFilters } from '../public/catalog.mjs';
import { escapeHtml as e, renderCardHtml, catalogStats, formatCount } from '../public/render.mjs';

const site = 'https://lovedolove.qzz.io/';
const name = 'LoveDoLove Open Source Projects';
const description = "Explore LoveDoLove's automatically updated public GitHub repositories: developer tools, Cloudflare utilities, AI coding-agent tooling and automation.";
const jsonForScript = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const section = (html,key,body) => html.replace(new RegExp(`<!-- catalog:${key} -->[\\s\\S]*?<!-- /catalog:${key} -->`),()=>body);
const marker = (html,key,body) => html.replace(`<!-- catalog:${key} -->`,()=>body);
export function isFiltered(url) {
  return ['q','type','language','topic','sort'].some(key=>Boolean(url.searchParams.get(key)));
}
export function renderCatalogPage(template, data, url) {
  if(!Array.isArray(data))throw new Error('Invalid catalog snapshot');
  const projects=normalizeCatalog(data);
  const visible=filterProjects(projects,readCatalogFilters(projects,url.searchParams));
  const stats=catalogStats(projects);
  let html=template;
  for(const key of ['projects','stars','originals','forks','snapshot'])html=section(html,key,e(stats[key]));
  html=section(html,'results',e(`${formatCount(visible.length)} matching · ${formatCount(projects.length)} total`));
  html=section(html,'warning',`<div id="metadata-warning" class="notice"${stats.warning ? '' : ' hidden'}>${e(stats.warning)}</div>`);
  const cards=visible.length ? visible.map(p=>renderCardHtml(p,{interactive:false})).join('') : `<div class="state"><h3>${projects.length?'No matching projects':'No projects to show'}</h3><p>${projects.length?'Try another search or clear your filters.':'The catalog has no public entries right now.'}</p><a class="button secondary" href="/">Browse all projects</a></div>`;
  html=section(html,'cards',cards);
  html=marker(html,'snapshot-json',`<script id="catalog-snapshot" type="application/json">${jsonForScript(data)}</script>`);
  if(!isFiltered(url)){
    const items=visible.filter(p=>p.repository).map((p,i)=>({'@type':'ListItem',position:i+1,name:p.name,url:p.repository}));
    const structured={'@context':'https://schema.org','@graph':[
      {'@type':'WebSite','@id':site+'#website',url:site,name,alternateName:'Open Source Projects',description,inLanguage:'en'},
      {'@type':'CollectionPage','@id':site+'#catalog',url:site,name,description,isPartOf:{'@id':site+'#website'},inLanguage:'en',mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items}}
    ]};
    html=marker(html,'structured-data',`<script type="application/ld+json">${jsonForScript(structured)}</script>`);
  }else html=marker(html,'structured-data','');
  return html;
}
export function renderCatalogError(template) {
  let html=section(template,'results','Catalog temporarily unavailable');
  html=section(html,'snapshot','Catalog temporarily unavailable.');
  html=section(html,'cards','<div class="state"><h3>Catalog temporarily unavailable</h3><p>Try reloading or <a href="https://github.com/LoveDoLove?tab=repositories">browse the repositories directly</a>.</p></div>');
  return html;
}
