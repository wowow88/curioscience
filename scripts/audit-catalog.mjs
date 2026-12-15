import fs from 'node:fs';
import { languageHint, normalizedText, invalidTranslation, pendingTranslation } from './catalog-language.mjs';
const path=process.argv[2]; if (!path) throw new Error('Uso: node scripts/audit-catalog.mjs <catálogo>');
const data=JSON.parse(fs.readFileSync(path,'utf8'));
const report={total:data.length,undated:0,translation_missing:0,likely_english_pending:0,same_title_spanish:0,same_title_unknown:0,suspect_translation:0,identity_conflicts:0,by_source:{}};
for (const a of data) {
  const key=a.source||'(sin fuente)';
  const s=report.by_source[key]??={total:0,undated:0,likely_english_pending:0};
  s.total++;
  if (!a.date || !a.published || !Number.isFinite(Date.parse(a.published))) {report.undated++;s.undated++;}
  if (!normalizedText(a.title_es)) report.translation_missing++;
  else if (invalidTranslation(a.title_es)) report.suspect_translation++;
  if (pendingTranslation(a)) {report.likely_english_pending++;s.likely_english_pending++;}
  if (normalizedText(a.title)===normalizedText(a.title_es)) {
    const hint=languageHint(a.title,a.source);
    if (hint==='es') report.same_title_spanish++;
    if (hint==='unknown') report.same_title_unknown++;
  }
  if(a.title_conflicts?.length) report.identity_conflicts++;
}
console.log(JSON.stringify(report,null,2));
