"""Shared utilities for DealProven's two-stage semantic SEO audit.

The audit deliberately separates semantic proximity, query retrieval strength and
internal-link evidence. None of these signals proves rankings or cannibalisation.
"""
from __future__ import annotations

import copy
import csv
import hashlib
import html as html_lib
import json
import math
import os
import re
import threading
import time
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Iterator, Sequence
from urllib.parse import urljoin, urlparse, urlunparse

import numpy as np
import requests
from bs4 import BeautifulSoup, Tag
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

BASE_URL = "https://dealproven.com"
CHUNKING_VERSION = "word-160-overlap-40-v1"
EXTRACTION_VERSION = "primary-copy-v4-mobile-nav-links"
AUDIT_VERSION = "semantic-audit-1.0.0"

SITE_ANCHORS = [
    "AliExpress deals",
    "verified AliExpress price drops",
    "AliExpress price history",
    "AliExpress price tracker",
]

PRODUCT_FACETS = [
    "current price previous tracked price and verified price drop",
    "price history lowest tracked price and tracked average",
    "seller evaluation positive rating and recent order history",
    "product specifications model features variant and compatibility",
    "shipping delivery returns taxes and final checkout price",
    "related products alternatives and buying comparison",
]

EDITORIAL_FACETS = [
    "quick answer and key takeaways",
    "product comparison and who each pick is for",
    "how products and prices were checked methodology and limitations",
    "what to avoid common mistakes and buying tradeoffs",
]

CATEGORY_FACETS = [
    "best products and current deals in this category",
    "how to choose features specifications and compatibility",
    "seller evaluation order history and verified price history",
    "shipping returns accessories and final checkout price",
]

UTILITY_PATHS = {
    "/about/",
    "/authors/editorial-team/",
    "/contact/",
    "/cookie-policy/",
    "/editorial-policy/",
    "/privacy-policy/",
    "/terms-of-use/",
}

STATIC_EXTENSIONS = re.compile(
    r"\.(?:avif|css|csv|gif|ico|jpe?g|js|json|map|mp4|pdf|png|rss|svg|txt|webmanifest|webp|woff2?|xml|zip)$",
    re.I,
)
EXCLUDED_LINK_PREFIXES = (
    "/account",
    "/api",
    "/cart",
    "/cdn-cgi",
    "/go",
    "/search",
)
BLOCK_TAGS = {"h1", "h2", "h3", "h4", "p", "li", "tr", "summary"}
GENERIC_HEADINGS = {
    "products mentioned",
    "related reading",
    "related articles",
    "you might also like",
    "frequently asked questions",
    "quick comparison",
    "quick answer",
    "key takeaways",
    "how we chose",
    "before you buy",
    "the details",
    "prices we have found",
    "marketplace evaluation",
}

_thread_local = threading.local()


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def read_json(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def write_csv(path: Path, rows: Sequence[dict[str, Any]], fieldnames: Sequence[str] | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if fieldnames is None:
        keys: list[str] = []
        seen: set[str] = set()
        for row in rows:
            for key in row:
                if key not in seen:
                    seen.add(key)
                    keys.append(key)
        fieldnames = keys
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(fieldnames), extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({key: csv_value(row.get(key)) for key in fieldnames})


def csv_value(value: Any) -> Any:
    if value is None:
        return ""
    if isinstance(value, (list, tuple, set)):
        return " | ".join(str(item) for item in value)
    if isinstance(value, (dict, np.ndarray)):
        return json.dumps(value if isinstance(value, dict) else value.tolist(), ensure_ascii=False)
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return float(value)
    return value


def clean_space(text: str) -> str:
    return re.sub(r"\s+", " ", html_lib.unescape(text or "")).strip()


def word_count(text: str) -> int:
    return len(re.findall(r"\b[\w'-]+\b", text, flags=re.UNICODE))


def normalise_url(raw_url: str, base_url: str = BASE_URL, keep_query: bool = False) -> str | None:
    if not raw_url:
        return None
    raw_url = raw_url.strip()
    if raw_url.startswith(("mailto:", "tel:", "javascript:", "data:", "#")):
        return None
    absolute = urljoin(base_url.rstrip("/") + "/", raw_url)
    parsed = urlparse(absolute)
    if parsed.scheme not in {"http", "https"}:
        return None
    host = parsed.netloc.lower().split("@")[-1]
    if host in {"www.dealproven.com", "dealproven.com"}:
        host = "dealproven.com"
    elif host not in {"dealproven.com"}:
        return None
    path = re.sub(r"/{2,}", "/", parsed.path or "/")
    if not path.endswith("/") and not STATIC_EXTENSIONS.search(path):
        path += "/"
    if STATIC_EXTENSIONS.search(path):
        return None
    query = parsed.query if keep_query else ""
    return urlunparse(("https", host, path, "", query, ""))


def path_of(url: str) -> str:
    return urlparse(url).path


def classify_page(url: str) -> tuple[str, str]:
    """Return (page_type, role). Utility pages are audited for links only."""
    path = path_of(url)
    parts = [part for part in path.split("/") if part]
    if path in UTILITY_PATHS:
        return "utility", "utility"
    if path == "/":
        return "home", "hub"
    if parts and parts[0] == "products" and len(parts) == 2:
        return "product", "leaf"
    if parts and parts[0] == "articles" and len(parts) == 2:
        slug = parts[1]
        if slug == "aliexpress-discounts-vs-verified-drops":
            return "study", "editorial"
        if slug.startswith("verified-price-drops-"):
            return "roundup", "editorial"
        return "guide", "editorial"
    if parts and parts[0] == "categories" and len(parts) == 2:
        return "category", "hub"
    if parts and parts[0] == "brands" and len(parts) == 2:
        return "brand", "hub"
    if parts and parts[0] == "gifts" and len(parts) <= 2:
        return "gift", "hub"
    if path in {"/price-drops/", "/best-sellers/", "/special-offers/", "/products/", "/articles/", "/categories/", "/brands/"}:
        return path.strip("/").replace("-", "_"), "hub"
    return "hub", "hub"


def clean_page_title(title: str) -> str:
    title = clean_space(title)
    title = re.sub(r"\s*[-–—|]\s*DealProven\s*$", "", title, flags=re.I)
    return title.strip(" -–—|")


def slug_phrase(slug: str) -> str:
    phrase = slug.replace("-", " ")
    phrase = re.sub(r"\bunder (\d+)\b", r"under $\1", phrase)
    return phrase


def derive_intent(url: str, page_type: str, title: str, h1: str) -> tuple[str, str]:
    """Return (primary_keyword, concise_head_term). Both remain editable in CSV."""
    path = path_of(url)
    parts = [part for part in path.split("/") if part]
    cleaned_title = clean_page_title(title)
    visible_h1 = clean_space(h1) or cleaned_title
    if page_type == "product":
        return cleaned_title or visible_h1, "product"
    if page_type == "study":
        return "AliExpress discount statistics and verified price drops", "aliexpress discount statistics"
    if page_type == "roundup":
        return "Verified AliExpress price drops this week", "verified aliexpress price drops"
    if page_type == "guide":
        head = slug_phrase(parts[-1])
        return visible_h1 or cleaned_title, head
    if page_type == "category":
        name = visible_h1 or (parts[-1].replace("-", " ") if parts else "category")
        return f"{name} AliExpress deals", f"aliexpress {name.lower()} deals"
    if page_type == "brand":
        name = re.sub(r"\bDeals?$", "", visible_h1, flags=re.I).strip()
        return f"{name} AliExpress deals", f"aliexpress {name.lower()} deals"
    if page_type == "gift":
        head = "aliexpress gifts" if path == "/gifts/" else slug_phrase(parts[-1]) + " aliexpress gifts"
        return visible_h1 or cleaned_title, head
    if path == "/price-drops/":
        return "Verified AliExpress price drops", "verified aliexpress price drops"
    if path == "/best-sellers/":
        return "AliExpress best sellers", "aliexpress best sellers"
    if path == "/special-offers/":
        return "AliExpress special offers", "aliexpress special offers"
    if path == "/":
        return "AliExpress deals and verified price drops", "aliexpress deals"
    return visible_h1 or cleaned_title, slug_phrase(parts[-1]) if parts else "aliexpress deals"


def make_session() -> requests.Session:
    session = requests.Session()
    retry = Retry(
        total=4,
        connect=4,
        read=4,
        status=4,
        backoff_factor=0.8,
        status_forcelist=(429, 500, 502, 503, 504),
        allowed_methods=frozenset({"GET"}),
        respect_retry_after_header=True,
    )
    session.mount("https://", HTTPAdapter(max_retries=retry, pool_connections=16, pool_maxsize=16))
    session.headers.update(
        {
            "User-Agent": "DealProven-Semantic-Content-Audit/1.0 (+https://dealproven.com/)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.7",
        }
    )
    return session


def thread_session() -> requests.Session:
    if not hasattr(_thread_local, "session"):
        _thread_local.session = make_session()
    return _thread_local.session


def fetch_text(url: str, timeout: int = 45, session: requests.Session | None = None) -> tuple[str, requests.Response]:
    client = session or thread_session()
    response = client.get(url, timeout=timeout)
    response.raise_for_status()
    response.encoding = response.encoding or "utf-8"
    return response.text, response


def discover_sitemaps(index_url: str, snapshot_dir: Path) -> tuple[list[str], list[dict[str, Any]]]:
    """Fetch sitemap index/children and return URL locs plus source metadata."""
    import xml.etree.ElementTree as ET

    snapshot_dir.mkdir(parents=True, exist_ok=True)
    pending = [index_url]
    seen: set[str] = set()
    urls: list[str] = []
    metadata: list[dict[str, Any]] = []
    while pending:
        current = pending.pop(0)
        if current in seen:
            continue
        seen.add(current)
        text, response = fetch_text(current)
        filename = path_of(current).strip("/").replace("/", "_") or "sitemap.xml"
        (snapshot_dir / filename).write_text(text, encoding="utf-8")
        root = ET.fromstring(text.encode("utf-8"))
        tag = root.tag.rsplit("}", 1)[-1]
        locs = [clean_space(node.text or "") for node in root.iter() if node.tag.rsplit("}", 1)[-1] == "loc"]
        if tag == "sitemapindex":
            pending.extend(locs)
        else:
            urls.extend(locs)
        metadata.append({"url": current, "status": response.status_code, "bytes": len(text.encode("utf-8")), "kind": tag, "sha256": sha256_text(text)})
    normalised = []
    for url in urls:
        value = normalise_url(url)
        if value and value not in normalised:
            normalised.append(value)
    return normalised, metadata


def soup_for(html: str) -> BeautifulSoup:
    return BeautifulSoup(html, "lxml")


def meta_content(soup: BeautifulSoup, name: str) -> str:
    node = soup.find("meta", attrs={"name": re.compile(f"^{re.escape(name)}$", re.I)})
    return clean_space(node.get("content", "")) if node else ""


def jsonld_types(soup: BeautifulSoup) -> list[str]:
    types: set[str] = set()
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            data = json.loads(script.string or script.get_text() or "null")
        except (json.JSONDecodeError, TypeError):
            continue
        stack = [data]
        while stack:
            item = stack.pop()
            if isinstance(item, dict):
                value = item.get("@type")
                if isinstance(value, str):
                    types.add(value)
                elif isinstance(value, list):
                    types.update(str(entry) for entry in value)
                stack.extend(item.values())
            elif isinstance(item, list):
                stack.extend(item)
    return sorted(types)


def primary_content_root(soup: BeautifulSoup, page_type: str) -> Tag:
    if page_type in {"guide", "study", "roundup"}:
        root = soup.select_one("article .article-body") or soup.select_one("article") or soup.find("main")
    else:
        root = soup.find("main") or soup.find("body") or soup
    cloned = copy.deepcopy(root)
    for node in cloned.find_all(["script", "style", "svg", "noscript", "template", "form"]):
        node.decompose()
    selectors = [
        ".breadcrumbs", ".share-row", ".mobile-buy-bar", ".article-aside",
        ".article-disclaimer", ".longform-related", ".article-picks",
        ".inline-product", ".product-gallery", ".related", ".pagination",
    ]
    if page_type not in {"product", "guide", "study", "roundup"}:
        selectors.extend([".product-grid", ".product-card", ".cat-pills", ".cat-toolbar", ".trending"])
    for selector in selectors:
        for node in cloned.select(selector):
            node.decompose()
    return cloned


def block_records(root: Tag) -> list[dict[str, str]]:
    blocks: list[dict[str, str]] = []
    for node in root.find_all(list(BLOCK_TAGS)):
        ancestor_block = node.find_parent(list(BLOCK_TAGS))
        if ancestor_block is not None and ancestor_block is not root:
            continue
        if node.find_parent(attrs={"aria-hidden": "true"}):
            continue
        text = clean_space(node.get_text(" ", strip=True))
        if not text or (word_count(text) < 2 and node.name not in {"h1", "h2"}):
            continue
        section = node.find_parent("section")
        section_hint = ""
        if section:
            section_hint = section.get("id") or " ".join(section.get("class", []))
        blocks.append({"text": text, "tag": node.name, "section": section_hint})
    # Remove consecutive duplicates introduced by nested/card markup.
    result: list[dict[str, str]] = []
    seen_last = ""
    for block in blocks:
        key = block["text"].casefold()
        if key == seen_last:
            continue
        seen_last = key
        result.append(block)
    return result


def extract_links(soup: BeautifulSoup, source_url: str) -> list[dict[str, str]]:
    links: list[dict[str, str]] = []
    for anchor in soup.find_all("a", href=True):
        target = normalise_url(anchor.get("href", ""), source_url)
        if not target or target == source_url:
            continue
        path = path_of(target)
        if any(path == prefix or path.startswith(prefix + "/") for prefix in EXCLUDED_LINK_PREFIXES):
            continue
        context = "other"
        if anchor.find_parent("footer"):
            context = "footer"
        elif anchor.find_parent(class_=re.compile(r"\bbreadcrumbs\b")):
            context = "breadcrumb"
        elif (
            anchor.find_parent("header")
            or anchor.find_parent("nav")
            or anchor.find_parent(id="mobile-menu")
            or anchor.find_parent(class_=re.compile(r"(?:^|\s)(?:mobile-menu|mobile-menu-panel|site-header|desktop-nav|nav-dropdown|mega-menu|main-nav)(?:\s|$)"))
        ):
            context = "navigation"
        elif anchor.find_parent(class_=re.compile(r"product-grid|product-card|\brelated\b|article-picks|guide-list")):
            context = "related"
        elif anchor.find_parent("main") or anchor.find_parent("article"):
            context = "content"
        links.append(
            {
                "source_url": source_url,
                "target_url": target,
                "anchor": clean_space(anchor.get_text(" ", strip=True))[:240],
                "context": context,
                "rel": " ".join(anchor.get("rel", [])),
            }
        )
    return links


def extract_page(html: str, url: str, status: int = 200) -> tuple[dict[str, Any], list[dict[str, str]]]:
    soup = soup_for(html)
    page_type, role = classify_page(url)
    title = clean_page_title(soup.title.get_text(" ", strip=True) if soup.title else "")
    h1_nodes = [clean_space(node.get_text(" ", strip=True)) for node in soup.find_all("h1")]
    h1 = h1_nodes[0] if h1_nodes else ""
    primary_keyword, head_term = derive_intent(url, page_type, title, h1)
    canonical_node = soup.find("link", rel=lambda value: value and "canonical" in value)
    canonical = normalise_url(canonical_node.get("href", ""), url) if canonical_node else ""
    robots = meta_content(soup, "robots")
    root = primary_content_root(soup, page_type)
    blocks = block_records(root)
    if page_type in {"guide", "study", "roundup"} and h1 and (not blocks or blocks[0]["text"] != h1):
        blocks.insert(0, {"text": h1, "tag": "h1", "section": "article-header"})
    headings = [clean_space(node.get_text(" ", strip=True)) for node in root.select("h2, h3")]
    faq_questions = [clean_space(node.get_text(" ", strip=True)) for node in root.select("summary, .faq-item h3, .guide-faq-item h3")]
    full_text = "\n".join(block["text"] for block in blocks)
    record = {
        "url": url,
        "path": path_of(url),
        "status": status,
        "page_type": page_type,
        "role": role,
        "title": title,
        "meta_description": meta_content(soup, "description"),
        "canonical": canonical or "",
        "robots": robots,
        "noindex": "noindex" in robots.lower(),
        "h1": h1,
        "headings": headings,
        "faq_questions": list(dict.fromkeys(faq_questions)),
        "schema_types": jsonld_types(soup),
        "primary_keyword": primary_keyword,
        "head_term": head_term,
        "full_text": full_text,
        "blocks": blocks,
        "word_count_full": word_count(full_text),
        "html_sha256": sha256_text(html),
    }
    return record, extract_links(soup, url)


def boilerplate_key(text: str) -> str:
    value = clean_space(text).casefold()
    value = re.sub(r"\b\d+(?:[.,]\d+)?\b", "#", value)
    value = re.sub(r"[^\w#%$]+", " ", value)
    return clean_space(value)


def apply_boilerplate_detection(pages: list[dict[str, Any]]) -> None:
    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for page in pages:
        if page["role"] != "utility":
            group = "product" if page["page_type"] == "product" else "editorial" if page["role"] == "editorial" else page["page_type"]
            groups[group].append(page)
    thresholds: dict[tuple[str, str], int] = {}
    for group, members in groups.items():
        counts: Counter[str] = Counter()
        for page in members:
            keys = {boilerplate_key(block["text"]) for block in page["blocks"] if word_count(block["text"]) >= 5}
            counts.update(keys)
        n = len(members)
        ratio = 0.12 if group == "product" else 0.30
        threshold = max(3 if group != "product" else 8, math.ceil(n * ratio))
        for key, count in counts.items():
            if count >= threshold:
                thresholds[(group, key)] = count
    for page in pages:
        if page["role"] == "utility":
            page["specific_text"] = page["title"] or page["h1"]
            page["specific_blocks"] = []
            page["word_count_specific"] = word_count(page["specific_text"])
            page["boilerplate_ratio"] = None
            continue
        group = "product" if page["page_type"] == "product" else "editorial" if page["role"] == "editorial" else page["page_type"]
        kept: list[dict[str, str]] = []
        removed = 0
        for block in page["blocks"]:
            key = boilerplate_key(block["text"])
            is_common = (group, key) in thresholds and word_count(block["text"]) >= 5
            if block["tag"] == "h1" or not is_common:
                kept.append(block)
            else:
                removed += 1
        fallback = " ".join(filter(None, [page["h1"] or page["title"], page["meta_description"], page["primary_keyword"]]))
        specific_text = "\n".join(block["text"] for block in kept).strip()
        if word_count(specific_text) < 25:
            specific_text = clean_space(specific_text + " " + fallback)
            kept.append({"text": fallback, "tag": "fallback", "section": "metadata"})
        page["specific_blocks"] = kept
        page["specific_text"] = specific_text
        page["word_count_specific"] = word_count(specific_text)
        page["boilerplate_blocks_removed"] = removed
        page["boilerplate_ratio"] = round(max(0.0, min(1.0, 1 - page["word_count_specific"] / max(1, page["word_count_full"]))), 4)


def chunk_text(text: str, max_words: int = 160, overlap: int = 40) -> list[str]:
    words = clean_space(text).split()
    if not words:
        return [""]
    if len(words) <= max_words:
        return [" ".join(words)]
    chunks: list[str] = []
    step = max_words - overlap
    for start in range(0, len(words), step):
        chunk = words[start : start + max_words]
        if len(chunk) < 35 and chunks:
            break
        chunks.append(" ".join(chunk))
        if start + max_words >= len(words):
            break
    return chunks or [" ".join(words[:max_words])]


def l2_normalise(matrix: np.ndarray) -> np.ndarray:
    matrix = np.asarray(matrix, dtype=np.float32)
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    return matrix / np.maximum(norms, 1e-12)


def embed_batches(model: Any, texts: Sequence[str], batch_size: int = 48, query: bool = False, model_kind: str = "minilm") -> np.ndarray:
    values = list(texts)
    if query and model_kind == "bge":
        values = ["Represent this sentence for searching relevant passages: " + text for text in values]
    embeddings = model.encode(
        values,
        batch_size=batch_size,
        show_progress_bar=False,
        convert_to_numpy=True,
        normalize_embeddings=True,
    )
    return l2_normalise(embeddings)


def cached_query_embeddings(model: Any, queries: Sequence[dict[str, Any]], cache_dir: Path, model_kind: str, model_revision: str) -> np.ndarray:
    cache_dir.mkdir(parents=True, exist_ok=True)
    output: list[np.ndarray | None] = [None] * len(queries)
    missing_texts: list[str] = []
    missing_indices: list[int] = []
    missing_paths: list[Path] = []
    for index, query in enumerate(queries):
        key = sha256_text(model_kind + model_revision + ("query:" + query["text"]))
        path = cache_dir / f"{key}.npy"
        if path.exists():
            output[index] = np.load(path).astype(np.float32)
        else:
            missing_indices.append(index)
            missing_texts.append(query["text"])
            missing_paths.append(path)
    for start in range(0, len(missing_texts), 512):
        end = min(len(missing_texts), start + 512)
        vectors = embed_batches(model, missing_texts[start:end], query=True, model_kind=model_kind)
        for offset, vector in enumerate(vectors):
            absolute = start + offset
            index = missing_indices[absolute]
            output[index] = vector
            np.save(missing_paths[absolute], vector)
    return l2_normalise(np.vstack([value for value in output if value is not None]))


def cached_page_embeddings(
    model: Any,
    pages: Sequence[dict[str, Any]],
    cache_dir: Path,
    model_kind: str,
    model_revision: str,
) -> dict[str, Any]:
    """Cache per content hash so unchanged pages are not re-embedded on later runs."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    n_pages = len(pages)
    page_vectors: list[np.ndarray | None] = [None] * n_pages
    chunk_vectors: list[np.ndarray | None] = [None] * n_pages
    page_chunks: list[list[str]] = []
    missing: list[tuple[int, list[str], Path]] = []
    for index, page in enumerate(pages):
        chunks = chunk_text(page["specific_text"] or page["title"] or page["h1"])
        page_chunks.append(chunks)
        key = sha256_text(CHUNKING_VERSION + model_kind + model_revision + "\0" + page["specific_text"])
        path = cache_dir / f"{key}.npz"
        if path.exists():
            try:
                with np.load(path) as cached:
                    if len(cached["chunks"]) == len(chunks):
                        page_vectors[index] = cached["page"].astype(np.float32)
                        chunk_vectors[index] = cached["chunks"].astype(np.float32)
                        continue
            except (OSError, KeyError, ValueError):
                pass
        missing.append((index, chunks, path))
    for group_start in range(0, len(missing), 256):
        group = missing[group_start : group_start + 256]
        flat = [chunk for _, chunks, _ in group for chunk in chunks]
        vectors = embed_batches(model, flat, model_kind=model_kind)
        cursor = 0
        for index, chunks, path in group:
            count = len(chunks)
            matrix = vectors[cursor : cursor + count]
            cursor += count
            page_vector = l2_normalise(matrix.mean(axis=0, keepdims=True))[0]
            page_vectors[index] = page_vector
            chunk_vectors[index] = matrix
            np.savez(path, page=page_vector, chunks=matrix)
    offsets = [0]
    for chunks in page_chunks:
        offsets.append(offsets[-1] + len(chunks))
    chunk_matrix = np.vstack([value for value in chunk_vectors if value is not None]).astype(np.float32)
    chunk_page = np.empty(len(chunk_matrix), dtype=np.int32)
    all_chunks: list[str] = []
    for index, chunks in enumerate(page_chunks):
        chunk_page[offsets[index] : offsets[index + 1]] = index
        all_chunks.extend(chunks)
    return {
        "page_embeddings": l2_normalise(np.vstack([value for value in page_vectors if value is not None])),
        "chunk_embeddings": l2_normalise(chunk_matrix),
        "chunk_page_index": chunk_page,
        "chunks": all_chunks,
        "chunk_offsets": np.asarray(offsets, dtype=np.int32),
    }


def query_page_scores(chunk_embeddings: np.ndarray, chunk_offsets: np.ndarray, query_embeddings: np.ndarray, n_pages: int) -> tuple[np.ndarray, np.ndarray]:
    """Return query x page best-chunk cosine and supporting chunk indices."""
    similarities = (chunk_embeddings @ query_embeddings.T).astype(np.float32)
    scores = np.empty((len(query_embeddings), n_pages), dtype=np.float32)
    best_chunks = np.empty((len(query_embeddings), n_pages), dtype=np.int32)
    for page_index in range(n_pages):
        start, end = int(chunk_offsets[page_index]), int(chunk_offsets[page_index + 1])
        local = similarities[start:end]
        argmax = np.argmax(local, axis=0)
        scores[:, page_index] = local[argmax, np.arange(local.shape[1])]
        best_chunks[:, page_index] = start + argmax
    return scores, best_chunks


def percentile_by_query(scores: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    from scipy.stats import rankdata

    n = scores.shape[1]
    ranks = rankdata(-scores, axis=1, method="average").astype(np.float32)
    percentiles = (n - ranks) / max(1, n - 1)
    return ranks.astype(np.int32), percentiles.astype(np.float32)


def vector_percentile(values: np.ndarray) -> np.ndarray:
    from scipy.stats import rankdata

    values = np.asarray(values)
    return ((rankdata(values, method="average") - 1) / max(1, len(values) - 1)).astype(np.float32)


def nearest_neighbors(embeddings: np.ndarray, k: int = 6) -> tuple[np.ndarray, np.ndarray]:
    from sklearn.neighbors import NearestNeighbors

    k = min(k, len(embeddings))
    model = NearestNeighbors(n_neighbors=k, metric="cosine", algorithm="brute", n_jobs=-1)
    model.fit(embeddings)
    distances, indices = model.kneighbors(embeddings)
    return 1 - distances, indices


def linkage_for(embeddings: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    from scipy.cluster.hierarchy import linkage
    from scipy.spatial.distance import pdist

    condensed = pdist(embeddings, metric="cosine")
    condensed = np.clip(np.nan_to_num(condensed, nan=1.0), 0, 2)
    return linkage(condensed, method="average"), condensed


def choose_cluster_cut(linkage_matrix: np.ndarray, condensed: np.ndarray, candidates: Sequence[int], seed: int = 42) -> dict[str, Any]:
    from scipy.cluster.hierarchy import fcluster
    from scipy.spatial.distance import squareform
    from sklearn.metrics import silhouette_score

    n = linkage_matrix.shape[0] + 1
    usable = sorted({min(max(2, int(k)), n) for k in candidates if k < n})
    if not usable:
        usable = [min(2, n)]
    dense = squareform(condensed, checks=False)
    sample_size = min(1400, n)
    evaluated: list[dict[str, Any]] = []
    for k in usable:
        labels = fcluster(linkage_matrix, t=k, criterion="maxclust")
        counts = Counter(labels)
        silhouette = float(silhouette_score(dense, labels, metric="precomputed", sample_size=sample_size, random_state=seed)) if len(counts) > 1 else -1.0
        max_share = max(counts.values()) / n
        singleton_share = sum(1 for count in counts.values() if count == 1) / len(counts)
        # Prefer interpretable partitions over a technically high silhouette with one giant cluster.
        adjusted = silhouette - max(0.0, max_share - 0.72) * 0.35 - max(0.0, singleton_share - 0.25) * 0.12
        evaluated.append({"k": k, "silhouette": silhouette, "adjusted_score": adjusted, "max_cluster_share": max_share, "singleton_cluster_share": singleton_share})
    chosen = max(evaluated, key=lambda item: (item["adjusted_score"], item["silhouette"], -item["k"]))
    labels = fcluster(linkage_matrix, t=chosen["k"], criterion="maxclust").astype(np.int32)
    return {"labels": labels, "k": chosen["k"], "chosen": chosen, "evaluated": evaluated}


def rank_normalise_condensed_similarity(condensed_distance: np.ndarray) -> np.ndarray:
    from scipy.stats import rankdata

    similarity = 1 - condensed_distance.astype(np.float64, copy=False)
    ranked = rankdata(similarity, method="average") / len(similarity)
    return ranked.astype(np.float32)


def consensus_linkage(minilm_condensed: np.ndarray, bge_condensed: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    from scipy.cluster.hierarchy import linkage

    mini_rank = rank_normalise_condensed_similarity(minilm_condensed)
    bge_rank = rank_normalise_condensed_similarity(bge_condensed)
    consensus_similarity = (mini_rank + bge_rank) / 2
    consensus_distance = (1 - consensus_similarity).astype(np.float64)
    return linkage(consensus_distance, method="average"), consensus_distance


def cluster_stability(consensus_distance: np.ndarray, full_labels: np.ndarray, k: int, samples: int = 2) -> list[float]:
    from scipy.cluster.hierarchy import fcluster, linkage
    from scipy.spatial.distance import squareform
    from sklearn.metrics import adjusted_rand_score

    n = len(full_labels)
    if n < 30:
        return []
    dense = squareform(consensus_distance, checks=False)
    scores: list[float] = []
    for replicate in range(samples):
        rng = np.random.default_rng(42 + replicate)
        indices = np.sort(rng.choice(n, size=max(20, int(n * 0.8)), replace=False))
        subset = dense[np.ix_(indices, indices)]
        sub_linkage = linkage(squareform(subset, checks=False), method="average")
        sub_labels = fcluster(sub_linkage, t=k, criterion="maxclust")
        scores.append(float(adjusted_rand_score(full_labels[indices], sub_labels)))
    return scores


def cluster_centroid_scores(embeddings: np.ndarray, labels: np.ndarray) -> dict[str, np.ndarray]:
    unique = sorted(set(int(value) for value in labels))
    centroids = []
    for label in unique:
        centroids.append(l2_normalise(embeddings[labels == label].mean(axis=0, keepdims=True))[0])
    centroid_matrix = np.vstack(centroids)
    similarities = embeddings @ centroid_matrix.T
    label_to_col = {label: index for index, label in enumerate(unique)}
    own_cols = np.asarray([label_to_col[int(label)] for label in labels])
    own = similarities[np.arange(len(labels)), own_cols]
    masked = similarities.copy()
    masked[np.arange(len(labels)), own_cols] = -np.inf
    nearest_other = masked.max(axis=1)
    other_cols = masked.argmax(axis=1)
    return {
        "own": own,
        "nearest_other": nearest_other,
        "margin": own - nearest_other,
        "nearest_other_cluster": np.asarray([unique[index] for index in other_cols], dtype=np.int32),
    }


def shingle_set(text: str, size: int = 4) -> set[tuple[str, ...]]:
    words = re.findall(r"[a-z0-9]+", text.casefold())
    if len(words) < size:
        return {tuple(words)} if words else set()
    return {tuple(words[index : index + size]) for index in range(len(words) - size + 1)}


def jaccard(left: set[Any], right: set[Any]) -> float:
    if not left and not right:
        return 1.0
    return len(left & right) / max(1, len(left | right))


def is_link_only_source(url: str) -> bool:
    path = path_of(url)
    return bool(
        re.match(r"^/(?:products|special-offers)/page/\d+/$", path)
        or re.match(r"^/categories/[^/]+/page/\d+/$", path)
        or re.match(r"^/categories/[^/]+/$", path)
    )


def link_source_parent(url: str) -> str | None:
    path = path_of(url)
    match = re.match(r"^/(categories/[^/]+|products|special-offers)(?:/page/\d+)?/$", path)
    if not match:
        return None
    return normalise_url("https://dealproven.com/" + match.group(1) + "/")


def query_record(text: str, kind: str, scope: str, source: str, head_term: str = "", page_url: str = "", collected_at: str = "") -> dict[str, str]:
    return {
        "text": clean_space(text),
        "kind": kind,
        "scope": scope,
        "source": source,
        "head_term": head_term,
        "page_url": page_url,
        "collected_at": collected_at,
    }


def dedupe_queries(queries: Iterable[dict[str, str]]) -> list[dict[str, Any]]:
    seen: set[tuple[str, str, str, str]] = set()
    output: list[dict[str, Any]] = []
    for query in queries:
        text = clean_space(query["text"])
        if word_count(text) < 2:
            continue
        key = (text.casefold(), query["scope"], query["head_term"].casefold(), query["page_url"])
        if key in seen:
            continue
        seen.add(key)
        row = dict(query)
        row["text"] = text
        row["query_id"] = "q_" + sha256_text("\0".join(key))[:16]
        output.append(row)
    return output


def suggestion_queries(seed: str, session: requests.Session | None = None) -> list[dict[str, str]]:
    """Collect live autocomplete suggestions; these are observations, not volumes."""
    client = session or make_session()
    collected = utc_now()
    output: list[dict[str, str]] = []
    endpoints = [
        ("google_autocomplete", "https://suggestqueries.google.com/complete/search", {"client": "firefox", "hl": "en", "gl": "us", "q": seed}),
        ("bing_suggest", "https://api.bing.com/osjson.aspx", {"query": seed}),
    ]
    for source, endpoint, params in endpoints:
        try:
            response = client.get(endpoint, params=params, timeout=20)
            response.raise_for_status()
            payload = response.json()
            suggestions = payload[1] if isinstance(payload, list) and len(payload) > 1 else []
            for suggestion in suggestions[:10]:
                text = clean_space(str(suggestion))
                if text and text.casefold() != seed.casefold():
                    output.append(query_record(text, "observed", "head_term", source, head_term=seed, collected_at=collected))
        except (requests.RequestException, ValueError, TypeError) as exc:
            output.append(query_record("", "fetch_error", "head_term", source, head_term=seed, collected_at=collected))
            output[-1]["error"] = str(exc)[:300]
        time.sleep(0.12)
    return output


def percentile_against_background(values: np.ndarray, background: np.ndarray) -> np.ndarray:
    ordered = np.sort(np.asarray(background, dtype=np.float32))
    return (np.searchsorted(ordered, values, side="right") / max(1, len(ordered))).astype(np.float32)


def page_summary_row(page: dict[str, Any]) -> dict[str, Any]:
    return {
        key: value
        for key, value in page.items()
        if key not in {"blocks", "specific_blocks", "full_text", "specific_text", "headings", "faq_questions"}
    }
