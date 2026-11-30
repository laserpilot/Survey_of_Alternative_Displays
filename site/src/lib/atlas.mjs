// The Atlas data layer, read straight from comparison-tool/displays.js (still the single
// source of truth) and joined to the survey chapters it was distilled from.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import GithubSlugger from 'github-slugger';
import { REPO, routeFor, chapterBlocks, GITHUB } from './survey.mjs';

const TOOL = path.join(REPO, 'comparison-tool');

function evalBrowserScript(file) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox);
  return sandbox.window;
}

export const DISPLAYS = evalBrowserScript(path.join(TOOL, 'displays.js')).DISPLAYS;

// Stories still live inside app.js. Roadmap: move them into the data layer (stories.js).
export const STORIES = (() => {
  const src = fs.readFileSync(path.join(TOOL, 'app.js'), 'utf8');
  const m = src.match(/var STORIES = (\[[\s\S]*?\n {2}\]);/);
  return m ? vm.runInNewContext(m[1]) : [];
})();

export const SCORE_AXES = [
  ['ambientLight', 'Daylight'], ['scale', 'Scale'], ['resolution', 'Resolution'],
  ['motion', 'Motion'], ['transparency', 'See-through'], ['cost', 'Cost'], ['safety', 'Safety'],
];
export const CAT_AXES = [['color', 'Color'], ['dimensionality', 'Dimension'], ['availability', 'Availability']];
export const CAT_LABELS = {
  color: { mono: 'Mono', limited: 'Limited', full: 'Full color' },
  dimensionality: { flat: 'Flat', curved: 'Curved', parallax: 'Parallax', volumetric: 'Volumetric' },
  availability: { lab: 'Lab only', diy: 'DIY', rent: 'Rent / service', buy: 'Buy today' },
};

// Top-level grouping for color-coding (5 groups reads better than 20 families).
export function groupOf(d) {
  const top = d.source.split('/')[0];
  return { 'standard-displays': 'Standard', 'alternative-displays': 'Alternative', techniques: 'Technique',
    'experimental-other': 'Experimental', legacy: 'Legacy', 'non-visual': 'Non-visual', appendix: 'Appendix' }[top] || 'Other';
}

// ---- find the part of the chapter this entry is about ------------------------
const STOP = new Set(['display', 'displays', 'and', 'the', 'of', 'a', 'on', 'as', 'with', 'screen', 'screens']);
const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

const blockCache = new Map();
function blocksFor(file) {
  if (!blockCache.has(file)) {
    const slugger = new GithubSlugger();
    const blocks = fs.existsSync(path.join(REPO, file)) ? chapterBlocks(file) : [];
    blocks.forEach((b) => { b.slug = b.title ? slugger.slug(b.title) : ''; });
    blockCache.set(file, blocks);
  }
  return blockCache.get(file);
}

export function sectionFor(d) {
  const blocks = blocksFor(d.source);
  const want = new Set([...words(d.name), ...words(d.name.replace(/\(.*?\)/g, ''))]);
  let best = null, bestScore = 0;
  blocks.forEach((b, i) => {
    if (!b.title || i === 0) return;
    const have = words(b.title);
    const hit = have.filter((w) => want.has(w)).length;
    const score = hit / Math.max(have.length, 1) + hit * 0.25;
    if (score > bestScore) { best = b; bestScore = score; }
  });
  const intro = blocks.find((b) => b.excerpt) || null;
  const firstMedia = blocks.find((b) => b.media)?.media || null;
  const match = bestScore >= 0.5 ? best : null;
  return {
    anchor: match?.slug || '',
    heading: match?.title || '',
    excerpt: match?.excerpt || intro?.excerpt || '',
    media: match?.media || firstMedia,
    chapterRoute: routeFor(d.source),
  };
}

// ---- nearest neighbours on the rating vector --------------------------------
const CAT_ORDER = { color: ['mono', 'limited', 'full'], dimensionality: ['flat', 'curved', 'parallax', 'volumetric'], availability: ['lab', 'diy', 'rent', 'buy'] };
function vec(d) {
  return [
    ...SCORE_AXES.map(([k]) => d.axes[k]?.score ?? null).map((v) => (v == null ? null : v / 3)),
    ...CAT_AXES.map(([k]) => { const i = CAT_ORDER[k].indexOf(d.axes[k]?.value); return i < 0 ? null : i / (CAT_ORDER[k].length - 1); }),
  ];
}
export function similarTo(d, n = 4) {
  const a = vec(d);
  return DISPLAYS.filter((o) => o.id !== d.id)
    .map((o) => {
      const b = vec(o); let s = 0, c = 0;
      a.forEach((v, i) => { if (v != null && b[i] != null) { s += (v - b[i]) ** 2; c++; } });
      return { d: o, dist: c ? Math.sqrt(s / c) : 9 };
    })
    .sort((x, y) => x.dist - y.dist)
    .slice(0, n)
    .map((x) => x.d);
}

export function correctionUrl(d) {
  const title = `Rating correction: ${d.name}`;
  const body = `**Display:** ${d.name} (\`${d.id}\`)\n**Axis:** \n**Current rating:** \n**Suggested rating:** \n\n**Why / source:**\n`;
  return `${GITHUB}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=atlas-rating`;
}
