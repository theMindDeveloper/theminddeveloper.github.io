# 5. Adding notes

**The one rule: a folder is a topic, a file is a note.** Put a file into a folder, and it appears in the brain, the index, the search and the download. There is no list to keep.

![The brain with its topics. Each topic has a larger box with smaller boxes round it, one for each note](pictures/brain.webp)

## A new note in three steps

1. Open the folder `studio/assets/src/brain-notes/notes` in Obsidian, once, with "Open folder as vault".
2. Make a file in one of the topics, or copy `_template.md`, and write.
3. Save. The next build does the rest.

A file with nothing but text is enough:

```markdown
A server without a backup is a server on loan. I learned it with [[Linux and Docker]].
```

Its title is the name of the file. Its line in the index is the first sentence.

**Notes are in English only.** The website around them speaks German too, but a note is written once.

## The folder

```
notes/
  _template.md                    copy it, or begin with an empty file
  Machine learning/               a topic
    _index.md                     optional: words of its own for the topic's page
    Heart model.md                a note
    pictures/curve.webp           pictures lie where Obsidian puts them
    Neural networks/              a folder in a topic: a topic of its own
  Large Language Mind/            the journal
```

| I want | I do |
|---|---|
| a new note | put a `.md` file into a folder |
| a new topic | make a folder; it gets a free place in the brain and keeps it |
| a connection | write `[[Name of the note]]` |
| other words for a link | `[[Heart model\|the model for the heart]]` |
| a picture | drag it into the text |
| an entry in the journal | put the file into `Large Language Mind` and give it a `date` |
| another name for a note | rename it in Obsidian; its place stays and its old address leads on |

## Details at the top

Some things do not belong into the text, such as a date. They stand at the top between two lines of `---`. **Nothing there is required.**

```markdown
---
title: The name of the note
line: One sentence for the index and the search.
tags: [words, for, the, search]
link: https://example.com
date: 2026-12-26
---

Here begins the text.

## A heading

Headings become the table of contents.
```

| Name | If it is missing |
|---|---|
| `title` | the first heading, or else the name of the file |
| `line` | the first sentence |
| `tags` | the search still finds every word of the text |
| `link` | no link below the text |
| `date` | needed only for an entry of the journal |

## The page of a topic

Every topic has a page with its notes and the topics it is connected with. It makes itself. Words of your own for it go into `_index.md` in the folder.

![The page of the topic Machine learning: its two notes, then the topics it is connected with](pictures/category-page.webp)

## Pictures

In the note stands `![[machine.svg|What the picture shows|600]]`. The words help people who cannot see the picture; the number is the width and can be left out.

A picture may have a second version for the phone. It is found by its name:

| File | Shown |
|---|---|
| `machine.svg` | to everybody; the only one that is needed |
| `machine.phone.svg` | on small screens, for example with larger words |

## Not ready yet

**Everything in `notes/` is public**, because anybody can read the folder on GitHub. What is not ready lies in the folder `drafts/` beside it. That folder is not read and is not part of the repository. When a note is ready, move it into its topic.

If something hidden slips into `notes/`, the build stops and names the file and the line. Hidden means: `draft: true`, a comment between two `%%`, or a name that begins with `_`. Two names are allowed: `_index.md` and `_template.md`.

## When something is wrong

- One broken note never stops the site. It is left out, or shown as well as possible.
- The report of the build names the file, the line and what to do.
- An empty file is not a note yet. It is left out and named.
- A link to a note that nobody has written yet is fine. It becomes a link once the note exists.

## Words of the main page

The screens of the main page are in the brain as notes too. The build writes those files from the page. Change such words on the page and not in the note, or the next build writes over them.
