# The Display Atlas: standalone site roadmap

**Status (2026-11-29):** local prototype only. It's `noindex`, has no domain and isn't deployed. It builds all 117 pages from the live repo content in about 1.3 seconds.

The goal is to turn the Survey of Alternative Displays and the Display Atlas into one destination with its own domain. The Tech Almanac and other sites link to it, but it doesn't live inside them.

## What the prototype already does

- **Reads the content in place.** The chapters (repo-root Markdown, ordered by `SUMMARY.md`) and the Atlas data (`comparison-tool/displays.js`) are read where they live. GitBook, the PDF build and the GitHub Pages Atlas all keep working from the same files, and nothing is copied.
- **Converts GitBook syntax at build time** (`src/lib/survey.mjs`):
  - `{% embed %}` becomes click-to-load video cards using the `video_embed_images/` thumbnails (keyed by video ID). Missing thumbnails fall back to YouTube's own.
  - `{% hint %}` becomes callouts.
  - `.gitbook/assets` paths and `.md` cross-links are rewritten.
- **Keeps GitBook's URL paths.** `alternative-displays/transparent` stays `/alternative-displays/transparent/`, so redirects from GitBook are one rule. README becomes `/about/`.
- **Gives every rated technology its own page** (`/atlas/<id>/`):
  - a hero video or image and an excerpt from the matching *section* of its chapter (matched by heading; 48 of 52 entries match a specific section)
  - full ratings with notes
  - a pre-filled "suggest a correction" GitHub issue
  - the 4 nearest neighbours by rating profile
- **Embeds the interactive Atlas unchanged** at `/atlas/`, including story and entry deep links. Inside the site, its drawer links to the new technology pages through the `window.ATLAS_ENTRY_URL` hook.
- **Has these pages:** home (hero, stories, featured technologies, survey sections), the survey table of contents, the stories index, a card view of all technologies, and chapter pages with chapter nav, on-page contents, "Rated in the Atlas" and previous/next links.

## Decisions needed (Blair)

1. **Name.** The working title is *The Display Atlas*, with "the Survey" as its long-form content. Alternative: keep *Survey of Alternative Displays* as the brand and call the Atlas its tool. Either way, pick one name for the domain, the social card and the announcement.
2. **Domain.** A short, owned domain beats any host's subdomain, because links outlive hosts. Check what's free, e.g. `displayatlas.org` / `.net` / `.xyz` or `alternativedisplays.org`.
3. **Hosting.** Cloudflare Pages, the same plan as blairneal.com: free, preview deploy per PR, redirects via a `_redirects` file. The built site is about 46 MB with no single file near Pages' 25 MB limit, so R2 isn't needed unless we start self-hosting video.
4. **Where the Markdown lives after cutover.** Recommended: keep it at the repo root (no churn, history intact) and drop the GitBook syntax once GitBook is retired.

## Phase 1: prototype to beta (content correctness)

- [ ] Read every chapter in the new layout and fix converter edge cases (tables, nested lists, raw HTML from the Medium era).
- [x] **Key thumbnails by video ID, not embed order.** Done: `video_embed_images/` is now `youtube-<id>.jpg` / `vimeo-<id>.jpg` / `link-<slug>.jpg`, shared by the site and `utilities/embed.lua`. The rename used the 2024 PDF build's record of which URL each image came from, which also fixed 35 thumbnails that had already drifted onto the wrong video. `node utilities/check_thumbnails.mjs` lists the 20 embeds still without one.
- [ ] Check the 4 entries with no section match (`flip-dot`, `glow-in-dark`, `kinetic-mechanical`, `haptic-shape`) and the one with no media (`hmd`). Add an optional `anchor` / `image` field to `displays.js` for hand overrides.
- [ ] Alt text: most GitBook images have `alt=""`. Add real alt text, starting with the images used on technology pages.
- [ ] Move the Atlas `STORIES` out of `app.js` into the data layer (`stories.js`). The site currently pulls them out with a regex.
- [ ] Constellation: color by the 5 top-level groups instead of 20 families (the site already uses the 5-group palette).
- [ ] Restyle the embedded Atlas with the site's tokens so it feels native rather than framed.

## Phase 2: destination features

- [ ] **Search** with Pagefind: static, no server, indexes prose and Atlas entries together.
- [ ] **"Help me choose"**: 3–4 questions (indoor/outdoor, see-through, budget, permanent or temporary) leading to a shortlist built from `displays.js`.
- [ ] Richer technology pages: a gallery of every image and video in the section, "where to buy / rent" links, notable projects.
- [ ] Per-page social cards generated at build time (the Atlas card in `comparison-tool/og-card.png` is the template).
- [ ] "What's new": a changelog page and RSS feed driven by the update notes, so returning visitors see movement.
- [ ] Generate the PDF from the site's converted Markdown and retire the separate `utilities/` conversion path.

## Phase 3: cutover and announcement

- [ ] Buy the domain; connect Cloudflare Pages; turn on preview deploys for PRs.
- [ ] Remove `noindex`; add a sitemap and canonical URLs.
- [ ] `_redirects`: map `blair-neal.gitbook.io/survey-of-alternative-displays/*` paths, and make `laserpilot.github.io/.../comparison-tool/` point at `/atlas/`. Old `#d=` / `#story=` hashes keep working because the tool is the same code.
- [ ] Put a "This survey has moved" banner on every GitBook page (GitBook can't do server redirects), then stop editing in GitBook so its sync doesn't overwrite files.
- [ ] Update the links in the GitHub README, the Medium original, blairneal.com's Resources page and the Tech Almanac.
- [ ] Announce: a short post built around 2–3 stories, each with a deep link and preview card.

## Phase 4: after launch

- [ ] Strip the GitBook syntax from the source once nothing reads it: plain Markdown plus Astro components or remark directives.
- [ ] Rewrite the contribution guide for plain Markdown, with a PR template for new displays and rating corrections.

## Sharing a toolset with blairneal.com

| | blairneal.com | Display Atlas |
|---|---|---|
| Framework | Astro 5 | Astro 5 (same version, 5.18) |
| Content | Content collections + Zod, `glob` loader | Content collections + Zod, custom loader over the repo root |
| Embeds | `remark-wp-directives` (iframes) | click-to-load facades with local thumbnails |
| Styling | plain CSS | plain CSS custom properties |
| Hosting | Cloudflare Pages (+ R2 for media) | Cloudflare Pages |
| Conventions | `trailingSlash: 'always'`, PR → preview → merge | same |

Keep them as **separate repos, domains and designs.** Where code overlaps (the video-facade embed, the base reset and tokens), copy it rather than making a shared package. A package is only worth it once a third site needs the same pieces. The one cross-pollination worth doing soon: blairneal.com's embeds would benefit from the same click-to-load facade (faster pages, no third-party requests until a visitor clicks).
