# The Display Atlas site (prototype)

A standalone Astro site built from this repo's survey chapters and `comparison-tool/displays.js`, read in place. See [ROADMAP.md](ROADMAP.md) for where this is headed.

```sh
cd site
npm install
npm run dev      # http://127.0.0.1:4322
npm run build    # static output in site/dist/
```

## Where things live

| Path | Role |
|---|---|
| `src/content.config.ts` | Loads every chapter listed in `../SUMMARY.md`, converts GitBook syntax, renders the Markdown |
| `src/lib/survey.mjs` | GitBook → HTML conversion (embeds, hints, asset paths, cross-links), routes, chapter sections |
| `src/lib/atlas.mjs` | Reads `displays.js` and the stories, matches each entry to its chapter section, finds similar displays |
| `src/pages/` | Home, chapters (`[...slug]`), `atlas/` (tool, card grid, per-technology pages), `survey/`, `stories/` |
| `public/survey-assets`, `public/thumbs`, `public/atlas-app` | Symlinks to `.gitbook/assets`, `video_embed_images` and `comparison-tool`, so nothing is copied |

Editing a chapter or `displays.js` updates the dev server live. Nothing in `site/` changes how GitBook or the GitHub Pages Atlas behave.
