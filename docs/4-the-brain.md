# 4. The brain

How scans of a real brain become a picture one can turn.

**Short version:** the scans are pictures of thin slices. Laid on top of each other they form a block of tiny grey cubes. For every point of the screen, the graphics chip looks through this block and adds up what it meets. The notes hang inside.

![The see-through brain with the notes inside](pictures/brain.webp)

```mermaid
flowchart TD
  subgraph once["Once, on the maker's computer"]
    A["374 scan pictures<br/>of thin slices"] --> B["Clean them"]
    B --> C["Lay them on a grid<br/>of small cubes"]
    C --> D["Pack them<br/>into one file"]
  end
  D --> E
  subgraph visit["At every visit, in the browser"]
    E["Unpack the slices<br/>beside the page"] --> F["Give them to<br/>the graphics chip"]
    F --> G["Look through the block<br/>for every point"]
    H["Boxes and lines<br/>of the notes"] --> G
    G --> I["The picture"]
  end
```

## 1. Where the scans come from

One person donated their brain to research. It was scanned after death with a very strong magnet, so finely that details of a tenth of a millimetre can be seen. The researchers (Edlow and others, 2019) gave the pictures to everybody: [OpenNeuro ds002179](https://openneuro.org/datasets/ds002179), licence CC0. It is not my brain, and the site does not say so.

**Only what is needed.** The scans lie in one very large archive. The page does not need all of it, so a small program fetched only the slices it uses, 374 of them. That works because a server can be asked for a part of a file, for example "bytes 1000 to 2000", and an archive has a list that says where each file begins.

## 2. Cleaning

![Left the slice as it was scanned, right the same slice as the page uses it](pictures/slice.webp)

*The same slice: left as scanned (turned so that it faces the same way), right as it is used.*

| Problem in the scan | What was done |
|---|---|
| The holder and loose crumbs can be seen below and around the brain. | They are cut away. |
| One side is brighter than the other, because a scanner does not measure evenly everywhere. | The brightness is evened out. |
| Between two slices there is a gap. | The values in between are worked out from the slices on both sides. |
| The outermost millimetres have no fine slices. | They come from a coarser scan of the same brain. |

Nothing was drawn and nothing was invented.

## 3. From slices to a block

A picture is a grid of points: columns and rows. Each point is a **pixel**. Lay many pictures on top of each other and a third direction is added. Each point is now a tiny cube, a **voxel**. In Java it would be an array with three indices:

```java
int[][][] brain = new int[385][344][503];   // slice, row, column
```

Each value is a brightness from 0 (black) to 255 (white). A cube is a third of a millimetre wide. That makes about 67 million values.

**Why not a 3D model?** The usual way in games is a *surface*: a skin made of many triangles. It is fast, but it is hollow. A brain made that way has an outside and nothing in it. Here the inside is what matters, so the block of values itself is kept. This is called *volume rendering*, and doctors look at scans with the same technique.

**When not to use it.** For a chair or a car a surface is better: nobody needs its inside, and it costs far less work.

## 4. Making it small

The 374 slices take about 800 MB. Nobody waits for that. The file for the page has 3.7 MB.

| Step | Why it helps |
|---|---|
| cubes of a third instead of a tenth of a millimetre | finer details than the screen shows are not needed |
| each slice packed as a picture (WebP) | picture formats are very good at saving soft greys in little space |
| a second file with cubes of half a millimetre, 2.1 MB | for phones, and for people who have asked their browser to save data |

**The order matters too.** The file does not begin with the first slice but with one near the middle, because that is where the way into the brain starts. So the picture can begin while the rest is still arriving.

## 5. Unpacking beside the page

A page does its work on one single thread. If it unpacks hundreds of pictures there, nothing else moves: no scrolling, no click.

You know threads from Java. The browser has them too, but they are called **workers** and are stricter: a worker shares no variables with the page. Both sides send each other messages. That is less handy, but two threads can never change the same variable at the same time.

Here two to four workers unpack the slices, while the page keeps moving.

## 6. The graphics chip

**Why.** A screen has millions of points. The picture has to be worked out anew for all of them, many times a second. A normal processor does a few things at a time, quickly. A graphics chip does thousands of simple things at the same time.

**What came before.** Browsers could not reach that chip for a long time. People had to install extra programs. **WebGL** changed that: it is a set of commands every modern browser understands. Version 2 can hold a block with three directions, and exactly that is needed here.

**How.** One writes a small program that is run once *for every point of the screen*. It is called a **shader**. The name comes from its first job: shading surfaces. A tiny example, not from this site, without the opening lines every such program needs:

```glsl
out vec4 colour;
void main() {
  colour = vec4(0.5, 0.5, 0.5, 1.0);
}
```

- `void main()` is where it starts, as in Java. But nobody writes a loop over the points. The chip starts one `main` for each.
- `vec4` is a type with four numbers. Here: red, green, blue, and how solid the point is.
- `out` says: this value is the result.

So this shader paints every point grey. The language looks like C because it was built on it.

**When not.** If the steps depend on each other. Thousands of workers at once only help when each can do its part alone.

## 7. Looking through the block

For every point of the screen the shader does the same thing: it follows a straight line from the eye into the brain and walks along it in small steps.

Think of looking into fog. Each metre of fog hides a little of what is behind it. After enough metres you see only fog.

In Java-like words, much simplified:

```java
double light = 0, hidden = 0;
while (insideTheBlock(place) && hidden < 0.99) {
    double value = brain.at(place);        // how bright is the scan here?
    double solid = howSolid(value);        // black: 0, bright tissue: a little
    light  += (1 - hidden) * solid * value;
    hidden += (1 - hidden) * solid;
    place = place.oneStepFurther();
}
```

- `hidden` grows from 0 to 1. What lies further back counts less and less.
- `howSolid` decides the whole look. If all tissue is solid, one sees a grey lump. If too little is, one sees smoke. Here the tissue is faint and the edges, where the brightness changes quickly, count a little more. That is why one sees the folds and can still look inside.

There is **no lamp and no shadow** in it. Only the brightness of the scan decides.

**Saving steps.** Much of the block is empty. A second, coarse block stores for every group of 8 × 8 × 8 cubes whether there is anything in it. Empty groups are jumped over in one step.

## 8. The notes inside

Boxes and lines are drawn into a picture of their own. Together with each point its distance from the eye is stored.

When the line from section 7 arrives at that distance, the shader knows: all tissue so far lies in front of the box, all that follows lies behind it. So a box is really *in* the brain. When one turns it, folds pass in front.

A small share of every box is always shown, whatever lies in front. Otherwise a note deep inside could not be found.

**Where they stand.** Each topic has a place in a real region, given in millimetres. Its pages stand round it in even steps. Which topic belongs to which region is a choice, not science.

## 9. Moving and standing still

| | While it moves | When it stands still |
|---|---|---|
| Picture | coarser, but at once | sharp |
| How | fewer points | worked out in 48 pieces, a few in each frame |

The eye does not see fine details in movement, and it does in rest. If the sharp picture were worked out in one go, the computer would stop for a moment. In pieces nobody notices it.

When nothing changes, nothing is drawn. A page that keeps the chip busy without need empties the battery.

## 10. When something is missing

- **No WebGL 2, or the file does not arrive:** list, search and all texts still work, only without the picture.
- **A setting for less movement:** the brain is there at once, without the flight into it.
- **Keyboard and screen reader:** the topics stand in a normal list beside the brain.

## Where to find it

| File in `studio/live/main-page/inside/` | Its job |
|---|---|
| `brain.js` | the block and the shaders |
| `unpack.js` | the workers |
| `camera.js` | where the eye is and how it moves |
| `graph.js`, `islands.js`, `names.js` | boxes, their places, their names |
| `panel.js`, `reader.js`, `list.js`, `search.js` | reading, list, search |
| `main.js` | joins all of them |

The programs that clean and pack the scans are `fetch-slices.py` and `clean-scan*.py` in `studio/assets/src/brain-notes/`.

## Sources

Scans: Edlow and others 2019, [OpenNeuro ds002179](https://openneuro.org/datasets/ds002179), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Changed as described in section 2. The brain on the screens of the main page is the same one.
