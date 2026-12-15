import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {normalizeUrl, publicationKey, isAmbiguousPublicationUrl} from '../scripts/article-identity.mjs';
test('conserva id, mayúsculas de ruta y query funcional', () => {
  assert.equal(normalizeUrl('https://Example.org/Case?mode=Full&id=2&utm_source=news#x'),'https://example.org/Case?id=2&mode=Full');
  const a='https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0364600';
  const b='https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0364541';
  assert.notEqual(publicationKey(a),publicationKey(b));
  assert.equal(publicationKey(a),publicationKey('https://doi.org/10.1371/journal.pone.0364600'));
  assert.ok(isAmbiguousPublicationUrl('https://journals.plos.org/plosone/article'));
});
test('merge preserva registros independientes y aísla conflictos del original', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'curio-id-'));
  try {
    const final=path.join(dir,'final.json'), py=path.join(dir,'py.json'), js=path.join(dir,'js.json');
    const old={title:'Study A',title_es:'Estudio A',url:'https://example.org/view?id=1',published:'2025-08-15'};
    const different={title:'Study B',title_es:'Study B',url:'https://example.org/view?id=2',published:'2026-12-14'};
    const conflict={title:'Unrelated title',title_es:'Unrelated title',url:old.url,published:'2026-12-14'};
    fs.writeFileSync(final,JSON.stringify([old])); fs.writeFileSync(py,JSON.stringify([different])); fs.writeFileSync(js,JSON.stringify([conflict]));
    const proc=spawnSync(process.execPath,['scripts/merge-articles.js'],{encoding:'utf8',env:{...process.env,PY_JSON:py,JS_JSON:js,FINAL_JSON:final}});
    assert.equal(proc.status,0,proc.stderr);
    const out=JSON.parse(fs.readFileSync(final,'utf8'));
    assert.equal(out.length,2);
    const a=out.find(x=>x.title==='Study A');assert.equal(a.title_es, 'Estudio A');assert.equal(a.date,'2025-08-15');assert.deepEqual(a.title_conflicts,[conflict]);
    fs.writeFileSync(js,JSON.stringify([{title:'invalid',url:'https://journals.plos.org/plosone/article'}]));
    const failed=spawnSync(process.execPath,['scripts/merge-articles.js'],{encoding:'utf8',env:{...process.env,PY_JSON:py,JS_JSON:js,FINAL_JSON:final}});
    assert.notEqual(failed.status,0);
    assert.deepEqual(JSON.parse(fs.readFileSync(final,'utf8')),out);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
