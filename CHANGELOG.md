# Changelog

All notable changes to My Book Editor are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- The README is shorter, with a section and a screenshot for each kind of project. The sample journal is now *I Was Promised Biscuits: An Office Diary*.
- Books no longer show anything made for journals: no Journal preview and no Journal templates. Journals keep them.
- The paragraph styles after Heading 6 are now Attribution, Blockquote, Hanging Indent and Verse. **Edit Dictionary…** and **Edit Grammar Rules…** are named alike everywhere.
- **Daylight** (the light appearance, formerly Day) is the default.
- Journals: the editor shows an entry's title larger than a sub-entry's, without "1 of 3"; the date button beside the title is gone (⇧⌘D still puts today's date in). The preview's options sit on one row, without a Journal button, and the Template menu opens over the right side of the editor, out of the preview's way. Library covers are all exactly the same size.
- **A4** is now among the trim sizes.
- Templates are black and white: chapter numbers, ornaments, scene breaks and drop caps print in ink rather than color. (Templates you designed yourself keep their own color.) The old Journal template is redesigned and moves to its own **Journal** group.
- The app is now called **My Book Editor** (it was Lutefisk; the icon stays). Books now keep their manifest in `book.yaml`: older books with `lutefisk.yaml` open as before and switch over on their next save. Settings, recent books and books in `Documents/Lutefisk` carry over.

### Fixed

- The Library showed some covers in the wrong color: the color chosen for a book wasn't passed to the Library.
- Security: updated build tools past three advisories (cross-spawn, critical; minimatch, high; glob, moderate). `npm audit` reports no vulnerabilities and no installed package is deprecated. Electron is now 45.6.0 and DOMPurify 3.5.1, with every other package on its latest release. The SBOM is regenerated.
- The device preview cut off the right side of chapters on small screens (iPhone, Galaxy S26, Kindle Basic, GlowLight 3 and 4): a style meant for the dictionary dialog also matched the book's drop-cap class and forced chapters to at least 520 px wide.

### Added

- **Screenplays**, a third kind of project beside books and journals (New Book › Screenplay):
  - An editor in industry format, with every element: scene heading, action, character, parenthetical, dialogue, transition, shot, dual dialogue, lyrics, centered text, montage, acts, outline sections, synopses and notes. Return moves to the element that usually comes next, Tab changes it, ⌘1–8 pick one, and ⌘/ searches every element and stock phrase.
  - Character names, extensions (V.O., O.S., CONT'D), places, times of day and transitions complete as you type.
  - Each scene is a card in the binder, named by its heading. Characters, the plot board, timeline and index cards work as for books, and speaking characters join the cast.
  - The preview is the script as a real PDF (Courier 12, standard margins, optional scene numbers, a title page), exactly as Export › PDF makes it. It's made again a moment after you stop typing and opens at the page of the scene you're in, with the PDF viewer's own zoom, print and save.
  - Type a new scene heading anywhere in a scene and, once you move on from it, the rest becomes a new scene in the binder, right after this one; you keep writing where you were. **+ › Scene** in the binder adds an empty scene that starts on a scene heading.
  - Import Final Draft (.fdx), Fountain, or a plain-text script — typed, or copied out of a PDF. Plain text is sorted into scene headings, action, characters, parentheticals, dialogue, transitions, shots and acts; page numbers, (MORE) and CONTINUED lines go, scene numbers come off, and the title page is read. Export PDF, Final Draft, Fountain, Word and laid-out text.
  - A **Script Audit**: headings without INT./EXT. or a time of day, speeches without a speaker, a name spelled two ways, characters who speak before we meet them, long action and speeches, camera directions, too many CUT TOs and more. Names in capitals aren't flagged as misspellings.
  - Script covers in the Library: card stock with brass brads, the back cover in the same style with the logline. A **Screenplays** help topic on the parts of a script, and a sample, *Goose Class* (`scripts/make-test-screenplay.mjs`).
- **Template menu** (journals): **Undo** and **Redo** for every change while it's open, **Apply to All Pages**, **Cancel** (puts everything back) and **Save**, all at the top. Esc cancels.
- **Wear and tear**, redrawn to look real: coffee rings with darker edges and drips, a **cigarette burn**, worn holes, a torn edge, a rip in from the side and **curled corners** (one or two, at random corners). Chosen for every page, each turns up only here and there at random; chosen for one page, it's always there.
- **Flowcharts**, now with a shape library in the spirit of draw.io (general shapes, flowchart symbols, arrows and a person), searchable; colors (quick fill-and-line styles or any color), text size, bold, italic, dashed lines and shadows; straight, elbow or curved arrows with arrow, open, diamond or dot ends; drag a blue dot to join shapes (or onto empty space for a new one); select several, align, duplicate, copy and paste, bring to front or back, zoom.
- **Logline** (was Description): a one-liner or so about the book, optional, shown under each book in the Library.
- **Library**: right-click a book for the same choices as its ⋯ button; the window is only as wide as your books need.
- **Per-page Template** (journals only): every entry and sub-entry can have its own paper, colors and binding. Choose them from the Template menu in the preview, **Template…** in the binder's menu, or **Page Template…** when you right-click in the editor; **Apply to All Pages** copies a page's look to every page. A sub-entry with a look of its own starts a new page. The whole journal stays portrait or landscape.
- **Wear and tear** (optional, per page, Journal view): a coffee stain, a torn edge, holes, a rip or a curled corner.
- **Diagrams**: **+ › Insert Flowchart** draws boxes, decisions, start/end shapes, circles and notes joined by arrows (drag, double-click to type, resize, undo); **+ › Insert Mermaid Diagram** writes one as text (flowchart, sequence, mind map, timeline, Gantt, pie, state, class), drawn as you type. Both are saved as pictures every e-reader, printer and Word can show, and open again to edit. In books and journals.
- **Labels in the text**: right-click › **Add Label** (or **+ › Label**) puts a colored label chip anywhere in your writing. It never prints; the binder's label filter finds every entry, chapter or scene that has it, and right-clicking a label shows everything with it.
- **Spelling and grammar**: right-click the spelling or grammar button (or **Spelling & Grammar** in the editor's right-click menu) to edit your dictionary, choose the grammar rules, or set spaces after a sentence. **One space** is the default for every book; it's one setting now, not one per book.
- **Typefaces**: fixed-width **Roboto Mono** and **IBM Plex Mono**, and handwritten **Caveat**, **Patrick Hand**, **Kalam**, **Indie Flower** and **Shadows Into Light**, for journals (grouped as Readable, Fixed width and Handwritten), templates and the editor.
- **Back covers** match the front: without an uploaded image, the back cover is made in the same color and material as the front (a journal's leather back, a book's back with its description), in the preview, print and Book settings.
- **Spacing fixes on right-click**: right-clicking on or just beside a spacing problem (one or two spaces after a sentence, as chosen in Tools) offers the fix, and **Fix All Spacing** fixes every one in the text at once, exactly as the check reports them.
- **Engineering paper** for journal entries (and a book's Journal view): **4, 5 or 10 squares to the inch** with a heavier line every inch, true to size in print and PDF, in the color theme's colors. A journal is **portrait or landscape** as a whole (the switch in the preview's options row), and its **text size** (in points) and typeface are its own, used by the preview, print and PDF alike.
- Journals: new sub-entries are numbered **1, 2, 3…**; a new entry starts untitled. The binder's search reads "Search the journal". The Template menu has a close button and closes with Esc; its colors recolor every paper, engineering paper included.
- **Library**: opens in a compact window (860 × 620), which grows when you open a book or journal and shrinks again when you go back to the Library. Compact cards; Open, the appearance button and Help sit together beside the Library heading. Long words in a generated cover's title shrink to fit instead of breaking.
- **Test journal**: `node scripts/make-test-journal.mjs` writes *I Was Promised Biscuits* into `local/books`: the office diary of Gordon Pike, Assistant to the Regional Stationery Manager, with dated entries subtitled “Today at work,” sub-entries such as “Lunch” and “After work,” editable engineering drawings (a desk fort, a better stapler, a biscuit-tin alarm) on 4, 5 and 10-to-the-inch paper, queueing theory, a system of three equations and its matrix, tables, checklists, code and footnotes.
- **Template menu** (was Look): Paper, then Colors, then Binding, with a small example page that shows your choices even when the preview is hidden. It opens at the left edge of the preview, so the pages stay in view beside it. New journals and a book's Journal view start spiral-bound, on ruled paper, in School Blue.
- **Ruled paper** looks like the real thing: blue lines from edge to edge below a blank band at the top of the page, and the red margin line 1¼ inches in from the left, with the writing to its right — in the preview, print and PDF.
- Journal entries: the **title** is the largest text on the page and the **subtitle** smaller, in italics; both, and sub-entry headings, use the journal's typeface.
- **Settings › Spelling & Grammar › Spaces after a sentence**: One space (the default) or Two spaces, what the checker expects in every book.
- **Tools › Change case** (the wrench-and-screwdriver button above the editor): **UPPERCASE**, **lowercase**, or **Capitalize Sentences**, which capitalizes only the first letter of each sentence and leaves everything else alone (not after abbreviations like “e.g.” or “Dr.”, an initial, an ellipsis or a closing quote). It works on the selected text, or with nothing selected on all the text being edited. Titles are never changed.
- **Journal looks**: the Journal view can be spiral-bound, on three rings, or loose, in five color themes, each with its own paper, ink, lines and title color: School Blue (the default: white paper, blue lines, a red margin line), Black Ink, Sepia, Engineer Green and Night. The theme's line, margin and title colors carry into print and PDF. Its options (size, portrait or landscape, look, typeface) sit on their own row, the same for books and journals.
- **Journal view for books**: beside E-book and Print, the same large, easy-to-read pages, typeface and A–A size, binding and colors as a journal, on plain, ruled, graph or engineering paper, portrait or landscape.
- **Preview PDF**: Export › **Preview PDF…** (books) or **Preview & Print…** (journals, ⌘P) shows the finished PDF in its own window, page by page, and prints it from there. Portrait and landscape pages print together in one document.
- **Sample journal**: `examples/Harbor Journal` (made by `node scripts/make-sample-journal.mjs`) shows entries, sub-entries, every paper and orientation, a checklist, a table, a quotation and a footnote.
- Journals: clicking an entry opens its own text under its own name, and the binder lists only its titled sub-entries, without numbers. Index cards and drop caps are left out of journals.
- **Journals**: **New Book** asks whether you're making a Book or a Journal. A journal is a lighter kind of project: a title page and entries, with no copyright page, acknowledgments or other back matter. A new entry (**⇧⌘N**, or **+** › **Entry** in the binder) starts untitled, as a chapter does. Title it however you like, or press **⇧⌘D** (or the calendar button) for today's date. If two entries get the same title, the second is marked, with a link to the first. **Sub-entries** take the place of scenes: **+** beside Entries in the binder (or **⌥⌘N**) adds one under the open entry, and each appears in the entry under its own heading. Each entry has its own **paper**: plain, ruled or graph, portrait or landscape. You choose it when you add the entry (it starts on the last one you chose), and the preview's Template menu changes it. The preview is a **spiral notebook** of loose-leaf inserts, each on its entry's paper, in an easy-to-read typeface (Atkinson Hyperlegible by default) with an A–A size slider; there are no devices or printed-book spreads. A journal **prints** (**⌘P**) or exports to **PDF** or **Word**, on Letter or A4 pages: each entry starts a page, in its own orientation, and in print and PDF on its own paper. It gets a leather-notebook cover, and the Library shows which projects are journals. Goals, Insights, the Audit, Research, Characters, the plot board, Proofreading, Thoughts, citations, the stopwatch and the book's Style and Print settings are left out.
- A **Journal** template, in its own group: titles with no chapter number, entries that start near the top of the page, and spaced paragraphs.
- **Today's date**: + › **Today's Date** (**⇧⌘D**) puts the date in your text, and the calendar button beside a chapter's title (or right-click the title) puts it in the title, which is handy for journal entries. **Settings › Date** chooses how it's written, from *2026/12/02* (the default) to *Wednesday, December 2, 2026*, or a pattern of your own.
- Proofreading: highlight marks (or click a mark’s label) and click an ink in the row to change their color. The right-click and + menus show **Proofreader’s Marks** only while proofreading.
- **Checkboxes**: + › **Checkbox**, or type `[ ]` (or `[x]`) and a space at the start of a line. Click a box in the editor to check or uncheck it. Saved as ☐ and ☑, so the previews and every export show them.
- Proofreading inks: **red** (the default each time the app opens), **blue**, **green** and **purple**. Each mark keeps the ink it was made in; the palette beside the inks makes every mark one color, and right-click a mark › **Color** changes just that one. The row no longer shows a pencil, and its count reads “1 Mark” / “7 Marks” — nothing at all, and no arrows, when there are none.
- **Book settings › Style**: choose the book's citation and bibliography style and its proofreading style (Chicago, AP or APA) in one place, and clear every proofreader's mark in the book.
- **Add Mark** searches: type “comma”, “cap”, “del” or “serial”, ↑ ↓ to choose, Return to mark. Right-click › Proofreader's Mark › **Search Marks…** does the same.
- **Proofreading**: mark up the manuscript with proofreader’s marks, written over the text by hand in **red or dark-blue ink** (in the Caveat handwriting face, bundled; editor only). Click the pencil above the editor (**⌥⌘R**, Tools › Proofreading) and a second row opens under the toolbar: the ink, **Add Mark**, **‹ ›** to step through the open marks in this chapter or scene and then on through the book, and **Done**. Proofreading is off each time the app opens. The style guide (**The Chicago Manual of Style**, **AP Stylebook** or **APA Style**) is chosen in Book settings › Style and adds its own rules to the menu. Marks are also in right-click › **Proofreader’s Mark** and the **+** menu: delete, insert, replace, transpose, stet, spell out, punctuation, space, close up, new paragraph, run in, move, cap, lc, small caps, ital, bold, roman, wrong font and Query to Author. Right-click a mark to remove it, add a note, or make its change. Click the pencil again, or Done, to finish — the marks stay, hidden, until cleared. They never appear in the previews or any export. Open marks are listed in the **Book Audit** (Proofreader’s marks), count toward its number, and can’t be ignored. Saved in the chapter Markdown as `{%%text%%}{%r-id:type%}` and `{%r-id:type%}`, with who made each mark and its note in book.yaml under `review`.
- Counts on the tools above the editor: Characters (in the book) and Comments (open in this text) in gray; Spelling and Grammar (possible problems in this text, while that check is on) and Proofreading (open marks in the book) in red.

### Changed

- **A smaller app** (about 17 MB less installed, nothing removed or degraded):
  - The spelling and grammar checker's data (Harper, 20 MB) ships gzipped (8 MB) and is unpacked byte for byte as it loads.
  - Windows and Linux builds keep only the Chromium interface languages the app itself offers (English, German, French, Italian, Spanish, Polish, Russian, Ukrainian, Indonesian, Malay, Vietnamese, Japanese, Chinese and Korean); others fall back to English, as the app's own interface does. macOS is unchanged (those files are inside the signed Electron framework).
  - Every PNG (screenshots, icons) losslessly recompressed — the same pixels, about 20% smaller.
- The README's feature list is a short bullet list, with a Proofread section and screenshots.
- CITATION.cff names the author: John L. Whiteman.

- **Random Thoughts** are now just **Thoughts**.

- In Research, the notes pane is called **README.md** (the file it is).
- The icons above the editor (Characters, Comments, Spelling, Grammar, Tools, Random Thoughts) show just their name when you point at them. The character card no longer has Hide marks.
- The binder follows the skin you choose — its colors, surfaces and accent, by day and night — instead of a fixed warm tint.
- Binder sections no longer have outlines: each sits on the page with a faint lift (Stronger and Strongest contrast keep a clear edge).
- A simpler Characters window: no counts beside names (in the list or on the Characters button); Appears in is just the chapter numbers they're in (click one to go there); Also known as is the only matching setting (first names are always matched); new characters start with Age and Occupation only — empty Appearance, Personality, Goal and Motivation are dropped; “Import Characters from Other Books…”; no How It Works button.
- The binder is quieter: Front Matter, Body and Back Matter are just their names, with no icons or counts (click one to fold it), there's no “Auto” after Title Page and Contents, and the covers say nothing unless one is Not set.
- The right-click menu starts with **Add Card, Add Character, Add Comment and Add Random Thought**, always at the top and in that order (each starts from the selected text, if any). Add Character with nothing selected makes a new, empty character.
- Front and back matter can be put in any order: drag a row in the binder (or right-click › Move Up / Move Down). Each part keeps its own pages — front matter stays before the chapters, back matter after — and the e-book, print and exports follow your order.
- A warmer binder: a hint of paper in the background, softer cards, part names in plain words with a small picture each, and the book's title in a book face beside a slightly tilted cover. Audit turns green when there's nothing to fix.
- Panels (the title-bar button, and right-clicking the top of a pane) shows the six arrangements as little pictures instead of a list of words.
- Help is shorter: eight brief topics covering the main features, and a seven-step tour.
- No logline; the description says what the book is about. New Book asks for an optional description, and an existing logline becomes the book's description if it doesn't have one.
- The top of the binder: the book's title across the top, and beside the cover two rows — Goals and Insights, then Research and Audit. Goals' percentages are in its tooltip.
- The Recycle Bin moved from the bottom of the binder to the title bar, just right of Settings; point at it to see how much is in it.
- The day/night button in the title bar now steps through Day → Night → System → Day (System follows your computer).
- In the Library, Settings sits just right of the app's name, as it sits right of the fish in a book window.
- Settings (the gear) now sits just right of the fish at the left of the title bar.
- The preview's template control matches the device and reading-theme pickers: one button with ↕ in it (↑ ↓ still step through the designs), and the gear beside it — no more arrows on either side. The device, template and theme names are all bold.

- The e-book preview's text-size slider now goes up to 200% (from 50%), like the largest type settings on real readers.
- Settings opens as a panel at the right, with the app undimmed beside it, so changes to the skin, text size or contrast show as you make them.
- Spelling dialects: American, British, Canadian and Australian English (Indian English is no longer offered; if you used it, you're switched to American).
- A tidier preview: every control in its top bars has the same soft look and height, the template picker is one control (◀ name ▶, with its gear), Print shows the template in its top bar like the e-book preview, the page buttons match, and in a narrow preview the top row stays on one line.
- Settings sections are in alphabetical order: Appearance, Backups, Folders, Language, Projects folder, Saving, Spelling & Grammar, Vision & Comfort, Writing Goals.
- The app is now called **Lutefisk Book Editor**. Your settings, recent books and books stay where they were.
- New skins. Classic and High Contrast stay; the other twelve are replaced by ten skins drawn from the same traditions as the print artwork papers — Batik, Seigaiha, Washi, Talavera, Bògòlan, Kuba, Kōwhaiwhai, Greek Key, Selbu and Andean — each with strong-contrast day and night colors and a faint pattern on the title bar, binder, Library and behind the preview. If you used a skin that's gone, you're switched to Classic.
- A more polished binder: Front Matter, Body and Back Matter each sit on their own card with a count, chapters are numbered, the chapter you're in is highlighted with a soft accent and a bar at its edge, and scenes hang from their chapter on a guide line.
- Research: Index Cards and Bibliography sit with Characters, Plot and Timeline in the story tools row.
- Research: the notes pane is labeled Notes. Uploading files no longer adds pictures to your notes; uploaded files are shown as tiles under the notes, where a picture can be inserted with Insert into Notes. The notes toolbar's Image item still uploads and inserts a picture.

### Added

- **Rename in the binder:** double-click any name — a chapter, a scene, or a front or back matter page such as Dedication or Contents — type the new name, and press Return (Esc leaves it as it was; clearing it brings back the usual name).
- **Audit › Open comments:** every open comment, with what it says, the text it's on, the chapter and who wrote it — Go to It, or **Close** it (asks first). **Close All…** closes them all, after asking.
- Three plain, whitish skins with no artwork: **Paper** (warm white), **Porcelain** (cool white with slate blue) and **Linen** (soft gray-white with sage), each with a night version.
- **Character marks, on or off.** The Characters window has a “Mark names in editor” switch at the top: light green stripes and a small green dot after each name, the same for every character.
- **Audit › Characters:** a character whose name never appears in the text, and names that keep coming up in the text but aren't in Characters (as a suggestion), each with a button to open Characters.
- **Random Thoughts remember where.** The right-click box can keep where you were and the text you'd highlighted (two checkboxes, both on). The highlighted text shows above the thought, and the place is a button that takes you back there.
- **Random Thoughts.** Jot down anything — an idea, a line, a what-if. Right-click in your text › Add Random Thought for a small box right where you are (Return saves, Esc cancels; selected text starts it off). The thought bubble right of Tools, and Random Thoughts in Research, list them all: add one at the top, click any to edit it, or delete it (it goes to the Recycle Bin). Kept with the book, never in it.
- **Cancel** in the index card window: a new card isn't kept, and an existing one goes back to how it was. A new card closed with nothing written in it isn't kept either.
- **CITATION.cff**, so GitHub shows “Cite this repository” with APA and BibTeX.
- **Book Audit.** **Audit** in the binder, beside Research (or View › Audit Book…), reads the whole book for things that could be wrong before it goes out: a missing title, author, description or publication year; an invalid ISBN; no front cover image or no back cover; a missing or empty copyright page, or one whose line has no author; starter text left in About the Author, Acknowledgments and the like; untitled, duplicate or empty chapters and empty scenes; TK, TODO and ??? notes to self; images without descriptions; open comments; and possible spelling and grammar problems in every chapter. Findings are grouped and ranked (problems, things to check, suggestions), each with a button that goes where it can be fixed, and **Ignore** for anything that's fine as it is (ignored findings are kept with the book and can be restored). Tabs show To Fix, Ignored and Passed; To Fix lists real issues and suggestions together, each tagged Problem, Check or Suggestion. In the binder, Audit turns red when something needs fixing; point at it for the count — the same number as To Fix, spelling and grammar included. Nothing is changed by the audit itself.
- **Character names highlighted in the editor.** Every name, alias and first name of your characters is faintly tinted in that character's color. Point at one for a card with their role and a few attributes; click the name (or Open Character) to open them in Characters — close it and you're back exactly where you were. Right-click the Characters button to turn the tint off or on.
- **Front Cover and Back Cover in the binder**, before Front Matter and after Back Matter. Each shows what the cover is made of (Image, Generated, Description or Not set); clicking one shows it in the preview and opens Book › Covers at it.
- **High contrast**, one switch in Settings › Vision & Comfort. It lays a stronger High Contrast look — full-strength text, solid lines, outlined controls, heavier icons and a bold focus ring — over any skin; off brings your own back.
- **Your dictionary** (Settings › Spelling & Grammar › Edit Dictionary…): add, find, correct and remove the words you've added. Removing a word now takes effect at once.
- **Spelling & grammar rules** (Settings › Spelling & Grammar › Choose Rules…): Harper's rules in their 16 groups, with descriptions; turn a whole group or single rules on or off, pick a side on choices like the Oxford comma, find a rule, see the ones you've changed, and restore the defaults.
- **Text size** in Settings › Vision & Comfort and **View › Text Size**: Default, Large (125%), Larger (150%), Largest (175%) and Extra Large (200%) for the whole window.
- **Contrast** in Settings › Vision & Comfort, for every skin: Softer, Standard, Stronger and Strongest. It replaces the "Stronger contrast" checkbox (if you had it on, you're on Stronger).
- **View › Skin** and **View › Appearance** in the application menu: switch skins, and between Day, Night and System, without opening Settings.
- Each new book gets its own cover color in the Library, different from the books already there.
- Uploading a front or back cover shows it first, with its size, and asks whether to use it.
- A picture or drawing you delete from the text is removed from the book's `assets` folder (moved to the Trash) when you close the book or next open it.

### Fixed

- The Library showed some covers in the wrong color: the color chosen for a book wasn't passed to the Library.
- Skin artwork no longer disappears with Stronger or Strongest contrast (only High contrast leaves it off), and no other background in the app can cover it.
- Skin artwork was drawn so faintly it could hardly be seen, and the binder's cards covered it; it's now clearly visible on the title bar, the binder (through its cards), the Library and the preview. Settings › Appearance › **Skins** (was Skin) notes that Strongest contrast and High contrast leave the artwork off.
- Characters › Appears in showed “null” for a chapter left out of the book; it now shows a dash.
- A stray line in the stylesheet stopped the number on the Characters button from being placed correctly.
- Turning writing goals off now hides them in the Library straight away, too.
- Pointing at a character's name no longer darkens it; the highlight stays light and the text stays readable.
- Contrast (Softer, Stronger, Strongest) now works with every skin; before, it only changed Classic.
- The stopwatch starts from zero each time the app starts, instead of carrying on from earlier in the day.
- View › Contrast is gone from the menu; contrast is set in Settings › Vision & Comfort.
- Menus no longer show two dividers in a row (for example after Paste in the right-click menu), and every divider is the same thickness.

## [1.0.0] - 2026-11-18

The first public version.

### Writing

- An editor with paragraph styles (headings, block quote, verse, hanging indent, attribution), bold, italic, underline, subscript, superscript, strikethrough, text color, a highlighter and alignment.
- A **+** menu, also on the right-click menu, that inserts links, pictures, lists, tables, code, formulas, symbols, drawings, citations, footnotes, line breaks, horizontal lines, page breaks and scene breaks.
- Code blocks in dozens of languages, with syntax colors, line numbers, borders, alignment and padding.
- LaTeX formulas, inline or on their own line.
- Margin comments with replies, which can be included in the Word export.
- Spelling, grammar and style checking as you type, on your computer, with a personal dictionary.
- **Capitalize My Title** in Chicago, APA, MLA, AP and sentence case.
- A formatting toolbar above or below the text.

### Organizing

- Chapters and scenes, front matter and back matter, with a generated title page, contents, bibliography, endnotes and index.
- Labels, several statuses at once, and an **Exclude from Book** status.
- Search and replace across the book, a chapter, a scene or the selection.
- A Recycle Bin that restores items to where they were.

### Previewing and design

- A live preview on Kindle, Kobo, Nook, iPhone, iPad and Android devices, drawn to scale.
- A print preview as an open spread, identical to the PDF, with trim sizes, type size, papers, artwork pages and a watermark.
- About 95 templates, a template designer, drop caps, ornaments and scene breaks.

### Planning

- A Research window with Markdown notes and a live preview, uploaded files, and index cards laid out like cards on a desk.
- A bibliography in APA, MLA, Chicago or IEEE, with each style's rules and examples, and **Analyze** to fill in a source from its link or DOI.
- Characters with portraits and appearances, a plot board, and a story timeline that marks flashbacks.

### Tracking

- Book and daily goals in words, pages or hours, with a countdown, a stopwatch and a writing history.
- Insights: readability, sentence length, active and passive voice, adverbs, repeated phrases, and spelling and grammar counts, for the book or a single chapter.

### Exporting

- EPUB 3, PDF, Word (.docx), RTF, MOBI, Markdown and plain text.
- One-click backup of a book as a .zip.

### Comfort

- Day and night themes, 14 skins, 16 interface languages, larger interface text, an easier-to-read font, stronger contrast and reduced motion.
- In-app Help with a guided tour.

### Privacy and security

- No accounts, cloud, telemetry or automatic updates. The only network request is **Analyze**, and only when the user presses it.
- A sandboxed window with a strict Content Security Policy, validated file paths and hardened packaged builds.
- A privacy test in `npm test`, and a software bill of materials (`npm run sbom`).

[Unreleased]: ../../compare/v1.0.0...HEAD
[1.0.0]: ../../releases/tag/v1.0.0
