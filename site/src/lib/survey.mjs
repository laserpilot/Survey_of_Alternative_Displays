// Reads the survey exactly where GitBook reads it (the repo root), so both can run side by side
// during the move. Nothing here copies content: it converts GitBook-only syntax on the fly.
//
//   {% embed url="…" %} [caption] {% endembed %}  → click-to-load video card with a local thumbnail
//   {% hint style="…" %} … {% endhint %}          → <aside class="hint">
//   .gitbook/assets/…                              → /survey-assets/…
//   [text](../other/page.md#anchor)                → /other/page/#anchor
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const THUMBS = path.join(REPO, 'video_embed_images');
export const GITHUB = 'https://github.com/laserpilot/Survey_of_Alternative_Displays';

// ---- routes ---------------------------------------------------------------
// Paths mirror GitBook's (alternative-displays/transparent → /alternative-displays/transparent/)
// so old links map one-to-one. README becomes /about/ because the new home page is a landing page.
export function routeFor(file) {
  const rel = file.replace(/\\_/g, '_').replace(/^\.?\//, '').replace(/\.md$/i, '');
  if (rel.toLowerCase() === 'readme') return '/about/';
  return '/' + rel.split('/').map((s) => s.toLowerCase().replace(/_/g, '-')).join('/') + '/';
}

// ---- table of contents from SUMMARY.md -------------------------------------
export function loadSummary() {
  const src = fs.readFileSync(path.join(REPO, 'SUMMARY.md'), 'utf8');
  const sections = [];
  let cur = { title: 'Start here', pages: [] };
  sections.push(cur);
  for (const line of src.split('\n')) {
    const h = line.match(/^##\s+(.+)/);
    if (h) { cur = { title: h[1].trim(), pages: [] }; sections.push(cur); continue; }
    if (/^\*\*\*/.test(line)) { cur = { title: 'More', pages: [] }; sections.push(cur); continue; }
    const m = line.match(/^\*\s+\[(.+?)\]\((.+?)\)/);
    if (m) {
      const file = m[2].replace(/\\_/g, '_');
      cur.pages.push({ title: m[1].replace(/\\_/g, '_'), file, route: routeFor(file) });
    }
  }
  return sections.filter((s) => s.pages.length);
}

export function allPages() {
  return loadSummary().flatMap((s) => s.pages.map((p) => ({ ...p, section: s.title })));
}

// ---- GitBook → plain markdown/HTML ----------------------------------------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function videoInfo(url) {
  let m;
  if ((m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/)))
    return { provider: 'YouTube', id: m[1], src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1`, fallbackThumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)))
    return { provider: 'Vimeo', id: m[1], src: `https://player.vimeo.com/video/${m[1]}?autoplay=1` };
  return { provider: hostOf(url), id: null, src: null };
}
function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'link'; } }

// Thumbnails were captured for the PDF build as <stem>_<n>.jpg, n = embed order within the file.
export function thumbFor(stem, n) {
  const f = `${stem}_${n}.jpg`;
  return fs.existsSync(path.join(THUMBS, f)) ? '/thumbs/' + encodeURIComponent(f) : null;
}

// Drop a caption that is just the embed's own URL repeated as a link (common in GitBook exports).
function cleanCaption(raw, url) {
  let t = raw.trim().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\\([_&*])/g, '$1').trim();
  if (!t) return '';
  const bare = (u) => u.replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0];
  if (t.startsWith('http') && bare(t) === bare(url)) return '';
  return t;
}

export function embedCard(url, stem, n, caption = '', thumbOverride = null) {
  const v = videoInfo(url);
  const thumb = thumbOverride || (stem ? thumbFor(stem, n) : null) || v.fallbackThumb || null;
  const img = thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" decoding="async">` : '<span class="embed-blank"></span>';
  const attrs = v.src ? ` data-embed="${esc(v.src)}"` : '';
  const label = v.src ? `Play video${caption ? ': ' + esc(caption) : ''} (${esc(v.provider)})` : `Open ${esc(v.provider)}`;
  return `<figure class="embed"><a class="embed-facade${v.src ? '' : ' is-link'}" href="${esc(url)}"${attrs} target="_blank" rel="noopener" aria-label="${label}">${img}<span class="embed-play" aria-hidden="true"></span><span class="embed-provider">${esc(v.provider)}</span></a>${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
}

export function convertGitbook(md, file) {
  const stem = path.basename(file, '.md');
  const dir = path.posix.dirname(file);

  // embeds, numbered in file order to match the thumbnail sweep
  let n = 0;
  const OPEN = /\{%\s*embed\s+url="([^"]+)"\s*%\}/g;
  let out = '', last = 0, m;
  while ((m = OPEN.exec(md))) {
    n++;
    const after = md.slice(m.index + m[0].length);
    const nextOpen = after.search(/\{%\s*embed\s/);
    const endIdx = after.search(/\{%\s*endembed\s*%\}/);
    let caption = '', consumed = m[0].length;
    if (endIdx !== -1 && (nextOpen === -1 || endIdx < nextOpen)) {
      caption = cleanCaption(after.slice(0, endIdx), m[1]);
      consumed += endIdx + after.slice(endIdx).match(/\{%\s*endembed\s*%\}/)[0].length;
    }
    out += md.slice(last, m.index) + '\n\n' + embedCard(m[1], stem, n, caption) + '\n\n';
    last = m.index + consumed;
    OPEN.lastIndex = last;
  }
  md = out + md.slice(last);

  md = md
    .replace(/\{%\s*hint\s+style="(\w+)"\s*%\}/g, '\n\n<aside class="hint hint-$1">\n\n')
    .replace(/\{%\s*endhint\s*%\}/g, '\n\n</aside>\n\n')
    .replace(/\{%\s*endembed\s*%\}/g, '')
    // media: markdown images and raw <img>/<figure>, at any depth
    .replace(/(?:\.\.\/)*\.gitbook\/assets\//g, '/survey-assets/')
    // cross-links between chapters
    .replace(/\]\((?!https?:|#|\/|mailto:)([^)\s]+?\.md)(#[^)\s]*)?\)/g, (_, target, hash = '') => {
      const resolved = path.posix.normalize(path.posix.join(dir, target.replace(/\\_/g, '_')));
      return `](${routeFor(resolved)}${hash})`;
    })
    // GitBook leaves trailing &#x20; non-breaking spaces everywhere
    .replace(/&#x20;/g, ' ');
  return md;
}

// ---- sections within a chapter (for per-technology pages) ------------------
// Splits a chapter into heading blocks so an Atlas entry can pull the part of the
// chapter that is actually about it: its intro paragraph and first picture or video.
export function chapterBlocks(file) {
  const raw = fs.readFileSync(path.join(REPO, file), 'utf8');
  const stem = path.basename(file, '.md');
  const lines = raw.split('\n');
  const blocks = [];
  let cur = { level: 1, title: '', lines: [], embedsBefore: 0 };
  let embedCount = 0;
  for (const line of lines) {
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      blocks.push(cur);
      cur = { level: h[1].length, title: h[2].replace(/<[^>]+>/g, '').replace(/\\/g, '').trim(), lines: [], embedsBefore: embedCount };
      continue;
    }
    cur.lines.push(line);
    embedCount += (line.match(/\{%\s*embed\s/g) || []).length;
  }
  blocks.push(cur);
  return blocks.map((b) => {
    const text = b.lines.join('\n');
    const embed = text.match(/\{%\s*embed\s+url="([^"]+)"/);
    const img = text.match(/!\[[^\]]*\]\(<?((?:\.\.\/)*\.gitbook\/assets\/[^)>]+?)>?\)/) || text.match(/<img[^>]+src="((?:\.\.\/)*\.gitbook\/assets\/[^"]+)"/);
    let media = null;
    if (embed) {
      const v = videoInfo(embed[1]);
      const idx = b.embedsBefore + 1 + (text.slice(0, text.indexOf(embed[0])).match(/\{%\s*embed\s/g) || []).length;
      media = { kind: 'video', url: embed[1], thumb: thumbFor(stem, idx) || v.fallbackThumb || null, provider: v.provider };
    }
    if (img && (!media || text.indexOf(img[0]) < text.indexOf(embed[0]))) {
      media = { kind: 'image', thumb: img[1].replace(/\\(.)/g, '$1').replace(/(?:\.\.\/)*\.gitbook\/assets\//, '/survey-assets/').replace(/ /g, '%20') };
    }
    const para = text
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p && !/^(\{%|!\[|<|\*\s|\||-\s|\[.*\]\(.*\)$)/.test(p) && p.length > 80);
    const excerpt = para
      ? para.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\\/g, '').replace(/&#x20;/g, ' ').trim()
      : '';
    return { level: b.level, title: b.title, media, excerpt };
  });
}
