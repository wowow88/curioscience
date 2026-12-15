import fs from 'node:fs/promises';
import {collectResearch,JOURNALS} from './research-sources.mjs';
const finalPath=process.env.FINAL_JSON||'workspace/astro/public/articles.json';
const jsPath=process.env.JS_JSON||'workspace/astro/public/articles_js.json';
const dryRun=process.argv.includes('--dry-run')||process.argv.includes('--verify');
const historical=JSON.parse(await fs.readFile(finalPath,'utf8'));
const current=JSON.parse(await fs.readFile(jsPath,'utf8'));
if(!Array.isArray(historical)||!historical.length||!Array.isArray(current)) throw new Error('Catálogos de entrada no válidos');
const report=await collectResearch({historical,current});
for(const check of report.checks) console.log(JSON.stringify(check));
console.log(JSON.stringify({sources:JOURNALS.length,successful:report.checks.filter(x=>x.status==='ok').length,newArticles:report.added.length,dryRun,limited:report.limited,range:report.range}));
if(process.argv.includes('--verify')&&(report.checks.some(x=>x.status!=='ok')||!report.checks.some(x=>x.received>0))) throw new Error('No se pudieron comprobar todas las fuentes nuevas con Crossref');
if(!dryRun&&report.added.length){
 const tmp=jsPath+'.research.tmp';
 await fs.writeFile(tmp,JSON.stringify([...current,...report.added],null,2));
 await fs.rename(tmp,jsPath);
}
