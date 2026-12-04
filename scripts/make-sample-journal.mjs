// Creates the sample journal, "Harbor Journal": entries and sub-entries on plain, ruled, graph and
// engineering paper, with lists, checkboxes, a table, a quotation and a footnote.
// Usage: node scripts/make-sample-journal.mjs [targetDir]   (default: examples/Harbor Journal)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { journalBook } from '../src/shared/journal.js';
import { joinScenes } from '../src/shared/scenes.js';
import { serializeBook } from '../src/main/bookstore.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] || join(root, 'examples', 'Harbor Journal');

const book = journalBook({ title: 'Harbor Journal', subtitle: 'A season by the sea', author: 'Nora Lind' });
book.uuid = '3c1d9a7e-5b2f-4e8a-a6d1-7f0b2c9e4a11';
book.notebook = { binding: 'spiral', theme: 'blue', orientation: 'portrait', fontPt: 12, font: 'atkinson' };
book.journalPaper = { paper: 'ruled' };
const contents = {};
// The journal starts with one untitled entry; replace it with the sample's entries.
book.sections = book.sections.filter((s) => s.type !== 'chapter');
// Fixed ids for the other (switched-off) parts too, so regenerating the sample changes nothing.
for (const s of book.sections) s.id = `${s.type.replace(/[^a-z]/g, '').slice(0, 4)}-hj${s.type.replace(/[^a-z]/g, '').slice(0, 12)}`;

const entry = (id, title, paper, orientation, text, subs, punched = false) => {
  // (The whole journal is portrait; orientation and punched are kept in the calls below only as notes.)
  const s = { id: `cha-${id}`, type: 'chapter', enabled: true, title, paper };
  if (subs) {
    // The entry's own text first (untitled), then its sub-entries, each under its title.
    s.scenes = [{ id: `sce-${id}0`, title: '' }, ...subs.map(([t], i) => ({ id: `sce-${id}${i + 1}`, title: t }))];
    contents[s.scenes[0].id] = text;
    subs.forEach(([, body], i) => { contents[s.scenes[i + 1].id] = body; });
    contents[s.id] = joinScenes(s.scenes, contents, { headings: true });
  } else contents[s.id] = text;
  book.sections.push(s);
};

entry('nov02', '2026/11/02', 'ruled', 'portrait',
  'Arrived on the last ferry with two bags and a box of books. The cottage smells of salt and old paint, and the stove takes three matches and a little *encouragement* to light.\n\nThe harbor master, a tall man called Ewan, shook my hand and said the wind would turn by Thursday. He said it the way other people say good morning.',
  [['Evening', 'Walked the length of the breakwater as the lamps came on. A heron stood at the end like it was waiting for a bus.\n\n> The sea does not reward those who are too anxious, too greedy, or too impatient.\n\nI wrote that down from the book on the windowsill. It belongs to whoever lived here before.']]);

entry('nov09', 'Tide table, second week', 'graph', 'landscape',
  'Copied from the board by the slipway, for planning walks to the island. **Low water** is the time to cross; the causeway is open for about two hours either side.\n\n| Day | Low water | High water | Causeway |\n| --- | --- | --- | --- |\n| Monday | 06:12 | 12:40 | Open 04:10–08:15 |\n| Tuesday | 06:58 | 13:25 | Open 05:00–09:00 |\n| Wednesday | 07:44 | 14:09 | Open 05:45–09:45 |\n| Thursday | 08:31 | 14:55 | Open 06:30–10:30 |\n\nGraph paper, turned sideways, so the table has room.');

entry('nov15', '2026/11/15', 'ruled', 'portrait',
  'Packing for a night at the lighthouse, if the weather holds.\n\n☑ Rain jacket and the good boots\n\n☑ Flask, bread, cheese and apples\n\n☐ Spare batteries for the torch\n\n☐ This notebook and two pencils\n\n☐ Ask Ewan about the key',
  [['Later', 'Ewan has the key. He also has opinions about pencils (“never pens, they freeze”).']]);

entry('nov21', 'A letter I won’t send', 'plain', 'portrait',
  'Dear Tom,\n\nYou would hate it here and you would love it here, in about equal measure, which is how I remember you liked most things.',
  [['Morning', 'The fog sat on the water until eleven. I could hear the boats and not see them.'],
   ['Afternoon', 'Found a blue glass float on the beach, the old kind, still in its net.'],
   ['Night', 'The lighthouse beam goes round every twelve seconds. I counted for a long time.']]);

entry('nov30', 'Sketch notes: the island', 'eng5', 'portrait',
  'Things to draw properly next time:\n\n1. The chapel ruin, from the east wall\n2. The stone stile and the gate that isn’t attached to anything\n3. Seals on the far rocks, if they’re there\n\nThe causeway was open for exactly as long as the table said.[^1]\n\n[^1]: Ewan was not surprised.', null, true);

entry('dec01', 'Chapel ruin, measured', 'eng10', 'landscape',
  'Paced and taped on engineering paper, ten squares to the inch, so one square is a foot.\n\n- East wall: 31 ft, door 4 ft from the south corner\n- North wall: 18 ft, mostly fallen\n- Window opening: 3 ft wide, 6 ft up\n\nNext time: the bell-cote, if the ladder is long enough.',
  [['1', 'Sketched the plan from the stile. The door lines up with the causeway.'], ['2', 'The east window frames the lighthouse exactly. Surely on purpose.']], true);

entry('dec03', '2026/12/03', 'ruled', 'landscape',
  'End of the first month. Two lists, side by side would be nice; one after the other will do.\n\n**Things I have learned**\n\n- Which shop sells bread on Sundays\n- That the heron is called Gerald\n- How to read a tide table\n\n**Things I still want to do**\n\n- Sleep a night in the lighthouse\n- Draw the chapel ruin properly\n- Learn the names of the boats');

mkdirSync(join(dir, 'chapters'), { recursive: true });
mkdirSync(join(dir, 'assets'), { recursive: true });
writeFileSync(join(dir, 'book.yaml'), serializeBook(book));
for (const [id, text] of Object.entries(contents)) writeFileSync(join(dir, 'chapters', `${id}.md`), text);
for (const s of book.sections) if (!(s.id in contents)) writeFileSync(join(dir, 'chapters', `${s.id}.md`), '');
console.log('Sample journal written to', dir);
