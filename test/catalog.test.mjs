import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCatalog, filterProjects, safeUrl } from '../public/catalog.mjs';
import worker, { acceptsMarkdown, renderMarkdown } from '../src/index.js';
import sync from '../scripts/fetchRepoMetadata.js';
const { syncCatalog }=sync;
const data = [{github:[{username:'demo',projects:['one','two'],metadata:[
{repo:'one',name:'One',description:'Cloud tool',html_url:'https://github.com/demo/one',stargazers_count:8,forks_count:2,topics:['edge'],language:'JavaScript'},
{repo:'two',name:'Two',description:'Python utility',html_url:'',stargazers_count:0,forks_count:0,topics:['automation'],language:'Python'}
]}]}];
test('normalization does not turn unavailable metadata into zero stats',()=>{const [a,b]=normalizeCatalog(data);assert.equal(a.stars,8);assert.equal(b.stars,null);assert.equal(b.repository,'');assert.equal(safeUrl('javascript:alert(1)'), '');});
test('search, language, topic, and sorting use real data',()=>{const p=normalizeCatalog(data);assert.deepEqual(filterProjects(p,{query:'cloud edge',language:'JavaScript',topic:'edge'}).map(x=>x.name),['One']);assert.deepEqual(filterProjects(p,{sort:'stars'}).map(x=>x.name),['One','Two']);assert.deepEqual(filterProjects(p,{query:'missing'}),[]);});
test('transient errors preserve a known snapshot and do not publish private metadata',async()=>{const r=await syncCatalog(data,data,async(_,repo)=>repo==='one'?{kind:'transient'}:{kind:'missing'});assert.equal(r.output[0].github[0].metadata[0].stargazers_count,8);assert.equal(r.output[0].github[0].metadata[0].metadata_status,'stale');assert.equal(r.output[0].github[0].metadata.length,1);});
test('all transient failures refuse to overwrite the catalog',async()=>{await assert.rejects(syncCatalog(data,data,async()=>({kind:'transient'})),/existing public snapshot was preserved/);});
test('Markdown safely represents available and unavailable metadata',()=>{const md=renderMarkdown(data);assert.match(md,/\[One\]\(https:\/\/github.com\/demo\/one\)/);assert.match(md,/Metadata unavailable/);assert.doesNotMatch(md,/Stars: 0/);});
test('content negotiation respects explicit preference and varies both responses',async()=>{assert.equal(acceptsMarkdown('text/markdown;q=0, text/html'),false);assert.equal(acceptsMarkdown('text/markdown;q=.4,text/html;q=.8'),false);assert.equal(acceptsMarkdown('text/markdown'),true);const env={ASSETS:{fetch:async input=>new URL(input.url||input).pathname==='/data/projects.json'?Response.json(data):new Response('<html></html>',{headers:{'content-type':'text/html'}})}};const base='https://example.test/';const md=await worker.fetch(new Request(base,{headers:{accept:'text/markdown'}}),env);assert.match(md.headers.get('content-type'),/text\/markdown/);assert.equal(md.headers.get('vary'),'Accept');const html=await worker.fetch(new Request(base,{headers:{accept:'text/html'}}),env);assert.equal(html.headers.get('vary'),'Accept');assert.match(html.headers.get('content-type'),/text\/html/);});
