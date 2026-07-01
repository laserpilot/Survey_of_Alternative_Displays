# Utilities — building a PDF

The book lives as GitBook-flavored Markdown. This folder turns it into a single
PDF in **one pandoc pass** — no duplicated book tree, no committed build
artifacts (the old multi-script pipeline that did that has been retired).

## Build

```bash
./utilities/build_pdf.sh            # -> book.pdf
./utilities/build_pdf.sh out.pdf    # custom output path
```

Requires [`pandoc`](https://pandoc.org) and a PDF engine (default
[`weasyprint`](https://weasyprint.org)). Override the engine or add CSS:

```bash
PDF_ENGINE=wkhtmltopdf ./utilities/build_pdf.sh
PDF_CSS=utilities/print.css ./utilities/build_pdf.sh   # optional styling
```

### How it works

1. `build_pdf.sh` reads `SUMMARY.md` for chapter order, concatenates the
   chapters into one temp file, and tags each with an `<!--EMBEDSTEM:stem-->`
   comment.
2. `embed.lua` (a pandoc Lua filter) then:
   - rewrites `{% embed url="..." %}` → a thumbnail image + link,
   - strips `{% hint %}` / `{% endhint %}` / `{% endembed %}` marker lines,
   - makes all `.gitbook/assets/...` image paths absolute.
3. pandoc renders the result to PDF.

## Thumbnails (`../video_embed_images/`)

A PDF can't play video, so each `{% embed %}` is replaced by a still image.
Thumbnails are looked up by **source filename + embed order**:

```
video_embed_images/<md-stem>_<n>.jpg
```

e.g. the 2nd embed in `alternative-displays/transparent.md` →
`transparent_2.jpg`. If a thumbnail is missing, the build **falls back to just
the link** (no broken image), so it never fails on new embeds.

### Adding a thumbnail for a new embed

1. Figure out its index `n` (its position among `{% embed %}` tags in that file).
2. Save a ~1280px-wide JPEG as `video_embed_images/<md-stem>_<n>.jpg`.
   - Easiest: screenshot the video's poster frame.
   - Or try `yt-dlp --skip-download --write-thumbnail -o '<md-stem>_<n>' <url>`
     then convert to `.jpg` (note: yt-dlp thumbnail fetching is unreliable as of
     2026, so manual screenshots are often faster).
3. Optionally run `./utilities/compress_thumbnails.sh` to keep sizes down.

### Known caveats

- **Basename collisions:** thumbnails are keyed by filename only, so multiple
  `overview.md` files share the `overview_*` namespace. Fine as long as those
  files have no (or identical) embeds; rename thumbnails if it ever bites.
- **Index drift:** inserting an embed in the *middle* of a file shifts the
  indices of later embeds, so their thumbnails will mismatch until renamed.
- **`%`-in-filename assets:** a few GitBook-imported assets have literal `%20`
  in their names and fail to load in weasyprint. Rename the asset (and its
  reference) to fix.
