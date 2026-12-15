"""Preserve functional URL parameters and stable DOI identities."""
import re
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode, unquote

TRACKING = re.compile(r"^(utm_.*|fbclid|gclid|mc_cid|mc_eid)$", re.I)
PLOS_DOI = re.compile(r"^10\.1371/journal\.[a-z]+\.\d+$", re.I)

def norm_url(value):
    try:
        parts = urlsplit(str(value or "").strip())
        if parts.scheme.lower() not in ("http", "https") or not parts.hostname:
            return ""
        params = parse_qsl(parts.query, keep_blank_values=True)
        if parts.hostname.lower() == "journals.plos.org" and re.fullmatch(r"/[^/]+/article(?:/file)?/?", parts.path):
            if not any(k == "id" and PLOS_DOI.fullmatch(v) for k, v in params):
                return ""
        params = sorted([(k, v) for k, v in params if not TRACKING.match(k)], key=lambda p:p[0])
        return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), parts.path or "/", urlencode(params), ""))
    except (ValueError, TypeError):
        return ""

def publication_key(value):
    url = norm_url(value)
    if not url: return ""
    p = urlsplit(url)
    doi = next((v for k, v in parse_qsl(p.query) if k == "id"), "") if p.hostname == "journals.plos.org" else ""
    if not doi and p.hostname in ("doi.org", "dx.doi.org"): doi = unquote(p.path[1:])
    if not doi:
        m = re.search(r"/doi/(?:abs/|full/|pdf/)?(10\.[^?#]+)", unquote(p.path), re.I)
        doi = m.group(1) if m else ""
    return "doi:" + doi.lower() if re.fullmatch(r"10\.\d{4,9}/\S+", doi, re.I) else "url:" + url

def normalized_title(value):
    return " ".join(re.sub(r"<[^>]*>", "", str(value or "")).replace("&amp;", "&").lower().split())

def merge_record(prev, inc):
    if not prev: return dict(inc)
    if prev and normalized_title(prev.get("title")) != normalized_title(inc.get("title")):
        result = dict(prev)
        raw = {k:v for k,v in inc.items() if k != "title_conflicts"}
        conflicts = list(prev.get("title_conflicts", []))
        for candidate in [*inc.get("title_conflicts", []), raw]:
            if candidate not in conflicts: conflicts.append(candidate)
        result["title_conflicts"] = conflicts
        return result
    result = {**prev, **{k:v for k,v in inc.items() if isinstance(v,str) and v.strip()}}
    if prev:
        result["url"] = prev.get("url") or inc.get("url")
        old_es = prev.get("title_es", "")
        if old_es and normalized_title(old_es) != normalized_title(prev.get("title")):
            result["title_es"] = old_es
        if prev.get("date"): result["date"] = prev["date"]
    return result
