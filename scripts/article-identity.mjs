// Shared URL identity for the RSS ingestion and catalog merge.
const TRACKING = /^(?:utm_.*|fbclid|gclid|mc_cid|mc_eid)$/i;
export function isAmbiguousPublicationUrl(value) {
  try {
    const u = new URL(value);
    return u.hostname === 'journals.plos.org' && /^\/[^/]+\/article(?:\/file)?\/?$/.test(u.pathname) &&
      !/^10\.1371\/journal\.[a-z]+\.\d+$/i.test(u.searchParams.get('id') || '');
  } catch { return false; }
}
export function normalizeUrl(value) {
  try {
    const u = new URL(String(value || '').trim());
    if (!['http:', 'https:'].includes(u.protocol) || isAmbiguousPublicationUrl(u.href)) return '';
    u.hash = '';
    for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    return u.href;
  } catch { return ''; }
}
function decodePath(value) { try { return decodeURIComponent(value); } catch { return value; } }
export function publicationKey(value) {
  const clean = normalizeUrl(value);
  if (!clean) return '';
  const u = new URL(clean);
  const doi = (u.hostname === 'journals.plos.org' ? u.searchParams.get('id') : null) ||
    (/^(?:dx\.)?doi\.org$/.test(u.hostname) ? decodePath(u.pathname.slice(1)) : '') ||
    decodePath(u.pathname).match(/\/(?:doi\/(?:abs\/|full\/|pdf\/)?)(10\.[^?#]+)/i)?.[1];
  return /^10\.\d{4,9}\/\S+$/i.test(doi || '') ? 'doi:' + doi.toLowerCase() : 'url:' + clean;
}
export function normalizedTitle(value) {
  return String(value || '').replace(/<[^>]*>/g, '').replace(/&amp;/gi, '&').replace(/\s+/g,' ').trim().toLowerCase();
}
export function addConflict(previous, incoming) {
  const { title_conflicts, ...candidate } = incoming;
  const conflicts = [...(previous.title_conflicts || []), ...(title_conflicts || []), candidate];
  return { ...previous, title_conflicts: [...new Map(conflicts.map(x => [JSON.stringify(x), x])).values()] };
}
