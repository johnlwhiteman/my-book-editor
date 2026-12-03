<p align="center"><img src="assets/icon-512.png" alt="" width="96"></p>
<h1 align="center">My Book Editor</h1>

<p align="center"><b>Write, design and publish a book on your own computer.</b><br>
macOS · Windows · Linux · Free and open source</p>

![The binder, the editor and a live Kindle preview](docs/screenshots/main.png)

My Book Editor puts your manuscript and the finished book side by side. Organize chapters on the left, write in the middle, and see every page on the right as it will look on a Kindle, a phone or in print. Nothing leaves your computer.

> [!WARNING]
> **Experimental and unsupported.** Provided as is, with no warranty and no promise of updates. Keep your own backups. See the [Disclaimer](#license-and-disclaimer).

## What it does

- **Write**: styles, lists, tables, pictures, drawings, formulas, code, footnotes, citations, checkboxes, and **today's date** in one keystroke (⇧⌘D or Ctrl+Shift+D) in the text or a chapter title, which is handy for journals
- **Organize**: a binder of chapters and scenes, front and back matter, labels, statuses and a Recycle Bin
- **Check**: spelling, grammar and style as you type, margin comments, proofreader's marks, and an **Audit** before you publish
- **Preview**: Kindle, Kobo, Nook, iPhone, iPad and Android drawn to scale, and the printed book as an open spread
- **Design**: 96 black-and-white templates, including Journal and Diary, plus drop caps, ornaments and trim sizes
- **Plan**: characters, a plot board, a timeline, index cards, research notes and a bibliography
- **Track**: optional goals, a writing history and Insights
- **Export**: EPUB, PDF, Word, RTF, MOBI, Markdown and plain text
- **Make it yours**: skins, day and night, text size up to 200% and 16 interface languages

Press **F1** in the app for help and a guided tour.

## Get started

You need [Node.js 22 or later](https://nodejs.org) (the LTS installer). Then download this project (**Code › Download ZIP**), unzip it, open a terminal in that folder and run:

```
npm ci      # once, takes a few minutes
npm start   # every time
```

Windows users should use Command Prompt (`cmd`), not PowerShell. To build a stand-alone app that runs without Node.js, run `npm run package:win`, `package:mac` or `package:linux`; it appears in `release/`. For a sample to play with, `node scripts/make-test-novel.mjs` writes a short test novel into `local/books`.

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
