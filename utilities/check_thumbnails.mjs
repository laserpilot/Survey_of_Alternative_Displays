#!/usr/bin/env node
// check_thumbnails.mjs: list every {% embed %} that has no thumbnail in
// video_embed_images/, with the filename to save it as, plus thumbnails that
// no embed uses any more.
//
//   Usage:  node utilities/check_thumbnails.mjs
//
// Keys come from thumbKey() in site/src/lib/survey.mjs (the PDF filter
// utilities/embed.lua uses the same scheme).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { thumbKey } from '../site/src/lib/survey.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'video_embed_images');
const files = execFileSync('git', ['ls-files', '*.md'], { cwd: root, encoding: 'utf8' })
  .split('\n').filter((f) => f && !f.startsWith('site/') && !f.startsWith('utilities/'));

const have = new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)));
const used = new Set();
const missing = [];
for (const f of files) {
  const md = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of md.matchAll(/\{%\s*embed\s+url="([^"]+)"/g)) {
    const key = thumbKey(m[1]);
    used.add(key);
    if (!have.has(key) && !missing.some((x) => x.key === key)) missing.push({ key, url: m[1], file: f });
  }
}
const unused = [...have].filter((k) => !used.has(k));

console.log(`${used.size} embedded videos/links, ${used.size - missing.length} with a thumbnail.\n`);
if (missing.length) {
  console.log(`Missing (${missing.length}): save a ~1280px JPEG as video_embed_images/<key>.jpg`);
  for (const x of missing) console.log(`  ${x.key}.jpg\n      ${x.url}\n      in ${x.file}`);
}
if (unused.length) console.log(`\nNot used by any embed (${unused.length}): ${unused.map((k) => k + '.jpg').join(', ')}`);
