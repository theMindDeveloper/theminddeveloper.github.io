/** What must not go online: a gap in imprint and privacy that only the owner can fill. Used by astro.config.mjs. */
import fs from 'node:fs';
import path from 'node:path';

const SMALL = path.resolve(import.meta.dirname, '../src/small');

/** The gaps in a text, such as [[address]]. */
export const gaps = (text) => [...new Set([...text.matchAll(/\[\[([^\]]+)\]\]/g)].map(([, name]) => name))];

/** A release is what GitHub builds to publish it, and `pnpm release` on this computer. Every other build only says that something is missing. */
export const isRelease = (env) => Boolean(env.RELEASE || env.GITHUB_ACTIONS);

export const release = {
  name: 'release',
  hooks: {
    'astro:config:setup': ({ command, logger }) => {
      if (command !== 'build') return;
      const open = [...new Set(['legal.html', 'legal.de.html'].flatMap((name) => gaps(fs.readFileSync(path.join(SMALL, name), 'utf8'))))];
      if (!open.length) return;
      const says = `The page "Imprint and privacy" still has a gap: ${open.join(', ')}. Fill it, or take the line out, in studio/live/main-page/small-pages/legal.html. Then run "node scripts/take-over.mjs" in website/ and build again.`;
      if (isRelease(process.env)) throw new Error(`Nothing was built, so nothing goes online. ${says}`);
      logger.warn(`${says} This build is only for looking; a release stops here.`);
    },
  },
};
