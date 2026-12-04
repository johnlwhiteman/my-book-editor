// Creates a silly test screenplay, "Goose Class", that uses nearly every screenplay element: scene
// headings, action, characters with extensions (V.O., O.S., CONT'D), parentheticals, dialogue, dual
// dialogue, transitions, a shot, a montage, lyrics, a page break, centered text and the writer's
// own outline sections, synopses and notes (which never print).
//
// Usage: node scripts/make-test-screenplay.mjs [targetDir]
// Default target: local/books/Goose Class (local/ is never committed).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { screenplayBook, parseFountain, splitIntoScenes, toFountain } from '../src/shared/screenplay.js';
import { newCharacter } from '../src/shared/characters.js';
import { serializeBook } from '../src/main/bookstore.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dir = process.argv[2] || join(root, 'local', 'books', 'Goose Class');

const SCRIPT = `
# ACT ONE

= A nervous actuary flies to his sister's wedding with his emotional support goose, whose paperwork the goose signed himself.

FADE IN:

EXT. BUNCE HOUSE - DRIVEWAY - DAWN

A beige house. A beige car. HAROLD BUNCE (44, actuary, cardigan buttoned one hole off) wrestles a large pet carrier into the back seat.

The carrier HONKS.

HAROLD
I know. I know. I don't want to go either.

He unfolds a laminated certificate. It reads: "GERALD IS AN EMOTIONAL SUPPORT GOOSE." It is signed, in crayon, "Dr. Gerald."

INT. AIRPORT - SECURITY CHECKPOINT - MORNING

A conveyor belt. Shoes, laptops, sadness. The pet carrier rolls into the X-ray machine.

DWAYNE (50s, TSA, has seen everything except this) stares at his screen.

DWAYNE
Sir. Is that a goose?

HAROLD
He's an emotional support goose.

DWAYNE
Whose emotions is he supporting?

HAROLD
(checking the certificate)
Mostly his own, at the moment.

::shot:: ANGLE ON THE X-RAY SCREEN

A goose skeleton, wings folded, unmistakably holding a grudge.

CUT TO:

INT. GATE 42 - CONTINUOUS

PRIYA SHAH (30s, gate agent, a smile that has survived nine Thanksgivings) studies the certificate through reading glasses.

PRIYA
It says here he's licensed by "Dr. Gerald."

HAROLD
Yes.

PRIYA
And this is Gerald.

HAROLD
He worked very hard on his studies.

GERALD (O.S.)
Honk.

PRIYA
(stamping it anyway)
Seat 14C. He can't have the window. Nobody gets the window.

[[Is the window joke funnier if a child has the window and won't give it up?]]

# ACT TWO

INT. AIRPLANE - CABIN - DAY

Rows of passengers. Harold, in 14C, with Gerald in the carrier at his feet. Beside him, MRS. ODILE FERRANT (80s, fur hat in July, travels with her own salt) and, at the window, her great-grandson MILO (6), who has never been happier.

MILO
Is he a duck?

HAROLD
He's a goose.

MILO
Is he a duck goose?

HAROLD
That is... actually a fair question.

KEN (V.O.)
(over the PA)
Good morning, folks, this is Captain Ken Marsh. We're expecting a smooth flight, with light chop and no geese.

A long silence. Two hundred heads turn toward 14C.

KEN (V.O.) (CONT'D)
Anna's telling me we do have one goose.

ANNA BELLWETHER (40s, flight attendant, crisp as a new dollar) begins the safety demonstration. Every time she points to an exit, Gerald points too.

MONTAGE - GERALD WINS OVER THE CABIN

-- Gerald accepts a pretzel from Row 12. Then Row 13. Then all of Row 15.

-- Mrs. Ferrant salts the pretzel first. Gerald approves.

-- Milo teaches Gerald to high-five. Gerald teaches Milo to hiss.

END MONTAGE

ANNA
Sir, your goose is not allowed in the aisle.

HAROLD ^
He's not in the aisle. He's near the aisle.

ANNA
He has a beverage cart.

HAROLD
He's very supportive.

INT. AIRPLANE - LAVATORY - LATER

Gerald, alone, regarding himself in the mirror. A long, meaningful look.

::shot:: CLOSE ON THE DOOR LOCK

It slides to OCCUPIED. Click.

INT. AIRPLANE - CABIN - CONTINUOUS

Harold knocks on the lavatory door. A queue forms behind him.

HAROLD
Gerald. Gerald, buddy. There's a line.

ANNA
How did he lock it?

HAROLD
He's been watching YouTube.

The plane LURCHES. Turbulence. Drinks hop. Someone screams the way people scream at the dentist.

KEN (V.O.)
Folks, we've hit some weather. Please return to your seats and fasten your—

===

The lavatory door swings open. Gerald waddles out, calm as a monk.

He settles in the aisle. Lowers his head. Begins, softly, to honk... a slow, steady rhythm.

GERALD
(serenely)
Honk. Honk. Honk.

One by one, the passengers breathe in time. Mrs. Ferrant closes her eyes. Even Anna sits down.

MRS. FERRANT
(to no one)
My first husband did this. With an accordion.

# ACT THREE

EXT. RUNWAY - NIGHT

The plane lands with a soft kiss of rubber. Inside, APPLAUSE.

INT. AIRPLANE - CABIN - CONTINUOUS

Passengers file out. Each one nods at Gerald. A businessman slips him a business card.

Anna kneels and pins a pair of plastic PILOT WINGS to Gerald's carrier.

ANNA
For services to aviation.

KEN (O.S.)
And tell the goose he can have the window next time!

PRIYA (O.S.)
NOBODY GETS THE WINDOW!

Milo hugs the carrier. Gerald permits it, which is a first.

MILO
Bye, duck goose.

Harold picks up the carrier, and for the first time all day, he stands up straight.

HAROLD
(to Gerald)
Okay. Now the wedding.

GERALD
Honk.

HAROLD
I know. I don't want to dance either.

SMASH CUT TO:

INT. WEDDING RECEPTION - NIGHT

The bride's first dance. A spotlight. In the middle of the dance floor, Gerald, wearing the pilot wings, doing a slow, magnificent turn. The guests weep.

~I could have danced all night...

FADE OUT.

> THE END <
`;

const { elements } = parseFountain(SCRIPT);
const scenes = splitIntoScenes(elements);
const book = screenplayBook({ title: 'Goose Class', author: 'Desmond Albright' });
book.uuid = '7e41c0b2-93d5-4f8a-b6e2-0a9c5d3f1e77';
book.coverTone = 9; // teal card covers
book.description = 'A nervous actuary flies to his sister’s wedding with his emotional support goose. The goose wrote his own paperwork.';
book.screenplay = { ...book.screenplay, credit: 'Written by', contact: 'desmond@example.com\n555-0199', draftDate: 'First Draft — 2026/12/03' };
const contents = {};
const at = book.sections.findIndex((s) => s.type === 'chapter');
const made = scenes.map((sc, i) => {
  const id = `cha-gc${String(i + 1).padStart(2, '0')}`;
  contents[id] = toFountain(sc.elements);
  return { id, type: 'chapter', enabled: true, title: sc.heading || 'Opening' };
});
book.sections.splice(at, 1, ...made);
for (const s of book.sections) s.id ||= `x-${s.type}`;
book.sections.forEach((s, i) => { if (s.type !== 'chapter') s.id = `${s.type.replace(/[^a-z]/g, '').slice(0, 4)}-gc${i}`; });
// The cast, with a line about each.
book.characters = [
  ['Harold Bunce', 'Protagonist', 'Forty-four. Actuary. Afraid of flying, weddings and most things in between.'],
  ['Gerald', 'Deuteragonist', 'A goose. Self-certified. Supports emotions, mainly his own.'],
  ['Priya Shah', 'Supporting', 'Gate agent. Has a rule about the window.'],
  ['Anna Bellwether', 'Supporting', 'Flight attendant. Crisp as a new dollar.'],
  ['Mrs. Odile Ferrant', 'Supporting', 'Eighties. Fur hat in July. Travels with her own salt.'],
  ['Milo', 'Minor', 'Six. Window seat. Thinks Gerald is a duck goose.'],
  ['Dwayne', 'Minor', 'TSA. Has seen everything except this.'],
  ['Captain Ken Marsh', 'Minor', 'The pilot. Heard only over the PA.'],
].map(([name, role, notes], i) => ({ ...newCharacter(`ch-gc${i + 1}`, name, i), role, notes }));
for (const s of book.sections) if (!(s.id in contents)) contents[s.id] = '';

mkdirSync(join(dir, 'chapters'), { recursive: true });
writeFileSync(join(dir, 'book.yaml'), serializeBook(book));
for (const [id, text] of Object.entries(contents)) writeFileSync(join(dir, 'chapters', `${id}.md`), text);
console.log('Test screenplay written to', dir, `(${made.length} scenes)`);
