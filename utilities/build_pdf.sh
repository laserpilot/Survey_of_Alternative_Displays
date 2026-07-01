#!/usr/bin/env bash
#
# build_pdf.sh — build a single PDF from the GitBook sources in one pandoc pass.
#
#   Usage:  ./utilities/build_pdf.sh [output.pdf]
#   Env:    PDF_ENGINE=weasyprint (default) | wkhtmltopdf | tectonic | ...
#           PDF_CSS=path/to/style.css   (optional, weasyprint/HTML engines)
#
#   Requires: pandoc + a PDF engine (weasyprint by default).
#
# How it works: SUMMARY.md gives the chapter order; each chapter is concatenated
# into one temp file with an <!--EMBEDSTEM:stem--> marker in front of it, then
# utilities/embed.lua rewrites {% embed %} tags into thumbnail+link and fixes
# asset paths. No duplicated book tree, no committed build artifacts.

set -euo pipefail

REPOROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export REPOROOT
cd "$REPOROOT"

OUT="${1:-book.pdf}"
PDF_ENGINE="${PDF_ENGINE:-weasyprint}"
FILTER="$REPOROOT/utilities/embed.lua"

command -v pandoc      >/dev/null || { echo "pandoc not found" >&2; exit 1; }
command -v "$PDF_ENGINE" >/dev/null || { echo "PDF engine '$PDF_ENGINE' not found" >&2; exit 1; }

# 1. Chapter order from SUMMARY.md (pandoc de-escapes the links to clean paths).
FILES=()
while IFS= read -r f; do
  [ -n "$f" ] && FILES+=("$f")
done < <(pandoc SUMMARY.md -t html | grep -oE 'href="[^"]+\.md"' | sed -E 's/href="([^"]+)"/\1/')

[ "${#FILES[@]}" -gt 0 ] || { echo "No chapters found in SUMMARY.md" >&2; exit 1; }

# 2. Concatenate with per-chapter stem markers.
COMBINED="$(mktemp -t survey_pdf.XXXXXX)"
trap 'rm -f "$COMBINED"' EXIT
for f in "${FILES[@]}"; do
  if [ ! -f "$f" ]; then echo "  skip (missing): $f" >&2; continue; fi
  stem="$(basename "$f" .md)"
  printf '\n\n<!--EMBEDSTEM:%s-->\n\n' "$stem" >> "$COMBINED"
  cat "$f" >> "$COMBINED"
  printf '\n\n' >> "$COMBINED"
done

# 3. Render. -smart keeps embed quotes straight so the filter can parse them.
#    Defaults to utilities/print.css; override with PDF_CSS=... (or PDF_CSS='' for none).
PDF_CSS="${PDF_CSS-$REPOROOT/utilities/print.css}"
CSS_ARGS=()
[ -n "$PDF_CSS" ] && [ -f "$PDF_CSS" ] && CSS_ARGS=(--css "$PDF_CSS")

echo "Building $OUT from ${#FILES[@]} chapters via $PDF_ENGINE ..."
pandoc "$COMBINED" \
  -f markdown-smart \
  --lua-filter="$FILTER" \
  --toc --toc-depth=2 \
  --metadata title="Survey of Alternative Displays" \
  ${CSS_ARGS[@]+"${CSS_ARGS[@]}"} \
  --pdf-engine="$PDF_ENGINE" \
  -o "$OUT"

echo "Done: $OUT"
