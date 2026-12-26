# The website of theMindDev

One page and a journal, built with Astro into plain files. No server part, no form: people write an e-mail or on LinkedIn. English stands at `/`, German at `/de/`. The journal stands at `/largelanguagemind/`; its texts and the notes of the brain are English, on the German pages only the frame around them is German. In the studio the journal's folder and links are called `journal`; `take-over` and the build turn the links into the real address (`scripts/addresses.mjs`).

| What | Where |
|---|---|
| Add a note to the brain, or an entry to the journal | [NOTES.md](NOTES.md) |
| The page, in its order, for both languages | `src/layouts/Page.astro` |
| German words of the page: one list, the English text is the key | `../studio/words/de.json`, then `take-over` |
| Header, first screen, all sections with their words, scripts and style: **copies**, never edited here | `src/stage/` |
| The 3D brain: **copies**, never edited here | `src/brain/`, `public/brain/` |
| The notes as the brain reads them, **made** from the folder with the notes by `notes` | `public/brain/pinned/` (not in Git) |
| The brain without 3D: the index on `/brain/`, a page for every category and note | `src/pages/brain/`, `src/layouts/{Reading,Note,Topic,Index}.astro`, `src/styles/reading.css`, `scripts/brain-pages.mjs` |
| The journal: **copies**, made from its Markdown files | `src/journal/`, `public/assets/journal-…/` |
| Old addresses, which lead on (`/journal/…`, `/largelanguagemind/notes/….html`, `/llm/`, a renamed note) | the list in `scripts/addresses.mjs`, the pages in `src/pages/[...old].ts`, `public/moved.js` |
| The same with capitals, `/LargeLanguageMind/…` | `scripts/finish.mjs`, only on a disk that knows capitals from small letters: on GitHub, not on a Mac |
| The old addresses of KRNL0 | `public/krnl0/`, `public/krnl0-website/` |
| Pictures, data and fonts: **copies** | `public/assets/`, `public/scenes/`, `public/fonts/` |
| What search engines are told as data | `src/content/data.ts` |
| What is not for search engines: imprint, 404, notes under 80 words, categories without a text. The build prints the list | `scripts/brain-pages.mjs`, `astro.config.mjs` |
| Written by hand: title for search engines, moving the words onto the stage, the page without script | `src/content/site.ts`, `src/layouts/Head.astro`, `src/pages/`, `src/scripts/arrange.js`, `public/plain.css`, `public/plain.js`, `public/brain-first.js` |

| Command, in this folder, after `npx pnpm@12.5.1` | What it does |
|---|---|
| `dev` | shows the site while you work |
| `notes` | makes the data of the brain from the folder with the notes. Needed once after a fresh copy of the project, and after every change of a note |
| `take-over` | brings the present page, brain, notes and journal from `../studio`, in a few seconds; `take-over --check` only says what is different, `--list` adds the sizes |
| `test` | tests of the pages made from the notes, the German words, the small pages and the old addresses |
| `build`, then `test:e2e` | uses the page and the brain in Chrome and Safari's engine: reads a note and the journal, changes the language, opens the old addresses, tries it without script |
| `check-pages` | after `build`: reads every finished page as a search engine would. Titles, descriptions, languages, data, links, the list for search engines |
| `gate` | types, build, and every page on nine screens |

The page comes from `studio/live/main-page/stage`, the brain from `studio/live/neurons/brain-notes`, its notes from `studio/assets/src/brain-notes/notes`, the journal from `studio/assets/src/journal`. `take-over` starts at the page's `index.html` and takes only what is reached from there.
Before going online set `SITE_URL` (see `.env.example`). Licences: [SOURCES.md](SOURCES.md).
