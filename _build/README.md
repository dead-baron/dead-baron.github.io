# How deadbaron.com is built

The site is plain files served by GitHub Pages. Three kinds of page are written by the tools in this folder; the rest
(home, About, Contact, Privacy, Terms, the game's page, the Neon Asteroids guide) are hand-edited HTML.

    node _build/all.mjs --game /path/to/the/live/game

`--game` is a checkout of the City Life Auto game at its `main` branch - **what players have today**. The site only
says what is live: never generate from a branch that has not been merged.

| Tool | Writes | From |
|---|---|---|
| `build.mjs` | `/news/<slug>/`, `/news/`, `/news/patch-notes/`, `/news/dev-blog/`, `feed.xml`, `sitemap.xml`, and every page in `_build/pages/` (the home page, About, the game's page, Contact, Privacy, Terms, the Neon Asteroids how-to) | `_build/posts/*.md`, `_build/pages/*.html` |
| `guide.mjs --game` | the City Life Auto guide: its home, Getting started, Controls and a page for each section of the in-game Guide; `/guide/`; the controls table in `_build/pages/games--city-life-auto.html` | the game's in-game Guide and controls |
| `wiki.mjs --game` | the guide's data pages (`world/`, `vehicles/`, `weapons/`, `fish/`, `item-list/`), `a-z/`, the vehicle pictures | the game's data tables and renderer |
| `all.mjs --game` | all of the above, in order | |

**The world's part of the guide.** The in-game Guide writes some entries from the built world: Quick Play and Tank
Wars where the world has arenas, Title homes where it has them, the sewers from their plan. `_build/world.json` keeps
those few facts so the guide can be written without the world itself. After a world update goes live, read them again
from the game server's kept copy of that build's world (`world3-kept-<key>.v8`, about 600 MB):

    node _build/all.mjs --game /path/to/the/live/game --world /folder/with/the/kept/world

`guide.mjs` says so when the game's world stamp (`version.json`, `world3`) is not the one `world.json` was read from.
The Places page is written without the world, as it always was. `--no-pictures` writes the data pages without drawing
their pictures again (the pages committed so far were written that way).

`lib.mjs` is the frame every page shares (the head, the header with the logo, City Life Auto's own bar, the footer).
`wiki.mjs` also writes a picture for every weapon, fish and item (`media/cla/wiki/icons/`) from the game's own
inventory art, and draws a horse, a tank's turret and a helicopter's blades the way the game does.
`wikipages.mjs` is the guide's tree, its side menu and its frame: a guide page is added there once.

## The look

One stylesheet, `site.css`, with two looks. The studio's pages are charcoal with the colours of the Dead Baron emblem
(`brand/`: `emblem.png` is the owner's pixel emblem at its true 124 x 85, `mark.png` its head, `wordmark.png` the
two-tone wordmark; all shown with `image-rendering: pixelated` at whole multiples). City Life Auto's pages
(`theme: cla`) wear the game's own navy panels with a gold rim, and its bar under the header.
Type: CLA Pixel, the game's own face (`fonts/CLAPixel-*.woff`), for headings and buttons, only at 16, 24, 32, 40 or
48 px so its pixels land on whole pixels; Source Sans 3 (`fonts/`, Open Font License, a Latin subset) for reading.
Corners are square and shadows are hard. Headings are written in sentence case. No link ends in an arrow.

## A page kept by hand

`_build/pages/<name>.html` starts with a comment of `key: value` lines - `path`, `title`, `desc`, and if wanted `image`,
`theme` (`cla`), `bar` (which of the game's bar is current), `width` (`read` for a reading column), `current`,
`robots` - then the page's own HTML. `<!-- LATEST -->` becomes the four newest posts. Edit the file, run `build.mjs`.

## Films

`media/city-life-auto-trailer.mp4` is the game's title - the neon sign switching on over the living skyline - filmed
from the game's own page a frame at a time (1920 x 1080, 60 fps), so it is steady whatever machine films it. The
game's `tools/capture.mjs` films staged scenes of play the same way; clips for posts go in `media/cla/clips/`.

## A post

`_build/posts/<date>-<slug>.md`: a few `key: value` lines, a blank line, then Markdown.

    title: Patch notes, January 2-8: ...
    kind: patch            (news | patch | devlog)
    game: City Life Auto
    summary: One or two sentences. They are the page's first paragraph, its description and its line in the lists.
    image: /media/cla/...  (optional: the picture shown when the post is shared)
    updated: 2026-12-26    (optional: when it was really written or last changed, if not on its date)

The Markdown is a small one: `##` and `###` headings, paragraphs, `-` and `1.` lists, `**bold**`, `*italic*`,
`[links](/somewhere/)`, tables with `|`, `> a note`, and a picture on a line of its own:
`![what it shows](/media/cla/file.jpg "The caption under it")`. A line that starts with `<` is kept as HTML.

## The rules for what is written here

- **Only what is live.** Patch notes and the guide describe the game on its `main` branch.
- **From the record.** Patch notes come from the game's change log, a week at a time. Say what it says, no more.
- **True and plain.** Posts are about decisions and craft. Describe how a thing is made in words that are true of it:
  "designed", "built", "drawn by the game".
- **Plain words, the site's voice.** Short sentences, " - " for a dash, American English, no other games' names.
- **Show it and point to it.** A patch-notes section about something a player can do ends with "In the guide:" and a link to that
  topic, and the week's headline gets a short film where the game's `tools/capture.mjs` has a scene for it.
- **Pictures are the game's own.** Screenshots, the renderer's sprites (`wiki.mjs`), and pictures of the live world.

## Pictures of the world

`media/cla/world/*.jpg` are drawn by the game's own tool over the live world, then cropped and saved as JPEG:

    cd /path/to/the/live/game
    CLA_KEEP_DIR=<a folder to keep the built world in> node tools/area-shot.mjs --rect x0,y0,x1,y1 --s 2 [--night] --out place.png

(`--rect` in tiles; `--s 2` gives 1280 x 720 for 80 x 45 tiles. The world's landmarks and their tiles: `m.landmarks`.)
`media/cla/history/` holds dated screenshots of older builds, for the dev blog.
