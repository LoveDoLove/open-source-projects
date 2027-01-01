import { normalizeCatalog, filterProjects } from './catalog.mjs';

const get = id => document.getElementById(id);
let projects = [];
let filters = { query: '', language: '', topic: '', type: '', sort: 'recommended' };
const PAGE_SIZE = 18;
let shown = PAGE_SIZE;
const number = new Intl.NumberFormat('en');
const dateFormatter = new Intl.DateTimeFormat('en', {year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function link(url, label, className, name) {
  const a = el('a', className, label);
  a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  if (name) a.setAttribute('aria-label', `${label}: ${name} (opens in new tab)`);
  return a;
}
function formatDate(text) {
  const time = Date.parse(text);
  return Number.isFinite(time) ? dateFormatter.format(time) : '';
}
function metric(label, value, glyph) {
  const row = el('span', 'metric');
  const icon = el('span', 'metric-icon', glyph); icon.setAttribute('aria-hidden','true'); row.append(icon, el('span','',value === null ? '—' : number.format(value)), el('span','sr-only',` ${label}`));
  if (value === null) row.title = `${label} not available`;
  else row.title = label;
  return row;
}
function renderCard(p) {
  const card = el('article','project-card');
  const top = el('div','card-top');
  const provider = el('span','provider',p.provider === 'github' ? 'GitHub' : p.provider);
  const badge = el('span','repo-glyph','⌘'); badge.setAttribute('aria-hidden','true'); top.append(badge,provider);
  if (p.archived) top.append(el('span','status-chip','Archived'));
  if (p.fork) top.append(el('span','status-chip','Fork'));
  if (p.status !== 'current') top.append(el('span','status-chip warning',p.status === 'stale' ? 'Cached' : 'Unavailable'));
  card.append(top);
  const title = el('h3','project-title');
  title.append(p.repository ? link(p.repository,p.name,'title-link') : el('span','',p.name));
  card.append(title,el('p','description',p.description || 'Repository description unavailable.'));
  if (p.topics.length) {
    const row = el('div','topics');
    function topicButton(name) { const b=el('button','topic-chip',name); b.type='button'; b.title=`Filter projects by ${name}`; b.addEventListener('click',()=>{get('topic').value=name; update(); get('result-count').scrollIntoView({block:'nearest'}); get('topic').focus({preventScroll:true});}); return b; }
    p.topics.slice(0,4).forEach(t=>row.append(topicButton(t)));
    if (p.topics.length>4) {
      const detail=el('details','more-topics'); const summary=el('summary','topic-chip',`+${p.topics.length-4}`); summary.setAttribute('aria-label',`Show ${p.topics.length-4} more topics for ${p.name}`); const rest=el('div','topic-overflow');p.topics.slice(4).forEach(t=>rest.append(topicButton(t)));detail.append(summary,rest);row.append(detail);
    }
    card.append(row);
  }
  const info=el('div','project-info');
  if (p.language) info.append(el('span','language',p.language));
  if (p.license) info.append(el('span','licence',p.license));
  if (formatDate(p.updatedAt)) info.append(el('span','updated',`Updated ${formatDate(p.updatedAt)}`));
  if (info.childNodes.length) card.append(info);
  const bottom=el('div','card-bottom');
  const counts=el('div','counts');counts.append(metric('stars',p.stars,'☆'), metric('forks',p.forks,'⑂'));bottom.append(counts);
  const actions=el('div','card-actions');
  if (p.repository) actions.append(link(p.repository,'Source ↗','button source',p.name));
  if (p.homepage) actions.append(link(p.homepage,'Website ↗','button website',p.name));
  bottom.append(actions);card.append(bottom);
  return card;
}
function state(title, description, action) {
  const panel=el('div','state');panel.append(el('h3','',title),el('p','',description));
  if (action) {const button=el('button','button secondary',action.label);button.type='button';button.addEventListener('click',action.run);panel.append(button);}
  return panel;
}
function draw() {
  const visible = filterProjects(projects,filters);
  const container = get('projects-container');container.replaceChildren();
  get('result-count').textContent = `${number.format(visible.length)} matching · ${number.format(projects.length)} total`;
  get('more-wrap').hidden = visible.length <= shown;
  get('show-more').textContent = `Show ${Math.min(PAGE_SIZE, Math.max(0, visible.length - shown))} more · ${Math.min(shown, visible.length)} of ${visible.length} shown`;
  get('clear-filters').hidden = !filters.query && !filters.language && !filters.topic && !filters.type && filters.sort==='recommended';
  if (!visible.length) container.append(state(projects.length ? 'No matching projects' : 'No projects to show', projects.length ? 'Try another search or clear your filters.' : 'The catalog has no public entries right now.', {label:projects.length?'Clear filters':'Retry',run:projects.length?reset:initialize}));
  else {const fragment=document.createDocumentFragment();visible.slice(0,shown).forEach(p=>fragment.append(renderCard(p)));container.append(fragment);}
}
function update() {
  shown = PAGE_SIZE;
  filters = {query:get('search').value,language:get('language').value,topic:get('topic').value,type:get('type').value,sort:get('sort').value};
  const params = new URLSearchParams(location.search);
  for(const [key,value] of Object.entries(filters)){const name=key==='query'?'q':key;if(!value||value==='recommended')params.delete(name);else params.set(name,value);}
  const query=params.toString();history.replaceState(null,'',location.pathname+(query?'?'+query:'')+location.hash);
  draw();
}
function reset() {get('search').value='';get('language').value='';get('topic').value='';get('type').value='';get('sort').value='recommended';update();get('search').focus();}
function setupOptions(id, values) {
  const control=get(id);while(control.options.length>1)control.remove(1);
  [...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b)).forEach(v=>{const option=el('option','',v);option.value=v;control.append(option);});
}
async function initialize() {
  get('projects-container').replaceChildren(el('div','state loading','Loading projects…'));
  get('result-count').textContent='Loading projects…';
  try {
    const response=await fetch('/data/projects.json',{cache:'no-cache'});
    if(!response.ok)throw new Error('Catalog request failed');
    const data=await response.json();
    if(!Array.isArray(data))throw new Error('Invalid catalog');
    projects=normalizeCatalog(data);
    get('stat-projects').textContent=number.format(projects.length);
    get('stat-stars').textContent=projects.some(p=>p.stars!==null)?number.format(projects.reduce((s,p)=>s+(p.stars??0),0)):'—';
    get('stat-originals').textContent=number.format(projects.filter(p=>!p.fork).length);
    get('stat-forks').textContent=number.format(projects.filter(p=>p.fork).length);
    const dated=projects.map(p=>Date.parse(p.fetchedAt)).filter(Number.isFinite);
    const last=dated.length ? formatDate(new Date(Math.max(...dated)).toISOString()) : '';
    get('snapshot-note').textContent=last?`Latest metadata snapshot · ${last}. Counts are not live.`:'Saved metadata snapshot. Counts are not live.';
    const unavailable=projects.filter(p=>p.status!=='current'||p.stars===null||p.forks===null).length;
    get('metadata-warning').hidden = !unavailable;
    get('metadata-warning').textContent = unavailable ? `${unavailable} project${unavailable===1?' has':'s have'} unavailable or cached metadata. Unknown counts are shown as —, never zero.` : '';
    setupOptions('language',projects.map(p=>p.language));setupOptions('topic',projects.flatMap(p=>p.topics));
    const params=new URLSearchParams(location.search);
    get('search').value=params.get('q')||'';
    for(const id of ['language','topic','type','sort']) {const value=params.get(id);if(value&&[...get(id).options].some(o=>o.value===value))get(id).value=value;}
    update();
  }catch{
    get('result-count').textContent='Unable to load projects';
    get('snapshot-note').textContent='Catalog unavailable.';
    get('projects-container').replaceChildren(state('Could not load the catalog','Your connection or the server may be temporarily unavailable.',{label:'Try again',run:initialize}));
  }
}
get('filters').addEventListener('submit',event=>{event.preventDefault();update();});
get('search').addEventListener('input',update);for(const id of ['language','topic','type','sort'])get(id).addEventListener('change',update);
get('clear-filters').addEventListener('click',reset);
get('show-more').addEventListener('click',()=>{const before=shown;shown+=PAGE_SIZE;draw();const firstNew=get('projects-container').children[before];if(firstNew){firstNew.querySelector('a,button')?.focus({preventScroll:true});firstNew.scrollIntoView({block:'start'});}});
function setTheme(theme){document.documentElement.dataset.theme=theme;const label=theme==='dark'?'Switch to light theme':'Switch to dark theme';get('theme').setAttribute('aria-label',label);get('theme').firstElementChild.textContent=theme==='dark'?'☀':'☾';try{localStorage.setItem('osp-theme',theme);}catch{}}
try{const saved=localStorage.getItem('osp-theme');if(saved==='light'||saved==='dark')setTheme(saved);}catch{}
get('theme').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
get('copy-markdown').addEventListener('click',async()=>{const button=get('copy-markdown'),status=get('copy-status');button.disabled=true;status.textContent='Preparing Markdown…';try{const res=await fetch('/',{headers:{Accept:'text/markdown'}});if(!res.ok||!res.headers.get('content-type')?.includes('text/markdown'))throw new Error('Markdown not available');const markdown=await res.text();if(navigator.clipboard){await navigator.clipboard.writeText(markdown);status.textContent='Markdown copied.';}else{const file=new Blob([markdown],{type:'text/markdown'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='open-source-projects.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);status.textContent='Markdown downloaded.';}}catch{status.textContent='Could not copy Markdown. Request the site with Accept: text/markdown.';}finally{button.disabled=false;}});
initialize();
