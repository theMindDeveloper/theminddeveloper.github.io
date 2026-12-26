# 3. How it is built

**Short version:** notes and pages are text files. One command turns them into finished web pages. A visitor's browser receives those pages, and only the moving stage and the 3D brain run code there.

```mermaid
flowchart TD
  subgraph before["Before anybody visits"]
    N["Notes and journal<br/>text files"] --> T["Notes tool<br/>reads the folders"]
    T --> D["Data for brain<br/>and search"]
    D --> A["Astro<br/>builds the pages"]
    N --> A
    P["The page<br/>words and code"] --> A
    A --> F["Finished files"]
  end
  F --> S
  subgraph visit["In the visitor's browser"]
    S["The page<br/>readable at once"] --> G["Stage<br/>moves with scrolling"]
    S --> B["3D brain<br/>on the graphics chip"]
  end
```

| Part | Job | Why this one |
|---|---|---|
| [Astro](https://astro.build) | builds the pages | the page is finished before a visitor asks for it |
| Markdown files | hold notes and journal | Obsidian saves Markdown, so writing and publishing use the same file |
| The notes tool, own code | turns folders into the brain's data | no list has to be kept by hand |
| WebGL2, without a library | draws the brain | the brain is a block of scan pictures; a 3D library would add weight and not help |
| JavaScript, without a framework | moves the stage | there is one page and one film, not an app with many forms |
| [KaTeX](https://katex.org) | sets formulas in the journal | they are ready in the page, the reader loads no code for them |
| [sharp](https://sharp.pixelplumbing.com) | makes pictures smaller | a phone should not load a picture made for a large screen |
| TypeScript | checks names and types | finds a wrong name before the page is opened |
| Vitest, Playwright | test | one checks the rules, the other uses the real pages |

The rest of this document takes the ideas behind that table one at a time.

## 1. Finished pages

**Why.** A visitor should be able to read at once.

**What came before.**
1. First, people wrote every HTML file by hand. Fast for the visitor, but the same header had to be copied into every file.
2. Then a program on the server put each page together at every visit. No more copies, but every visit costs work, and the server program can fail or be attacked.
3. Then the browser got an almost empty page and put it together itself. Good for apps such as a mail program. On a page for reading, the visitor waits for code before seeing a word.

**The idea here.** Put the pages together once, before anybody comes. This step is called the **build**. It is like `javac`: you work on the source, a tool turns it into something finished, and only the finished thing is used. Each web page then exists as a file, and the server only hands it out.

**When not.** If every visitor sees something different, such as an account or a basket. Nothing here depends on who is visiting.

## 2. Components: Astro

**Why.** Header and footer are the same on every page. They should be written once.

A **component** is a piece of a page with a name. Think of a method that returns HTML: it takes values and gives back a piece of page. Astro is the tool that runs these methods during the build.

A small example, not from this site:

```astro
---
const { title } = Astro.props
---
<h2>{title}</h2>
```

- Between the two lines `---` stands code. It runs during the build and never reaches the visitor.
- `Astro.props` holds the values handed in, like the parameters of a method.
- Below stands the HTML that comes out. `{title}` puts the value in.

It is used like a tag of its own: `<Title title="Projects" />`.

The `---` looks odd. It was taken over from text files such as the notes, where the same lines separate the details of a note from its text.

**Why Astro.** It sends no code to the browser unless a page asks for it. Many other tools send their own code along on every page.

## 3. Code of other people

**Why.** Nobody should write their own formula setter. In plain Java, `import java.util.List` works because that code is already on your computer. Astro is not, so it has to be fetched first.

- A piece of code that can be fetched is called a **package**.
- `website/package.json` is the list of the packages this site uses, each with one exact version.
- **pnpm** is the program that reads the list and fetches them.

Fetched packages use further packages. `website/pnpm-lock.yaml` therefore writes down the exact version of every single one. So the site is built from the same code on every computer, today and in a year.

**When not to use a package:** when it is larger than the problem. A library for smooth scrolling, one for animation and one for 3D were in the project once. All three were removed, because the stage and the brain needed their own code anyway.

## 4. Notes as files

**Why not a database?** A database is right when many people write at the same time. Here one person writes, and wants to do it in Obsidian. Files are also easy to keep: they open in any editor, and the history of every change comes for free with Git.

**Markdown** is plain text with a few signs: `## ` begins a heading, `[[Heart model]]` links to a note. It was made so that a text is easy to read even before a program has turned it into a page.

There are no tables, but there is still an order in the data. The diagram shows it. How to read a line: the end with two strokes means "exactly one", the end with a circle and three toes means "none, one or many", the end with a circle and one stroke means "none or one".

```mermaid
erDiagram
  INDEX ||--o{ TOPIC : "lists"
  TOPIC ||--o{ TOPIC : "may contain"
  TOPIC ||--o{ NOTE : "contains"
  NOTE ||--o{ HEADING : "is divided by"
  NOTE ||--o{ LINK : "has"
  LINK }o--|| NOTE : "leads to"
  LINK }o--o| HEADING : "may lead to"
  NOTE ||--o| ENTRY : "with a date in the journal, is also"

  TOPIC {
    text id "its address"
    text name "name of the folder"
    point at "place in the brain, in millimetres"
  }
  NOTE {
    text id "its address"
    text title "title, or name of the file"
    text line "one sentence for index and search"
    point place "place in the brain, in millimetres"
    text html "the text, ready to show"
  }
  HEADING {
    text at "its address inside the note"
    text title "the words of the heading"
  }
  LINK {
    text from "the note it stands in"
    text to "the note it leads to"
  }
  ENTRY {
    date date "the day it is from"
    text link "its own page in the journal"
  }
```

| In the diagram | On the disk | In the brain |
|---|---|---|
| Index | the folder with all topics | the box in the middle |
| Topic | a folder | a larger box with a name |
| Note | a file | a small box |
| Heading | a line that begins with `#` | no box; the table of contents when the note is open |
| Link | `[[name]]` in a text | a thin line |
| Entry | a file with a date in the folder of the journal | a small box, and a page in the journal |

**One box for a page, none for a heading.** Headings once had boxes of their own. A long text has dozens of headings, so the network became too large to read.

## 5. From a file to the page

```mermaid
flowchart TD
  W["Write a note<br/>in a folder"] --> C{"Something<br/>private?"}
  C -- yes --> X["Stop and name<br/>file and line"]
  C -- no --> R["Read the folders"]
  R --> L["Find the target<br/>of every link"]
  L --> O["Give new notes a place<br/>in the brain"]
  O --> K["Turn the text<br/>into safe HTML"]
  K --> J1["Topics, notes<br/>and links"]
  K --> J2["One file<br/>for each text"]
  K --> J3["The search"]
  K --> J4["Download<br/>for Obsidian"]
  J1 & J2 & J3 & J4 --> S["Astro builds<br/>the pages"]
```

"Private" means a draft or a hidden comment. Four decisions in this way:

- **The small file and the texts are separate.** To draw the network, the browser needs names, places and links, but no text. A text is fetched when somebody opens the note, the search when somebody clicks into its field.
- **A place is remembered.** A note that moves with every build could never be found again by eye. `kept.json` writes the places down.
- **A mistake stops only itself.** If one note is broken, that note is left out or shown as well as possible, and the report says what to do. The site still gets built.
- **"Safe HTML"** means that only known, harmless tags pass. Code inside a note is shown as text and never run.

The data is written as **JSON**: text with names and values, such as `{ "title": "Heart model" }`. It is close to an object that has only fields. JavaScript reads it without any extra tool.

## 6. Two languages

The website speaks English and German. The notes and the journal are in English only: whoever writes a note writes it once, and nothing has to be translated later.

The German page lies at `/de/`. For its words, the English sentence itself is the key, and one list holds its German twin. A sentence without a twin stays English, so nothing is ever empty.

The switch changes the words where they stand. Without code it is an ordinary link to the other page.

On the German page, buttons and hints are German, and a note stays English. Each English text says in the HTML that it is English, with `lang="en"`. So a program that reads the page aloud pronounces it correctly.

**Addresses.** The journal lies at `/largelanguagemind/`, because that is the name people search for. A note has one page, not one for each language.

## 7. What runs in the browser

- **The stage** asks how far one has scrolled and draws the screen that belongs there. See [design](2-design.md).
- **The brain** hands the scan to the graphics chip. See [the brain](4-the-brain.md).

If the code cannot run, the words are still there, because they stand in the finished page. If somebody asks for less movement, each screen shows its finished state.

**Protection.** The page tells the browser that only files of this site may run as code. If foreign code ever got into a page, the browser would refuse it. This rule is called a *content security policy*.

## 8. Checks

**TypeScript.** In Java the compiler refuses `String s = 5`. JavaScript does not: the mistake shows up when the line runs, perhaps at a visitor's. TypeScript is JavaScript with types. A command of its own checks them, and the build removes them, because browsers do not know them. Here the pages and the tests use it.

**Tests of the rules (Vitest).** A test runs a piece of code with a known input and compares the result. For example: does a link to a heading reach that heading?

**Tests of the pages (Playwright).** Some faults exist only on a screen: a text runs out of its box, a button is covered. So a program opens the real pages in a real browser. It opens a note, searches, goes back, changes the language and tries the site without code.

**The gate** opens every page on nine screens, from a small phone to a large monitor, in the engines of Chrome and Safari. It looks for errors, sideways scrolling, texts that overlap and faults that hurt people who use a keyboard or a screen reader.

## 9. The way online

A recipe puts the site online. All steps are in [document 6](6-run-and-publish.md).

**Why a recipe.** Whoever publishes by hand will one day forget a step. GitHub can run a list of commands after every change; it calls this a *workflow*.

```mermaid
flowchart LR
  A["A change arrives<br/>on GitHub"] --> B["Fetch the packages"] --> C["Look for<br/>private things"] --> D["Read the notes"] --> E["Build"] --> F["Put online"]
```

If a step fails, the ones after it do not run, and the site that is online stays as it was.
