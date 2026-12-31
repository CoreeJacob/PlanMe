// A guide to PlanMe's files, for another app or assistant that reads or changes boards. PlanMe
// keeps it up to date at <boards folder>/.planme/file-format.md (hidden in Finder).

import { promises as fs } from 'node:fs'
import path from 'node:path'
import { FORMAT } from '@shared/types'
import { writeFileAtomic } from './files'

export const GUIDE = `# PlanMe file format (format ${FORMAT})

PlanMe is a planning board app (sticky notes, shapes, arrows, to-do lists, sections, pictures,
on tabs). Everything is plain JSON in this folder, and you may read and change it. If PlanMe is
open on a board you change, the board updates within a second: what you changed flashes, and the
person can undo your change with ⌘Z. If you both changed the same item, your version wins.

This guide is written by PlanMe and kept up to date; don't edit it.

## Rules

- **Write each file whole, in one go:** write to a temporary file next to it (e.g. \`board.json.tmp\`),
  then rename it over the real one. A half-written file is ignored until it's complete.
- **Keep \`"format": ${FORMAT}\`** in board.json and in every tab file. PlanMe refuses newer formats.
- **Ids** are any strings, unique within the board (random UUIDs are best). Never reuse or change an
  existing item's id: links, arrows and undo depend on them.
- Keep the JSON valid, and keep fields you don't understand as they were.
- **Give every item all the fields this guide lists for its kind**, unless a field is marked optional.
  Even a picture or a section needs \`text\` (use \`""\` for none). If something is missing, PlanMe fills
  in the usual value as it opens the board and tells the person their files needed fixing.
- Change what you mean to change and leave the rest alone (including each tab's \`view\`).
- Folder names starting with "." (like this one) aren't boards.

## Folders

\`\`\`
<boards folder>/
  .planme/file-format.md   this guide
  My Game/                 one folder per board (the folder name is the board's name)
    board.json             the tabs, in order, and the board's statuses
    tabs/<tab id>.json     what's on each tab
    images/                pictures the board uses (any sub-folders)
\`\`\`

To make a new board, make a folder with a board.json and a file for each of its tabs.

## board.json

\`\`\`json
{
  "format": ${FORMAT},
  "tabs": [{ "id": "a1", "name": "Overview" }, { "id": "b2", "name": "Level 1" }],
  "statuses": [
    { "id": "todo", "name": "To do", "color": "grey", "kind": "todo" },
    { "id": "doing", "name": "Doing", "color": "blue", "kind": "doing" },
    { "id": "done", "name": "Done", "color": "green", "kind": "done" },
    { "id": "blocked", "name": "Blocked", "color": "red", "kind": "other" }
  ],
  "tags": [{ "id": "art", "name": "Art", "color": "purple" }, { "id": "combat", "name": "Combat", "color": "red" }]
}
\`\`\`

- \`tabs\`: in the order they're shown. Adding a tab means adding it here AND writing its tab file
  (write the tab file first). Removing one: take it out of here, then delete its file.
- \`statuses\`: the board's own list. \`kind\` is \`todo\` (not started), \`doing\`, \`done\` (finished:
  it fades on the board) or \`other\`. Colours: grey, blue, green, red, orange, yellow, purple, pink, teal.
- \`tags\`: optional, the board's own tags: what area of the game something is part of. Same colours
  as statuses. To use a new tag, add it here first.
- \`groups\`: optional, linked groups (see below).

## tabs/<tab id>.json

\`\`\`json
{ "format": ${FORMAT}, "id": "b2", "view": { "x": 0, "y": 0, "zoom": 1 }, "items": [ ... ] }
\`\`\`

\`items\` are drawn in order (later ones on top; sections are always behind everything).

### Positions

Board units are pixels at 100% zoom. \`x\`, \`y\` is an item's top-left corner; \`y\` grows downwards.
The point 0,0 is in the middle of a new tab's screen, and a laptop screen shows roughly
1200 × 750 units around it. Leave gaps (40 or more) between things so they don't overlap.

### Every item except arrows has

| field | |
|---|---|
| \`id\`, \`type\` | \`type\` is one of note, text, box, section, todo, image |
| \`x\`, \`y\`, \`w\`, \`h\` | position and size (at least 20 wide and high) |
| \`text\` | the words, as simple HTML: only \`<b>\`, \`<i>\`, \`<u>\`, \`<s>\` (crossed out: an idea dropped but kept on purpose; when all the words are crossed out the item fades back), \`<div>\` (a line) and \`<br>\`; escape \`<\`, \`>\` and \`&\`. Always there: \`""\` for none (a picture usually has none) |
| \`status\` | optional: the id of one of the board's statuses |
| \`statusAt\` | optional: when the status was set, in milliseconds since 1970 |
| \`link\` | optional: \`{ "type": "tab", "tab": "<tab id>" }\`, \`{ "type": "item", "item": "<item id on any tab>" }\` or \`{ "type": "web", "url": "https://…" }\` |
| \`locked\` | optional: \`true\` stops the person moving, resizing or deleting it by accident |
| \`tags\` | optional: ids of the board's tags, e.g. \`["art", "combat"]\` |
| \`details\` | optional: longer notes behind the short \`text\`, as the same simple HTML plus \`<ul>\`/\`<ol>\` and \`<li>\` lists. Put long descriptions here and keep \`text\` short |
| \`group\` | optional: this is part of a linked group (arrows can have this too); see below |

### The kinds, with their own fields and usual sizes

- **note** (sticky note, 200 × 200): \`color\`: yellow, orange, pink, purple, blue, teal, green or grey.
  The words shrink to fit, so keep them short.
- **text** (words on their own, 240 wide): \`color\`: default, grey, red, orange, green, blue or purple;
  \`fontSize\` (20 is normal). \`h\` follows the words (PlanMe sets it).
- **box** (a shape with words in the middle, 200 × 120): \`shape\`: rect, rounded, oval, diamond,
  parallelogram or cylinder; \`fill\`: none, white or a note colour; \`border\`: a text colour or none.
- **section** (a labelled area that holds what's fully inside it, 600 × 400): \`color\`: a note colour;
  \`text\` is its title. Put things inside by placing them entirely within its rectangle.
- **todo** (a to-do list, 260 wide): \`color\`: white or a note colour; \`text\` is its title;
  \`entries\`: \`[{ "id": "…", "text": "plain words", "done": false }]\`; \`auto\`: \`true\` lets its
  status follow its ticks (the board's first status of kind todo with none ticked, doing with
  some, done with all),
  \`false\` keeps the \`status\` you give it. \`h\` follows the lines (PlanMe sets it).
- **image** (a picture): \`src\`: its path inside the board's folder, always starting \`images/\`
  (copy the picture file in there first); \`name\`: its file name; \`text\`: \`""\` (or words shown with it).
  Keep \`w\`/\`h\` in the picture's proportions, e.g.
  \`{ "id": "…", "type": "image", "text": "", "x": 0, "y": 0, "w": 300, "h": 100, "src": "images/logo.png", "name": "logo.png" }\`.
  A **sprite** from the person's SpriteBuilder library is an image with \`"sprite": { "path": "Characters/hero.png" }\`
  (its path inside that library); PlanMe shows it live from there, and \`src\` is \`sprites/<the same path>\`, the
  board's own copy (PlanMe makes it). Never change the SpriteBuilder library itself.

### Arrows

\`\`\`json
{
  "id": "…", "type": "arrow", "text": "",
  "from": { "item": "<item id>", "x": 0, "y": 0 },
  "to": { "item": null, "x": 400, "y": 120 },
  "route": "straight", "heads": "end", "dashed": false, "color": "default", "width": 2
}
\`\`\`

- An end joined to an item has its \`item\` id (and \`x\`, \`y\` roughly where it was, as a fallback);
  it meets the item on the side facing the other end. A loose end has \`item: null\` and sits at \`x\`, \`y\`.
  Arrows join to notes, text, boxes, to-do lists and pictures, not sections.
- \`route\`: straight, elbow (right angles) or curve. \`heads\`: end, both or none. \`color\`: a text colour.
  \`width\`: 2, 3.5 or 5.
- \`bends\`: optional points (\`[{ "x": 0, "y": -150 }]\`) a straight or curved arrow goes through, in order,
  to route it round things in the way. An elbow arrow uses only the first: where its middle run goes.
- \`labelAt\`: optional, where the label sits along the arrow, from 0 (start) to 1 (end); 0.5 if left out.
- \`text\` is an optional label. An optional \`pin\` (\`{ "x": 1, "y": 0.5 }\`, fractions of the item's
  width and height) fixes an end to one spot on the item's edge.

## Linked groups

A group (say "Hero": a note and its gear) can have a copy on several tabs, and the copies stay
the same: change a part in one copy and PlanMe makes the same change in every copy.

- board.json \`groups\`: \`[{ "id": "g1", "name": "Hero", "copies": [{ "id": "c1", "tab": "a1", "x": 0, "y": 0 }, { "id": "c2", "tab": "b2", "x": 600, "y": 200 }] }]\`.
  Each copy has the tab it's on and where it is (the top-left of its parts).
- Each part of a copy is an ordinary item with \`"group": { "id": "g1", "copy": "c1", "member": "p0" }\`.
  \`member\` names the part, and is the same in every copy; ids differ per copy. A part's place within
  the group is its \`x\`, \`y\` minus its copy's \`x\`, \`y\`, the same in every copy.
- **Changing a part:** if PlanMe is open, change it in one copy and PlanMe updates the others. If it
  isn't, make the same change to that part in every copy.
- **Moving a whole copy:** move all its parts by the same amount and change that copy's \`x\`, \`y\` to match.
- Easiest of all: leave making, adding to or removing groups to the person; edit parts' words,
  details, statuses and tags.

## A whole tab file

\`\`\`json
{
  "format": ${FORMAT},
  "id": "b2",
  "view": { "x": 0, "y": 0, "zoom": 1 },
  "items": [
    { "id": "s1", "type": "section", "text": "Act 1", "x": -400, "y": -250, "w": 800, "h": 500, "color": "blue" },
    { "id": "n1", "type": "note", "text": "Opening cutscene", "x": -350, "y": -180, "w": 200, "h": 200, "color": "yellow" },
    { "id": "n2", "type": "box", "text": "Boss <b>fight</b>", "x": 100, "y": -140, "w": 200, "h": 120,
      "shape": "rounded", "fill": "white", "border": "default", "status": "doing", "link": { "type": "tab", "tab": "a1" } },
    { "id": "a1x", "type": "arrow", "text": "", "from": { "item": "n1", "x": 0, "y": 0 }, "to": { "item": "n2", "x": 0, "y": 0 },
      "route": "straight", "heads": "end", "dashed": false, "color": "default", "width": 2 },
    { "id": "t1", "type": "todo", "text": "Jobs", "x": -350, "y": 60, "w": 260, "h": 120, "color": "white", "auto": true,
      "entries": [{ "id": "e1", "text": "Draw the map", "done": true }, { "id": "e2", "text": "Write the music", "done": false }] }
  ]
}
\`\`\`
`

/** Writes the guide into a boards folder, if it isn't there already as it is now. */
export async function writeGuide(root: string): Promise<void> {
  const file = path.join(root, '.planme', 'file-format.md')
  const current = await fs.readFile(file, 'utf8').catch(() => null)
  if (current !== GUIDE) await writeFileAtomic(file, GUIDE)
}
