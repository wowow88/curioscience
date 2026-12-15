// Heurística conservadora: no equivale a una revisión lingüística humana.
const englishSources = /^(?:arxiv|pubmed|nature(?: .*)?|science\.org|science advances|scientific reports|physical review letters|journal of the american chemical society|environmental science & technology|current biology|scientific american|new scientist|science news(?: explores)?|sci\.news|sciencedaily.*|phys\.org.*|plos .*|nasa.*|esa.*|scipost.*|undark.*|cern.*|quanta.*|mit news|pnas|iss position|spacex launches)$/i;
export const normalizedText = s => String(s || '').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
export function languageHint(title, source) {
  const tokens = normalizedText(title).match(/[\p{L}]+/gu) || [];
  const en = tokens.filter(w => /^(?:the|of|and|with|for|from|among|between|using|through|during|towards|into|by|in|on)$/.test(w)).length;
  const es = tokens.filter(w => /^(?:el|la|los|las|del|de|y|en|para|con|entre|por|desde|sobre|una|un|sus|que|al)$/.test(w)).length;
  if (es >= 2 && es > en) return 'es';
  if (en >= 2 && en > es) return 'en';
  if (englishSources.test(String(source || '').trim()) && es === 0) return 'en';
  return 'unknown';
}
export function invalidTranslation(value) {
  const t = normalizedText(value);
  return t.length < 3 || /(?:quota|mymemory|limit exceeded|invalid language|query length|maximum allowed|request limit|too many requests|try again later|service unavailable|server error|error 500|href=|<a[ >])/i.test(t);
}
export function pendingTranslation(item) {
  const t=normalizedText(item.title), te=normalizedText(item.title_es);
  return !!t && languageHint(t,item.source)==='en' && (invalidTranslation(te)||te===t);
}
