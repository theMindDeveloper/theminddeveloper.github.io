# Run and publish

How the site runs on this computer, how it is tested, and how it goes online.

## 1. Run it on this computer

You need [Node.js](https://nodejs.org) 24 or newer. All commands run in the folder `website/`.

```sh
cd website
npx pnpm@12.5.1 install   # fetch the packages, once
npx pnpm@12.5.1 notes     # make the data of the brain from the notes, once and after every change of a note
npx pnpm@12.5.1 dev       # show the site while working on it
```

`npx` starts a program without installing it first. Here it starts pnpm in exactly the version this project uses. Each word after it is a short name for a longer command. The short names stand in `website/package.json`, under `scripts`.

| Command | What it does | When |
|---|---|---|
| `dev` | shows the site and updates it after every saved change | while working |
| `build` | writes the finished site into `website/dist` | to see the real result |
| `preview` | shows that finished site | after `build` |
| `release` | builds too, but stops if a word in the imprint is still marked as missing (`[[…]]`). None is now | before going online |
| `check-pages` | reads every finished page as a search engine would: titles, languages, links, the list for search engines. It names every fault | after `build` |
| `take-over` | copies the originals from `studio/live/main-page/` into the site | after a change to an original |

`dev` and `preview` print the address to open in the browser.

## 2. Test it

**Why.** A change in one place can break another place. Without tests, somebody has to click through every page after every change. Nobody does that for long.

**What a test is.** A small program that uses the real one and compares: this came out, that was expected. In Java it would be a method that calls yours and complains if the answer is wrong.

There are three kinds here. The first is fast and sees little, the last is slow and sees a lot.

| Command | What it is for | Needs a browser |
|---|---|---|
| `check` | finds mistakes in the code without running it, such as a text where a number belongs. The Java compiler does the same. | no |
| `lint` | finds code that runs but is risky or careless | no |
| `test` | tries single parts: does a note find its topic, does its place stay the same, is its text safe? | no |
| `test:e2e` | uses the finished site like a visitor: open the brain, search, read, change the language, follow an old address | yes |
| `gate` | looks at the finished site on nine screen sizes: errors, layout faults, very large text, use without a mouse or without seeing, size of the scripts | yes |
| `validate` | `lint`, `check`, `test` and `build` in a row | no |

After a small change, `validate` is enough. Before going online, all of them must pass.

- `gate` builds the site itself. `test:e2e` does not, so run `build` first.
- The browser tests need test browsers, fetched once with `npx pnpm@12.5.1 exec playwright install chromium webkit`. WebKit is the engine inside Safari. `test:e2e` also uses the normal Google Chrome.

The program that reads the notes has its own tests. They run in the top folder and need no browser:

```sh
node --test studio/assets/src/brain-notes/notes.test.mjs   # does it read notes correctly?
node studio/assets/src/brain-notes/private.mjs             # does a draft or a comment lie in the public notes?
```

## 3. What happens after a change

One change on GitHub is enough. The recipe is the file `.github/workflows/build-and-publish.yml`, and GitHub does this by itself:

1. It fetches the files and the packages.
2. It looks for drafts and comments in the notes. If it finds one, it stops.
3. It reads the notes and writes a report. One broken note stops nothing.
4. It builds the site. If a word in the imprint is marked as missing, it stops.
5. It writes down the places of new notes in the brain.
6. It puts the site online.

If a step stops, the site that is online stays as it was. GitHub does not run the tests from part 2. Run them on this computer before a larger change.

## 4. Who answers when somebody opens theminddev.com

One idea first.

**Why it exists.** Computers find each other by numbers, such as `185.199.108.153`. People cannot remember those. So there is a phone book that turns a name into a number. It is called **DNS**.

**Before it,** every computer kept its own list of names in one file. That worked for a few hundred computers and not for millions.

**Here** the phone book for `theminddev.com` is kept at Cloudflare. It gives the numbers of GitHub. GitHub then looks up which repository holds the name and shows that site.

```mermaid
flowchart TD
  V["A visitor opens<br/>theminddev.com"] --> C["Cloudflare: the phone book<br/>gives GitHub's number"]
  C --> G["GitHub: which repository<br/>holds this name?"]
  G --> N["This repository"]
```

A move from one repository to another therefore happens at GitHub. In the phone book, the entries stay as they are.

## 5. How the site is set up

On GitHub, in this repository, under *Settings*:

| Where | What | Why |
|---|---|---|
| *Pages*, *Source* | **GitHub Actions** | GitHub's name for the part that runs the steps from part 3 |
| *Pages*, *Custom domain* | `theminddev.com`, with *Enforce HTTPS* | visitors reach the site under its name, and always encrypted |
| *Secrets and variables*, *Actions*, *Variables* | `SITE_URL` = `https://theminddev.com` | the build writes this address into every page, for search engines |

The repository has the name `theminddeveloper.github.io`, because that makes it the main site of the account. So addresses that begin with that name lead to `theminddev.com` too.

**After a change, look at** the first page in both languages, `/brain/`, one note, `/largelanguagemind/` and one address that does not exist. *Actions* on GitHub shows whether the run went through.

**The way back.** Every state of the site is in the history. To return to an earlier one, take the change back with `git revert` and upload it. The recipe then builds the earlier state.

**A guard on this computer.** GitHub finds a draft only after it has been uploaded, and then it is public already. So the same check runs here first. Git can start a script by itself before a change is recorded; it calls this a *hook*. In the top folder:

```sh
mkdir -p .githooks
cp studio/tasks/index/pre-commit .githooks/pre-commit
chmod +x .githooks/pre-commit
git config core.hooksPath .githooks
```

A file uploaded on github.com does not pass this guard.

**Google.** The [Google Search Console](https://search.google.com/search-console) takes the list of pages, `https://theminddev.com/sitemap-index.xml`. Whether and when Google shows a page is decided by Google.

## 6. Old addresses that must keep working

Other pages link to them, so this site answers for the addresses of the site before it.

| Address | Leads to |
|---|---|
| `/largelanguagemind/`, also with a chapter at the end | nowhere: **this stays the real address of the journal** |
| `/largelanguagemind/notes/….html`, two entries | the same entry, `/largelanguagemind/<entry>/`, at the same chapter |
| `/LargeLanguageMind/…` with capitals: the address search engines still know | the same |
| `/llm/` | the journal |
| `/krnl0/` | `https://krnl0.com/` |
| `/krnl0/privacy.html` | `https://krnl0.com/privacy.html` |
| `/krnl0-website/` and `/krnl0-website/privacy.html` | the same two pages at `krnl0.com` |

GitHub Pages cannot forward an address by a rule. So each old address is a small page that sends the visitor on; search engines read it as "moved for good". The list stands in `website/scripts/addresses.mjs`, and the build writes the pages.

The pages with capitals are written last. A Mac takes `LargeLanguageMind` and `largelanguagemind` for the same folder, so there the build leaves them out and says so.
