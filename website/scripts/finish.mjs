/** The last steps of a build, when every page is written. Used by astro.config.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { forwards, forwarding, ours } from './addresses.mjs';
import { brain } from './brain-pages.mjs';

/** /LargeLanguageMind/… with capitals, the address search engines know. A disk that takes capitals and small letters for the same (every Mac) cannot hold it beside /largelanguagemind/: there nothing is written. */
export function capitals(/** @type {string} */ dist, /** @type {{ slug: string, old?: string }[]} */ entries, /** @type {string | URL} */ site) {
  const mixed = path.join(dist, 'LargeLanguageMind');
  if (fs.existsSync(mixed)) return 0;
  const pages = forwards(entries).capitals;
  for (const { from, to } of pages) {
    fs.mkdirSync(path.dirname(path.join(dist, from)), { recursive: true });
    fs.writeFileSync(path.join(dist, from), forwarding(to, site));
  }
  return pages.length;
}

/** The notes say /journal/, as the studio does, whoever made them: `pnpm notes`, take-over or the workflow on GitHub. */
function notes(/** @type {string} */ folder) {
  for (const one of fs.readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!one.isFile() || !one.name.endsWith('.json')) continue;
    const file = path.join(one.parentPath, one.name);
    const text = fs.readFileSync(file, 'utf8');
    if (ours(text) !== text) fs.writeFileSync(file, ours(text));
  }
}

export const finish = (/** @type {{ slug: string, old?: string }[]} */ entries) => {
  let site = 'https://example.com';
  return {
    name: 'finish',
    hooks: {
      'astro:config:done': (/** @type {any} */ { config }) => void (site = config.site ?? site),
      'astro:build:done': (/** @type {any} */ { dir, logger }) => {
        const dist = fileURLToPath(dir);
        notes(path.join(dist, 'brain/pinned'));
        const { pages, topics, quietNote, quietTopic } = brain('en');
        const names = (/** @type {{ id: string }[]} */ list) => (list.length ? list.map(({ id }) => id).join(', ') : 'none');
        logger.info(`For search engines: ${pages.length - pages.filter(quietNote).length} of ${pages.length} notes, ${topics.length - topics.filter(quietTopic).length} of ${topics.length} categories.`);
        logger.info(`Not for them, notes under 80 words: ${names(pages.filter(quietNote))}`);
        logger.info(`Not for them, categories without a text: ${names(topics.filter(quietTopic))}`);
        const written = capitals(dist, entries, site);
        logger.info(written ? `/LargeLanguageMind/: ${written} old addresses with capitals lead on.` : '/LargeLanguageMind/ with capitals was left out: this disk does not know capitals from small letters. The build on GitHub writes it.');
      },
    },
  };
};
