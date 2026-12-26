/** Where things stand on the site, and every old address that must keep working. Used by take-over, the pages of the brain, src/pages/[...old].ts and the build. */

/** The journal. In the studio its folder is called "journal" and its links say /journal/; the site gives it the name people look for. */
export const JOURNAL = '/largelanguagemind/';

/** The studio's address of the journal becomes the site's, in a text or in a script. Folders such as /assets/journal/ or ../journal/ stay. */
export const ours = (/** @type {string} */ text) => text.replace(/(?<![\w@.\\/-])(\\?)\/journal(\\?)\//g, (_, before, after) => `${before}/largelanguagemind${after}/`);

/**
 * Old address -> new one. An address with capitals exists since the journal's repository once had that name; search engines know it.
 * @param {{ slug: string, old?: string }[]} entries the entries of the journal, `old`: the file name at the old address
 * @param {{ old: string, to: string }[]} [notes] notes that have another name now
 */
export function forwards(entries, notes = []) {
  const journal = [
    { from: 'llm/index.html', to: JOURNAL },
    { from: 'journal/index.html', to: JOURNAL },
    ...entries.map(({ slug }) => ({ from: `journal/${slug}/index.html`, to: `${JOURNAL}${slug}/` })),
  ];
  const old = entries.filter((one) => one.old).map((one) => ({ from: `notes/${one.old}`, to: `${JOURNAL}${one.slug}/` }));
  return {
    all: [...journal, ...old.map(({ from, to }) => ({ from: `largelanguagemind/${from}`, to })), ...notes.map((one) => ({ from: `brain/${one.old}/index.html`, to: one.to, note: true }))],
    /** Written last, and only on a disk that knows capitals from small letters (scripts/capitals.mjs) */
    capitals: [{ from: 'LargeLanguageMind/index.html', to: JOURNAL }, ...old.map(({ from, to }) => ({ from: `LargeLanguageMind/${from}`, to }))],
  };
}

/** The page at an old address. Search engines read the instant refresh as "moved for good"; with script, public/moved.js is quicker and keeps what stands behind "#". */
export function forwarding(/** @type {string} */ to, /** @type {string | URL} */ site, note = false) {
  const [title, about] = note ? ['This note has moved', 'The note has a new address.'] : ['Large Language Mind has moved', 'The journal has a new address.'];
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <meta name="description" content="${about}">
    <link rel="canonical" href="${new URL(to, site).href}" data-to="${to}">
    <script src="/moved.js"></script>
    <meta http-equiv="refresh" content="0; url=${to}">
  </head>
  <body>
    <main><h1>${title}</h1><p><a href="${to}">Go to its new address</a></p></main>
  </body>
</html>
`;
}
