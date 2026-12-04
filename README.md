<p align="center"><img src="assets/icon-512.png" alt="" width="96"></p>
<h1 align="center">My Book Editor</h1>

<p align="center"><b>Write books, journals and diaries, and screenplays, privately, on your own computer.</b><br>
macOS · Windows · Linux · Free and open source</p>

<p align="center"><img src="docs/screenshots/library.png" alt="The Library: a screenplay, a book and a journal" width="360"></p>

> [!WARNING]
> **Experimental and unsupported.** Provided as is, with no warranty. Keep your own backups. See the [Disclaimer](#license-and-disclaimer).

## Books

![A novel in the editor, with a Kindle preview](docs/screenshots/book.png)

- Binder of chapters and scenes, front and back matter
- Live preview on Kindle, Kobo, iPhone and more, or as a printed spread
- 95 templates, drop caps, ornaments, trim sizes
- Characters, plot board, timeline, index cards, research
- Spelling, grammar and a pre-publish **Audit**
- Export EPUB, PDF, Word, RTF, MOBI, Markdown, text

## Journals and diaries

![A journal entry on ruled paper in a spiral notebook](docs/screenshots/journal.png)

- Dated entries and titled sub-entries
- Ruled, graph, engineering or plain paper; spiral, three-ring or unbound
- A look per page: paper, colors, binding
- Optional coffee stains, burns, tears and curled corners
- Drawings, flowcharts, Mermaid diagrams, equations

## Screenplays

![A scene in the screenplay editor, with the PDF preview](docs/screenshots/screenplay.png)

- Industry format: Courier 12, standard margins, page count
- The preview is the real PDF, updated as you type, open at the scene you're writing
- Type a new scene heading and it becomes a new scene in the binder
- Every element: scene heading, action, character, dialogue, parenthetical, transition, shot, dual dialogue and more
- Tab and Return pick the next element; names and places auto-complete; ⌘/ finds any element
- Cast, timeline and index cards from the script
- Script audit: headings, speeches, name spellings, length
- Import Final Draft (.fdx), Fountain or a plain-text script (sorted into the right elements for you); export FDX, Fountain, PDF, Word, text
- New to scripts? Press **F1 › Screenplays** for the parts of a screenplay

## Try the samples

```
node scripts/make-test-novel.mjs       # The Teaspoon Admiral
node scripts/make-test-journal.mjs     # I Was Promised Biscuits
node scripts/make-test-screenplay.mjs  # Goose Class
```

## Get started

You need [Node.js 22 or later](https://nodejs.org) (the LTS installer). Then download this project (**Code › Download ZIP**), unzip it, open a terminal in that folder and run:

```
npm ci      # once, takes a few minutes
npm start   # every time
```

Windows users should use Command Prompt (`cmd`), not PowerShell. To build a stand-alone app that runs without Node.js, run `npm run package:win`, `package:mac` or `package:linux`; it appears in `release/`.

## Your books

Each book is an ordinary folder you can copy, back up or put under version control:

```
My Book/
├── book.yaml    title, authors, settings, characters, plot, goals
├── chapters/    one Markdown file per chapter
├── research/    notes and files (never printed)
└── assets/      cover and pictures
```

Run from source, books go in `local/books`. The packaged app uses `Documents/My Book Editor`. You can choose another folder in **Settings**.

Books made when the app was called Lutefisk open as before. Their `lutefisk.yaml` becomes `book.yaml` on the next save.

## Privacy

There are no accounts, cloud sync, telemetry or automatic updates. Spelling and grammar checks run on your computer. The app makes no network requests except one: **Analyze** in the bibliography fetches the link you pasted, and only when you press it. See [SECURITY.md](SECURITY.md) for details and [CHANGELOG.md](CHANGELOG.md) for what's new.

## License and disclaimer

[MIT](LICENSE). My Book Editor is an experimental project with no support and no warranty. Features and the book format may change between versions. Check exported files in the store's or printer's own tools before you publish, and keep your own backups. Use at your own risk.
