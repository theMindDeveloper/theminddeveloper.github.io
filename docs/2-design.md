# 2. Design

The rules behind the look, and the reason for each. Exact values stand in tables, so that a new part can be built from them.

**Short version:** one idea, greys only, one typeface in two widths, one brain on one stage, square cells, calm movement.

## The idea

A scan and a program are both made of small squares. In a scan each square holds the brightness of a bit of tissue. On a screen each square holds a bit of light.

So on this site tissue turns into square cells, and the cells become something that was built: a picture, a light on a server, the connector between two modules.

![Requirements: a brain from behind. Two places are marked and show square cells. Beside them two sketches with one requirement each](pictures/cells.webp)

This gives a test for every new part: **does it read something real, or build something?** Cells scattered as decoration do neither, so there are none.

## One product, ten screens

The page does not list skills. It shows one small product growing, and each screen shows the same thing one step further.

> **[ PICTURE MISSING: all ten screens side by side. Take it when the brain and the header are final. ]**

| Screen | What happens to the product |
|---|---|
| Start | the brain in the head begins to turn into cells |
| Concept | a rough pen sketch |
| Requirements | two faults in the sketch, each with a requirement one can check |
| System design | three modules whose connectors fit |
| Engineering | three versions; at the end both requirements have their tick |
| User experience | the finished screen; a hand sets the button into its place |
| Infrastructure | the spine carries the servers it runs on |
| Minds and machines | one half of the brain is tissue, the other half cells |
| Projects | the real projects, only as links |
| Write to me | the logo, cut out of the scan |

Projects are only links on purpose. Numbers, dates and screenshots go out of date; a link does not.

## One brain, one stage

An earlier version showed two different brains, and the jump from one to the other was hard to miss. Now there is **one stage**: a fixed area that stays in the window while the content on it changes. The brain turns, comes closer or steps back, but it is always the same one, from the same scans.

The stage is measured in its own units, 1440 wide and 900 high. A window of another size shows the same stage larger or smaller, so nothing has to be placed again for each screen.

- 12 columns, margin 40, gap between columns 24
- **one left edge** for logo, titles and footer
- gaps only from this row: 4, 8, 12, 16, 24, 32, 48, 64

Why a fixed row of gaps? With free choice one ends up with 13, 15 and 17 beside each other. Nobody can name the fault, but it looks careless.

## Black, white, greys

| Name | Value | For |
|---|---|---|
| ground | `#000000` | the page |
| panel | `#191919` | everything that is a panel |
| raised | `#2c2c2c` | what sits in a panel |
| line | `#4a4a4a` | the few lines |
| mute | `#6e6e6e` | drawn bars that stand for text, never real text |
| quiet | `#a8a8a8` | small text beside the main text |
| ink | `#efefef` | text, main button, icons |
| bright | `#ffffff` | only when the pointer is on something |

Colour was tried: each region of the brain had its own. It did not fit the black and white page, and the brain was better when it was simple and looked like biology. In grey the scan stays what it is.

There are no shadows, no glow and no colour gradients. A scan has no lamp shining on it: its greys come from the tissue alone. The page follows the same rule, so a panel is simply a lighter field.

**Can everybody read it?** Contrast is the ratio between the brightness of text and ground. The usual rule for accessible sites (WCAG, level AA) asks for 4.5 : 1. Quiet text has 8.8 : 1 on black and 7.3 : 1 on a panel.

## Type

Four directions were set side by side with the same words and the same picture.

![The same first screen in four typefaces: wide, round, tall and sharp](pictures/type-directions.webp)

**The first one was chosen:** Zalando Sans Expanded for titles, Zalando Sans for text. Its even line, pulled wide, is like the lines of the brain, and the name set in it already works as a logo.

| Role | Computer, size/line | Phone |
|---|---|---|
| Headline | 53/57 | 33/35 |
| Title of a screen | 44/48 | 30/33 |
| Text | 19/28 | 17/24 |
| Panels, header, buttons | 16/24 | 14/20 |

Nothing is smaller than 14 px. The font files lie on the site itself, so no other company learns who visits.

## Shape

- **One round corner: 6.** Buttons, panels and windows have it. Cells and lights are square.
- **One line weight: 1.5.** For icons, arrows and frames.
- **No line that connects two things** on the stage. Lines from the brain to a sketch or a button were drawn once and removed: they were there because "there should be a line", not because they said something. What links brain and work are the cells that travel.
- **In the network of notes** thin lines are right, because there each line is a real link.

A cell shows brightness with five signs: nothing, a dot, a hollow square, a hollow square with a core, a full square.

![Infrastructure: on the left a real spine, on the right the servers. Between them the tissue turns into square cells](pictures/infrastructure.webp)

## Movement

Movement explains what became of what. It is never there to impress.

| Rule | Value |
|---|---|
| From screen to screen | 0.8 s |
| What a screen adds after that | at most 1.8 s |
| Pointer on a button | 0.15 s, only the colour changes, nothing lifts |
| Start and end | soft, nothing bounces |

**One thing is handed on.** The next screen draws it from its first frame, exactly where the last screen left it. That is why ten screens feel like one film.

**Reduced motion.** Some people get dizzy from movement, and every operating system has a setting for it. The site asks for that setting and then shows the finished state at once.

## Phone

A phone is not a narrow computer screen, so it has a stage of its own, 390 x 844:

- the picture stands above, the words below
- cells are 5 units instead of 8, or the drawing would become too coarse
- links are at least 44 px high, so that a finger can hit them
- the header keeps the logo, the button and a menu
- the heavy 3D scan is fetched only when somebody opens the brain, and in a smaller version

<img src="pictures/phone.webp" width="300" alt="Phone: a brain seen from above whose left side becomes square cells, three versions of a small window below, then the words">

## The journal

*Large Language Mind* is a research journal with long texts. It has pages of its own, but the same type, greys and cells. Its opening picture is drawn by a program: one light runs from a nerve cell into a network.

![Large Language Mind: a nerve cell on the left, a network of squares on the right, joined by one fibre](pictures/journal.webp)
