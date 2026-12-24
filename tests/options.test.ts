import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  clampOpacity,
  DEFAULT_OUTPUT_DIR,
  detectGitBranch,
  detectPromptContext,
  detectShellName,
  formatPromptDirectory,
  parseLinesRange,
  parseOpacityOption,
  parsePromptStyle,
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

describe('parseOpacityOption', () => {
  it('parses valid opacity numbers and clamps out-of-range values to [0.1, 1.0]', () => {
    assert.equal(parseOpacityOption('0.88'), 0.88);
    assert.equal(parseOpacityOption('0.75'), 0.75);
    assert.equal(parseOpacityOption('1'), 1);
    assert.equal(parseOpacityOption('0.1'), 0.1);
    assert.equal(parseOpacityOption('0.02'), 0.1);
    assert.equal(parseOpacityOption('-0.5'), 0.1);
    assert.equal(parseOpacityOption('1.5'), 1);
    assert.equal(clampOpacity(0), 0.1);
    assert.equal(clampOpacity(2), 1);
  });

  it('returns null for non-numeric opacity values', () => {
    for (const invalid of ['', '   ', 'abc', 'NaN', 'Infinity']) {
      assert.equal(parseOpacityOption(invalid), null, `Expected "${invalid}" to be invalid`);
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
    assert.equal(resolveOutputPath('cli2img.svg'), join(DEFAULT_OUTPUT_DIR, 'cli2img.svg'));
  });

  it('preserves explicit paths containing a directory', () => {
    assert.equal(resolveOutputPath('assets/demo.png'), 'assets/demo.png');
    assert.equal(resolveOutputPath('./out/test.svg'), './out/test.svg');
    assert.equal(resolveOutputPath('./status.png'), './status.png');
    assert.equal(resolveOutputPath('/tmp/demo.png'), '/tmp/demo.png');
    assert.equal(resolveOutputPath('custom\\demo.png'), 'custom\\demo.png');
  });
});

describe('Oh My Posh prompt helpers', () => {
  it('parses valid and invalid prompt styles', () => {
    assert.equal(parsePromptStyle('omp'), 'omp');
    assert.equal(parsePromptStyle(' OMP '), 'omp');
    assert.equal(parsePromptStyle('unknown'), null);
    assert.equal(parsePromptStyle(''), null);
  });

  it('formats working directories with tilde expansion and deep-path shortening', () => {
    assert.equal(formatPromptDirectory('/home/alice', '/home/alice'), '~');
    assert.equal(formatPromptDirectory('/home/alice/project', '/home/alice'), '~/project');
    assert.equal(formatPromptDirectory('/home/alice/work/cli2img', '/home/alice'), '~/work/cli2img');
    assert.equal(
      formatPromptDirectory('/home/alice/a/very/deep/nested/cli2img', '/home/alice'),
      '~/.../cli2img'
    );
    assert.equal(formatPromptDirectory('/opt/apps/my-service/v2/repo', '/home/alice'), '.../repo');
  });

  it('detects shell names across POSIX and Windows environments', () => {
    assert.equal(detectShellName({ SHELL: '/bin/zsh' }, 'darwin'), 'zsh');
    assert.equal(detectShellName({ SHELL: '/usr/bin/bash' }, 'linux'), 'bash');
    assert.equal(detectShellName({}, 'win32'), 'pwsh');
    assert.equal(detectShellName({}, 'linux'), 'sh');
  });

  it('falls back cleanly to undefined when outside a Git repository', () => {
    assert.equal(detectGitBranch('/tmp'), undefined);
    const context = detectPromptContext('ls -la', {
      cwd: '/home/alice/project',
      homeDir: '/home/alice',
      shell: 'pwsh',
      gitBranch: null,
    });
    assert.deepEqual(context, {
      shell: 'pwsh',
      directory: '~/project',
      command: 'ls -la',
    });
  });
});
