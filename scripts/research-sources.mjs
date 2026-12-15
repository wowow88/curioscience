// Fuentes de investigación registradas en Crossref. Identidad: ISSN + DOI.
// No se descargan artículos de texto completo ni se requieren credenciales.
import { publicationKey, normalizeUrl } from './article-identity.mjs';

export const JOURNALS = Object.freeze([
  {
    "name": "PLOS Biology",
    "issn": "1545-7885"
  },
  {
    "name": "PLOS Genetics",
    "issn": "1553-7404"
  },
  {
    "name": "PLOS Computational Biology",
    "issn": "1553-7358"
  },
  {
    "name": "PLOS Pathogens",
    "issn": "1553-7374"
  },
  {
    "name": "PLOS Medicine",
    "issn": "1549-1676"
  },
  {
    "name": "Nature Communications",
    "issn": "2041-1723"
  },
  {
    "name": "Scientific Reports",
    "issn": "2045-2322"
  },
  {
    "name": "Science Advances",
    "issn": "2375-2548"
  },
  {
    "name": "Nature Physics",
    "issn": "1745-2481"
  },
  {
    "name": "Nature Chemistry",
    "issn": "1755-4349"
  },
  {
    "name": "Nature Astronomy",
    "issn": "2397-3366"
  },
  {
    "name": "Nature Ecology & Evolution",
    "issn": "2397-334X"
  },
  {
    "name": "Nature Climate Change",
    "issn": "1758-6798"
  },
  {
    "name": "Nature Medicine",
    "issn": "1546-170X"
  },
  {
    "name": "Physical Review Letters",
    "issn": "1079-7114"
  },
  {
    "name": "Journal of the American Chemical Society",
    "issn": "1520-5126"
  },
  {
    "name": "Environmental Science & Technology",
    "issn": "1520-5851"
  },
  {
    "name": "Current Biology",
    "issn": "0960-9822",
    "alternateIssn": "1879-0445"
  }
]);
export const PER_JOURNAL = 2;
export const LOOKBACK_DAYS = 21;
const MS_PER_DAY=86400000;
export function dateFromParts(parts) {
  if (!Array.isArray(parts) || parts.length!==3 || !parts.every(Number.isInteger)) return '';
  const [y,m,d]=parts; if(y<1900||y>9999||m<1||m>12||d<1||d>31) return '';
  const value=[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
  const t=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value?value:'';
}
export function dateRange(now=new Date()) {
  const end=now.toISOString().slice(0,10);
  const start=new Date(Date.parse(end+'T00:00:00Z')-LOOKBACK_DAYS*MS_PER_DAY).toISOString().slice(0,10);
  return {start,end};
}
export function journalUrl(journal,{start,end}=dateRange()) {
  const url=new URL('https://api.crossref.org/journals/'+journal.issn+'/works');
  url.search=new URLSearchParams({filter:'type:journal-article,from-pub-date:'+start+',until-pub-date:'+end,sort:'published',order:'desc',rows:'20'}).toString();
  return url.href;
}
function cleanTitle(value) {
  return String(value||'').replace(/<[^>]*>/g,'').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&apos;|&#39;/gi,"'").replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim();
}
function safeDoi(value) {
  const doi=String(value||'').trim().toLowerCase();
  return /^10\.\d{4,9}\/[a-z0-9._;()/:+\-]+$/i.test(doi) ? doi:'';
}
export function mapWork(journal,work,range) {
  if(work?.type!=='journal-article'||!Array.isArray(work.ISSN)||!work.ISSN.some(x=>[journal.issn,journal.alternateIssn].includes(String(x).toUpperCase()))) return null;
  const doi=safeDoi(work.DOI), title=cleanTitle(work.title?.[0]);
  if(!doi||title.length<4||title.length>1000||/^(?:issue information|table of contents|front cover|back cover|cover image|cover picture|editorial board|masthead|in this issue|contents)\b/i.test(title)) return null;
  const dates=[work['published-online'],work.published,work['published-print']].map(x=>dateFromParts(x?.['date-parts']?.[0]));
  const date=dates.find(Boolean); // online primero; nunca sustituir una fecha conocida por otra posterior
  if(!date||date<range.start||date>range.end) return null;
  const url='https://doi.org/'+doi;
  const publisher=normalizeUrl(work.resource?.primary?.URL||'');
  const publication_type=/^(?:author correction|publisher correction|correction|corrigendum|erratum)\b/i.test(title)?'correction':/^(?:retraction|retracted|withdrawal)\b/i.test(title)?'retraction':/^(?:editorial|commentary)\b/i.test(title)?'editorial':undefined;
  return {title,title_es:title,url,doi,source:journal.name,date,published:date+'T00:00:00.000Z',date_source:'https://api.crossref.org/works/'+encodeURIComponent(doi),...(publisher&&publisher!==url?{source_urls:[publisher]}:{}),...(publication_type?{publication_type}:{})};
}
// Mantener alias de URL, DOI explícito y URL DOI. No se une por similitud de título.
function recordKeys(article) {
  const urls=[article.url,...(Array.isArray(article.source_urls)?article.source_urls:[])];
  const doi=safeDoi(article.doi);
  if(doi) urls.push('https://doi.org/'+doi);
  return [...new Set(urls.map(publicationKey).filter(Boolean))];
}
export function selectNew(journal,works,known,range,limit=PER_JOURNAL) {
  const seen=new Set(known.flatMap(recordKeys)), chosen=[];
  const mapped=works.map(work=>mapWork(journal,work,range)).filter(Boolean).sort((a,b)=>b.date.localeCompare(a.date)||a.doi.localeCompare(b.doi));
  for (const article of mapped) {
    if(chosen.length>=limit) break;
    const keys=recordKeys(article);
    if(keys.some(key=>seen.has(key))) continue;
    keys.forEach(key=>seen.add(key));
    chosen.push(article);
  }
  return chosen;
}
export async function collectResearch({historical=[],current=[],journals=JOURNALS,fetchImpl=fetch,now=new Date(),pause=ms=>new Promise(r=>setTimeout(r,ms))}={}) {
  const range=dateRange(now), added=[], checks=[];
  let limited=false;
  for(const journal of journals) {
    if(limited) {checks.push({source:journal.name,status:'skipped-rate-limit',added:0});continue;}
    try {
      const response=await fetchImpl(journalUrl(journal,range),{headers:{'User-Agent':'CurioScience/1.0 (+https://futurocientifico.es)','Accept':'application/json'},signal:AbortSignal.timeout(8000)});
      if(response.status===429) {limited=true;checks.push({source:journal.name,status:'rate-limited',added:0});continue;}
      if(!response.ok) {checks.push({source:journal.name,status:'http-'+response.status,added:0});continue;}
      const data=await response.json();
      const items=data?.message?.items;
      if(data?.status!=='ok'||!Array.isArray(items)) {checks.push({source:journal.name,status:'invalid-response',added:0});continue;}
      const selected=selectNew(journal,items,[...historical,...current,...added],range);
      added.push(...selected);
      checks.push({source:journal.name,status:'ok',received:items.length,added:selected.length});
    } catch (error) {
      checks.push({source:journal.name,status:'unavailable',added:0});
    } finally {if(!limited) await pause(500);}
  }
  return {added,checks,limited,range};
}
