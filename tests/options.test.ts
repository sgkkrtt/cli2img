import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  DEFAULT_OUTPUT_DIR,
  parseLinesRange,
  resolveOutputPath,
  sliceLines,
} from '../src/options.js';

describe('parseLinesRange', () => {
  it('parses a single positive line count into an inclusive 1..N range', () => {
    assert.deepEqual(parseLinesRange('25'), { start: 1, end: 25 });
    assert.deepEqual(parseLinesRange('1'), { start: 1, end: 1 });
    assert.deepEqual(parseLinesRange(' 12 '), { start: 1, end: 12 });
  });

  it('parses inclusive 1-based start-end ranges', () => {
    assert.deepEqual(parseLinesRange('1-30'), { start: 1, end: 30 });
    assert.deepEqual(parseLinesRange('5-5'), { start: 5, end: 5 });
    assert.deepEqual(parseLinesRange(' 10-20 '), { start: 10, end: 20 });
  });

  it('returns null for invalid range formats or inverted/zero bounds', () => {
    for (const invalid of ['', '   ', 'abc', '0', '0-10', '30-10', '-5', '1-', '-10', '1-2-3', '1.5']) {
      assert.equal(parseLinesRange(invalid), null, `Expected "${invalid}" to be invalid`);
    }
  });
});

describe('sliceLines', () => {
  it('slices lines using 1-indexed inclusive bounds', () => {
    const items = ['line1', 'line2', 'line3', 'line4', 'line5'];

    assert.deepEqual(sliceLines(items, { start: 1, end: 3 }), ['line1', 'line2', 'line3']);
    assert.deepEqual(sliceLines(items, { start: 2, end: 4 }), ['line2', 'line3', 'line4']);
    assert.deepEqual(sliceLines(items, { start: 4, end: 20 }), ['line4', 'line5']);
    assert.deepEqual(sliceLines(items, { start: 10, end: 15 }), []);
  });
});

describe('resolveOutputPath', () => {
  it('places bare filenames inside the screenshots/ directory', () => {
    assert.equal(resolveOutputPath('status.png'), join(DEFAULT_OUTPUT_DIR, 'status.png'));
    assert.equal(resolveOutputPath('termshot.svg'), join(DEFAULT_OUTPUT_DIR, 'termshot.svg'));
  });

  it('preserves explicit paths containing a directory', () => {
    assert.equal(resolveOutputPath('assets/demo.png'), 'assets/demo.png');
    assert.equal(resolveOutputPath('./out/test.svg'), './out/test.svg');
    assert.equal(resolveOutputPath('./status.png'), './status.png');
    assert.equal(resolveOutputPath('/tmp/demo.png'), '/tmp/demo.png');
    assert.equal(resolveOutputPath('custom\\demo.png'), 'custom\\demo.png');
  });
});
