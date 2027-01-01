import { normalizeCatalog, filterProjects, readCatalogFilters } from './catalog.mjs';
import { renderCardHtml, catalogStats } from './render.mjs';

const get = id => document.getElementById(id);
let projects = [];
let filters = { query: '', language: '', topic: '', type: '', sort: 'recommended' };
const PAGE_SIZE = 18;
let shown = PAGE_SIZE;
const number = new Intl.NumberFormat('en');
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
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
  else {container.innerHTML=visible.map((p,i)=>renderCardHtml(p,{hidden:i>=shown})).join('');}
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
  // Keep the same-day server-rendered links visible until the catalog is ready.
  // The embedded snapshot avoids a second network request on HTML navigations.
  const embedded=get('catalog-snapshot');
  try {
    let data;
    if(embedded){const snapshot=embedded.textContent;embedded.remove();data=JSON.parse(snapshot);}
    else {
      const response=await fetch('/data/projects.json',{cache:'no-cache'});
      if(!response.ok)throw new Error('Catalog request failed');
      data=await response.json();
    }
    if(!Array.isArray(data))throw new Error('Invalid catalog');
    projects=normalizeCatalog(data);
    const stat=catalogStats(projects);
    get('stat-projects').textContent=stat.projects;get('stat-stars').textContent=stat.stars;
    get('stat-originals').textContent=stat.originals;get('stat-forks').textContent=stat.forks;
    get('snapshot-note').textContent=stat.snapshot;
    get('metadata-warning').hidden=!stat.warning;get('metadata-warning').textContent=stat.warning;
    setupOptions('language',projects.map(p=>p.language));setupOptions('topic',projects.flatMap(p=>p.topics));
    const initial=readCatalogFilters(projects,new URLSearchParams(location.search));
    get('search').value=initial.query;
    for(const id of ['language','topic','type','sort'])get(id).value=initial[id];
    update();
  }catch{
    get('result-count').textContent='Unable to refresh projects';
    get('snapshot-note').textContent='Catalog refresh unavailable.';
    // If static HTML already contains cards, keep them available when data parsing fails.
    if(!get('projects-container').querySelector('.project-card'))
      get('projects-container').replaceChildren(state('Could not load the catalog','Your connection or the server may be temporarily unavailable.',{label:'Try again',run:initialize}));
    else {get('metadata-warning').replaceChildren(state('Could not refresh the catalog','The saved list remains available.',{label:'Try again',run:initialize}));get('metadata-warning').hidden=false;}
  }
}
get('projects-container').addEventListener('click',event=>{
  const button=event.target.closest('button[data-topic]');if(!button)return;
  get('topic').value=button.dataset.topic;update();
  get('result-count').scrollIntoView({block:'nearest'});get('topic').focus({preventScroll:true});
});
get('filters').addEventListener('submit',event=>{event.preventDefault();update();});
get('search').addEventListener('input',update);for(const id of ['language','topic','type','sort'])get(id).addEventListener('change',update);
get('clear-filters').addEventListener('click',reset);
get('show-more').addEventListener('click',()=>{const before=shown;shown+=PAGE_SIZE;draw();const firstNew=get('projects-container').children[before];if(firstNew){firstNew.querySelector('a,button')?.focus({preventScroll:true});firstNew.scrollIntoView({block:'start'});}});
function setTheme(theme){document.documentElement.dataset.theme=theme;const label=theme==='dark'?'Switch to light theme':'Switch to dark theme';get('theme').setAttribute('aria-label',label);get('theme').firstElementChild.textContent=theme==='dark'?'☀':'☾';try{localStorage.setItem('osp-theme',theme);}catch{}}
try{const saved=localStorage.getItem('osp-theme');if(saved==='light'||saved==='dark')setTheme(saved);}catch{}
get('theme').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
get('copy-markdown').addEventListener('click',async()=>{const button=get('copy-markdown'),status=get('copy-status');button.disabled=true;status.textContent='Preparing Markdown…';try{const res=await fetch('/',{headers:{Accept:'text/markdown'}});if(!res.ok||!res.headers.get('content-type')?.includes('text/markdown'))throw new Error('Markdown not available');const markdown=await res.text();if(navigator.clipboard){await navigator.clipboard.writeText(markdown);status.textContent='Markdown copied.';}else{const file=new Blob([markdown],{type:'text/markdown'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='open-source-projects.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);status.textContent='Markdown downloaded.';}}catch{status.textContent='Could not copy Markdown. Request the site with Accept: text/markdown.';}finally{button.disabled=false;}});
initialize();
