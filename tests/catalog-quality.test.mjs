import test from 'node:test';
import assert from 'node:assert/strict';
import {languageHint,invalidTranslation,pendingTranslation} from '../scripts/catalog-language.mjs';
test('idioma: fuentes mixtas, NASA y títulos ya traducidos',()=>{
  assert.equal(languageHint('El estudio de las estrellas','NASA APOD'),'es');
  assert.equal(languageHint('The study of stars','CNIC'),'en');
  assert.equal(languageHint('M51: The Whirlpool Galaxy','NASA APOD'),'en');
  assert.equal(pendingTranslation({title:'The study of stars',title_es:'El estudio de las estrellas',source:'NASA APOD'}),false);
  assert.equal(pendingTranslation({title:'The study of stars',title_es:'The study of stars',source:'NASA APOD'}),true);
  assert.equal(pendingTranslation({title:'El estudio de las estrellas',title_es:'El estudio de las estrellas',source:'IAC'}),false);
  assert.equal(invalidTranslation('MYMEMORY WARNING: quota exhausted'),true);
});
import {validDate,sciPostDoi,crossrefDate,apodCandidates,pageMatchesImage,selectPending} from '../scripts/backfill-publication-dates.mjs';
test('fecha de Crossref exige DOI, título y día exactos',()=>{
 const a={title:'A study, by A. Author',url:'https://scipost.org/scipostphyscore.8.4.095',source:'SciPost Publications'};
 const m={DOI:'10.21468/SciPostPhysCore.8.4.095',title:['A study'],published:{'date-parts':[[2025,2,28]]}};
 assert.equal(crossrefDate(a,m),'2025-02-28');assert.equal(crossrefDate(a,{...m,title:['Other']}),'');assert.equal(crossrefDate(a,{...m,DOI:'10.21468/other'}),'');assert.equal(crossrefDate(a,{...m,published:{'date-parts':[[2025,2]]}}),'');
 assert.equal(validDate('2025-02-30'),false);
});
test('NASA exige título único e imagen coincidente; rotación acotada',()=>{
 const url='https://apod.nasa.gov/apod/ap250101.html', a={title:'Star',url:'https://apod.nasa.gov/apod/image/star.jpg',source:'NASA APOD'};
 assert.deepEqual(apodCandidates('Star','<a href="ap250101.html">Star</a>'),['2025-01-01']);
 assert.equal(apodCandidates('Star','<a href="ap250101.html">Star</a><a href="ap250102.html">Star</a>').length,2);
 assert.equal(pageMatchesImage(a,'<img src="image/star.jpg">',url),true);assert.equal(pageMatchesImage(a,'<img src="image/other.jpg">',url),false);
 assert.equal(selectPending([a,{...a,date:'2025-01-01'}],10,'2025-01-01').length,1);
});

test('las revistas incorporadas reconocen títulos ingleses breves sin alterar los ya traducidos',()=>{
 for(const source of ['Nature Physics','PLOS Biology','Science Advances','Scientific Reports','Physical Review Letters','Journal of the American Chemical Society','Environmental Science & Technology','Current Biology']) {
  assert.equal(pendingTranslation({title:'Quantum coherence',title_es:'Quantum coherence',source}),true);
  assert.equal(pendingTranslation({title:'Quantum coherence',title_es:'Coherencia cuántica',source}),false);
 }
});
