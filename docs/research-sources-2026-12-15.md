# Nuevas revistas científicas (2026-12-15)

Se incorporan 18 revistas por su ISSN verificado en el registro ISSN, NLM o la web de la revista. Sus metadatos de publicación se consultan en la [API REST oficial de Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/), con [filtros de fecha](https://www.crossref.org/documentation/retrieve-metadata/rest-api/rest-api-filters/). La consulta no requiere claves ni texto completo.

| Revista | ISSN utilizado |
|---|---|
| PLOS Biology | [1545-7885](https://portal.issn.org/resource/ISSN/1545-7885) |
| PLOS Genetics | [1553-7404](https://portal.issn.org/resource/ISSN/1553-7404) |
| PLOS Computational Biology | [1553-7358](https://portal.issn.org/resource/ISSN/1553-7358) |
| PLOS Pathogens | [1553-7374](https://portal.issn.org/resource/ISSN/1553-7374) |
| PLOS Medicine | [1549-1676](https://portal.issn.org/resource/ISSN/1549-1676) |
| Nature Communications | [2041-1723](https://portal.issn.org/resource/ISSN/2041-1723) |
| Scientific Reports | [2045-2322](https://portal.issn.org/resource/ISSN/2045-2322) |
| Science Advances | [2375-2548](https://portal.issn.org/resource/ISSN/2375-2548) |
| Nature Physics | [1745-2481](https://portal.issn.org/resource/ISSN/1745-2481) |
| Nature Chemistry | [1755-4349](https://portal.issn.org/resource/ISSN/1755-4349) |
| Nature Astronomy | [2397-3366](https://portal.issn.org/resource/ISSN/2397-3366) |
| Nature Ecology & Evolution | [2397-334X](https://portal.issn.org/resource/ISSN/2397-334X) |
| Nature Climate Change | [1758-6798](https://portal.issn.org/resource/ISSN/1758-6798) |
| Nature Medicine | [1546-170X](https://portal.issn.org/resource/ISSN/1546-170X) |
| Physical Review Letters | [1079-7114](https://portal.issn.org/resource/ISSN/1079-7114) |
| Journal of the American Chemical Society | [1520-5126](https://portal.issn.org/resource/ISSN/1520-5126) |
| Environmental Science & Technology | [1520-5851](https://portal.issn.org/resource/ISSN/1520-5851) |
| Current Biology | [0960-9822 (ISSN-L)](https://publishers.issn.org/resource/ISSN-L/0960-9822); alternativo 1879-0445 |

Crossref devolvió 404 para el ISSN electrónico de Current Biology; se utiliza el ISSN-L confirmado en el registro ISSN y se aceptan ambos identificadores de esa revista.

Límite: dos nuevas publicaciones por revista y ejecución (36 como máximo), consulta de 20 registros de los últimos 21 días, solo DOI identificado, ISSN concordante y fecha de publicación completa, no futura. Se filtran portadas y sumarios obvios; Crossref clasifica muchos tipos editoriales como journal-article, por lo que esta etiqueta no prueba que cada entrada sea un estudio original. Las correcciones y retractaciones con prefijo reconocible se conservan identificadas. No se publica texto completo, ni se afirma acceso abierto cuando la revista tiene muro de pago.

El paso diario añade candidatos al JSON de entrada JavaScript, tras comprobar el histórico por DOI y alias de URL. El merge, la traducción y los controles anteriores continúan normalmente. Si Crossref responde con 429, se detienen las consultas restantes; ninguna fuente antigua se elimina. El catálogo anterior se conserva si una fuente está vacía o inaccesible. No se usa un límite fijo de gasto ni se contratan servicios.

Comprobación de solo lectura: `node scripts/fetch-research-articles.mjs --verify`. Las verificaciones de red dependen de Crossref. La lista se amplía de forma controlada y las fuentes se identifican individualmente para poder evaluar frescura y cobertura.
