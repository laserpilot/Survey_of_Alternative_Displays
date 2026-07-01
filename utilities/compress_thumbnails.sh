#!/usr/bin/env bash
#
# compress_thumbnails.sh — shrink the video_embed_images/ thumbnails in place.
#
# These are only used as static stand-ins for videos in the PDF build, so they
# don't need to be full resolution. Downscales anything wider/taller than
# MAXPX and re-encodes as quality-Q JPEG, stripping metadata.
#
#   Usage:  ./utilities/compress_thumbnails.sh
#   Env:    MAXPX=1280   Q=82
#
# Requires ImageMagick (`magick`). Files are tracked in git, so `git checkout`
# reverts if you don't like the result.

set -euo pipefail

REPOROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR="$REPOROOT/video_embed_images"
MAXPX="${MAXPX:-1280}"
Q="${Q:-82}"

command -v magick >/dev/null || { echo "ImageMagick (magick) not found" >&2; exit 1; }
[ -d "$DIR" ] || { echo "No $DIR" >&2; exit 1; }

before="$(du -sh "$DIR" | cut -f1)"
echo "Compressing $DIR (max ${MAXPX}px, q${Q}) ..."
magick mogrify -path "$DIR" -resize "${MAXPX}x${MAXPX}>" -quality "$Q" -strip "$DIR"/*.jpg
after="$(du -sh "$DIR" | cut -f1)"
echo "Size: $before -> $after"
