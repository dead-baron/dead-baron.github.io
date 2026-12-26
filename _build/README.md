# How deadbaron.com is built

The site is plain files served by GitHub Pages. Three kinds of page are written by the tools in this folder; the rest
(home, About, Contact, Privacy, Terms, the game's page, the Neon Asteroids guide) are hand-edited HTML.

    node _build/all.mjs --game /path/to/the/live/game

`--game` is a checkout of the City Life Auto game at its `main` branch - **what players have today**. The site only
says what is live: never generate from a branch that has not been merged.

| Tool | Writes | From |
|---|---|---|
| `build.mjs` | `/news/<slug>/`, `/news/`, `/news/patch-notes/`, `/news/dev-blog/`, `feed.xml`, `sitemap.xml` | `_build/posts/*.md` |
| `guide.mjs --game` | `/guide/city-life-auto/` and its seven sections, `/guide/`, the controls table on the game's page | the game's in-game Guide (`shared/guide.js`) |
| `wiki.mjs --game` | `/guide/city-life-auto/world/`, `vehicles/`, `weapons/`, `fish/`, `item-list/`, the vehicle pictures | the game's data (`shared/vehicles.js`, `items.js`, `fish.js`) and its renderer |

`build.mjs` needs nothing but Node. Run it after adding or changing a post.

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
- **Pictures are the game's own.** Screenshots, the renderer's sprites (`wiki.mjs`), and pictures of the live world.

## Pictures of the world

`media/cla/world/*.jpg` are drawn by the game's own tool over the live world, then cropped and saved as JPEG:

    cd /path/to/the/live/game
    CLA_KEEP_DIR=<a folder to keep the built world in> node tools/area-shot.mjs --rect x0,y0,x1,y1 --s 2 [--night] --out place.png

(`--rect` in tiles; `--s 2` gives 1280 x 720 for 80 x 45 tiles. The world's landmarks and their tiles: `m.landmarks`.)
`media/cla/history/` holds dated screenshots of older builds, for the dev blog.
