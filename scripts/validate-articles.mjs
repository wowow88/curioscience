import fs from 'node:fs';
import assert from 'node:assert/strict';
import {publicationKey,isAmbiguousPublicationUrl} from './article-identity.mjs';
const catalog = JSON.parse(fs.readFileSync(process.env.FINAL_JSON || 'workspace/astro/public/articles.json','utf8'));
assert.ok(Array.isArray(catalog) && catalog.length,'Catálogo vacío');
const seen = new Set();
for (const article of catalog) {
  assert.ok(typeof article.title === 'string' && article.title.trim(), 'Título vacío');
  assert.ok(!isAmbiguousPublicationUrl(article.url), 'URL de publicación ambigua: '+article.title);
  const key = publicationKey(article.url);
  assert.ok(key,'URL inválida: '+article.title);
  assert.ok(!seen.has(key),'Identidad duplicada: '+article.title);
  seen.add(key);
}
console.log(`OK: ${catalog.length} registros con identidad única, ${catalog.filter(a=>a.title_conflicts?.length).length} con conflictos conservados para revisión.`);
