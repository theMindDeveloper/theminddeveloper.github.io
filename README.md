<div align="center">

<a href="https://theminddev.com"><img src="docs/pictures/first-screen.webp" alt="First screen: a head cut open from the side. The front of the brain is made of small square cells. Beside it: I turn ideas into working, usable systems" width="100%" /></a>

<br /><br />

<img src="website/public/icon-512.png" alt="theMindDev logo: a nerve cell cut out of a square" width="96" />

# theMindDev

#### The personal website of Mohammad Alhaj Hussein. A brain you can open, and the way from an idea to a working product.

**[Website](https://theminddev.com)** · **[LinkedIn](https://www.linkedin.com/in/mohammad-alhaj-hussein-915084393)** · **[Email](mailto:theminddevlab@gmail.com)**

<br />

[![License: all rights reserved](https://img.shields.io/badge/License-All%20rights%20reserved-ffffff?style=flat-square&labelColor=0a0a0a)](LICENSE)
[![Languages: EN and DE](https://img.shields.io/badge/Languages-EN%20%C2%B7%20DE-ffffff?style=flat-square&labelColor=0a0a0a)](#sitemap)
[![No cookies, no tracking](https://img.shields.io/badge/Cookies%20%C2%B7%20Tracking-none-ffffff?style=flat-square&labelColor=0a0a0a)](#how-it-works)

<img alt="Astro" src="https://img.shields.io/badge/Astro-0a0a0a?style=flat-square&logo=astro&logoColor=white" />
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-0a0a0a?style=flat-square&logo=javascript&logoColor=F7DF1E" />
<img alt="WebGL2" src="https://img.shields.io/badge/WebGL2-990000?style=flat-square&logo=webgl&logoColor=white" />
<img alt="Markdown" src="https://img.shields.io/badge/Markdown-0a0a0a?style=flat-square&logo=markdown&logoColor=white" />
<img alt="Obsidian" src="https://img.shields.io/badge/Obsidian-7C3AED?style=flat-square&logo=obsidian&logoColor=white" />
<img alt="Vitest" src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" />
<img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square" />
<img alt="pnpm" src="https://img.shields.io/badge/pnpm-0a0a0a?style=flat-square&logo=pnpm&logoColor=F69220" />

[Overview](#overview) · [Tour](#tour) · [Tech stack](#tech-stack) · [How it works](#how-it-works) · [Sitemap](#sitemap) · [Getting started](#getting-started) · [Documentation](#documentation)

</div>

---

## Overview

The website is one page and one brain.

- **The page** follows a product from the first thought to the finished screen: concept, requirements, system design, engineering, user experience, infrastructure. Most steps link to a real project that shows it.
- **The brain** holds my notes. It can be turned, searched and read. A folder is a topic, a file is a note, and a link between two notes is a line in the brain.
- **The journal**, *Large Language Mind*, collects longer texts about minds and machines.

The design has one idea: a brain scan and a program are both made of small squares. So tissue turns into square cells, and the cells become the product.

---

## Tour

### From an idea to a product

| Concept | Requirements |
|---|---|
| ![Concept: a brain from the side, its front dissolving into cells, beside a sketched window](docs/pictures/concept.webp) | ![Requirements: a brain from behind, two marked places turn into square cells, beside them two sketches with one requirement each](docs/pictures/cells.webp) |
| **System design** | **Engineering** |
| ![System design: three connected classes, View, Service and Repository, each cut out of a brain scan](docs/pictures/system-design.webp) | ![Engineering: a brain seen from above whose left side becomes square cells, and three versions of a small window](docs/pictures/engineering.webp) |
| **User experience** | **Infrastructure** |
| ![User experience: a hand made of light presses the button of a finished screen](docs/pictures/user-experience.webp) | ![Infrastructure: a real spine turns into the servers of a rack](docs/pictures/infrastructure.webp) |
| **Minds and machines** | **Projects** |
| ![Minds and machines: a brain that is half tissue and half neural network](docs/pictures/minds.webp) | ![Projects: KRNL0, Mindboard, SuperHirn, heart disease prediction and Large Language Mind](docs/pictures/projects.webp) |

### Inside the brain

![The see-through brain in 3D with topics and notes as connected boxes, and the list of topics on the left](docs/pictures/brain.webp)

| A note | A topic |
|---|---|
| ![The note about Mindboard, with links to the notes it is connected with](docs/pictures/note.webp) | ![The topic Machine learning with its notes and the topics it is connected with](docs/pictures/category-page.webp) |

### The journal

| The opening | An entry |
|---|---|
| ![Large Language Mind: a nerve cell on the left, a network of squares on the right, joined by one fibre](docs/pictures/journal.webp) | ![An entry of the journal: Neuromorphic Neurons vs von Neumann Neurons](docs/pictures/entry.webp) |

### On a phone

<p align="center">
<img src="docs/pictures/phone-start.webp" width="24%" alt="Phone: the first screen" />
<img src="docs/pictures/phone.webp" width="24%" alt="Phone: engineering" />
<img src="docs/pictures/phone-infrastructure.webp" width="24%" alt="Phone: infrastructure" />
<img src="docs/pictures/phone-projects.webp" width="24%" alt="Phone: projects" />
</p>

---

## Tech stack

| Part | Technology | Why |
|---|---|---|
| Pages | [Astro](https://astro.build) | The pages are built once, before anybody visits. A visitor can read at once, and no server program can fail |
| Scroll stage | JavaScript, Canvas, CSS | One page with one stage. A framework would add weight and solve nothing here |
| 3D brain | WebGL2, own renderer | The brain is a block of scan slices, not a model with a surface. The graphics chip draws it slice by slice, without a 3D library |
| Notes and journal | Markdown, [Obsidian](https://obsidian.md) | Writing and publishing use the same file |
| Notes tool | Node.js, own code | Reads the folders, resolves the links and gives every note a fixed place in the brain |
| Formulas | [KaTeX](https://katex.org) | Set during the build, so the reader loads no code for them |
| Pictures | [sharp](https://sharp.pixelplumbing.com), WebP | A phone does not load a picture made for a large screen |
| Code quality | TypeScript, ESLint, Prettier | Finds a wrong name or type before the page is opened |
| Tests | [Vitest](https://vitest.dev), [Playwright](https://playwright.dev), [axe](https://github.com/dequelabs/axe-core) | Rules, real pages in the engines of Chrome and Safari, and accessibility |

---

## How it works

```mermaid
flowchart LR
  subgraph build["Build, once"]
    direction TB
    N["Notes and journal<br/>Markdown"] --> T["Notes tool"]
    T --> D["Topics, links, places,<br/>search data"]
    D --> A["Astro"]
    P["Page, stage<br/>and words"] --> A
  end
  subgraph browser["In the browser"]
    direction TB
    H["Finished HTML<br/>readable at once"] --> G["Scroll stage"]
    H --> B["3D brain<br/>WebGL2"]
  end
  A --> H
```

1. **A note is a file.** The notes tool turns the folder into data: topics, links, search, and a zip that opens in Obsidian.
2. **A note keeps its place.** Its position in the brain is written down once, so it can be found again by eye.
3. **The pages are finished before the visit.** Without JavaScript or WebGL the words are still there, and every note has an ordinary page of its own.
4. **Two languages, one source.** The German page is made from the English one and a list of translations. Notes and journal are in English.
5. **Private by design.** No cookies, no tracking, no form, no database. A content security policy lets only files of this site run.

More in [How it is built](docs/3-how-it-is-built.md) and [The brain](docs/4-the-brain.md).

---

## Sitemap

```text
theminddev.com
├── /                               the page: from an idea to a product
├── /brain/                         the brain in 3D, with an index of all notes
│   ├── /brain/topic/<topic>/       one topic and its notes
│   └── /brain/<note>/              one note
├── /largelanguagemind/             the journal, Large Language Mind
│   └── /largelanguagemind/<entry>/ one entry
├── /legal/                         imprint and privacy
└── /de/                            the page in German
    ├── /de/brain/
    └── /de/legal/
```

Search engines get [`/sitemap-index.xml`](https://theminddev.com/sitemap-index.xml).

---

## Project structure

```text
.
├── website/                              the site: pages, layouts, tests, build
│   ├── src/                              Astro pages and components
│   ├── scripts/                          take-over, checks, old addresses
│   ├── tests/                            unit and end-to-end tests
│   └── gate/                             every page on nine screen sizes
├── studio/
│   ├── live/main-page/                   source of the scroll stage
│   ├── live/neurons/brain-notes/         source of the 3D brain
│   ├── assets/src/brain-notes/notes/     the notes, as Markdown files
│   └── words/de.json                     German words
└── docs/                                 documentation
```

---

## Getting started

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
git clone https://github.com/theMindDeveloper/theminddeveloper.github.io.git
cd theminddeveloper.github.io/website
npx pnpm@12.5.1 install   # packages
npx pnpm@12.5.1 notes     # data of the brain, from the notes
npx pnpm@12.5.1 dev       # local server
```

| Command | What it does |
|---|---|
| `dev` | local server with live updates |
| `notes` | reads the notes again |
| `build` | writes the finished site to `website/dist` |
| `validate` | lint, types, unit tests and build |
| `test:e2e` | uses the built site like a visitor |
| `gate` | checks every page on nine screen sizes, with accessibility |

---

## Documentation

| | Document | Answers |
|---|---|---|
| 1 | [Idea and journey](docs/1-idea-and-journey.md) | Which versions came before this one, and why were they refused? |
| 2 | [Design](docs/2-design.md) | Which rules hold the look together? |
| 3 | [How it is built](docs/3-how-it-is-built.md) | Which parts are there, and why these? |
| 4 | [The brain](docs/4-the-brain.md) | How does a scan become a picture one can turn? |
| 5 | [Adding notes](docs/5-adding-notes.md) | How does a new note go online? |
| 6 | [Run and publish](docs/6-run-and-publish.md) | How is it tested, and how does it go online? |

---

## Credits

- **Brain:** scans of one donated human brain, Edlow and others 2019, [OpenNeuro ds002179](https://openneuro.org/datasets/ds002179), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Spine:** real anatomical sections, [Visible Human Project](https://www.nlm.nih.gov/research/visible/visible_human.html), changed. Courtesy of the U.S. National Library of Medicine. The data may not be the most current from the library.
- **Head and hand:** illustrations. The shape of the hand of light comes from [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles), MIT, Copyright (c) 2019 Amazon, changed.
- **Font:** [Zalando Sans](https://github.com/zalando/sans), SIL Open Font License 1.1.
- **Starting point:** the Astro template [Velocity](https://github.com/southwellmedia/velocity) by Southwell Media, [license](website/THIRD-PARTY-NOTICES.md).

The full list is in [SOURCES.md](website/SOURCES.md).

## License

© 2026 Mohammad Alhaj Hussein (theMindDev). **All rights reserved.**

You are welcome to read the code and to see how the website works. Copying, changing, publishing or using the code, the texts, the logo, the photo or the design needs written permission: [theminddevlab@gmail.com](mailto:theminddevlab@gmail.com). The full text is in [LICENSE](LICENSE).

Material of others keeps its own license, see [Credits](#credits) and [third-party notices](website/THIRD-PARTY-NOTICES.md).
