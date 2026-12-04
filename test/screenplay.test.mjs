import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFountain, toFountain, toFdx, sceneHeading, splitIntoScenes, characterNames, screenplayChecks } from '../src/shared/screenplay.js';

const SRC = `FADE IN:

INT. KITCHEN - DAY

DOROTHY (82) taps the plan.

DOROTHY
(darkly)
Gladys can.

MAVIS ^
She can't.

CUT TO:

EXT. GARDEN - NIGHT

A cat.
`;

test('Fountain reads the elements of a scene', () => {
  const { elements } = parseFountain(SRC);
  const kinds = elements.map((e) => e.t);
  assert.deepEqual(kinds.slice(0, 7), ['transition', 'scene', 'action', 'character', 'paren', 'dialogue', 'character']);
  assert.ok(elements.find((e) => e.t === 'character' && e.dual));
  assert.ok(kinds.includes('transition'));
  assert.equal(sceneHeading('INT. KITCHEN - DAY\n\nStuff.'), 'INT. KITCHEN - DAY');
});

test('Fountain survives a round trip', () => {
  const a = parseFountain(SRC).elements;
  const b = parseFountain(toFountain(a)).elements;
  assert.deepEqual(b.map((e) => [e.t, e.text, !!e.dual]), a.map((e) => [e.t, e.text, !!e.dual]));
});

test('Scenes split at headings, and the cast comes from the cues', () => {
  const { elements } = parseFountain(SRC);
  assert.equal(splitIntoScenes(elements).length, 2);
  assert.deepEqual([...characterNames(elements)].sort(), ['DOROTHY', 'MAVIS']);
});

test('Final Draft export is well-formed and keeps dual dialogue', () => {
  const xml = toFdx(parseFountain(SRC).elements, { title: 'T', author: 'A' });
  assert.match(xml, /^<\?xml/);
  assert.match(xml, /<DualDialogue>/);
  assert.match(xml, /Type="Scene Heading"/);
  assert.equal((xml.match(/<Paragraph\b/g) || []).length, (xml.match(/<\/Paragraph>/g) || []).length);
});

test('Script checks find a heading without a time of day', () => {
  const book = { kind: 'screenplay', title: 'T', authors: ['A'], sections: [{ id: 's1', type: 'chapter', title: 'INT. KITCHEN' }] };
  const f = screenplayChecks(book, { s1: 'INT. KITCHEN\n\nA cat.\n' });
  assert.ok(f.some((x) => /^(time|tod)-/.test(x.id)), JSON.stringify(f.map((x) => x.id)));
});

test('Final Draft import reads the title page back', async () => {
  const { DOMParser } = await import('@xmldom/xmldom');
  const { fromFdx } = await import('../src/shared/screenplay.js');
  const xml = toFdx(parseFountain(SRC).elements, { title: 'Bingo Night', author: 'Pen Fog', credit: 'Written by', contact: 'pen@example.com\n555-0142', draftDate: 'First Draft — 2026/12/03' });
  const r = fromFdx(xml, (t) => new DOMParser().parseFromString(t, 'text/xml'));
  assert.equal(r.title.title, 'Bingo Night');
  assert.equal(r.title.contact, 'pen@example.com\n555-0142');
  assert.equal(r.title.draftDate, 'First Draft — 2026/12/03');
  assert.ok(r.elements.some((e) => e.dual));
});

test('A plain-text script copied from a PDF is sorted into elements', async () => {
  const { parsePlainScript } = await import('../src/shared/screenplay.js');
  const pad = (n, s) => ' '.repeat(n) + s;
  const src = [
    pad(25, 'THE LAST CROUTON'), '', pad(28, 'Written by'), '', pad(27, 'Jo Q. Writer'), '', '',
    'jo@example.com', '(555) 010-2030', 'Second Draft, March 2026', '', '',
    'FADE IN:', '',
    '1   INT. DINER - NIGHT                                        1', '',
    pad(4, 'A greasy spoon. MARGE (60s, hairnet) wipes the counter with'), pad(4, 'the same rag she has used since 1987.'), '',
    pad(25, 'MARGE'), pad(15, '(not looking up)'), pad(10, "We're closed."), '',
    pad(25, 'CARL'), pad(10, 'The sign says open twenty-four'), pad(10, 'hours.'), '',
    pad(25, 'MARGE'), pad(10, 'So am I, on Tuesdays.'), pad(25, '(MORE)'), pad(59, '2.'),
    pad(25, "MARGE (CONT'D)"), pad(10, 'This is not a Tuesday.'), '',
    pad(4, 'CLOSE ON THE SOUP'), '', pad(52, 'CUT TO:'), '',
    '2   EXT. PARKING LOT - CONTINUOUS                             2', '', pad(4, 'Carl stares at the moon.'),
  ].join('\n');
  const { title, elements } = parsePlainScript(src);
  assert.equal(title.title, 'The Last Crouton');
  assert.equal(title.author, 'Jo Q. Writer');
  assert.equal(title['draft date'], 'Second Draft, March 2026');
  assert.equal(title.contact, 'jo@example.com\n(555) 010-2030');
  assert.deepEqual(elements.map((e) => e.t), ['transition', 'scene', 'action', 'character', 'paren', 'dialogue', 'character', 'dialogue', 'character', 'dialogue', 'shot', 'transition', 'scene', 'action']);
  assert.equal(elements[1].text, 'INT. DINER - NIGHT');
  assert.equal(elements[2].text, 'A greasy spoon. MARGE (60s, hairnet) wipes the counter with the same rag she has used since 1987.');
  assert.equal(elements[4].text, 'not looking up');
  assert.equal(elements[9].text, 'So am I, on Tuesdays. This is not a Tuesday.');
});

test('A flush-left plain-text script is sorted by capitals and blank lines', async () => {
  const { parsePlainScript, looksLikeFountain } = await import('../src/shared/screenplay.js');
  const src = "INT. GARAGE - DAY\n\nTwo brothers stare at a lawnmower.\n\nTED\nIt's haunted.\n\nNED\n(whispering)\nIt's a Toro.\n\nMONTAGE - FIXING IT\n\nACT TWO\n\nSMASH CUT TO:\n\nEXT. LAWN - LATER\n\nTHE END\n";
  assert.equal(looksLikeFountain(src), false);
  assert.equal(looksLikeFountain('Title: X\nAuthor: Y\n\nINT. A - DAY\n'), true);
  const { elements } = parsePlainScript(src);
  assert.deepEqual(elements.map((e) => e.t), ['scene', 'action', 'character', 'dialogue', 'character', 'paren', 'dialogue', 'action', 'act', 'transition', 'scene', 'centered']);
});
