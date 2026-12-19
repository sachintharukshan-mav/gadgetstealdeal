"""Self-contained HTML and Markdown outputs for the semantic audit."""
from __future__ import annotations

import html
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


def pct(value: Any) -> str:
    if value is None or value == "":
        return "—"
    try:
        return f"{float(value) * 100:.1f}%"
    except (TypeError, ValueError):
        return "—"


def num(value: Any, digits: int = 3) -> str:
    if value is None or value == "":
        return "—"
    try:
        return f"{float(value):.{digits}f}"
    except (TypeError, ValueError):
        return "—"


def md_escape(text: Any) -> str:
    return str(text or "").replace("|", "\\|").replace("\n", " ").strip()


def build_content_brief(
    manifest: dict[str, Any],
    pages: list[dict[str, Any]],
    clusters: list[dict[str, Any]],
    pairs: list[dict[str, Any]],
    coverage: list[dict[str, Any]],
    link_gaps: list[dict[str, Any]],
) -> str:
    actionable = [
        page for page in pages
        if page.get("role") != "leaf" and page.get("review_action") not in {"keep_monitor", "excluded_utility_or_noindex"}
    ]
    actionable.sort(key=lambda row: (row.get("review_priority_tier") or 9, -(row.get("observed_review_gaps") or 0), row["url"]))
    detailed_urls = {page["url"] for page in actionable}
    coverage_by_url: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in coverage:
        if (
            row["page_url"] in detailed_urls
            and row["query_kind"] in {"observed", "internal_heading", "editorial_facet", "category_facet"}
            and (row["query_kind"] != "observed" or row.get("used_for_action", True))
        ):
            coverage_by_url[row["page_url"]].append(row)
    pairs_by_url: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for pair in pairs:
        if pair["flag"] == "semantic_neighbour":
            continue
        if pair["left_url"] in detailed_urls:
            pairs_by_url[pair["left_url"]].append(pair)
        if pair["right_url"] in detailed_urls:
            pairs_by_url[pair["right_url"]].append(pair)
    links_by_target: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in link_gaps:
        links_by_target[row["target_url"]].append(row)

    counts = manifest.get("stage2_counts", {})
    cluster_metrics = manifest.get("cluster_metrics", {})

    def ari_summary(values: Any) -> str:
        numbers = [float(value) for value in (values or [])]
        if not numbers:
            return "not computed"
        return f"mean {sum(numbers) / len(numbers):.3f}, range {min(numbers):.3f}–{max(numbers):.3f}"

    def size_summary(field: str) -> str:
        sizes = Counter(page.get(field) for page in pages if page.get(field))
        if not sizes:
            return "not computed"
        total = sum(sizes.values())
        largest = max(sizes.values())
        singletons = sum(1 for size in sizes.values() if size == 1)
        return f"largest {largest} ({largest / total * 100:.1f}%), singletons {singletons}/{len(sizes)}"

    lines = [
        "# DealProven semantic SEO content brief",
        "",
        f"Generated: {manifest.get('stage2_completed_at', manifest.get('created_at', ''))}",
        f"Run: `{manifest.get('run_id', '')}`",
        "",
        "## Read this before acting",
        "",
        "- This is an evidence-ranked **review queue**, not an instruction to rewrite or redirect pages automatically.",
        "- MiniLM and BGE similarities measure semantic proximity. They do not prove rankings, search demand, answer correctness or cannibalisation.",
        "- Observed fan-out queries come from live autocomplete/suggestion endpoints and have no search-volume claim. Off-topic seed drift is retained in the CSV but excluded from rewrite counts. Internal-heading queries describe your own site's sub-intents.",
        "- Coverage bands are relative retrieval ranks within this corpus. Inspect the quoted passage before calling anything covered or missing.",
        "- Product pages are leaves. They are not penalised for lacking dense product-to-product links, and product/guide similarity is not a merge reason.",
        "",
        "## Run summary",
        "",
        f"- Pages audited: **{len(pages)}**",
        f"- Macro clusters: **{manifest.get('cluster_metrics', {}).get('consensus_macro', {}).get('k', '—')}**; micro clusters: **{manifest.get('cluster_metrics', {}).get('consensus_micro', {}).get('k', '—')}**",
        f"- Bootstrap ARI: **macro {ari_summary(cluster_metrics.get('consensus_macro', {}).get('stability_ari'))}**; **micro {ari_summary(cluster_metrics.get('consensus_micro', {}).get('stability_ari'))}**. Treat low-stability clusters as exploratory, not merge instructions.",
        f"- Cluster sizes: macro **{size_summary('macro_cluster')}**; micro **{size_summary('micro_cluster')}**. Singleton clusters are niche/outlier groups, not merge targets.",
        f"- Coverage rows: **{counts.get('coverage_rows', 0):,}**",
        f"- Merge-review candidates: **{counts.get('merge_review_candidates', 0):,}**; differentiation candidates: **{counts.get('differentiate_review_candidates', 0):,}**; product-listing similarity pairs (catalogue review, not merge): **{counts.get('product_listing_review_pairs_not_merge', 0):,}**",
        f"- Link-gap candidates: **{counts.get('link_gap_candidates', 0):,}**",
        f"- Observed queries in inventory: **{manifest.get('counts', {}).get('observed_queries', 0):,}**",
        f"- Seed-drift coverage rows excluded from actions: **{counts.get('observed_seed_drift_rows_excluded_from_actions', 0):,}** (conservative shared-term gate; review false negatives in the CSV).",
        "",
        "## Priority order",
        "",
        "1. Fix verified-looking structural link gaps and unreachable pages.",
        "2. Manually review same-role, same-intent merge candidates.",
        "3. Review editorial/hub pages with observed-query gaps.",
        "4. Differentiate overlapping intents and repair weak cluster fit.",
        "5. Review product facets at cluster level rather than rewriting thousands of listings.",
        "",
        "## Cluster link health",
        "",
        "| Cluster | Members | Label | Orphans | No hub path | Connected (all sources) | Connected (semantic only) | Flags |",
        "|---|---:|---|---:|---:|---:|---:|---|",
    ]
    macro_clusters = [row for row in clusters if row["level"] == "macro"]
    macro_clusters.sort(key=lambda row: (len(row.get("link_health_flags", [])), row.get("link_orphan_members", 0)), reverse=True)
    for row in macro_clusters:
        lines.append(
            f"| {row['cluster_id']} | {row['member_count']} | {md_escape(row['label'])} | {row.get('link_orphan_members', 0)} | {row.get('link_members_without_hub_path', 0)} | {pct(row.get('link_largest_component_share'))} | {pct(row.get('link_largest_component_semantic_only_share'))} | {md_escape(', '.join(row.get('link_health_flags', [])) or 'none flagged')} |"
        )

    lines.extend(["", "## Editorial and hub review queue", ""])
    if not actionable:
        lines.append("No editorial or hub pages crossed the review rules. Inspect the continuous scores in `page_audit.csv` before concluding no work is needed.")
    for index, page in enumerate(actionable[:140], 1):
        lines.extend(
            [
                f"### {index}. [Tier {page.get('review_priority_tier')}] {page['review_action']} — {page['title']}",
                "",
                f"**URL:** {page['url']}",
                "",
                f"**Role/intent:** {page['page_type']} · `{md_escape(page.get('primary_keyword'))}`",
                "",
                f"**Cluster:** {page.get('macro_cluster')} ({md_escape(page.get('macro_cluster_label'))}) → {page.get('micro_cluster')} ({md_escape(page.get('micro_cluster_label'))})",
                "",
                "**Evidence**",
                "",
                f"- Intent-fit percentile: **{pct(page.get('primary_intent_fit_percentile'))}** (MiniLM {num(page.get('minilm_primary_intent_similarity'))}, BGE {num(page.get('bge_primary_intent_similarity'))}).",
                f"- Cluster-fit percentile: **{pct(page.get('consensus_cluster_fit_percentile'))}**; outlier-margin percentile: **{pct(page.get('consensus_outlier_margin_percentile'))}**.",
                f"- Indexable non-template inlinks: **{page.get('inlinks_indexable', 0)}**; contextual: **{page.get('inlinks_content', 0)}**; home distance: **{page.get('home_link_distance') if page.get('home_link_distance') is not None else 'unreachable'}**; cluster-hub distance: **{page.get('cluster_hub_distance') if page.get('cluster_hub_distance') is not None else 'none'}**.",
                f"- Specific words: **{page.get('word_count_specific', 0)}** of {page.get('word_count_full', 0)} extracted words; boilerplate removed: **{pct(page.get('boilerplate_ratio'))}**.",
                f"- Relative coverage: **{page.get('coverage_high_relative', 0)} high / {page.get('coverage_medium_relative', 0)} medium / {page.get('coverage_low_relative', 0)} low**. Observed review gaps: **{page.get('observed_review_gaps', 0)}** of {page.get('observed_total', 0)} observed queries.",
                "",
            ]
        )
        page_links = links_by_target.get(page["url"], [])
        if page_links:
            lines.append("**Link candidates to inspect first**")
            lines.append("")
            for link in page_links[:4]:
                lines.append(f"- `{link['reason']}`: {link['source_url']} → this page; suggested anchor concept: “{md_escape(link.get('suggested_anchor'))}”.")
            lines.append("")
        page_pairs = pairs_by_url.get(page["url"], [])[:5]
        if page_pairs:
            lines.extend([
                "**Overlap evidence (not proof of cannibalisation)**",
                "",
                "| Flag | Other page | Semantic percentile | Intent percentile | Text Jaccard |",
                "|---|---|---:|---:|---:|",
            ])
            for pair in page_pairs:
                other = pair["right_url"] if pair["left_url"] == page["url"] else pair["left_url"]
                lines.append(f"| {pair['flag']} | {other} | {pct(pair['semantic_overlap_percentile'])} | {pct(pair['intent_similarity_percentile'])} | {num(pair['specific_text_4gram_jaccard'])} |")
            lines.append("")
        gaps = [row for row in coverage_by_url.get(page["url"], []) if row["review_signal"] != "strong_target_relative_match"]
        gaps.sort(key=lambda row: (row["query_kind"] != "observed", row["combined_query_percentile"]))
        if gaps:
            lines.extend([
                "**Fan-out passages to review**",
                "",
                "| Query | Source | Target percentile | Signal | Best same-cluster page |",
                "|---|---|---:|---|---|",
            ])
            for row in gaps[:10]:
                lines.append(f"| {md_escape(row['query'])} | {row['query_source']} | {pct(row['combined_query_percentile'])} | {row['review_signal']} | {row['cluster_best_url']} |")
            lines.extend(["", f"Closest BGE passage on the target page for “{md_escape(gaps[0]['query'])}”:"])
            lines.append("")
            lines.append("> " + md_escape(gaps[0]["best_bge_passage"]))
            lines.append("")
        lines.append("**Recommended review action**")
        lines.append("")
        action = page["review_action"]
        if action == "link_fix_review":
            lines.append("- Verify the inlink/reachability evidence against the rendered page. Add the missing hub or contextual link if the page should remain indexable; do not manufacture product-to-product links.")
        elif action == "merge_review_candidate":
            lines.append("- Compare the paired pages manually. Merge only if they truly serve the same intent and role; preserve unique sections, choose the survivor using real performance data where available, and update links/redirects only after approval.")
        elif action == "differentiate_review_candidate":
            lines.append("- Keep complementary pages separate. Clarify the primary intent, title/H1 and internal anchors so each page has a distinct reason to exist.")
        elif action == "rewrite_expand_observed_coverage_review":
            lines.append("- Review the observed queries above. If another page already covers a query strongly, improve the link to it rather than duplicating content. Add a section only where the target page has no adequate passage and the query fits its intent.")
        elif action == "product_facet_review_cluster_level":
            lines.append("- Review this at template/cluster level. Check whether missing facets reflect unavailable catalogue data or a genuine template gap; do not hand-rewrite similar listings one by one.")
        else:
            lines.append("- Review the intent, outlier and coverage evidence. Rewrite or retarget only if the page's actual purpose and excerpts support that decision.")
        lines.append("")

    product_pages = [page for page in pages if page.get("page_type") == "product"]
    product_by_cluster: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for page in product_pages:
        product_by_cluster[page["macro_cluster"]].append(page)
    lines.extend([
        "## Product-cluster review summary",
        "",
        "Detailed product scores remain in `page_audit.csv`; this table intentionally avoids generating thousands of speculative rewrite briefs.",
        "",
        "| Cluster | Products | Facet-review flags | Non-template inlink orphans | Median specific words |",
        "|---|---:|---:|---:|---:|",
    ])
    product_rows = []
    for cluster_id, members in product_by_cluster.items():
        words = sorted(member.get("word_count_specific", 0) for member in members)
        product_rows.append((cluster_id, members, words[len(words) // 2] if words else 0))
    product_rows.sort(key=lambda item: (sum(1 for member in item[1] if member["review_action"] == "product_facet_review_cluster_level"), sum(1 for member in item[1] if member.get("inlinks_non_template", 0) == 0)), reverse=True)
    for cluster_id, members, median_words in product_rows[:40]:
        lines.append(f"| {cluster_id} | {len(members)} | {sum(1 for member in members if member['review_action'] == 'product_facet_review_cluster_level')} | {sum(1 for member in members if member.get('inlinks_non_template', 0) == 0)} | {median_words} |")

    lines.extend([
        "",
        "## Files and verification",
        "",
        "- `page_audit.csv`: every page, all component scores and review action.",
        "- `cluster_summary.csv`: macro/micro labels, cohesion, representatives and link health.",
        "- `competing_pairs.csv`: pair-level two-model, intent and text-overlap evidence.",
        "- `fanout_coverage.csv`: query/page scores, ranks, best passages and alternate covering pages.",
        "- `link_gaps.csv`: role-aware link candidates.",
        "- `calibration_sample.csv`: unlabelled sample for human answer-correctness calibration. Do not interpret relative bands as calibrated answers until this is reviewed.",
        "- `extraction_qa.csv` and `link_qa_sample.csv`: samples for checking the parser against rendered pages.",
        "- `run_manifest.json`: snapshot/model hashes, thresholds, stability, agreement and limitations.",
        "",
    ])
    return "\n".join(lines)


def json_default(value: Any) -> Any:
    if hasattr(value, "item"):
        return value.item()
    if hasattr(value, "tolist"):
        return value.tolist()
    return str(value)


def json_script(data: Any) -> str:
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"), default=json_default).replace("</", "<\\/")


def build_html(
    manifest: dict[str, Any],
    pages: list[dict[str, Any]],
    clusters: list[dict[str, Any]],
    pairs: list[dict[str, Any]],
    coverage: list[dict[str, Any]],
    link_gaps: list[dict[str, Any]],
    cluster_link_matrix: list[dict[str, Any]],
    coordinates: Any,
    brief: str,
) -> str:
    semantic_pages = [page for page in pages if page.get("macro_cluster")]
    page_data = []
    for index, page in enumerate(semantic_pages):
        point = coordinates[index] if coordinates is not None else [None, None]
        page_data.append(
            {
                "url": page["url"], "title": page["title"], "type": page["page_type"],
                "primary_keyword": page.get("primary_keyword", ""),
                "macro": page["macro_cluster"], "macroLabel": page["macro_cluster_label"],
                "micro": page["micro_cluster"], "x": point[0], "y": point[1],
                "intent": page.get("primary_intent_fit_percentile"), "fit": page.get("consensus_cluster_fit_percentile"),
                "margin": page.get("consensus_outlier_margin_percentile"), "inlinks": page.get("inlinks_indexable", 0),
                "homeDistance": page.get("home_link_distance"), "hubDistance": page.get("cluster_hub_distance"),
                "high": page.get("coverage_high_relative", 0), "medium": page.get("coverage_medium_relative", 0),
                "low": page.get("coverage_low_relative", 0), "observedGaps": page.get("observed_review_gaps", 0),
                "action": page["review_action"], "tier": page.get("review_priority_tier"),
                "nearestMini": page.get("minilm_nearest_url"), "nearestMiniSim": page.get("minilm_nearest_similarity"),
                "nearestBge": page.get("bge_nearest_url"), "nearestBgeSim": page.get("bge_nearest_similarity"),
                "specificWords": page.get("word_count_specific"), "boilerplate": page.get("boilerplate_ratio"),
            }
        )
    coverage_view = sorted(
        [
            row for row in coverage
            if (row["review_signal"] != "strong_target_relative_match" or row["page_type"] != "product")
            and (row["query_kind"] != "observed" or row.get("used_for_action", True))
        ],
        key=lambda row: (row["query_kind"] != "observed", row["combined_query_percentile"]),
    )[:3500]
    overlap_view = [row for row in pairs if row["flag"] != "semantic_neighbour"][:800]
    cluster_view = sorted(clusters, key=lambda row: (row["level"] != "macro", row["cluster_id"]))
    summary = {
        "run": manifest.get("run_id"), "created": manifest.get("stage2_completed_at"),
        "pages": len(pages), "semanticPages": len(semantic_pages),
        "observedQueries": manifest.get("counts", {}).get("observed_queries", 0),
        "macroK": manifest.get("cluster_metrics", {}).get("consensus_macro", {}).get("k"),
        "microK": manifest.get("cluster_metrics", {}).get("consensus_micro", {}).get("k"),
        "coverageRows": len(coverage), "linkGaps": len(link_gaps),
        "mergeCandidates": sum(1 for row in pairs if row["flag"] == "merge_review_candidate"),
        "differentiateCandidates": sum(1 for row in pairs if row["flag"] == "differentiate_review_candidate"),
        "productListingPairs": manifest.get("stage2_counts", {}).get("product_listing_review_pairs_not_merge", 0),
        "seedDriftExcluded": manifest.get("stage2_counts", {}).get("observed_seed_drift_rows_excluded_from_actions", 0),
        "macroStability": manifest.get("cluster_metrics", {}).get("consensus_macro", {}).get("stability_ari", []),
        "microStability": manifest.get("cluster_metrics", {}).get("consensus_micro", {}).get("stability_ari", []),
        "modelAgreement": manifest.get("cluster_metrics", {}).get("model_agreement", {}),
    }

    css = """
:root{color-scheme:dark;--bg:#0d1117;--panel:#151b24;--panel2:#1c2430;--text:#e8edf4;--muted:#9aa8ba;--line:#2a3544;--blue:#69a8ff;--green:#5bd9a3;--amber:#ffc76a;--red:#ff8585}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.5 ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}header{padding:28px 32px 18px;border-bottom:1px solid var(--line);background:linear-gradient(135deg,#162236,#0d1117)}h1{margin:0 0 6px;font-size:28px}h2{margin:0 0 16px;font-size:20px}h3{font-size:16px}.muted{color:var(--muted)}.warning{color:var(--amber)}nav{display:flex;gap:6px;flex-wrap:wrap;padding:12px 32px;background:var(--panel);position:sticky;top:0;z-index:5;border-bottom:1px solid var(--line)}button,.button{border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:7px;padding:8px 12px;cursor:pointer}button.active,button:hover{background:#263752;border-color:#47678f}main{padding:24px 32px 60px;max-width:1800px;margin:auto}.tab{display:none}.tab.active{display:block}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px;margin-bottom:22px}.card,.panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px}.card b{display:block;font-size:25px}.card span{color:var(--muted)}.panel{margin:14px 0;overflow:auto}.notice{border-left:3px solid var(--amber);padding:12px 16px;background:#2a2316;border-radius:5px;margin:14px 0}.grid2{display:grid;grid-template-columns:1.5fr 1fr;gap:14px}@media(max-width:900px){.grid2{grid-template-columns:1fr}main{padding:16px}header,nav{padding-left:16px;padding-right:16px}}input,select{background:#0e141d;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:9px 11px;min-width:210px;margin:0 8px 10px 0}table{border-collapse:collapse;width:100%;font-size:12px}th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line);vertical-align:top}th{position:sticky;top:0;background:var(--panel2);z-index:1}tr:hover td{background:#192230}td.url{max-width:390px;overflow-wrap:anywhere}.badge{display:inline-block;padding:2px 6px;border-radius:5px;background:#263752;color:#cfe2ff;font-size:11px}.badge.warn{background:#493a1e;color:#ffd993}.badge.high{background:#173e32;color:#8ff0c5}.badge.low{background:#462629;color:#ffadad}#mapCanvas{display:block;width:100%;height:650px;background:#0b1017;border:1px solid var(--line);border-radius:8px;cursor:crosshair}#mapDetail{max-height:650px;overflow:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}.small{font-size:12px}.scroll{max-height:720px;overflow:auto}.passage{max-width:480px;color:var(--muted)}
"""
    js = """
const DATA={summary:SUMMARY,pages:PAGES,clusters:CLUSTERS,coverage:COVERAGE,pairs:PAIRS,links:LINKS,matrix:MATRIX};
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const pct=v=>v==null?'—':(Number(v)*100).toFixed(1)+'%';const nm=v=>v==null?'—':Number(v).toFixed(3);const link=u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`;
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#'+b.dataset.tab).classList.add('active');if(b.dataset.tab==='map')drawMap();});
function badge(v){let cls=/high|keep/.test(v)?'high':/low|merge|link_fix/.test(v)?'low':/medium|review|differentiate/.test(v)?'warn':'';return `<span class="badge ${cls}">${esc(v)}</span>`}
function table(el,rows,cols,limit=300){const shown=rows.slice(0,limit);el.innerHTML=`<p class="muted">Showing ${shown.length.toLocaleString()} of ${rows.length.toLocaleString()} rows. Full evidence is in the CSV files.</p><div class="scroll"><table><thead><tr>${cols.map(c=>`<th>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${shown.map(r=>'<tr>'+cols.map(c=>`<td class="${c[2]||''}">${c[1](r)}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`}
function renderPages(){const q=$('#pageSearch').value.toLowerCase(),a=$('#pageAction').value,c=$('#pageCluster').value;const rows=DATA.pages.filter(p=>(!q||(p.title+' '+p.url+' '+p.primary_keyword).toLowerCase().includes(q))&&(!a||p.action===a)&&(!c||p.macro===c));table($('#pageTable'),rows,[['Page',r=>link(r.url),'url'],['Type',r=>esc(r.type)],['Macro',r=>esc(r.macro+' '+r.macroLabel)],['Intent',r=>pct(r.intent)],['Fit',r=>pct(r.fit)],['Inlinks',r=>r.inlinks],['Coverage H/M/L',r=>`${r.high}/${r.medium}/${r.low}`],['Observed gaps',r=>r.observedGaps],['Action',r=>badge(r.action)]],500)}
const actions=[...new Set(DATA.pages.map(p=>p.action))].sort(),clusters=[...new Set(DATA.pages.map(p=>p.macro))].sort();$('#pageAction').innerHTML='<option value="">All actions</option>'+actions.map(x=>`<option>${esc(x)}</option>`).join('');$('#pageCluster').innerHTML='<option value="">All macro clusters</option>'+clusters.map(x=>`<option>${esc(x)}</option>`).join('');$('#pageSearch').oninput=renderPages;$('#pageAction').onchange=renderPages;$('#pageCluster').onchange=renderPages;renderPages();
table($('#clusterTable'),DATA.clusters,[['Cluster',r=>esc(r.cluster_id)],['Label',r=>esc(r.label)],['Members',r=>r.member_count],['Products',r=>r.product_count],['Editorial',r=>r.editorial_count],['MiniLM cohesion',r=>nm(r.mean_minilm_centroid_sim)],['BGE cohesion',r=>nm(r.mean_bge_centroid_sim)],['Orphans',r=>r.link_orphan_members??'—'],['Hub reach',r=>pct(r.link_hub_reach_share)],['Connected (all)',r=>pct(r.link_largest_component_share)],['Connected (semantic)',r=>pct(r.link_largest_component_semantic_only_share)],['Flags',r=>esc((r.link_health_flags||[]).join(', '))]],500);
function renderCoverage(){const q=$('#coverageSearch').value.toLowerCase(),kind=$('#coverageKind').value;const rows=DATA.coverage.filter(r=>(!q||(r.query+' '+r.page_url).toLowerCase().includes(q))&&(!kind||r.query_kind===kind));table($('#coverageTable'),rows,[['Page',r=>link(r.page_url),'url'],['Query',r=>esc(r.query)],['Source',r=>esc(r.query_source)],['MiniLM %',r=>pct(r.minilm_query_percentile)],['BGE %',r=>pct(r.bge_query_percentile)],['Band',r=>badge(r.relative_retrieval_band)],['Signal',r=>badge(r.review_signal)],['Cluster best',r=>link(r.cluster_best_url),'url'],['Target passage',r=>`<span class="passage">${esc(r.best_bge_passage)}</span>`]],400)}
$('#coverageSearch').oninput=renderCoverage;$('#coverageKind').onchange=renderCoverage;renderCoverage();
table($('#pairTable'),DATA.pairs,[['Flag',r=>badge(r.flag)],['Left',r=>link(r.left_url),'url'],['Right',r=>link(r.right_url),'url'],['Semantic %',r=>pct(r.semantic_overlap_percentile)],['Intent %',r=>pct(r.intent_similarity_percentile)],['MiniLM',r=>nm(r.minilm_similarity)],['BGE',r=>nm(r.bge_similarity)],['Text Jaccard',r=>nm(r.specific_text_4gram_jaccard)]],500);
table($('#linkTable'),DATA.links,[['Source',r=>link(r.source_url),'url'],['Target',r=>link(r.target_url),'url'],['Reason',r=>esc(r.reason)],['Path before',r=>r.path_length_before??'none'],['Suggested anchor',r=>esc(r.suggested_anchor)]],500);
table($('#matrixTable'),DATA.matrix,[['Source cluster',r=>esc(r.source_cluster)],['Target cluster',r=>esc(r.target_cluster)],['Non-template links',r=>r.non_template_links]],500);
let scale=1,offsetX=0,offsetY=0,points=[];function drawMap(){const canvas=$('#mapCanvas');if(!canvas||!DATA.pages.length||DATA.pages[0].x==null)return;const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const xs=DATA.pages.map(p=>p.x),ys=DATA.pages.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),pad=35,w=rect.width-2*pad,h=rect.height-2*pad;points=DATA.pages.map(p=>({p,x:pad+(p.x-minX)/(maxX-minX||1)*w,y:rect.height-pad-(p.y-minY)/(maxY-minY||1)*h}));ctx.clearRect(0,0,rect.width,rect.height);for(const pt of points){const id=parseInt(pt.p.macro.split('-')[1])||0;ctx.fillStyle=`hsl(${(id*137.508)%360} 62% 62% / .72)`;ctx.beginPath();ctx.arc(pt.x,pt.y,pt.p.type==='product'?2.2:4.2,0,Math.PI*2);ctx.fill();}canvas.onmousemove=e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,dist=100;for(const pt of points){const d=(pt.x-x)**2+(pt.y-y)**2;if(d<dist){dist=d;best=pt}}if(best){canvas.title=best.p.title+String.fromCharCode(10)+best.p.url;canvas.dataset.selected=best.p.url}};canvas.onclick=()=>{const p=DATA.pages.find(x=>x.url===canvas.dataset.selected);if(!p)return;$('#mapDetail').innerHTML=`<h3>${esc(p.title)}</h3><p>${link(p.url)}</p><p>${esc(p.macro)} · ${esc(p.macroLabel)}<br>${esc(p.micro)}</p><dl><dt>Intent fit</dt><dd>${pct(p.intent)}</dd><dt>Cluster fit</dt><dd>${pct(p.fit)}</dd><dt>Indexable inlinks</dt><dd>${p.inlinks}</dd><dt>Action</dt><dd>${badge(p.action)}</dd><dt>Nearest MiniLM</dt><dd>${link(p.nearestMini)} (${nm(p.nearestMiniSim)})</dd><dt>Nearest BGE</dt><dd>${link(p.nearestBge)} (${nm(p.nearestBgeSim)})</dd></dl>`}}
"""
    js = js.replace("SUMMARY", json_script(summary)).replace("PAGES", json_script(page_data)).replace("CLUSTERS", json_script(cluster_view)).replace("COVERAGE", json_script(coverage_view)).replace("PAIRS", json_script(overlap_view)).replace("LINKS", json_script(link_gaps)).replace("MATRIX", json_script(cluster_link_matrix))
    overview_cards = "".join(
        f"<div class='card'><b>{html.escape(str(value))}</b><span>{html.escape(label)}</span></div>"
        for label, value in [
            ("Pages in audit", summary["pages"]), ("Semantic pages", summary["semanticPages"]),
            ("Macro clusters", summary["macroK"]), ("Micro clusters", summary["microK"]),
            ("Observed queries", summary["observedQueries"]), ("Coverage rows", f"{summary['coverageRows']:,}"),
            ("Merge-review candidates", summary["mergeCandidates"]), ("Differentiate candidates", summary["differentiateCandidates"]),
            ("Product-listing pairs", summary["productListingPairs"]), ("Link-gap candidates", summary["linkGaps"]),
        ]
    )
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DealProven semantic SEO audit</title><style>{css}</style></head><body>
<header><h1>DealProven semantic SEO & vector-clustering audit</h1><div class="muted">Run {html.escape(str(summary['run']))} · {html.escape(str(summary['created']))} · MiniLM + BGE · live frozen snapshot</div></header>
<nav><button class="active" data-tab="overview">Overview</button><button data-tab="map">Semantic map</button><button data-tab="pages">Pages</button><button data-tab="clusters">Clusters</button><button data-tab="coverage">Fan-out coverage</button><button data-tab="overlap">Overlap</button><button data-tab="links">Internal links</button><button data-tab="brief">Content brief</button></nav>
<main><section id="overview" class="tab active"><div class="cards">{overview_cards}</div><div class="notice"><b>Interpretation limit:</b> these are semantic and link-graph review signals, not traffic estimates, proof of cannibalisation, or calibrated answer correctness. Observed autocomplete queries have no volume claim. Always inspect the evidence passage before editing.</div><div class="grid2"><div class="panel"><h2>Model and clustering validation</h2><pre>{html.escape(json.dumps({'stability':{'macro':summary['macroStability'],'micro':summary['microStability']},'agreement':summary['modelAgreement'],'coverage':manifest.get('coverage_method')},indent=2))}</pre></div><div class="panel"><h2>Deliverables</h2><p><a href="content_brief.md">content_brief.md</a></p><p><a href="page_audit.csv">page_audit.csv</a> · <a href="cluster_summary.csv">cluster_summary.csv</a></p><p><a href="competing_pairs.csv">competing_pairs.csv</a> · <a href="fanout_coverage.csv">fanout_coverage.csv</a></p><p><a href="link_gaps.csv">link_gaps.csv</a> · <a href="calibration_sample.csv">calibration_sample.csv</a></p><p><a href="run_manifest.json">run_manifest.json</a></p></div></div></section>
<section id="map" class="tab"><h2>Consensus semantic map</h2><p class="muted">UMAP is visual only; scores use full embeddings. Larger points are editorial/hub pages. Hover and click a point for evidence.</p><div class="grid2"><canvas id="mapCanvas" aria-label="Consensus semantic map of audited pages"></canvas><div id="mapDetail" class="panel"><h3>Select a page</h3><p class="muted">Click a point on the map.</p></div></div></section>
<section id="pages" class="tab"><h2>Page explorer</h2><input id="pageSearch" placeholder="Filter title or URL"><select id="pageAction"></select><select id="pageCluster"></select><div id="pageTable" class="panel"></div></section>
<section id="clusters" class="tab"><h2>Macro and micro clusters</h2><div id="clusterTable" class="panel"></div></section>
<section id="coverage" class="tab"><h2>Fan-out query coverage evidence</h2><p class="warning">Relative retrieval is not answer correctness. Use the target passage and alternate page before deciding whether to expand or link.</p><input id="coverageSearch" placeholder="Filter page or query"><select id="coverageKind"><option value="">All query kinds</option><option value="observed">observed</option><option value="internal_heading">internal_heading</option><option value="product_facet">product_facet</option><option value="editorial_facet">editorial_facet</option><option value="category_facet">category_facet</option><option value="site_anchor">site_anchor</option></select><div id="coverageTable" class="panel"></div></section>
<section id="overlap" class="tab"><h2>Possible query overlap</h2><p class="muted">Not a cannibalisation claim. Merge flags require same-role evidence; product/guide relationships should remain complementary.</p><div id="pairTable" class="panel"></div></section>
<section id="links" class="tab"><h2>Role-aware internal-link gaps</h2><div id="linkTable" class="panel"></div><h2>Cluster-to-cluster non-template links</h2><div id="matrixTable" class="panel"></div></section>
<section id="brief" class="tab"><h2>Content brief</h2><p><a href="content_brief.md">Open the Markdown brief</a></p><div class="panel"><pre>{html.escape(brief)}</pre></div></section></main><script>{js}</script></body></html>"""


def generate_outputs(
    run_dir: Path,
    manifest: dict[str, Any],
    pages: list[dict[str, Any]],
    clusters: list[dict[str, Any]],
    pairs: list[dict[str, Any]],
    coverage: list[dict[str, Any]],
    link_gaps: list[dict[str, Any]],
    cluster_link_matrix: list[dict[str, Any]],
    coordinates: Any,
) -> None:
    brief = build_content_brief(manifest, pages, clusters, pairs, coverage, link_gaps)
    (run_dir / "content_brief.md").write_text(brief, encoding="utf-8")
    report = build_html(manifest, pages, clusters, pairs, coverage, link_gaps, cluster_link_matrix, coordinates, brief)
    (run_dir / "report.html").write_text(report, encoding="utf-8")
