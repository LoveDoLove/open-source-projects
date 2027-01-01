import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { renderCatalogPage } from '../src/seo.mjs';
import { normalizeCatalog } from '../public/catalog.mjs';

const template=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const liveSnapshot=JSON.parse(readFileSync(new URL('../public/data/projects.json',import.meta.url),'utf8'));
const base='https://lovedolove.qzz.io/';
const testData=[{github:[{username:'demo',metadata:[
  {repo:'first',name:'First',description:'Normal project',language:'JavaScript',html_url:'https://github.com/demo/first',topics:['edge']},
  {repo:'second',name:'<script>alert(1)</script>',description:'</script><img src=x onerror=alert(1)>',language:'Python',html_url:'https://github.com/demo/second',homepage:'javascript:alert(1)'}
]}]}];
function env(data=testData,broken=false) {
  return {ASSETS:{fetch:async request=>{
    const path=new URL(request.url||request).pathname;
    return path==='/data/projects.json'
      ? broken ? new Response('',{status:503}) : Response.json(data)
      : new Response(template,{headers:{'content-type':'text/html',etag:'"shell"','content-length':String(template.length)}});
  }}};
}
const countCards=html=>(html.match(/<article class="project-card"/g)||[]).length;
test('unfiltered HTML contains the full current catalog before JavaScript',()=>{
  const html=renderCatalogPage(template,liveSnapshot,new URL(base));
  const projects=normalizeCatalog(liveSnapshot);
  assert.ok(projects.length>0);
  assert.equal(countCards(html),projects.length);
  for(const p of projects.filter(p=>p.repository))assert.ok(html.includes('href="'+p.repository.replace(/&/g,'&amp;')+'"'));
  assert.doesNotMatch(html,/Loading projects…/);
  const structured=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(structured['@graph'][1].mainEntity.numberOfItems,projects.filter(p=>p.repository).length);
});
test('catalog markup and embedded JSON cannot execute repository metadata',()=>{
  const html=renderCatalogPage(template,testData,new URL(base));
  assert.equal(countCards(html),2);
  assert.doesNotMatch(html,/<img src=x onerror=/);
  assert.doesNotMatch(html,/href="javascript:/);
  const embedded=JSON.parse(html.match(/<script id="catalog-snapshot" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(embedded,testData);
  assert.ok(html.includes('&lt;script&gt;'));
});
test('root response SSR, query variants noindex, and alias redirect',async()=>{
  const root=await worker.fetch(new Request(base),env());
  assert.equal(root.status,200);assert.equal(root.headers.get('vary'),'Accept');assert.equal(root.headers.get('x-robots-tag'),null);
  assert.equal(root.headers.get('etag'),null);assert.equal(root.headers.get('content-length'),null);
  assert.equal(countCards(await root.text()),2);
  const filter=await worker.fetch(new Request(base+'?language=Python'),env());
  assert.equal(filter.headers.get('x-robots-tag'),'noindex, follow');
  const filtered=await filter.text();assert.equal(countCards(filtered),1);assert.match(filtered,/canonical" href="https:\/\/lovedolove.qzz.io\/"/);
  const alias=await worker.fetch(new Request(base+'index.html?language=Python'),env());
  assert.equal(alias.status,308);assert.equal(alias.headers.get('location'),base+'?language=Python');
  const head=await worker.fetch(new Request(base,{method:'HEAD'}),env());
  assert.equal(head.status,200);assert.equal(await head.text(),'');
});
test('snapshot fetch failure returns temporary 503 rather than indexable loading state',async()=>{
  const failed=await worker.fetch(new Request(base),env(testData,true));
  assert.equal(failed.status,503);assert.equal(failed.headers.get('cache-control'),'no-store');assert.equal(failed.headers.get('retry-after'),'60');
  assert.match(await failed.text(),/Catalog temporarily unavailable/);
});
