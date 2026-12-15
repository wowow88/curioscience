import test from 'node:test';
import assert from 'node:assert/strict';
import {JOURNALS,dateFromParts,dateRange,journalUrl,mapWork,selectNew,collectResearch,PER_JOURNAL} from '../scripts/research-sources.mjs';
const source=JOURNALS[0], now=new Date('2026-12-15T00:00:00Z'), range=dateRange(now);
const work=(id='01',title='An analysis of marine ecology',overrides={})=>({type:'journal-article',ISSN:[source.issn],DOI:'10.1371/journal.pbio.00000'+id,title:[title],published:{'date-parts':[[2026,12,12]]},resource:{primary:{URL:'https://journals.plos.org/plosbiology/article?id=10.1371%2Fjournal.pbio.00000'+id}},...overrides});
test('18 ISSN distintos, límite por fuente y URL oficial',()=>{
 assert.equal(JOURNALS.length,18);
 assert.equal(new Set(JOURNALS.map(x=>x.issn)).size,JOURNALS.length);
 assert.equal(new Set(JOURNALS.map(x=>x.name)).size,JOURNALS.length);
 const url=new URL(journalUrl(source,range));assert.equal(url.hostname,'api.crossref.org');assert.equal(url.pathname,'/journals/1545-7885/works');assert.match(url.searchParams.get('filter'),/type:journal-article/);assert.equal(PER_JOURNAL,2);
});
test('DOI, ISSN y fecha exactos; nunca se inventa una fecha',()=>{
 assert.equal(dateFromParts([2026,2,30]),'');
 assert.equal(dateFromParts([2026,12]),'');
 const a=mapWork(source,work('01','<i>An analysis</i> &amp; ecology'),range);
 assert.equal(a.title,'An analysis & ecology');assert.equal(a.url,'https://doi.org/10.1371/journal.pbio.0000001');assert.equal(a.date,'2026-12-12');assert.ok(a.source_urls[0].includes('journal.pbio'));
 assert.equal(mapWork(source,work('01','Study',{ISSN:['0000-0000']}),range),null);
 assert.equal(mapWork(source,work('01','Study',{type:'posted-content'}),range),null);
 assert.equal(mapWork(source,work('01','Front cover'),range),null);
 assert.equal(mapWork(source,work('01','Study',{published:{'date-parts':[[2026,12]]}}),range),null);
 assert.equal(mapWork(source,work('01','Study',{'published-online':{'date-parts':[[2026,10,1]]}}),range),null);
 assert.equal(mapWork(source,work('01','Retraction: A study'),range).publication_type,'retraction');
});
test('deduplicación por DOI y alias, dos nuevas por revista, sin fusionar títulos iguales',()=>{
 const old=mapWork(source,work('01'),range); const known=[{title:old.title,title_es:'Traducción válida',url:old.source_urls[0]}];
 const before=JSON.stringify(known);
 const selected=selectNew(source,[work('01'),work('02'),work('03'),work('04'),work('02')],known,range);
 assert.equal(selected.length,2);assert.equal(new Set(selected.map(a=>a.doi)).size,2);assert.ok(selected.every(a=>a.doi!==old.doi));assert.equal(JSON.stringify(known),before);
});
test('un fallo parcial no elimina datos, 429 detiene el resto',async()=>{
 const j=JOURNALS.slice(0,4);let count=0;
 const r=await collectResearch({journals:j,now,pause:async()=>{},fetchImpl:async()=>{count++;if(count===1)return {ok:true,status:200,json:async()=>({status:'ok',message:{items:[work()]}})};if(count===2)return {ok:false,status:503};return {ok:false,status:429};}});
 assert.equal(r.added.length,1);assert.equal(r.checks[1].status,'http-503');assert.equal(r.checks[2].status,'rate-limited');assert.equal(r.checks[3].status,'skipped-rate-limit');assert.equal(count,3);
});

test('Current Biology usa ISSN-L en Crossref y acepta ambas ediciones verificadas',()=>{
 const journal=JOURNALS.find(x=>x.name==='Current Biology');
 assert.equal(new URL(journalUrl(journal,range)).pathname,'/journals/0960-9822/works');
 for (const ISSN of [['0960-9822'],['1879-0445']]) assert.ok(mapWork(journal,work('01','Study',{ISSN}),range));
 assert.equal(mapWork(journal,work('01','Study',{ISSN:['1545-7885']}),range),null);
});
