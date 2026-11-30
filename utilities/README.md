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

A PDF can't play video, so each `{% embed %}` is replaced by a still image. The
standalone site (`site/`) uses the same images as click-to-load video posters.
Thumbnails are named after **the video itself**, not its position in a chapter,
so adding, moving or deleting embeds never shifts them:

| Embed URL | Thumbnail |
|---|---|
| YouTube (`watch?v=`, `youtu.be/`, `shorts/`, `embed/`) | `youtube-<11-char id>.jpg` |
| Vimeo | `vimeo-<number>.jpg` |
| anything else | `link-<url slug>.jpg`, e.g. `link-rdotdisplays-com-articles-nissan.jpg` |

The same video embedded in two chapters shares one thumbnail. If a thumbnail is
missing, the PDF build **falls back to just the link** (no broken image) and the
site falls back to YouTube's own poster, so neither ever fails on new embeds.

### Adding a thumbnail for a new embed

1. Run `node utilities/check_thumbnails.mjs`. It lists every embed without a
   thumbnail and the exact filename to save, plus any thumbnails no longer used.
2. Save a ~1280px-wide JPEG under that name in `video_embed_images/`.
   - Easiest: screenshot the video's poster frame.
   - Or try `yt-dlp --skip-download --write-thumbnail --convert-thumbnails jpg -o 'youtube-<id>' <url>`
     (yt-dlp thumbnail fetching is unreliable as of 2026, so manual screenshots are often faster).
3. Optionally run `./utilities/compress_thumbnails.sh` to keep sizes down.

The key is computed in two places that must agree: `thumbKey()` in
`site/src/lib/survey.mjs` and `thumb_key()` in `embed.lua`.

### Known caveats

- **`%`-in-filename assets:** a few GitBook-imported assets have literal `%20`
  in their names and fail to load in weasyprint. Rename the asset (and its
  reference) to fix.
