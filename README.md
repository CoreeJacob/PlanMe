# PlanMe

A personal planning board for game projects, in the spirit of Miro. A Mac app built with Electron, React and TypeScript.

## Running it

- `npm run install-app` builds PlanMe.app and copies it into /Applications. Run it again after changes.
- `npm run dev` runs it from the source, reloading as files change.
- `npm test` runs the unit tests, and `npm run test:e2e` runs the end-to-end tests on a throwaway boards folder. `npm run test:stress` runs each end-to-end test three times.
- `npm run icon` redraws the app icon (build/icon.png).

## Where boards are saved

Each board is a folder in `~/Documents/PlanMe` (you can change this on the Boards screen):

```
My Game/
  board.json       the tabs, in order, with their names
  tabs/<id>.json   what's on each tab, and where it was last looked at
  images/          pictures added to the board (copies; very large ones shrunk to 4000 pixels)
```

## Changes from outside PlanMe

Another app or assistant can read and change boards while PlanMe is open. `.planme/file-format.md` in the boards folder (hidden in Finder; PlanMe writes it and keeps it up to date) explains the files for it. When a board's files change, the open board updates within a second: what changed flashes, a message says where, and ⌘Z takes the change back. Anything being dragged or typed is finished first. Changes made in the app are kept too (if both changed the same item, the outside change wins), and PlanMe never saves over a change from outside before bringing it in. New boards appear on the Boards screen.

## Backups

Before a board changes, it's backed up into a `PlanMe Backups` folder next to your boards folder (so `~/Documents/PlanMe Backups/My Game/2026-10-28 21.07.31/`), at most once an hour. The newest 24 are kept, plus one a day for 30 days. Pictures are copied as clones, which take no extra space until they change. To get one back: Boards screen → Backups… (or right-click a board → Restore from Backup…). It comes back as a new board, so nothing is overwritten. Backups of deleted boards are listed too.

The app's own settings (which folder, which board was open, light or dark) are in `~/Library/Application Support/PlanMe/settings.json`.

Changes are saved a moment after you make them, and straight away when the window closes. Every file is written to a temporary file first and then swapped in, so a crash can't leave one half-written.

## Keys

| | |
|---|---|
| Scroll | Move around |
| Pinch, or ⌘-scroll | Zoom where the pointer is |
| Space + drag, or middle-button drag | Move around |
| V / H | Select / Hand tool |
| N / T / B / S | Sticky note / Text / Shape / Section tool (click to place, or drag to size). The Shape tool offers rectangle, rounded, oval, diamond, parallelogram and cylinder |
| L | To-do list: Return adds a line, Backspace on an empty line removes it, ↑ ↓ move between lines; click a box to tick it |
| I | Image tool: click where it goes and pick pictures. Or drop pictures from Finder, or paste one. Corners keep the shape; Shift stretches |
| A | Arrow tool: drag from one item to another (or to empty space) |
| Drag a dot | The dots round an item (shown when the pointer is near): draw an arrow from there. Drop on a dot to pin the arrow to it, or on an item's middle to let it pick the facing side. Let go on empty space and a menu asks what to build there, joined by the arrow: another like it (↩), a sticky note (N), text (T), a shape (B, then pick an outline), a to-do list (L) or a picture (I). Escape leaves just the arrow; so does ⌥ |
| Right-click menus | ↑ ↓ to move, → and ← in and out of sub-menus, ↩ to pick |
| Double-click an arrow | Label it. Drag a label to slide it along its arrow |
| A selected arrow's dots | Drag the hollow dot on a line to bend it there (it lines up with the points either side; ⌘ stops that); drag a bend to move it, double-click it to take it out. The Line button picks straight, right-angled (drag its middle to move the turn) or curved; Straighten takes the bends out |
| Status (toolbar or right-click) | To do, Doing, Done, Blocked… per board; “Edit statuses…” to change the list. Finished ones fade |
| Tasks (side panel) | Everything with a status, from every tab. Filter by status, “Dim the rest of the board”, click a task to go to it. Finished ones are in the folded Done list (they stay on the board) |
| Sections inside sections | Put a section wholly inside another to nest it (Act 1 › Forest › Boss room); moving, copying or deleting a section takes everything inside it, at every level. The trail at the bottom left shows which sections the middle of the screen is in: click one to see all of it |
| Map (side panel, or the map button at the top right) | The Map tab lists every tab's sections as a tree, with how many things each holds or how far its tasks are; click one to go there, drag one onto another to move it inside (or onto its tab to take it out). "Show as a Map" draws the whole board as a family tree: click a box to go there, Escape to close |
| Images → Sprites (side panel) | The SpriteBuilder library (Pictures/SpriteBuilder Library, or choose another with the folder button): search by name or tag, drag a sprite onto the board or double-click it. It's shown pixel-sharp and stays linked: redraw it in SpriteBuilder and the board updates, move it and the board finds it, and the board keeps its own copy in case the library goes. Animated sprites show their first frame, with play/pause on hover. PlanMe never changes the library |
| Images (side panel) | The board's images folder as a tree: make folders, drag pictures between them (the board follows), drag one onto the board to use it again, remove unused ones. Pictures moved in Finder are found again |
| Click a status badge | Change the status right there |
| ⌘K, or right-click → Link to… | Link the selected item to a tab, an item on any tab, or a web page (type its address). A link badge shows on its bottom edge: click it to go there (web pages open in your browser). A link to something deleted shows as broken until changed |
| Tags (toolbar or right-click) | Labels like Art, Audio or Combat, per board; an item can have several, shown as chips along its top edge. "New tag…" and "Edit tags…" are in the same menu. The Tasks panel filters by tag as well as by status; ⌥⌘T (or "Show on board" in the Tasks panel) shows or hides the chips |
| ⌘G, or right-click → Make Group… | A linked group (a character and their gear, say): it selects and moves as one, outlined with its name. The Groups panel (beside Tasks and Images) places copies on other tabs (drag one onto the board, or +); duplicating or copying a whole group makes another linked copy. Change anything in one copy (words, colours, sizes, layout, ticks, status, things added or taken out) and every copy changes; only where each copy sits is its own. Double-click to work inside a group (Esc to leave); right-click to add things to it or take them out. ⇧⌘G, or right-click → Unlink, turns a copy back into ordinary items. A linked task is listed once in Tasks, with its number of copies |
| ⌘E, or Details (toolbar or right-click) | The Details pane on the right: longer notes behind the selected item, with bold, italic, underline, strikethrough and bullet lists. With "Open on click" on (in the pane, or View ▸ Open Details on Click), clicking one thing opens the pane by itself, and clicking empty board closes it again; the board doesn’t move when it opens. Items with details show a ≡ badge on their bottom edge (click it to open them). Search finds words in details |
| ← Back chip | After following a link, goes back to where you were (× hides it) |
| ⌘F, or the field at the top of the side panel | Search every tab: words on notes, text, shapes, to-do lists (and their lines), section titles, picture names, arrow labels and tab names. ↑ ↓ and Return (or click) go to a result; Escape clears. With the side panel hidden, ⌘F drops a search box over the board |
| Double-click | Empty space: a new sticky note. An item: type in it |
| Return, Escape | Start typing in the selected item, finish typing |
| ⌘B ⌘I ⌘U | Bold, italic, underline (while typing) |
| ⇧⌘X, or S in the toolbar | Strikethrough: cross an idea out instead of deleting it, so you remember you dropped it. While typing it crosses out the words picked; otherwise all the words of what’s selected. An item whose words are all crossed out fades back, like a Done one. Crossed-out words are still found by search |
| Shift-click, drag across empty space | Select more than one |
| Drag | Move; items line up with each other (hold ⌘ to stop that) |
| ⠿ grip (on hover) | Shows at the top-left of whatever the pointer is over (anywhere inside a section): drag it to move the item, or a section with what's in it |
| Shift while resizing | Keep the shape |
| Several selected | Drag a handle on the box round them to resize them together (corners keep the shape; Shift stretches). The Align button on the toolbar (or right-click → Align) lines them up by edges or middles, or spreads 3 or more out evenly; if a locked one is among them, the others line up with it |
| ⇧⌘L, or right-click → Lock | Lock (or unlock) the selection: a padlock shows, and it can't be moved, resized or deleted. Its words, colours and status can still change. Clicking it selects it; dragging from it, or across it, selects other things instead, and Select All skips it |
| Arrows (Shift for 10) | Nudge |
| ⌫ | Delete |
| ⌘C ⌘X ⌘V, ⌘D | Copy, cut, paste, duplicate |
| ⌘] ⌘[ | Bring to front, send to back |
| ⌘= ⌘− ⌘0 | Zoom in, out, actual size |
| ⇧1, ⇧2 | Zoom to fit everything on the tab (or the corner button), zoom to the selection. Never closer than 100% |
| ⌘T | New tab |
| Right-click a tab → Duplicate Tab | A copy of it with everything on it (arrows still joined; links between its items go to the copies) |
| Ctrl-Tab, Ctrl-Shift-Tab | Next / previous tab |
| ⌘\ | Show or hide the side panel |
| ⌘Z, ⇧⌘Z | Undo, redo |
| ⇧⌘B | All boards |
| ⇧⌘N | New board |
| ⌘/ | Every key, on one sheet (or the keyboard button at the top right) |
| View ▸ Appearance | Light, dark, or the same as the Mac (or the sun/moon button at the top right) |
