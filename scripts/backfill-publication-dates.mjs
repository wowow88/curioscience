import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const norm = s => String(s || '').replace(/<[^>]*>/g,'').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
export function validDate(d, today = new Date().toISOString().slice(0,10)) {
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d && d <= today;
}
export function sciPostDoi(a) {
  try {
    const u = new URL(a.url);
    const m = u.pathname.match(/^\/(scipost[a-z]+\.\d+\.\d+\.\d+)\/?$/i);
    return u.hostname==='scipost.org' && m ? '10.21468/'+m[1] : '';
  } catch { return ''; }
}
export function crossrefDate(a, item) {
  if (!item || String(item.DOI||'').toLowerCase() !== sciPostDoi(a).toLowerCase()) return '';
  const publisherTitle=norm(item.title?.[0]);
  const original=norm(a.title);
  if (!publisherTitle || !(original===publisherTitle || original.startsWith(publisherTitle+', by '))) return '';
  const parts=(item['published-online']||item.published||item['published-print'])?.['date-parts']?.[0];
  if (!Array.isArray(parts)||parts.length!==3) return '';
  const date=parts.map((n,i)=>String(n).padStart(i===0?4:2,'0')).join('-');
  return validDate(date)?date:'';
}
export function apodCandidates(title, archive) {
  const keys=new Set();
  for(const m of archive.matchAll(/<a\b[^>]*href\s*=\s*["']?(ap\d{6}\.html)["']?[^>]*>([\s\S]*?)<\/a>/gi)) {
    if(norm(m[2])!==norm(title)) continue;
    const key=m[1].slice(2,8), yr=Number(key.slice(0,2));
    const date=(yr>=95?'19':'20')+key.slice(0,2)+'-'+key.slice(2,4)+'-'+key.slice(4,6);
    if(validDate(date)) keys.add(date);
  }
  return [...keys];
}
export function pageMatchesImage(a, page, url) {
  let original;
  try { original=new URL(a.url).href; } catch {return false;}
  for(const m of page.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    try { if(new URL(m[1].replace(/&amp;/g,'&'),url).href===original) return true; } catch {}
  }
  return false;
}
export function selectPending(data, limit, today) {
  const arr=data.filter(a=>!a.date&&!a.published&&((a.source==='SciPost Publications'&&sciPostDoi(a))||a.source==='NASA APOD'));
  // Rotate daily, so unavailable/ambiguous records do not block later records.
  if (!arr.length) return [];
  const offset=(Math.floor(Date.parse(today)/86400000)*limit)%arr.length;
  return [...arr.slice(offset),...arr.slice(0,offset)].slice(0,limit);
}
async function main() {
  const path=process.env.FINAL_JSON||'workspace/astro/public/articles.json';
  const limit=Math.max(0,Math.min(50,Number(process.env.DATE_BACKFILL_LIMIT)||25));
  const arr=JSON.parse(await fs.readFile(path,'utf8'));
  const selected=selectPending(arr,limit,new Date().toISOString().slice(0,10));
  let archive='', changed=0, rateLimited=false;
  async function get(url, json=false) {
    if(rateLimited) return null;
    try {
      const r=await fetch(url,{headers:{'User-Agent':'CurioScience/1.0 (+https://futurocientifico.es)'},signal:AbortSignal.timeout(12000)});
      if(r.status===429) rateLimited=true;
      return r.ok ? (json?await r.json():await r.text()) : null;
    } catch {return null;}
  }
  if(selected.some(a=>a.source==='NASA APOD')) archive=await get('https://apod.nasa.gov/apod/archivepix.html')||'';
  for (const a of selected) {
    if(rateLimited) break;
    let date='', evidence='';
    if(a.source==='SciPost Publications') {
      const doi=sciPostDoi(a);
      const url='https://api.crossref.org/works/'+encodeURIComponent(doi);
      const data=await get(url,true);
      date=crossrefDate(a,data?.message);
      if(date) evidence=url;
    } else {
      const candidates=apodCandidates(a.title,archive);
      if(candidates.length!==1) continue; // repeated title: no inference.
      const candidate=candidates[0], url='https://apod.nasa.gov/apod/ap'+candidate.slice(2).replaceAll('-','')+'.html';
      const page=await get(url);
      if(page&&pageMatchesImage(a,page,url)) { date=candidate; evidence=url; }
    }
    if(date&&evidence) {
      a.date=date; a.published=date+'T00:00:00.000Z'; a.date_source=evidence;
      changed++;
    }
    await new Promise(r=>setTimeout(r,350));
  }
  console.log(JSON.stringify({attempted:selected.length,verified:changed,rateLimited,remaining:arr.filter(a=>!a.date&&!a.published).length,dryRun:process.argv.includes('--dry-run')}));
  if(changed&&!process.argv.includes('--dry-run')) {
    arr.sort((a,b)=>(Date.parse(b.published||b.date)||0)-(Date.parse(a.published||a.date)||0));
    const tmp=path+'.tmp'; await fs.writeFile(tmp,JSON.stringify(arr,null,2)); await fs.rename(tmp,path);
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) main().catch(e=>{console.error(e);process.exitCode=1;});
