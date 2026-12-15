# CurioScience

**Agregador bilingüe de actualidad científica y fuente de datos de FuturoCientífico.es.**

🌐 [CurioScience](https://curioscience.vercel.app) · [FuturoCientífico](https://futurocientifico.es)

CurioScience recopila publicaciones de revistas científicas, repositorios y organismos de investigación mediante RSS y APIs públicas. Conserva los títulos originales, sus traducciones disponibles, las fechas de publicación y enlaces verificables.

## Cómo funciona

1. `workspace/data_pipeline.py` y `scripts/fetch-articles.js` recopilan los registros de las fuentes; `scripts/fetch-research-articles.mjs` consulta 18 revistas en Crossref con DOI y fecha verificados. [Listado y límites](docs/research-sources-2026-12-15.md).
2. `scripts/merge-articles.js` combina ambos resultados con el histórico sin eliminar artículos válidos.
3. `scripts/backfill-publication-dates.mjs` intenta recuperar fechas ausentes de NASA APOD o SciPost por lotes, contrastando título, identidad y fuente.
4. `scripts/ensure-title-es.mjs` completa traducciones pendientes con proveedores configurados. DeepL está desactivado por defecto en el flujo diario; las traducciones gratuitas dependen de disponibilidad y cuota.
5. Se valida el catálogo final, se compila Astro y se publica mediante Vercel.

El catálogo de referencia es `workspace/astro/public/articles.json`. Los ficheros `articles_py.json` y `articles_js.json` son resultados intermedios; no sustituyen al archivo histórico. FuturoCientífico consume el catálogo final mediante GitHub Actions.

## Calidad e integridad

- DOI y URL de publicación: se conservan los parámetros que identifican artículos.
- Las traducciones existentes se reutilizan solo cuando coincide el título original.
- Los conflictos de identidad quedan registrados para revisión; no se mezclan estudios.
- No se inventan fechas ni se reemplazan traducciones válidas con originales o mensajes de errores del traductor.
- Las correcciones y retractaciones son avisos editoriales, no resultados científicos nuevos.
- `docs/` recoge el histórico de reparaciones y sus fuentes; los informes automáticos de calidad son heurísticos.

## Desarrollo

Node.js 20, Python 3.11 y Astro 4.

```bash
npm ci
npm --prefix workspace/astro ci
npm --prefix workspace/astro run dev
npm --prefix workspace/astro run build
node --test tests/article-identity.test.mjs tests/catalog-quality.test.mjs tests/research-sources.test.mjs
python -m unittest discover -s tests -p test_article_identity.py
node scripts/validate-articles.mjs
node scripts/audit-catalog.mjs workspace/astro/public/articles.json
```

Usar el gestor correspondiente al lockfile si la instalación de un entorno utiliza pnpm. Para probar recuperación de fechas sin escribir el catálogo: `node scripts/backfill-publication-dates.mjs --dry-run`.

## Despliegue

Vercel: directorio raíz `workspace/astro`, compilación de Astro, salida `dist`. El flujo `.github/workflows/daily-update.yml` se ejecuta diariamente y permite ejecución manual. No almacenar claves ni credenciales en el repositorio.

Proyecto de divulgación y educación científica. Las publicaciones enlazadas pertenecen a sus titulares y conservan sus respectivas licencias.
