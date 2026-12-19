# DealProven semantic SEO and vector-clustering audit

Two runnable Python stages audit the live indexable site with MiniLM and BGE, then produce semantic clusters, query/page evidence, internal-link health and an editorial review brief.

## What it does—and does not claim

- **Does:** measures page/page similarity with two independent embedding models; assigns macro/micro clusters; compares primary-intent fit; retrieves the closest passages for observed and derived fan-out queries; compares semantic clusters with real internal links; produces rewrite, merge-review, differentiation and link-fix candidates.
- **Does not:** estimate search volume/traffic, prove answer correctness, prove cannibalisation, or automatically rewrite/merge/noindex any page.
- Coverage is **uncalibrated relative retrieval** until a person labels `calibration_sample.csv`. Always inspect the evidence passage in `fanout_coverage.csv`.
- `observed` queries come from Google autocomplete and Bing suggestions with a seed, source and collection timestamp. No volume is collected. Off-topic autocomplete seed drift is marked `used_for_action=false` using a deterministic shared-term gate and excluded from rewrite counts. This conservative gate can also exclude a relevant wording variant; the full inventory remains available for review. `internal_heading` queries are site-derived and are reported separately.
- Product pages are leaves. The audit does not require dense product-to-product links or treat product/guide similarity as a merge reason.

## Models

- Stage 1: `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions)
- Stage 2: `BAAI/bge-base-en-v1.5` (768 dimensions; BGE query instruction for queries)

Exact Hugging Face commit revisions are written to `.seo-audit/models.lock.json` and each run's `run_manifest.json`. Inference is CPU-only. Model-specific raw cosine values are never averaged; cross-model consensus uses rank-normalised pairwise similarity and query-specific page percentiles.

## Setup

From the repository root:

```powershell
uv venv .venv-seo --python 3.12
uv pip install --python .venv-seo\Scripts\python.exe -r scripts\seo\requirements.txt
```

For an exact transitive dependency snapshot, use `requirements-lock.txt`. The requirements file includes PyTorch's CPU wheel index; no NVIDIA GPU is needed.

## Run

### Pilot first

A stratified limit sees every template before the product tail:

```powershell
.venv-seo\Scripts\python.exe scripts\seo\01_minilm_audit.py --run-id pilot-01 --limit 70
.venv-seo\Scripts\python.exe scripts\seo\02_bge_audit.py reports\semantic-audit\pilot-01
```

### Full audit

```powershell
.venv-seo\Scripts\python.exe scripts\seo\01_minilm_audit.py --run-id full-01
.venv-seo\Scripts\python.exe scripts\seo\02_bge_audit.py reports\semantic-audit\full-01
```

Open `reports\semantic-audit\<run>\report.html` after Stage 2.

### Optional keyword overrides

Stage 1 writes `keyword_map.csv` with each page's auto-derived primary intent and concise head term. Edit `primary_keyword` or `head_term` as needed, then rerun Stage 1 against the frozen HTML snapshot:

```powershell
.venv-seo\Scripts\python.exe scripts\seo\01_minilm_audit.py `
  --reuse-snapshot reports\semantic-audit\full-01 `
  --keyword-map reports\semantic-audit\full-01\keyword_map.csv
.venv-seo\Scripts\python.exe scripts\seo\02_bge_audit.py reports\semantic-audit\full-01
```

Page embeddings are cached by model revision + content hash, so unchanged pages are not re-embedded. Query changes are embedded separately. Stage 2 refuses stale/mismatched keyword or query artifacts.

Use `--reuse-queries` with `--reuse-snapshot` when you want the exact existing query inventory without calling suggestion endpoints again.

Use `--skip-suggestions` for an offline/derived-only run; the manifest then records that observed query coverage was skipped. Use `--skip-umap` on Stage 2 to omit only the 2D visual coordinates, not any score.

## Corpus and extraction

- The semantic corpus is the **live production sitemap**, frozen at run start with HTML, timestamps and hashes. Local `dist` is not mixed with live pages.
- Primary content is extracted per Astro template. Navigation, footers, share UI, related cards and product grids are excluded from authored-copy embeddings.
- Repeated, digit-normalised blocks are detected per template family. Both full primary text and boilerplate-reduced `specific_text` word counts are retained; embeddings use `specific_text` so shared product copy does not dominate.
- Long pages are split into overlapping word chunks. Page embeddings are normalised means of chunk embeddings; fan-out evidence uses the best matching chunk.
- Utility/legal pages stay in link accounting but are excluded from semantic clusters.
- Paginated product/category/special-offer listings and discovered noindex category pages are fetched as **link-only sources**. They are not embedded, but prevent false orphan findings for products beyond listing page one. Category pagination is crawled to completion; the much larger all-products/offers chains are sampled, with unfetched counts disclosed in `snapshot/unfetched_link_sources.json` and the manifest.

## Cluster and score definitions

- MiniLM and BGE are clustered independently with average-linkage hierarchical cosine clustering.
- The consensus hierarchy uses the mean of the two models' **rank-normalised pairwise similarities**, not raw cross-model cosine averaging.
- Macro and micro cuts are selected from silhouette/stability diagnostics with giant-cluster/singleton penalties. The 2D UMAP map is visual only and never used for scoring. Bootstrap ARI samples are reported for both levels; low-stability clusters are exploratory and must not be treated as merge instructions. Cluster labels are TF-IDF terms from member page titles (brand boilerplate and numeric tokens excluded), not hand-written topic names.
- `primary_intent_fit_percentile`: page-embedding similarity to its editable primary keyword, ranked within the corpus.
- `consensus_cluster_fit_percentile`: within-macro centroid fit, with both models shown separately.
- `consensus_outlier_margin_percentile`: own-cluster similarity minus the nearest other-cluster centroid.
- Query/page coverage uses each query's best passage on each page. For each model, pages are ranked within that query; the two percentiles are then averaged.
- `high_relative_retrieval`: both model percentiles ≥ 0.80. `medium`: mean percentile ≥ 0.55. These are **relative bands, not calibrated answers**.
- Possible overlap combines semantic-neighbour percentile, primary-intent similarity and specific-text four-word-shingle Jaccard. Same-role and page-intent guards separate merge review from differentiation. Product-to-product overlap is recorded as `product_listing_review_not_merge` for catalogue review only; products never receive content merge/rewrite actions.
- Link health uses non-template inlinks, indexable sources, home reachability, cluster-hub reachability, connected components and bridge pages. Listing/card links count separately from editorial contextual links. `fragmented_link_cluster` is only flagged for clusters that contain a semantic hub/editorial member; product-only clusters use `no_editorial_or_category_hub` and are not penalised for lacking product-to-product links. Link-only pagination/listing pages are attached to every cluster they reach through non-template edges (without passing through a semantic page in another cluster), so a paginated category listing can count as a connector even when its root category sits in a different cluster. The largest-component share counts only semantic members in the numerator and denominator; `link_largest_component_semantic_only_share` shows connectivity without link-only pages, exposing dependence on noindex pagination connectors.
- `competing_pairs.csv` stores every candidate pair (semantic neighbours included); the HTML dashboard shows the highest-severity non-neighbour slice. `fanout_coverage.csv` stores all page/query evidence, including seed-drift rows marked `used_for_action=false`.

## Outputs

Every run directory contains:

| File | Purpose |
|---|---|
| `report.html` | Self-contained dashboard: map, page explorer, clusters, coverage, overlaps and links |
| `content_brief.md` | Prioritised editorial/hub review queue plus product-cluster summaries |
| `page_audit.csv` | All component scores, clusters, intent fit, coverage, links and review action |
| `cluster_summary.csv` | Macro/micro labels, cohesion, representatives and link health |
| `competing_pairs.csv` | Two-model pair similarity, intent similarity and text-overlap evidence |
| `fanout_coverage.csv` | Query/page ranks, scores, target passage and alternate covering pages |
| `link_gaps.csv` | Role-aware source→target link candidates |
| `cluster_link_matrix.csv` | Non-template links between macro clusters |
| `keyword_map.csv`, `queries.csv` | Editable intents and provenance-bearing query inventory |
| `calibration_sample.csv` | Unlabelled passages for future human answer-correctness calibration |
| `extraction_qa.csv`, `link_qa_sample.csv` | Parser samples for manual verification |
| `run_manifest.json` | Snapshot/model hashes, cluster agreement/stability, thresholds and errors |

Large HTML snapshots, model downloads and embedding caches live under ignored `.seo-audit/` or the run's `snapshot/` directory. Reports are local audit artifacts and are gitignored. The scripts do not alter Astro content, D1, Cloudflare, deployment configuration or live pages.
