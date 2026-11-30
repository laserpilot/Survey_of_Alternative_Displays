// One collection: every chapter listed in the repo's SUMMARY.md, read in place.
// The loader converts GitBook-only syntax before Astro renders the markdown, so the same
// files keep working on GitBook (and in the PDF build) while this site is in progress.
import { defineCollection, z } from 'astro:content';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { REPO, allPages, convertGitbook } from './lib/survey.mjs';

const survey = defineCollection({
  loader: {
    name: 'gitbook-survey',
    load: async ({ store, renderMarkdown, logger, watcher }) => {
      store.clear();
      const pages = allPages();
      for (const [order, p] of pages.entries()) {
        const abs = path.join(REPO, p.file);
        if (!fs.existsSync(abs)) { logger.warn(`missing ${p.file}`); continue; }
        const raw = fs.readFileSync(abs, 'utf8');
        const body = convertGitbook(raw, p.file).replace(/^#\s+.*\n/, ''); // title is rendered by the layout
        // last commit that touched the file (Dropbox mtimes aren't trustworthy)
        let updated = fs.statSync(abs).mtime;
        try {
          const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', p.file], { cwd: REPO, encoding: 'utf8' }).trim();
          if (iso) updated = new Date(iso);
        } catch {}
        store.set({
          id: p.route,
          data: { title: p.title, section: p.section, file: p.file, route: p.route, order, updated },
          body,
          rendered: await renderMarkdown(body),
        });
      }
      watcher?.add(REPO);
    },
  },
  schema: z.object({
    title: z.string(), section: z.string(), file: z.string(), route: z.string(),
    order: z.number(), updated: z.date(),
  }),
});

export const collections = { survey };
