import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseAnsi, READABLE_ANSI_BLUE, remapAnsiColor } from '../src/ansi.js';

describe('parseAnsi', () => {
  it('returns an empty array for empty input', () => {
    assert.deepEqual(parseAnsi(''), []);
  });

  it('parses plain text lines without ANSI escape codes', () => {
    const lines = parseAnsi('Hello World\nSecond line\n');

    assert.equal(lines.length, 2);
    assert.equal(lines[0].plainText, 'Hello World');
    assert.equal(lines[0].segments.length, 1);
    assert.equal(lines[0].segments[0].color, null);
    assert.equal(lines[0].segments[0].bold, false);

    assert.equal(lines[1].plainText, 'Second line');
    assert.equal(lines[1].segments.length, 1);
  });

  it('preserves empty lines between content lines', () => {
    const lines = parseAnsi('First\n\nThird\n');

    assert.equal(lines.length, 3);
    assert.equal(lines[0].plainText, 'First');
    assert.equal(lines[1].plainText, '');
    assert.deepEqual(lines[1].segments, []);
    assert.equal(lines[2].plainText, 'Third');
  });

  it('parses standard ANSI colors, styles, and TrueColor sequences into hex colors', () => {
    const input = '\x1b[1;32mPASS\x1b[0m \x1b[31mFAIL\x1b[0m \x1b[38;2;255;128;0mORANGE\x1b[0m\n';
    const lines = parseAnsi(input);

    assert.equal(lines.length, 1);
    assert.equal(lines[0].plainText, 'PASS FAIL ORANGE');

    const [passSeg, space1, failSeg, space2, orangeSeg] = lines[0].segments;
    assert.equal(passSeg.text, 'PASS');
    assert.equal(passSeg.color, '#00bb00');
    assert.equal(passSeg.bold, true);

    assert.equal(space1.text, ' ');
    assert.equal(space1.color, null);

    assert.equal(failSeg.text, 'FAIL');
    assert.equal(failSeg.color, '#bb0000');
    assert.equal(failSeg.bold, false);

    assert.equal(space2.text, ' ');
    assert.equal(orangeSeg.text, 'ORANGE');
    assert.equal(orangeSeg.color, '#ff8000');
  });

  it('remaps dark ANSI blue foreground colors to a readable blue for dark themes', () => {
    for (const darkBlue of ['#000080', '#0000aa', '#0000bb', '#0000ee', '#0000ff', '#0000BB']) {
      assert.equal(remapAnsiColor(darkBlue), READABLE_ANSI_BLUE);
    }
    assert.equal(remapAnsiColor('#00bb00'), '#00bb00');
    assert.equal(remapAnsiColor('#5555ff'), '#5555ff');

    // Standard SGR 34 (blue -> #0000bb) and TrueColor pure blue (#0000ff)
    const lines = parseAnsi('\x1b[34mInfo\x1b[0m \x1b[38;2;0;0;255mSummary\x1b[0m\n');
    assert.equal(lines.length, 1);
    assert.equal(lines[0].segments[0].text, 'Info');
    assert.equal(lines[0].segments[0].color, '#89b4fa');
    assert.equal(lines[0].segments[2].text, 'Summary');
    assert.equal(lines[0].segments[2].color, '#89b4fa');
  });

  it('preserves special HTML characters and normalizes CRLF line endings', () => {
    const lines = parseAnsi('<tag attr="value"> & \'single\'\r\nLine 2\r\n');

    assert.equal(lines.length, 2);
    assert.equal(lines[0].plainText, '<tag attr="value"> & \'single\'');
    assert.equal(lines[1].plainText, 'Line 2');
  });
});
