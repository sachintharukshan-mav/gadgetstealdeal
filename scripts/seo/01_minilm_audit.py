#!/usr/bin/env python3
"""Stage 1: frozen corpus, internal links, query inventory and MiniLM baseline.

Run with the repository's isolated Python 3.12 environment. This script never
changes the website, D1 or deployment configuration.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CACHE_ROOT = ROOT / ".seo-audit"
os.environ.setdefault("HF_HOME", str(CACHE_ROOT / "models"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import numpy as np

from seo_common import (
    AUDIT_VERSION,
    BASE_URL,
    CATEGORY_FACETS,
    CHUNKING_VERSION,
    EDITORIAL_FACETS,
    EXTRACTION_VERSION,
    GENERIC_HEADINGS,
    PRODUCT_FACETS,
    SITE_ANCHORS,
    apply_boilerplate_detection,
    cached_page_embeddings,
    cached_query_embeddings,
    choose_cluster_cut,
    classify_page,
    clean_space,
    cluster_centroid_scores,
    dedupe_queries,
    discover_sitemaps,
    extract_page,
    fetch_text,
    is_link_only_source,
    linkage_for,
    link_source_parent,
    nearest_neighbors,
    normalise_url,
    page_summary_row,
    path_of,
    query_page_scores,
    query_record,
    read_json,
    sha256_text,
    suggestion_queries,
    utc_now,
    word_count,
    write_csv,
    write_json,
)

MODEL_ID = "sentence-transformers/all-MiniLM-L6-v2"
MODEL_KIND = "minilm"
MACRO_CANDIDATES = [8, 12, 16, 20, 24, 32, 40, 48, 56, 64]
MICRO_CANDIDATES = [48, 64, 80, 104, 128, 160, 200]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=BASE_URL)
    parser.add_argument("--run-id", default=time.strftime("%Y-%m-%d_%H%M%S", time.gmtime()))
    parser.add_argument("--output-root", type=Path, default=ROOT / "reports" / "semantic-audit")
    parser.add_argument("--limit", type=int, default=0, help="Stratified pilot limit; 0 audits every sitemap URL")
    parser.add_argument("--threads", type=int, default=8)
    parser.add_argument("--reuse-snapshot", type=Path, default=None, help="Existing run directory; skips all HTML fetching")
    parser.add_argument("--keyword-map", type=Path, default=None, help="Optional edited keyword_map.csv applied before query scoring")
    parser.add_argument("--skip-suggestions", action="store_true", help="Use derived queries only and disclose missing observed coverage")
    parser.add_argument("--reuse-queries", action="store_true", help="Reuse the run's existing provenance-bearing query inventory")
    parser.add_argument("--stability-samples", type=int, default=2)
    return parser.parse_args()


def stratified_limit(urls: list[str], limit: int) -> list[str]:
    if not limit or limit >= len(urls):
        return urls
    groups: dict[str, list[str]] = defaultdict(list)
    for url in urls:
        page_type, _ = classify_page(url)
        groups[page_type].append(url)
    # Editorial and hub templates are seen before the large product tail.
    order = sorted(groups, key=lambda key: (key == "product", key))
    selected: list[str] = []
    while len(selected) < limit:
        added = False
        for key in order:
            if groups[key]:
                selected.append(groups[key].pop(0))
                added = True
                if len(selected) >= limit:
                    break
        if not added:
            break
    return selected


def fetch_corpus(url: str, html_dir: Path) -> dict[str, Any]:
    cache_path = html_dir / f"{sha256_text(url)}.html"
    try:
        if cache_path.exists():
            html = cache_path.read_text(encoding="utf-8")
            status = 200
        else:
            html, response = fetch_text(url)
            status = response.status_code
            cache_path.write_text(html, encoding="utf-8")
        page, links = extract_page(html, url, status)
        return {"page": page, "links": links, "error": None}
    except Exception as exc:  # every failed sitemap URL must remain accounted for
        return {"page": None, "links": [], "error": {"url": url, "error": f"{type(exc).__name__}: {exc}"[:1000]}}


def dedupe_links(rows: list[dict[str, str]]) -> list[dict[str, Any]]:
    grouped: dict[tuple[str, str, str], dict[str, Any]] = {}
    for row in rows:
        key = (row["source_url"], row["target_url"], row["context"])
        if key not in grouped:
            grouped[key] = {**row, "link_count": 0}
        grouped[key]["link_count"] += 1
    return list(grouped.values())


def create_snapshot(args: argparse.Namespace, run_dir: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    snapshot_dir = run_dir / "snapshot"
    html_dir = snapshot_dir / "html"
    html_dir.mkdir(parents=True, exist_ok=True)
    urls, sitemap_meta = discover_sitemaps(args.base_url.rstrip("/") + "/sitemap-index.xml", snapshot_dir)
    sitemap_count = len(urls)
    urls = stratified_limit(urls, args.limit)
    pages: list[dict[str, Any]] = []
    links: list[dict[str, Any]] = []
    errors: list[dict[str, Any]] = []
    print(f"Snapshot: fetching {len(urls)} sitemap URLs with {args.threads} workers", flush=True)
    with ThreadPoolExecutor(max_workers=args.threads) as pool:
        futures = {pool.submit(fetch_corpus, url, html_dir): url for url in urls}
        for completed, future in enumerate(as_completed(futures), 1):
            result = future.result()
            if result["page"]:
                pages.append(result["page"])
                links.extend(result["links"])
            if result["error"]:
                errors.append(result["error"])
            if completed % 100 == 0 or completed == len(urls):
                print(f"  fetched {completed}/{len(urls)}; errors={len(errors)}", flush=True)
    pages.sort(key=lambda row: row["url"])
    corpus_urls = {page["url"] for page in pages}

    # Pagination and noindex category pages are not semantic-corpus nodes, but
    # they are essential link sources for products outside listing page one.
    link_sources: list[dict[str, Any]] = []
    fetched_sources = set(corpus_urls)
    for round_index in range(24):
        candidates = sorted(
            {
                row["target_url"]
                for row in links
                if row["target_url"] not in fetched_sources and is_link_only_source(row["target_url"])
            }
        )
        # Category pagination supplies the essential product inlinks. The much
        # larger all-products/offers chains are sampled, not exhaustively crawled.
        if round_index >= 3:
            candidates = [url for url in candidates if path_of(url).startswith("/categories/")]
        if not candidates:
            break
        print(f"Link-only discovery round {round_index + 1}: {len(candidates)} sources", flush=True)
        with ThreadPoolExecutor(max_workers=args.threads) as pool:
            futures = {pool.submit(fetch_corpus, url, html_dir): url for url in candidates}
            for future in as_completed(futures):
                url = futures[future]
                result = future.result()
                fetched_sources.add(url)
                if result["page"]:
                    source = result["page"]
                    source["link_source_parent"] = link_source_parent(url)
                    source["in_semantic_corpus"] = False
                    link_sources.append(source)
                    links.extend(result["links"])
                if result["error"]:
                    errors.append(result["error"])
        if len(fetched_sources) > sitemap_count + 1000:
            errors.append({"url": "link-only-discovery", "error": "Stopped at safety cap of 1000 additional sources"})
            break
    remaining_link_sources = sorted(
        {
            row["target_url"]
            for row in links
            if row["target_url"] not in fetched_sources and is_link_only_source(row["target_url"])
        }
    )
    remaining_categories = [url for url in remaining_link_sources if path_of(url).startswith("/categories/")]
    if remaining_categories:
        errors.append({"url": "link-only-discovery", "error": f"Category pagination discovery incomplete: {len(remaining_categories)} unfetched sources"})
    write_json(
        snapshot_dir / "unfetched_link_sources.json",
        {
            "count": len(remaining_link_sources),
            "category_count": len(remaining_categories),
            "generic_pagination_count": len(remaining_link_sources) - len(remaining_categories),
            "note": "Generic all-products/offers pagination is sampled; category pagination is crawled to completion. Unfetched URLs are disclosed here.",
            "urls": remaining_link_sources,
        },
    )
    links = dedupe_links(links)
    apply_boilerplate_detection(pages)
    write_json(snapshot_dir / "corpus.json", pages)
    write_json(snapshot_dir / "links.json", links)
    write_json(snapshot_dir / "link_sources.json", link_sources)
    write_json(snapshot_dir / "fetch_errors.json", errors)
    write_json(snapshot_dir / "sitemaps.json", sitemap_meta)
    write_json(snapshot_dir / "snapshot_info.json", {"sitemap_url_count": sitemap_count, "selected_url_count": len(urls)})
    return pages, links, link_sources, errors, sitemap_meta


def load_snapshot(run_dir: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    snapshot_dir = run_dir / "snapshot"
    pages = read_json(snapshot_dir / "corpus.json", [])
    links = read_json(snapshot_dir / "links.json", [])
    link_sources = read_json(snapshot_dir / "link_sources.json", [])
    errors = read_json(snapshot_dir / "fetch_errors.json", [])
    sitemaps = read_json(snapshot_dir / "sitemaps.json", [])
    if not pages:
        raise RuntimeError(f"No corpus found under {snapshot_dir}")
    print(f"Reusing frozen snapshot: {len(pages)} pages, {len(link_sources)} link-only sources", flush=True)
    return pages, links, link_sources, errors, sitemaps


def apply_keyword_map(pages: list[dict[str, Any]], path: Path | None) -> None:
    if not path:
        return
    if not path.exists():
        raise FileNotFoundError(path)
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    overrides = {normalise_url(row["page_url"]): row for row in rows if row.get("page_url")}
    for page in pages:
        row = overrides.get(page["url"])
        if not row:
            continue
        if row.get("primary_keyword", "").strip():
            page["primary_keyword"] = clean_space(row["primary_keyword"])
        if row.get("head_term", "").strip():
            page["head_term"] = clean_space(row["head_term"])
        page["keyword_override_applied"] = True


def build_keyword_and_query_files(pages: list[dict[str, Any]], run_dir: Path, skip_suggestions: bool, reuse_queries: bool = False) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    keyword_rows = [
        {
            "page_url": page["url"],
            "page_type": page["page_type"],
            "role": page["role"],
            "primary_keyword": page["primary_keyword"],
            "head_term": page["head_term"],
            "source": "auto_derived_title_h1_category",
            "enabled": 0 if page["role"] == "utility" else 1,
        }
        for page in pages
    ]
    write_csv(run_dir / "keyword_map.csv", keyword_rows)
    if reuse_queries:
        existing = read_json(run_dir / "queries.json", [])
        if not existing:
            raise RuntimeError("--reuse-queries requested but queries.json is missing or empty")
        return keyword_rows, existing, read_json(run_dir / "query_seed_errors.json", [])

    queries: list[dict[str, str]] = []
    for anchor in SITE_ANCHORS:
        queries.append(query_record(anchor, "site_anchor", "site", "configured_site_anchor", head_term=anchor))
    for facet in PRODUCT_FACETS:
        queries.append(query_record(facet, "product_facet", "page_type:product", "product_intent_facet"))
    for facet in EDITORIAL_FACETS:
        queries.append(query_record(facet, "editorial_facet", "page_role:editorial", "editorial_intent_facet"))
    for facet in CATEGORY_FACETS:
        queries.append(query_record(facet, "category_facet", "page_role:hub", "hub_intent_facet"))

    for page in pages:
        if page["role"] != "editorial":
            continue
        own_queries: list[str] = []
        own_queries.extend(page.get("faq_questions", []))
        for heading in page.get("headings", []):
            cleaned = clean_space(heading).strip(" .")
            if len(cleaned) < 4 or cleaned.casefold() in GENERIC_HEADINGS:
                continue
            if cleaned.casefold() in {page["title"].casefold(), page["h1"].casefold()}:
                continue
            own_queries.append(cleaned if "?" in cleaned else f"{page['head_term']}: {cleaned}")
        for text in list(dict.fromkeys(own_queries))[:14]:
            queries.append(query_record(text, "internal_heading", "page", "visible_h2_h3_or_faq", head_term=page["head_term"], page_url=page["url"]))

    seed_rows: list[dict[str, str]] = []
    fetch_errors: list[dict[str, str]] = []
    if not skip_suggestions:
        seeds = list(SITE_ANCHORS)
        for page in pages:
            if page["role"] not in {"editorial", "hub"}:
                continue
            seed = page["head_term"].strip()
            if seed and seed not in seeds:
                seeds.append(seed)
            if page["page_type"] == "guide" and "aliexpress" not in seed.casefold():
                variant = f"{seed} aliexpress"
                if variant not in seeds:
                    seeds.append(variant)
        print(f"Observed queries: collecting autocomplete suggestions for {len(seeds)} seeds", flush=True)
        for index, seed in enumerate(seeds, 1):
            results = suggestion_queries(seed)
            good = [row for row in results if row.get("text")]
            failed = [row for row in results if row.get("error")]
            fetch_errors.extend(failed)
            # Keep the inventory bounded and preserve source/seed provenance.
            queries.extend(good[:12])
            if index % 20 == 0 or index == len(seeds):
                print(f"  seeds {index}/{len(seeds)}; query rows={len(queries)}; source errors={len(fetch_errors)}", flush=True)
    queries = dedupe_queries(queries)
    write_json(run_dir / "queries.json", queries)
    write_csv(run_dir / "queries.csv", queries)
    write_json(run_dir / "query_seed_errors.json", fetch_errors)
    return keyword_rows, queries, fetch_errors


def resolve_model_revision() -> str:
    lock_path = CACHE_ROOT / "models.lock.json"
    lock = read_json(lock_path, {})
    if MODEL_ID in lock:
        return lock[MODEL_ID]
    from huggingface_hub import HfApi

    revision = HfApi().model_info(MODEL_ID).sha
    if not revision:
        raise RuntimeError(f"Could not resolve revision for {MODEL_ID}")
    lock[MODEL_ID] = revision
    write_json(lock_path, lock)
    return revision


def load_model(revision: str) -> Any:
    import torch
    from sentence_transformers import SentenceTransformer

    torch.set_num_threads(max(1, min(8, (os.cpu_count() or 4) // 2)))
    return SentenceTransformer(MODEL_ID, revision=revision, device="cpu")


def main() -> int:
    args = parse_args()
    started = time.time()
    run_dir = args.reuse_snapshot.resolve() if args.reuse_snapshot else (args.output_root / args.run_id).resolve()
    run_dir.mkdir(parents=True, exist_ok=True)
    print(f"Run directory: {run_dir}", flush=True)
    if args.reuse_snapshot:
        pages, links, link_sources, fetch_errors, sitemap_meta = load_snapshot(run_dir)
    else:
        pages, links, link_sources, fetch_errors, sitemap_meta = create_snapshot(args, run_dir)
    keyword_path = args.keyword_map
    if keyword_path is None and args.reuse_snapshot and (run_dir / "keyword_map.csv").exists():
        keyword_path = run_dir / "keyword_map.csv"
    apply_keyword_map(pages, keyword_path)
    write_json(run_dir / "pages_scored.json", pages)
    keyword_rows, queries, query_errors = build_keyword_and_query_files(pages, run_dir, args.skip_suggestions, args.reuse_queries)
    write_csv(run_dir / "pages.csv", [page_summary_row(page) for page in pages])
    write_csv(run_dir / "links.csv", links)
    write_csv(run_dir / "link_sources.csv", [page_summary_row(source) for source in link_sources])
    write_csv(run_dir / "fetch_errors.csv", fetch_errors)

    semantic_pages = [page for page in pages if page["role"] != "utility" and not page["noindex"]]
    if not semantic_pages:
        raise RuntimeError("No indexable content pages available for embedding")
    revision = resolve_model_revision()
    print(f"Loading {MODEL_ID}@{revision[:12]} on CPU", flush=True)
    model = load_model(revision)
    print(f"MiniLM: embedding {len(semantic_pages)} pages and {len(queries)} queries", flush=True)
    embedded = cached_page_embeddings(model, semantic_pages, CACHE_ROOT / "embeddings" / MODEL_KIND, MODEL_KIND, revision)
    query_embeddings = cached_query_embeddings(model, queries, CACHE_ROOT / "queries" / MODEL_KIND, MODEL_KIND, revision)
    primary_records = [{"text": page["primary_keyword"]} for page in semantic_pages]
    primary_embeddings = cached_query_embeddings(model, primary_records, CACHE_ROOT / "queries" / MODEL_KIND, MODEL_KIND, revision)
    np.save(run_dir / "minilm_page_embeddings.npy", embedded["page_embeddings"])
    np.save(run_dir / "minilm_primary_query_embeddings.npy", primary_embeddings)
    write_json(run_dir / "semantic_pages.json", [{"url": page["url"]} for page in semantic_pages])
    write_json(run_dir / "chunks.json", embedded["chunks"])
    np.save(run_dir / "chunk_offsets.npy", embedded["chunk_offsets"])

    print("MiniLM: computing query x page passage retrieval", flush=True)
    query_scores, query_best_chunks = query_page_scores(embedded["chunk_embeddings"], embedded["chunk_offsets"], query_embeddings, len(semantic_pages))
    np.save(run_dir / "minilm_query_scores.npy", query_scores)
    np.save(run_dir / "minilm_query_best_chunks.npy", query_best_chunks)

    print("MiniLM: hierarchical macro/micro clustering", flush=True)
    linkage_matrix, condensed = linkage_for(embedded["page_embeddings"])
    macro = choose_cluster_cut(linkage_matrix, condensed, MACRO_CANDIDATES)
    micro_candidates = [k for k in MICRO_CANDIDATES if k > macro["k"]]
    micro = choose_cluster_cut(linkage_matrix, condensed, micro_candidates or [macro["k"] + 8])
    similarities, neighbours = nearest_neighbors(embedded["page_embeddings"], k=6)
    macro_scores = cluster_centroid_scores(embedded["page_embeddings"], macro["labels"])
    micro_scores = cluster_centroid_scores(embedded["page_embeddings"], micro["labels"])
    np.savez(
        run_dir / "minilm_clusters.npz",
        macro_labels=macro["labels"],
        micro_labels=micro["labels"],
        neighbour_similarities=similarities,
        neighbour_indices=neighbours,
        macro_own=macro_scores["own"],
        macro_margin=macro_scores["margin"],
        micro_own=micro_scores["own"],
        micro_margin=micro_scores["margin"],
    )
    baseline_rows = []
    for index, page in enumerate(semantic_pages):
        baseline_rows.append(
            {
                "url": page["url"],
                "page_type": page["page_type"],
                "minilm_macro_cluster": int(macro["labels"][index]),
                "minilm_micro_cluster": int(micro["labels"][index]),
                "minilm_macro_centroid_sim": float(macro_scores["own"][index]),
                "minilm_macro_margin": float(macro_scores["margin"][index]),
                "minilm_micro_centroid_sim": float(micro_scores["own"][index]),
                "minilm_micro_margin": float(micro_scores["margin"][index]),
                "minilm_top5_density": float(similarities[index, 1:].mean()),
                "minilm_nearest_url": semantic_pages[int(neighbours[index, 1])]["url"] if len(neighbours[index]) > 1 else "",
                "minilm_nearest_sim": float(similarities[index, 1]) if len(similarities[index]) > 1 else None,
            }
        )
    write_csv(run_dir / "minilm_page_scores.csv", baseline_rows)
    write_json(
        run_dir / "minilm_cluster_metrics.json",
        {
            "macro": {"k": macro["k"], "chosen": macro["chosen"], "evaluated": macro["evaluated"]},
            "micro": {"k": micro["k"], "chosen": micro["chosen"], "evaluated": micro["evaluated"]},
        },
    )

    url_list_hash = sha256_text("\n".join(sorted(page["url"] for page in pages)))
    manifest = {
        "audit_version": AUDIT_VERSION,
        "stage": "stage1_complete",
        "run_id": run_dir.name,
        "run_dir": str(run_dir),
        "created_at": utc_now(),
        "elapsed_seconds_stage1": round(time.time() - started, 2),
        "base_url": args.base_url,
        "sitemaps": sitemap_meta,
        "sitemap_url_count_before_limit": read_json(run_dir / "snapshot" / "snapshot_info.json", {}).get("sitemap_url_count", len(pages)),
        "snapshot_url_list_sha256": url_list_hash,
        "extraction_version": EXTRACTION_VERSION,
        "chunking_version": CHUNKING_VERSION,
        "counts": {
            "sitemap_pages_fetched": len(pages),
            "semantic_pages_embedded": len(semantic_pages),
            "utility_or_noindex_excluded": len(pages) - len(semantic_pages),
            "link_only_sources": len(link_sources),
            "unfetched_generic_pagination_sources": read_json(run_dir / "snapshot" / "unfetched_link_sources.json", {}).get("generic_pagination_count", 0),
            "unfetched_category_pagination_sources": read_json(run_dir / "snapshot" / "unfetched_link_sources.json", {}).get("category_count", 0),
            "deduped_internal_links": len(links),
            "fetch_errors": len(fetch_errors),
            "queries": len(queries),
            "observed_queries": sum(1 for query in queries if query["kind"] == "observed"),
            "query_source_errors": len(query_errors),
        },
        "models": {MODEL_KIND: {"id": MODEL_ID, "revision": revision, "device": "cpu"}},
        "keyword_map_sha256": sha256_text((run_dir / "keyword_map.csv").read_text(encoding="utf-8-sig")),
        "queries_sha256": sha256_text((run_dir / "queries.json").read_text(encoding="utf-8")),
        "coverage_method": "query-specific retrieval ranks and percentiles; uncalibrated semantic similarity, not answer correctness",
        "limit": args.limit,
        "suggestions_skipped": args.skip_suggestions,
        "fetch_errors": fetch_errors,
    }
    write_json(run_dir / "run_manifest.json", manifest)
    print(f"Stage 1 complete in {manifest['elapsed_seconds_stage1']}s: {run_dir}", flush=True)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("Interrupted", file=sys.stderr)
        raise SystemExit(130)
