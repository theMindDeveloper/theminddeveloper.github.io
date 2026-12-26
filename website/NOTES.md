# Add a note to the brain
How it works, in full: [the guide to the notes](../docs/5-adding-notes.md). In short: **a folder is a topic, a file is a note.** The folder is `../studio/assets/src/brain-notes/notes`, not a folder in here. Everything in it is public.

In this folder, after `npx pnpm@12.5.1`:

| Command | What it does |
|---|---|
| `notes` | makes the brain's data from the notes, into `public/brain/pinned/`, and remembers the place of a new one. It names every mistake with file and line |
| `dev` | shows the site while you write. After a change run `notes` again and load the page anew |
| `take-over` | needed after a new or changed **entry of the journal**: it makes the journal's pages too |
| `build` | writes the finished site into `dist`. Nothing goes online by itself |

The page of a note, its place in the index and in the list for search engines follow by themselves (`src/pages/brain`, `scripts/brain-pages.mjs`).
