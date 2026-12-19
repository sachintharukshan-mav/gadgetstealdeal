#!/usr/bin/env python3
"""Stage 2: BGE validation, consensus clusters, coverage/link evidence and brief."""
from __future__ import annotations

import argparse
import csv
import math
import os
import sys
import time
from collections import Counter, defaultdict, deque
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CACHE_ROOT = ROOT / ".seo-audit"
os.environ.setdefault("HF_HOME", str(CACHE_ROOT / "models"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import networkx as nx
import numpy as np
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score

from seo_common import (
    AUDIT_VERSION,
    SITE_ANCHORS,
    cached_page_embeddings,
    cached_query_embeddings,
    choose_cluster_cut,
    cluster_centroid_scores,
    cluster_stability,
    consensus_linkage,
    jaccard,
    linkage_for,
    nearest_neighbors,
    percentile_against_background,
    percentile_by_query,
    query_page_scores,
    read_json,
    sha256_text,
    shingle_set,
    utc_now,
    vector_percentile,
    word_count,
    write_csv,
    write_json,
)
from seo_output import generate_outputs

MODEL_ID = "BAAI/bge-base-en-v1.5"
MODEL_KIND = "bge"
MACRO_CANDIDATES = [8, 12, 16, 20, 24, 32, 40, 48, 56, 64]
MICRO_CANDIDATES = [48, 64, 80, 104, 128, 160, 200]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_dir", type=Path, help="Stage-1 run directory")
    parser.add_argument("--skip-umap", action="store_true")
    parser.add_argument("--stability-samples", type=int, default=2)
    return parser.parse_args()


def resolve_model_revision() -> str:
    from huggingface_hub import HfApi

    lock_path = CACHE_ROOT / "models.lock.json"
    lock = read_json(lock_path, {})
    if MODEL_ID not in lock:
        revision = HfApi().model_info(MODEL_ID).sha
        if not revision:
            raise RuntimeError(f"Could not resolve revision for {MODEL_ID}")
        lock[MODEL_ID] = revision
        write_json(lock_path, lock)
    return lock[MODEL_ID]


def load_model(revision: str) -> Any:
    import torch
    from sentence_transformers import SentenceTransformer

    torch.set_num_threads(max(1, min(8, (os.cpu_count() or 4) // 2)))
    return SentenceTransformer(MODEL_ID, revision=revision, device="cpu")


def verify_stage1(run_dir: Path) -> dict[str, Any]:
    manifest = read_json(run_dir / "run_manifest.json")
    if not manifest or manifest.get("stage") not in {"stage1_complete", "stage2_complete"}:
        raise RuntimeError("run_manifest.json is missing or Stage 1 is incomplete")
    keyword_hash = sha256_text((run_dir / "keyword_map.csv").read_text(encoding="utf-8-sig"))
    queries_hash = sha256_text((run_dir / "queries.json").read_text(encoding="utf-8"))
    if keyword_hash != manifest.get("keyword_map_sha256"):
        raise RuntimeError("keyword_map.csv changed after Stage 1. Re-run Stage 1 with --reuse-snapshot and --keyword-map.")
    if queries_hash != manifest.get("queries_sha256"):
        raise RuntimeError("queries.json changed after Stage 1. Re-run Stage 1 to keep the snapshot and query inventory aligned.")
    return manifest


def make_cluster_labels(pages: list[dict[str, Any]], labels: np.ndarray, level: str) -> dict[int, dict[str, Any]]:
    import re

    from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer

    # Titles are concise and user-facing; body copy repeats template boilerplate.
    texts = [page.get("title") or page.get("primary_keyword") or "" for page in pages]
    boilerplate_stopwords = {"aliexpress", "dealproven", "deals"}
    vectorizer = TfidfVectorizer(
        stop_words=sorted(set(ENGLISH_STOP_WORDS) | boilerplate_stopwords),
        ngram_range=(1, 2),
        min_df=1,
        max_features=25000,
        sublinear_tf=True,
    )
    matrix = vectorizer.fit_transform(texts)
    terms = np.asarray(vectorizer.get_feature_names_out())
    output: dict[int, dict[str, Any]] = {}
    for label in sorted(set(int(value) for value in labels)):
        indices = np.flatnonzero(labels == label)
        centroid = np.asarray(matrix[indices].mean(axis=0)).ravel()
        top_terms: list[str] = []
        top_tokens: list[set[str]] = []
        for index in centroid.argsort()[::-1]:
            if centroid[index] <= 0:
                break
            term = str(terms[index])
            term_tokens = term.split()
            if any(re.fullmatch(r"\d+(\.\d+)?%?", token) for token in term_tokens) or re.fullmatch(r"(19|20)\d\d", term):
                continue
            tokens = set(term_tokens)
            if any(tokens <= existing or existing <= tokens for existing in top_tokens):
                continue
            top_terms.append(term)
            top_tokens.append(tokens)
            if len(top_terms) == 4:
                break
        output[label] = {
            "cluster_id": f"{level}-{label}",
            "numeric_id": label,
            "level": level,
            "label": ", ".join(top_terms) if top_terms else f"Cluster {label}",
            "top_terms": top_terms,
            "member_indices": indices,
        }
    return output


def initial_cluster_rows(
    pages: list[dict[str, Any]],
    labels: np.ndarray,
    cluster_info: dict[int, dict[str, Any]],
    mini_own: np.ndarray,
    bge_own: np.ndarray,
    mini_density: np.ndarray,
    bge_density: np.ndarray,
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for label, info in cluster_info.items():
        indices = info["member_indices"]
        member_types = Counter(pages[index]["page_type"] for index in indices)
        # Representative = highest average within-cluster centroid score.
        representativeness = (mini_own[indices] + bge_own[indices]) / 2
        ordered = indices[np.argsort(-representativeness)]
        rows.append(
            {
                "cluster_id": info["cluster_id"],
                "numeric_id": label,
                "level": info["level"],
                "label": info["label"],
                "top_terms": info["top_terms"],
                "member_count": len(indices),
                "product_count": member_types.get("product", 0),
                "editorial_count": sum(member_types.get(kind, 0) for kind in ("guide", "study", "roundup")),
                "hub_count": sum(1 for index in indices if pages[index]["role"] == "hub"),
                "mean_minilm_centroid_sim": float(mini_own[indices].mean()),
                "mean_bge_centroid_sim": float(bge_own[indices].mean()),
                "mean_minilm_top5_density": float(mini_density[indices].mean()),
                "mean_bge_top5_density": float(bge_density[indices].mean()),
                "representative_urls": [pages[index]["url"] for index in ordered[:5]],
                "representative_titles": [pages[index]["title"] for index in ordered[:5]],
            }
        )
    return rows


def background_pairs(embeddings: np.ndarray, sample_size: int = 50000) -> np.ndarray:
    n = len(embeddings)
    rng = np.random.default_rng(42)
    left = rng.integers(0, n, size=sample_size)
    right = rng.integers(0, n, size=sample_size)
    valid = left != right
    left, right = left[valid], right[valid]
    return np.sum(embeddings[left] * embeddings[right], axis=1)


def merge_role(page: dict[str, Any]) -> str:
    if page["role"] == "editorial":
        return "editorial"
    if page["page_type"] in {"category", "gift", "brand"}:
        return page["page_type"]
    if page["page_type"] == "product":
        return "product"
    return "other_hub"


def build_competing_pairs(
    pages: list[dict[str, Any]],
    mini_embeddings: np.ndarray,
    bge_embeddings: np.ndarray,
    mini_primary: np.ndarray,
    bge_primary: np.ndarray,
    mini_neighbours: np.ndarray,
    bge_neighbours: np.ndarray,
    macro_labels: np.ndarray,
    micro_labels: np.ndarray,
) -> list[dict[str, Any]]:
    n = len(pages)
    candidates: set[tuple[int, int]] = set()
    for neighbours in (mini_neighbours, bge_neighbours):
        for left in range(n):
            for right in neighbours[left, 1:]:
                a, b = sorted((left, int(right)))
                if a != b:
                    candidates.add((a, b))
    pairs = sorted(candidates)
    left = np.asarray([pair[0] for pair in pairs], dtype=np.int32)
    right = np.asarray([pair[1] for pair in pairs], dtype=np.int32)
    mini_sim = np.sum(mini_embeddings[left] * mini_embeddings[right], axis=1)
    bge_sim = np.sum(bge_embeddings[left] * bge_embeddings[right], axis=1)
    mini_intent = np.sum(mini_primary[left] * mini_primary[right], axis=1)
    bge_intent = np.sum(bge_primary[left] * bge_primary[right], axis=1)
    mini_pct = percentile_against_background(mini_sim, background_pairs(mini_embeddings))
    bge_pct = percentile_against_background(bge_sim, background_pairs(bge_embeddings))
    mini_intent_pct = vector_percentile(mini_intent)
    bge_intent_pct = vector_percentile(bge_intent)
    shingles = [shingle_set(page["specific_text"]) for page in pages]
    rows: list[dict[str, Any]] = []
    for position, (a, b) in enumerate(pairs):
        page_a, page_b = pages[a], pages[b]
        semantic_pct = float((mini_pct[position] + bge_pct[position]) / 2)
        intent_pct = float((mini_intent_pct[position] + bge_intent_pct[position]) / 2)
        lexical = float(jaccard(shingles[a], shingles[b]))
        same_merge_role = merge_role(page_a) == merge_role(page_b)
        possible_overlap = semantic_pct >= 0.90 and intent_pct >= 0.70
        same_head = bool(page_a["head_term"] and page_a["head_term"].casefold() == page_b["head_term"].casefold())
        merge_candidate = (
            possible_overlap
            and same_merge_role
            and merge_role(page_a) not in {"product", "other_hub"}
            and semantic_pct >= 0.95
            and intent_pct >= 0.80
            and (lexical >= 0.30 or same_head)
        )
        product_listing_pair = merge_role(page_a) == merge_role(page_b) == "product" and possible_overlap
        if merge_candidate:
            flag = "merge_review_candidate"
        elif product_listing_pair:
            # Product pages are leaves for content decisions. Similar listings are
            # surfaced for catalogue review, never turned into merge/rewrite briefs.
            flag = "product_listing_review_not_merge"
        elif possible_overlap:
            flag = "differentiate_review_candidate"
        else:
            flag = "semantic_neighbour"
        rows.append(
            {
                "left_url": page_a["url"],
                "right_url": page_b["url"],
                "left_title": page_a["title"],
                "right_title": page_b["title"],
                "left_type": page_a["page_type"],
                "right_type": page_b["page_type"],
                "left_role": page_a["role"],
                "right_role": page_b["role"],
                "same_macro_cluster": bool(macro_labels[a] == macro_labels[b]),
                "same_micro_cluster": bool(micro_labels[a] == micro_labels[b]),
                "minilm_similarity": float(mini_sim[position]),
                "bge_similarity": float(bge_sim[position]),
                "minilm_similarity_percentile": float(mini_pct[position]),
                "bge_similarity_percentile": float(bge_pct[position]),
                "minilm_intent_similarity": float(mini_intent[position]),
                "bge_intent_similarity": float(bge_intent[position]),
                "intent_similarity_percentile": intent_pct,
                "specific_text_4gram_jaccard": lexical,
                "semantic_overlap_percentile": semantic_pct,
                "flag": flag,
                "evidence_limit": "semantic overlap candidate only; not proof of query cannibalisation",
            }
        )
    severity = {"merge_review_candidate": 4, "product_listing_review_not_merge": 3, "differentiate_review_candidate": 2, "semantic_neighbour": 1}
    rows.sort(key=lambda row: (severity[row["flag"]], row["semantic_overlap_percentile"], row["specific_text_4gram_jaccard"]), reverse=True)
    return rows


def analyse_links(
    all_pages: list[dict[str, Any]],
    semantic_pages: list[dict[str, Any]],
    link_sources: list[dict[str, Any]],
    links: list[dict[str, Any]],
    macro_labels: np.ndarray,
    cluster_info: dict[int, dict[str, Any]],
    mini_embeddings: np.ndarray,
    bge_embeddings: np.ndarray,
    candidate_pairs: list[dict[str, Any]],
) -> dict[str, Any]:
    semantic_url_to_index = {page["url"]: index for index, page in enumerate(semantic_pages)}
    macro_by_url = {page["url"]: int(macro_labels[index]) for index, page in enumerate(semantic_pages)}
    all_info: dict[str, dict[str, Any]] = {page["url"]: page for page in all_pages}
    for source in link_sources:
        all_info[source["url"]] = source
    nodes = set(all_info)
    graph = nx.DiGraph()
    graph.add_nodes_from(nodes)
    template_graph = nx.DiGraph()
    template_graph.add_nodes_from(nodes)
    non_template = [row for row in links if row["context"] not in {"navigation", "footer"} and row["source_url"] in nodes and row["target_url"] in nodes]
    for row in non_template:
        graph.add_edge(row["source_url"], row["target_url"], context=row["context"])
    for row in links:
        if row["context"] in {"navigation", "footer"} and row["source_url"] in nodes and row["target_url"] in nodes:
            template_graph.add_edge(row["source_url"], row["target_url"])

    inlinks: dict[str, set[str]] = defaultdict(set)
    content_inlinks: dict[str, set[str]] = defaultdict(set)
    indexable_inlinks: dict[str, set[str]] = defaultdict(set)
    related_inlinks: dict[str, set[str]] = defaultdict(set)
    outlinks: dict[str, set[str]] = defaultdict(set)
    template_inlinks: dict[str, set[str]] = defaultdict(set)
    for row in non_template:
        source, target = row["source_url"], row["target_url"]
        inlinks[target].add(source)
        outlinks[source].add(target)
        if row["context"] == "content":
            content_inlinks[target].add(source)
        if row["context"] == "related":
            related_inlinks[target].add(source)
        source_info = all_info.get(source, {})
        if source_info.get("status") == 200 and not source_info.get("noindex", False):
            indexable_inlinks[target].add(source)
    for row in links:
        if row["context"] in {"navigation", "footer"}:
            template_inlinks[row["target_url"]].add(row["source_url"])

    home = "https://dealproven.com/"
    home_distance = nx.single_source_shortest_path_length(graph, home) if home in graph else {}
    combined_graph = nx.compose(graph, template_graph)
    home_any_distance = nx.single_source_shortest_path_length(combined_graph, home) if home in combined_graph else {}
    undirected = graph.to_undirected()
    articulation = set(nx.articulation_points(undirected)) if len(undirected) else set()

    # Semantic members anchor each cluster. Link-only pagination/listing pages do
    # not have embeddings, so attach every link-only connector reachable from a
    # cluster member without passing through a semantic page in another cluster.
    # Pagination pages often inherit a root listing that sits in a different
    # semantic cluster, so parent-based assignment understated connectivity.
    semantic_node_set = set(semantic_url_to_index)
    link_only_nodes = {source["url"] for source in link_sources} - semantic_node_set
    cluster_nodes: dict[int, set[str]] = defaultdict(set)
    for url, label in macro_by_url.items():
        cluster_nodes[label].add(url)
    for label in list(cluster_nodes):
        expanded = set(cluster_nodes[label])
        frontier = set(expanded)
        while frontier:
            next_frontier: set[str] = set()
            for node in frontier:
                if node not in undirected:
                    continue
                for neighbour in undirected.neighbors(node):
                    if neighbour not in expanded and neighbour in link_only_nodes:
                        expanded.add(neighbour)
                        next_frontier.add(neighbour)
            frontier = next_frontier
        cluster_nodes[label] = expanded

    per_page: dict[str, dict[str, Any]] = {}
    for page in all_pages:
        url = page["url"]
        per_page[url] = {
            "inlinks_non_template": len(inlinks[url]),
            "inlinks_indexable": len(indexable_inlinks[url]),
            "inlinks_content": len(content_inlinks[url]),
            "inlinks_related": len(related_inlinks[url]),
            "inlinks_template": len(template_inlinks[url]),
            "outlinks_non_template": len(outlinks[url]),
            "home_link_distance": int(home_distance[url]) if url in home_distance else None,
            "reachable_from_home": url in home_distance,
            "home_any_link_distance": int(home_any_distance[url]) if url in home_any_distance else None,
            "reachable_from_home_any": url in home_any_distance,
            "is_link_bridge": url in articulation and undirected.degree(url) > 2 if url in undirected else False,
        }

    cluster_metrics: dict[int, dict[str, Any]] = {}
    hub_by_url: dict[str, list[str]] = {}
    for label, info in cluster_info.items():
        members = [url for url in cluster_nodes[label] if url in macro_by_url]
        hubs = [url for url in members if all_info[url]["role"] in {"hub", "editorial"}]
        hubs.sort(key=lambda url: (len(indexable_inlinks[url]), len(inlinks[url])), reverse=True)
        hubs = hubs[:5]
        hub_distance: dict[str, int] = {}
        if hubs:
            queue = deque(hubs)
            hub_distance = {url: 0 for url in hubs}
            while queue:
                current = queue.popleft()
                for target in graph.successors(current):
                    if target not in hub_distance:
                        hub_distance[target] = hub_distance[current] + 1
                        queue.append(target)
        for url in members:
            per_page[url]["cluster_hub_distance"] = hub_distance.get(url)
            per_page[url]["cluster_has_hub"] = bool(hubs)
            hub_by_url[url] = hubs
        nodes_for_component = cluster_nodes[label] & set(graph.nodes)
        subgraph = undirected.subgraph(nodes_for_component)
        semantic_members = [url for url in members if url in semantic_url_to_index]
        if semantic_members:
            # Link-only pagination can connect members, but must not inflate the
            # denominator or make a cluster look fragmented by itself. Keep the
            # semantic-only share too so noindex connector dependence stays visible.
            largest = max((sum(1 for node in component if node in semantic_url_to_index) for component in nx.connected_components(subgraph)), default=0) / len(semantic_members)
            semantic_only_subgraph = undirected.subgraph(semantic_members)
            largest_semantic_only = max((len(component) for component in nx.connected_components(semantic_only_subgraph)), default=0) / len(semantic_members)
        else:
            largest = 0.0
            largest_semantic_only = 0.0
        orphan_count = sum(1 for url in semantic_members if not inlinks[url])
        weak_indexable_count = sum(1 for url in semantic_members if not indexable_inlinks[url])
        unreachable_count = sum(1 for url in semantic_members if url not in home_distance)
        unreachable_any_count = sum(1 for url in semantic_members if url not in home_any_distance)
        hub_unreachable = sum(1 for url in semantic_members if hubs and url not in hub_distance)
        flags = []
        if not hubs:
            flags.append("no_editorial_or_category_hub")
        if orphan_count:
            flags.append("non_template_inlink_orphans")
        if unreachable_count:
            flags.append("unreachable_from_home_non_template")
        if hubs and hub_unreachable / max(1, len(semantic_members)) > 0.20:
            flags.append("low_cluster_hub_reach")
        # Only flag fragmentation inside clusters that have a semantic hub or
        # editorial member; product-only clusters are leaves by design and are
        # already surfaced via no_editorial_or_category_hub.
        if hubs and len(semantic_members) >= 5 and largest < 0.80:
            flags.append("fragmented_link_cluster")
        cluster_metrics[label] = {
            "link_hubs": hubs,
            "link_orphan_members": orphan_count,
            "link_weak_indexable_members": weak_indexable_count,
            "link_unreachable_members": unreachable_count,
            "link_unreachable_any_members": unreachable_any_count,
            "link_members_without_hub_path": hub_unreachable,
            "link_hub_reach_share": round(1 - hub_unreachable / max(1, len(semantic_members)), 4) if hubs else None,
            "link_largest_component_share": round(largest, 4),
            "link_largest_component_semantic_only_share": round(largest_semantic_only, 4),
            "link_only_connector_nodes": len(cluster_nodes[label] & link_only_nodes),
            "link_bridge_pages": [url for url in semantic_members if per_page[url]["is_link_bridge"]][:20],
            "link_health_flags": flags,
        }

    # Role-aware missing links. Product-to-product density is intentionally not required.
    gaps: list[dict[str, Any]] = []
    seen_gaps: set[tuple[str, str]] = set()
    for page in semantic_pages:
        url = page["url"]
        label = int(macro_labels[semantic_url_to_index[url]])
        same_cluster_inlinks = [source for source in inlinks[url] if macro_by_url.get(source) == label or (all_info.get(source, {}).get("link_source_parent") in macro_by_url and macro_by_url[all_info[source]["link_source_parent"]] == label)]
        if same_cluster_inlinks or not cluster_nodes[label]:
            continue
        hubs = cluster_metrics[label]["link_hubs"]
        if not hubs:
            continue
        page_index = semantic_url_to_index[url]
        hub_candidates = [hub for hub in hubs if hub != url]
        if not hub_candidates:
            continue
        hub_indices = [semantic_url_to_index[hub] for hub in hub_candidates]
        scores = (mini_embeddings[hub_indices] @ mini_embeddings[page_index] + bge_embeddings[hub_indices] @ bge_embeddings[page_index]) / 2
        source = hub_candidates[int(np.argmax(scores))]
        gap = (source, url)
        if gap not in seen_gaps:
            seen_gaps.add(gap)
            gaps.append({"source_url": source, "target_url": url, "reason": "missing_indexable_cluster_hub_inlink", "path_length_before": None, "suggested_anchor": page["primary_keyword"], "minilm_similarity": None, "bge_similarity": None})

    # Editorial/hub neighbour links are suggested only for complementary pages.
    # Scan the full sorted pair list: high-severity product/overlap flags occupy
    # the front of the list, so a fixed prefix would skip every neighbour pair.
    complementary_gap_count = 0
    for pair in candidate_pairs:
        if complementary_gap_count >= 400:
            break
        if pair["flag"] != "semantic_neighbour" or not pair["same_macro_cluster"]:
            continue
        if pair["left_role"] == "leaf" or pair["right_role"] == "leaf":
            continue
        left, right = pair["left_url"], pair["right_url"]
        if graph.has_edge(left, right) or graph.has_edge(right, left):
            continue
        source, target = (left, right) if len(indexable_inlinks[left]) >= len(indexable_inlinks[right]) else (right, left)
        try:
            path_length = nx.shortest_path_length(graph, source, target)
        except (nx.NetworkXNoPath, nx.NodeNotFound):
            path_length = None
        if path_length is not None and path_length <= 2:
            continue
        if (source, target) in seen_gaps:
            continue
        seen_gaps.add((source, target))
        gaps.append(
            {
                "source_url": source,
                "target_url": target,
                "reason": "complementary_semantic_neighbour_without_short_link_path",
                "path_length_before": path_length,
                "suggested_anchor": all_info[target]["primary_keyword"],
                "minilm_similarity": pair["minilm_similarity"],
                "bge_similarity": pair["bge_similarity"],
            }
        )
        complementary_gap_count += 1

    matrix_counts: Counter[tuple[int, int]] = Counter()
    for row in non_template:
        source_cluster = macro_by_url.get(row["source_url"])
        target_cluster = macro_by_url.get(row["target_url"])
        if source_cluster is None:
            parent = all_info.get(row["source_url"], {}).get("link_source_parent")
            source_cluster = macro_by_url.get(parent)
        if source_cluster is not None and target_cluster is not None:
            matrix_counts[(source_cluster, target_cluster)] += 1
    matrix_rows = [
        {"source_cluster": f"macro-{source}", "target_cluster": f"macro-{target}", "non_template_links": count}
        for (source, target), count in sorted(matrix_counts.items())
    ]
    return {
        "per_page": per_page,
        "cluster_metrics": cluster_metrics,
        "link_gaps": gaps,
        "cluster_link_matrix": matrix_rows,
        "graph_stats": {"nodes": len(graph), "non_template_edges": len(non_template), "articulation_pages": len(articulation)},
    }


GENERIC_SEED_TOKENS = {
    "aliexpress", "deal", "deals", "best", "top", "price", "prices", "offer", "offers",
    "under", "the", "and", "for", "with", "from", "this", "week", "verified",
}
SEED_TOKEN_ALIASES = {"cam": "camera", "cams": "camera", "cameras": "camera"}


def seed_token(token: str) -> str:
    token = token.casefold()
    token = SEED_TOKEN_ALIASES.get(token, token)
    if len(token) > 4 and token.endswith("ies"):
        token = token[:-3] + "y"
    elif len(token) > 3 and token.endswith("s") and not token.endswith("ss"):
        token = token[:-1]
    return token


def significant_seed_terms(text: str) -> set[str]:
    import re

    return {
        seed_token(token)
        for token in re.findall(r"[a-z0-9]+", text.casefold())
        if len(token) >= 2 and token not in GENERIC_SEED_TOKENS
    }


def observed_seed_relevance(query: dict[str, Any]) -> tuple[str, list[str]]:
    """Exclude autocomplete drift without pretending it is a page's query gap."""
    seed_terms = significant_seed_terms(query.get("head_term", ""))
    if not seed_terms:
        return "generic_seed_relevant", []
    query_terms = significant_seed_terms(query["text"])
    shared = sorted({
        seed
        for seed in seed_terms
        for candidate in query_terms
        if seed == candidate or (min(len(seed), len(candidate)) >= 4 and (seed.startswith(candidate) or candidate.startswith(seed)))
    })
    if shared:
        return "seed_term_overlap", shared
    return "seed_drift_excluded_from_actions", []


def query_matches_page(query: dict[str, Any], page: dict[str, Any]) -> bool:
    kind = query["kind"]
    if kind == "site_anchor":
        return True
    if kind == "product_facet":
        return page["page_type"] == "product"
    if kind == "editorial_facet":
        return page["role"] == "editorial"
    if kind == "category_facet":
        return page["role"] == "hub"
    if kind == "internal_heading":
        return query["page_url"] == page["url"]
    if kind != "observed":
        return False
    qhead = query["head_term"].strip().casefold()
    phead = page["head_term"].strip().casefold()
    if qhead == phead or qhead == phead + " aliexpress":
        return True
    if page["page_type"] in {"home", "price_drops"} and qhead in {anchor.casefold() for anchor in SITE_ANCHORS}:
        return True
    return False


def build_coverage(
    pages: list[dict[str, Any]],
    queries: list[dict[str, Any]],
    mini_scores: np.ndarray,
    bge_scores: np.ndarray,
    bge_best_chunks: np.ndarray,
    chunks: list[str],
    macro_labels: np.ndarray,
) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    mini_ranks, mini_pct = percentile_by_query(mini_scores)
    bge_ranks, bge_pct = percentile_by_query(bge_scores)
    combined = (mini_pct + bge_pct) / 2
    site_best = combined.argmax(axis=1)
    cluster_members: dict[int, np.ndarray] = {int(label): np.flatnonzero(macro_labels == label) for label in set(macro_labels)}
    cluster_best_cache: dict[tuple[int, int], int] = {}
    rows: list[dict[str, Any]] = []
    per_page: dict[str, dict[str, Any]] = {}
    for page_index, page in enumerate(pages):
        relevant = [query_index for query_index, query in enumerate(queries) if query_matches_page(query, page)]
        stats = {
            "coverage_total": len(relevant),
            "coverage_high_relative": 0,
            "coverage_medium_relative": 0,
            "coverage_low_relative": 0,
            "observed_total": 0,
            "observed_review_gaps": 0,
            "observed_seed_drift_excluded": 0,
            "internal_review_gaps": 0,
            "product_facet_low": 0,
            "stronger_cluster_page": 0,
        }
        for query_index in relevant:
            query = queries[query_index]
            observed_relevance, shared_seed_terms = observed_seed_relevance(query) if query["kind"] == "observed" else ("not_applicable", [])
            used_for_action = query["kind"] != "observed" or observed_relevance != "seed_drift_excluded_from_actions"
            mini_p = float(mini_pct[query_index, page_index])
            bge_p = float(bge_pct[query_index, page_index])
            combined_p = float(combined[query_index, page_index])
            if mini_p >= 0.80 and bge_p >= 0.80:
                band = "high_relative_retrieval"
                stats["coverage_high_relative"] += 1
            elif combined_p >= 0.55:
                band = "medium_relative_retrieval"
                stats["coverage_medium_relative"] += 1
            else:
                band = "low_relative_retrieval"
                stats["coverage_low_relative"] += 1
            macro = int(macro_labels[page_index])
            cache_key = (query_index, macro)
            if cache_key not in cluster_best_cache:
                members = cluster_members[macro]
                cluster_best_cache[cache_key] = int(members[np.argmax(combined[query_index, members])])
            cluster_best_index = cluster_best_cache[cache_key]
            site_best_index = int(site_best[query_index])
            cluster_best_p = float(combined[query_index, cluster_best_index])
            if band == "high_relative_retrieval":
                review = "strong_target_relative_match"
            elif cluster_best_index != page_index and cluster_best_p >= 0.75:
                review = "stronger_cluster_page_review_link"
                stats["stronger_cluster_page"] += 1
            else:
                review = "weak_target_and_cluster_review"
            if query["kind"] == "observed":
                if used_for_action:
                    stats["observed_total"] += 1
                    if review == "weak_target_and_cluster_review":
                        stats["observed_review_gaps"] += 1
                else:
                    stats["observed_seed_drift_excluded"] += 1
            if query["kind"] == "internal_heading" and review == "weak_target_and_cluster_review":
                stats["internal_review_gaps"] += 1
            if query["kind"] == "product_facet" and band == "low_relative_retrieval":
                stats["product_facet_low"] += 1
            chunk_index = int(bge_best_chunks[query_index, page_index])
            rows.append(
                {
                    "page_url": page["url"],
                    "page_type": page["page_type"],
                    "macro_cluster": f"macro-{macro}",
                    "primary_keyword": page["primary_keyword"],
                    "head_term": page["head_term"],
                    "query_id": query["query_id"],
                    "query": query["text"],
                    "query_kind": query["kind"],
                    "query_source": query["source"],
                    "query_collected_at": query.get("collected_at", ""),
                    "observed_seed_relevance": observed_relevance,
                    "shared_seed_terms": shared_seed_terms,
                    "used_for_action": used_for_action,
                    "minilm_passage_score": float(mini_scores[query_index, page_index]),
                    "bge_passage_score": float(bge_scores[query_index, page_index]),
                    "minilm_page_rank": int(mini_ranks[query_index, page_index]),
                    "bge_page_rank": int(bge_ranks[query_index, page_index]),
                    "minilm_query_percentile": mini_p,
                    "bge_query_percentile": bge_p,
                    "combined_query_percentile": combined_p,
                    "relative_retrieval_band": band,
                    "review_signal": review,
                    "best_bge_passage": chunks[chunk_index][:520],
                    "cluster_best_url": pages[cluster_best_index]["url"],
                    "cluster_best_percentile": cluster_best_p,
                    "site_best_url": pages[site_best_index]["url"],
                    "site_best_percentile": float(combined[query_index, site_best_index]),
                    "interpretation_limit": "relative semantic retrieval only; inspect passage before treating as an answer or content gap",
                }
            )
        per_page[page["url"]] = stats
    return rows, per_page


def action_outputs(
    all_pages: list[dict[str, Any]],
    semantic_pages: list[dict[str, Any]],
    macro_labels: np.ndarray,
    micro_labels: np.ndarray,
    macro_info: dict[int, dict[str, Any]],
    micro_info: dict[int, dict[str, Any]],
    mini_macro: dict[str, np.ndarray],
    bge_macro: dict[str, np.ndarray],
    mini_density: np.ndarray,
    bge_density: np.ndarray,
    mini_neighbour_sims: np.ndarray,
    mini_neighbours: np.ndarray,
    bge_neighbour_sims: np.ndarray,
    bge_neighbours: np.ndarray,
    mini_primary: np.ndarray,
    bge_primary: np.ndarray,
    mini_embeddings: np.ndarray,
    bge_embeddings: np.ndarray,
    mini_scores: np.ndarray,
    bge_scores: np.ndarray,
    queries: list[dict[str, Any]],
    coverage_stats: dict[str, dict[str, Any]],
    pairs: list[dict[str, Any]],
    link_analysis: dict[str, Any],
) -> list[dict[str, Any]]:
    semantic_urls = {page["url"] for page in semantic_pages}
    mini_intent = np.sum(mini_embeddings * mini_primary, axis=1)
    bge_intent = np.sum(bge_embeddings * bge_primary, axis=1)
    mini_intent_pct = vector_percentile(mini_intent)
    bge_intent_pct = vector_percentile(bge_intent)
    mini_fit_pct = vector_percentile(mini_macro["own"])
    bge_fit_pct = vector_percentile(bge_macro["own"])
    mini_margin_pct = vector_percentile(mini_macro["margin"])
    bge_margin_pct = vector_percentile(bge_macro["margin"])
    pair_map: dict[str, list[dict[str, Any]]] = defaultdict(list)
    max_lexical: dict[str, float] = defaultdict(float)
    for pair in pairs:
        for side, other in (("left", "right"), ("right", "left")):
            url, other_url = pair[f"{side}_url"], pair[f"{other}_url"]
            if pair["flag"] != "semantic_neighbour":
                pair_map[url].append(pair)
            max_lexical[url] = max(max_lexical[url], pair["specific_text_4gram_jaccard"])
    anchor_indices = [index for index, query in enumerate(queries) if query["kind"] == "site_anchor"]
    _, mini_anchor_pct = percentile_by_query(mini_scores[anchor_indices]) if anchor_indices else (None, None)
    _, bge_anchor_pct = percentile_by_query(bge_scores[anchor_indices]) if anchor_indices else (None, None)
    rows_by_url: dict[str, dict[str, Any]] = {}
    for index, page in enumerate(semantic_pages):
        url = page["url"]
        stats = coverage_stats[url]
        flags = pair_map[url]
        link = link_analysis["per_page"].get(url, {})
        merge = any(pair["flag"] == "merge_review_candidate" for pair in flags)
        differentiate = page["role"] != "leaf" and any(pair["flag"] == "differentiate_review_candidate" and pair["semantic_overlap_percentile"] >= 0.95 for pair in flags)
        orphan = link.get("inlinks_non_template", 0) == 0
        weak_indexable_support = link.get("inlinks_indexable", 0) == 0
        unreachable = not link.get("reachable_from_home_any", False)
        non_template_unreachable = not link.get("reachable_from_home", False)
        no_hub_path = bool(link.get("cluster_has_hub")) and link.get("cluster_hub_distance") is None
        if orphan or unreachable or no_hub_path or ((weak_indexable_support or non_template_unreachable) and page["role"] != "leaf"): 
            action, tier = "link_fix_review", 1
        elif merge:
            action, tier = "merge_review_candidate", 2
        elif page["role"] != "leaf" and stats["observed_review_gaps"] >= 2:
            action, tier = "rewrite_expand_observed_coverage_review", 3
        elif differentiate:
            action, tier = "differentiate_review_candidate", 3
        elif page["role"] != "leaf" and (stats["internal_review_gaps"] >= 3 or (mini_intent_pct[index] + bge_intent_pct[index]) / 2 < 0.20 or (mini_margin_pct[index] + bge_margin_pct[index]) / 2 < 0.10):
            action, tier = "rewrite_or_retarget_review", 4
        elif page["page_type"] == "product" and stats["product_facet_low"] >= 3:
            action, tier = "product_facet_review_cluster_level", 4
        else:
            action, tier = "keep_monitor", 5
        if anchor_indices:
            anchor_combined = (mini_anchor_pct[:, index] + bge_anchor_pct[:, index]) / 2
            best_anchor_position = int(np.argmax(anchor_combined))
            best_anchor = queries[anchor_indices[best_anchor_position]]["text"]
            best_anchor_pct = float(anchor_combined[best_anchor_position])
            best_anchor_mini = float(mini_scores[anchor_indices[best_anchor_position], index])
            best_anchor_bge = float(bge_scores[anchor_indices[best_anchor_position], index])
        else:
            best_anchor, best_anchor_pct, best_anchor_mini, best_anchor_bge = "", None, None, None
        rows_by_url[url] = {
            "url": url,
            "title": page["title"],
            "page_type": page["page_type"],
            "role": page["role"],
            "primary_keyword": page["primary_keyword"],
            "head_term": page["head_term"],
            "macro_cluster": f"macro-{int(macro_labels[index])}",
            "macro_cluster_label": macro_info[int(macro_labels[index])]["label"],
            "micro_cluster": f"micro-{int(micro_labels[index])}",
            "micro_cluster_label": micro_info[int(micro_labels[index])]["label"],
            "minilm_macro_centroid_sim": float(mini_macro["own"][index]),
            "bge_macro_centroid_sim": float(bge_macro["own"][index]),
            "consensus_cluster_fit_percentile": float((mini_fit_pct[index] + bge_fit_pct[index]) / 2),
            "minilm_macro_margin": float(mini_macro["margin"][index]),
            "bge_macro_margin": float(bge_macro["margin"][index]),
            "consensus_outlier_margin_percentile": float((mini_margin_pct[index] + bge_margin_pct[index]) / 2),
            "minilm_top5_density": float(mini_density[index]),
            "bge_top5_density": float(bge_density[index]),
            "minilm_nearest_url": semantic_pages[int(mini_neighbours[index, 1])]["url"],
            "minilm_nearest_similarity": float(mini_neighbour_sims[index, 1]),
            "bge_nearest_url": semantic_pages[int(bge_neighbours[index, 1])]["url"],
            "bge_nearest_similarity": float(bge_neighbour_sims[index, 1]),
            "minilm_primary_intent_similarity": float(mini_intent[index]),
            "bge_primary_intent_similarity": float(bge_intent[index]),
            "primary_intent_fit_percentile": float((mini_intent_pct[index] + bge_intent_pct[index]) / 2),
            "best_site_anchor": best_anchor,
            "best_site_anchor_minilm_score": best_anchor_mini,
            "best_site_anchor_bge_score": best_anchor_bge,
            "best_site_anchor_percentile": best_anchor_pct,
            "word_count_full": page["word_count_full"],
            "word_count_specific": page["word_count_specific"],
            "boilerplate_ratio": page["boilerplate_ratio"],
            "max_candidate_pair_text_jaccard": max_lexical[url],
            **stats,
            **link,
            "overlap_candidate_count": len(flags),
            "review_action": action,
            "review_priority_tier": tier,
            "action_is_candidate_not_verdict": True,
        }
    rows: list[dict[str, Any]] = []
    for page in all_pages:
        if page["url"] in rows_by_url:
            rows.append(rows_by_url[page["url"]])
        else:
            rows.append(
                {
                    "url": page["url"],
                    "title": page["title"],
                    "page_type": page["page_type"],
                    "role": page["role"],
                    "primary_keyword": page["primary_keyword"],
                    "head_term": page["head_term"],
                    "word_count_full": page["word_count_full"],
                    "review_action": "excluded_utility_or_noindex",
                    "review_priority_tier": None,
                    **link_analysis["per_page"].get(page["url"], {}),
                }
            )
    return rows


def main() -> int:
    args = parse_args()
    started = time.time()
    run_dir = args.run_dir.resolve()
    manifest = verify_stage1(run_dir)
    all_pages = read_json(run_dir / "pages_scored.json", [])
    for page in all_pages:
        if page.get("boilerplate_ratio") is not None:
            page["boilerplate_ratio"] = max(0.0, min(1.0, float(page["boilerplate_ratio"])))
    links = read_json(run_dir / "snapshot" / "links.json", [])
    link_sources = read_json(run_dir / "snapshot" / "link_sources.json", [])
    queries = read_json(run_dir / "queries.json", [])
    chunks = read_json(run_dir / "chunks.json", [])
    semantic_pages = [page for page in all_pages if page["role"] != "utility" and not page["noindex"]]
    expected_urls = [row["url"] for row in read_json(run_dir / "semantic_pages.json", [])]
    if [page["url"] for page in semantic_pages] != expected_urls:
        raise RuntimeError("Semantic page order/content differs from Stage 1 artifacts")
    print(f"Stage 2: {len(semantic_pages)} semantic pages, {len(queries)} queries, {len(links)} links", flush=True)

    mini_embeddings = np.load(run_dir / "minilm_page_embeddings.npy")
    mini_primary = np.load(run_dir / "minilm_primary_query_embeddings.npy")
    mini_scores = np.load(run_dir / "minilm_query_scores.npy")
    mini_cluster_data = np.load(run_dir / "minilm_clusters.npz")
    mini_neighbour_sims = mini_cluster_data["neighbour_similarities"]
    mini_neighbours = mini_cluster_data["neighbour_indices"]

    revision = resolve_model_revision()
    print(f"Loading {MODEL_ID}@{revision[:12]} on CPU", flush=True)
    model = load_model(revision)
    print("BGE: embedding pages, queries and primary intents", flush=True)
    embedded = cached_page_embeddings(model, semantic_pages, CACHE_ROOT / "embeddings" / MODEL_KIND, MODEL_KIND, revision)
    bge_embeddings = embedded["page_embeddings"]
    query_embeddings = cached_query_embeddings(model, queries, CACHE_ROOT / "queries" / MODEL_KIND, MODEL_KIND, revision)
    bge_primary = cached_query_embeddings(model, [{"text": page["primary_keyword"]} for page in semantic_pages], CACHE_ROOT / "queries" / MODEL_KIND, MODEL_KIND, revision)
    if embedded["chunks"] != chunks:
        raise RuntimeError("BGE chunk sequence differs from Stage 1")
    print("BGE: computing query x page passage retrieval", flush=True)
    bge_scores, bge_best_chunks = query_page_scores(embedded["chunk_embeddings"], embedded["chunk_offsets"], query_embeddings, len(semantic_pages))
    np.save(run_dir / "bge_page_embeddings.npy", bge_embeddings)
    np.save(run_dir / "bge_primary_query_embeddings.npy", bge_primary)
    np.save(run_dir / "bge_query_scores.npy", bge_scores)
    np.save(run_dir / "bge_query_best_chunks.npy", bge_best_chunks)

    print("Clustering: independent models then rank-normalised consensus", flush=True)
    mini_linkage, mini_condensed = linkage_for(mini_embeddings)
    bge_linkage, bge_condensed = linkage_for(bge_embeddings)
    bge_macro = choose_cluster_cut(bge_linkage, bge_condensed, MACRO_CANDIDATES)
    bge_micro = choose_cluster_cut(bge_linkage, bge_condensed, [k for k in MICRO_CANDIDATES if k > bge_macro["k"]] or [bge_macro["k"] + 8])
    consensus_matrix, consensus_distance = consensus_linkage(mini_condensed, bge_condensed)
    consensus_macro = choose_cluster_cut(consensus_matrix, consensus_distance, MACRO_CANDIDATES)
    consensus_micro = choose_cluster_cut(consensus_matrix, consensus_distance, [k for k in MICRO_CANDIDATES if k > consensus_macro["k"]] or [consensus_macro["k"] + 8])
    macro_labels = consensus_macro["labels"]
    micro_labels = consensus_micro["labels"]
    macro_stability = cluster_stability(consensus_distance, macro_labels, consensus_macro["k"], args.stability_samples)
    micro_stability = cluster_stability(consensus_distance, micro_labels, consensus_micro["k"], args.stability_samples)
    del mini_linkage, bge_linkage, consensus_matrix, mini_condensed, bge_condensed, consensus_distance

    bge_neighbour_sims, bge_neighbours = nearest_neighbors(bge_embeddings, k=6)
    mini_macro_scores = cluster_centroid_scores(mini_embeddings, macro_labels)
    bge_macro_scores = cluster_centroid_scores(bge_embeddings, macro_labels)
    mini_micro_scores = cluster_centroid_scores(mini_embeddings, micro_labels)
    bge_micro_scores = cluster_centroid_scores(bge_embeddings, micro_labels)
    mini_density = mini_neighbour_sims[:, 1:].mean(axis=1)
    bge_density = bge_neighbour_sims[:, 1:].mean(axis=1)
    macro_info = make_cluster_labels(semantic_pages, macro_labels, "macro")
    micro_info = make_cluster_labels(semantic_pages, micro_labels, "micro")
    cluster_rows = initial_cluster_rows(semantic_pages, macro_labels, macro_info, mini_macro_scores["own"], bge_macro_scores["own"], mini_density, bge_density)
    cluster_rows += initial_cluster_rows(semantic_pages, micro_labels, micro_info, mini_micro_scores["own"], bge_micro_scores["own"], mini_density, bge_density)

    print(f"Consensus clusters: macro={consensus_macro['k']} micro={consensus_micro['k']}", flush=True)
    pairs = build_competing_pairs(semantic_pages, mini_embeddings, bge_embeddings, mini_primary, bge_primary, mini_neighbours, bge_neighbours, macro_labels, micro_labels)
    write_csv(run_dir / "competing_pairs.csv", pairs)
    link_analysis = analyse_links(all_pages, semantic_pages, link_sources, links, macro_labels, macro_info, mini_embeddings, bge_embeddings, pairs)
    coverage_rows, coverage_stats = build_coverage(semantic_pages, queries, mini_scores, bge_scores, bge_best_chunks, chunks, macro_labels)
    write_csv(run_dir / "fanout_coverage.csv", coverage_rows)
    write_csv(run_dir / "link_gaps.csv", link_analysis["link_gaps"])
    write_csv(run_dir / "cluster_link_matrix.csv", link_analysis["cluster_link_matrix"])

    page_rows = action_outputs(
        all_pages, semantic_pages, macro_labels, micro_labels, macro_info, micro_info,
        mini_macro_scores, bge_macro_scores, mini_density, bge_density,
        mini_neighbour_sims, mini_neighbours, bge_neighbour_sims, bge_neighbours,
        mini_primary, bge_primary, mini_embeddings, bge_embeddings, mini_scores, bge_scores,
        queries, coverage_stats, pairs, link_analysis,
    )
    macro_stability_mean = float(np.mean(macro_stability)) if macro_stability else None
    micro_stability_mean = float(np.mean(micro_stability)) if micro_stability else None
    for page in page_rows:
        if page.get("macro_cluster"):
            page["macro_cluster_stability_ari_mean"] = macro_stability_mean
            page["micro_cluster_stability_ari_mean"] = micro_stability_mean
            page["micro_cluster_reliability"] = "not_computed" if micro_stability_mean is None else "low" if micro_stability_mean < 0.35 else "moderate" if micro_stability_mean < 0.65 else "higher"
    for row in cluster_rows:
        row["stability_ari_mean"] = macro_stability_mean if row["level"] == "macro" else micro_stability_mean
        if row["level"] == "macro":
            row.update(link_analysis["cluster_metrics"][row["numeric_id"]])
        members = [page for page in page_rows if page.get(row["level"] + "_cluster") == row["cluster_id"]]
        row["review_action_counts"] = dict(Counter(page["review_action"] for page in members))
    write_csv(run_dir / "cluster_summary.csv", cluster_rows)
    write_csv(run_dir / "page_audit.csv", page_rows)

    # Parser QA samples are part of the run, not a hidden preprocessing assumption.
    extraction_samples: list[dict[str, Any]] = []
    seen_types: set[str] = set()
    for page in all_pages:
        if page["page_type"] not in seen_types or (page["page_type"] == "product" and sum(1 for row in extraction_samples if row["page_type"] == "product") < 8):
            seen_types.add(page["page_type"])
            extraction_samples.append(
                {
                    "url": page["url"],
                    "page_type": page["page_type"],
                    "title": page["title"],
                    "word_count_full": page["word_count_full"],
                    "word_count_specific": page.get("word_count_specific"),
                    "boilerplate_ratio": page.get("boilerplate_ratio"),
                    "full_text_opening": page.get("full_text", "")[:500],
                    "specific_text_opening": page.get("specific_text", "")[:700],
                }
            )
    write_csv(run_dir / "extraction_qa.csv", extraction_samples)
    sample_source_urls = {row["url"] for row in extraction_samples}
    link_qa = [row for row in links if row["source_url"] in sample_source_urls][:250]
    write_csv(run_dir / "link_qa_sample.csv", link_qa)

    # Calibration inventory: deliberately unlabelled until a human reviews it.
    rng = np.random.default_rng(42)
    calibration_pool = [index for index, row in enumerate(coverage_rows) if row["used_for_action"] and row["query_kind"] in {"observed", "internal_heading", "product_facet"}]
    sample_indices = rng.choice(calibration_pool, size=min(180, len(calibration_pool)), replace=False) if calibration_pool else []
    calibration_rows = []
    for index in sample_indices:
        calibration_rows.append({**coverage_rows[int(index)], "human_answer_label": "", "human_notes": ""})
    write_csv(run_dir / "calibration_sample.csv", calibration_rows)

    umap_coordinates = None
    if not args.skip_umap:
        print("Visualisation: computing UMAP coordinates (not used for scoring)", flush=True)
        import umap

        combined_embeddings = np.hstack([mini_embeddings, bge_embeddings])
        reducer = umap.UMAP(n_components=2, n_neighbors=15, min_dist=0.10, metric="cosine", random_state=42, compatibility_layout=True)
        umap_coordinates = reducer.fit_transform(combined_embeddings)

    agreement = {}
    for level, consensus, mini_labels, bge_labels in (
        ("macro", macro_labels, mini_cluster_data["macro_labels"], bge_macro["labels"]),
        ("micro", micro_labels, mini_cluster_data["micro_labels"], bge_micro["labels"]),
    ):
        agreement[level] = {
            "minilm_consensus_ari": float(adjusted_rand_score(mini_labels, consensus)),
            "bge_consensus_ari": float(adjusted_rand_score(bge_labels, consensus)),
            "minilm_bge_ari": float(adjusted_rand_score(mini_labels, bge_labels)),
            "minilm_consensus_nmi": float(normalized_mutual_info_score(mini_labels, consensus)),
            "bge_consensus_nmi": float(normalized_mutual_info_score(bge_labels, consensus)),
        }
    cluster_metrics = {
        "consensus_macro": {"k": consensus_macro["k"], "chosen": consensus_macro["chosen"], "evaluated": consensus_macro["evaluated"], "stability_ari": macro_stability},
        "consensus_micro": {"k": consensus_micro["k"], "chosen": consensus_micro["chosen"], "evaluated": consensus_micro["evaluated"], "stability_ari": micro_stability},
        "bge_macro": {"k": bge_macro["k"], "chosen": bge_macro["chosen"]},
        "bge_micro": {"k": bge_micro["k"], "chosen": bge_micro["chosen"]},
        "model_agreement": agreement,
    }
    write_json(run_dir / "consensus_cluster_metrics.json", cluster_metrics)

    manifest.update(
        {
            "stage": "stage2_complete",
            "stage2_completed_at": utc_now(),
            "elapsed_seconds_stage2": round(time.time() - started, 2),
            "audit_version": AUDIT_VERSION,
        }
    )
    manifest["models"][MODEL_KIND] = {"id": MODEL_ID, "revision": revision, "device": "cpu"}
    manifest["cluster_metrics"] = cluster_metrics
    manifest["link_graph"] = link_analysis["graph_stats"]
    manifest["stage2_counts"] = {
        "page_audit_rows": len(page_rows),
        "coverage_rows": len(coverage_rows),
        "competing_pair_candidates": len(pairs),
        "merge_review_candidates": sum(1 for pair in pairs if pair["flag"] == "merge_review_candidate"),
        "differentiate_review_candidates": sum(1 for pair in pairs if pair["flag"] == "differentiate_review_candidate"),
        "product_listing_review_pairs_not_merge": sum(1 for pair in pairs if pair["flag"] == "product_listing_review_not_merge"),
        "page_action_counts": dict(sorted(Counter(page["review_action"] for page in page_rows).items())),
        "link_gap_candidates": len(link_analysis["link_gaps"]),
        "calibration_rows_unlabelled": len(calibration_rows),
        "observed_seed_drift_rows_excluded_from_actions": sum(1 for row in coverage_rows if not row["used_for_action"]),
    }
    manifest["coverage_method"] = {
        "status": "uncalibrated_relative_retrieval_not_answer_correctness",
        "combination": "mean of query-specific page percentiles from MiniLM and BGE; raw cosine scores are not averaged across models",
        "high_relative": "both model query percentiles >= 0.80",
        "medium_relative": "mean query percentile >= 0.55",
        "review_gap": "not high relative and no different same-macro page with combined percentile >= 0.75",
        "observed_query_sources": sorted({query["source"] for query in queries if query["kind"] == "observed"}),
        "observed_seed_relevance_gate": "generic seeds allowed; otherwise require a shared normalised non-generic token with the source seed; excluded drift remains in fanout_coverage.csv with used_for_action=false",
        "search_volumes_collected": False,
    }
    write_json(run_dir / "run_manifest.json", manifest)

    generate_outputs(
        run_dir=run_dir,
        manifest=manifest,
        pages=page_rows,
        clusters=cluster_rows,
        pairs=pairs,
        coverage=coverage_rows,
        link_gaps=link_analysis["link_gaps"],
        cluster_link_matrix=link_analysis["cluster_link_matrix"],
        coordinates=umap_coordinates,
    )
    print(f"Stage 2 complete in {manifest['elapsed_seconds_stage2']}s: {run_dir}", flush=True)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("Interrupted", file=sys.stderr)
        raise SystemExit(130)
