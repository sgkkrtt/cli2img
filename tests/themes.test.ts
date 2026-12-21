import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_THEME, getTheme, isValidTheme, THEME_NAMES, THEMES } from '../src/themes.js';

describe('themes', () => {
  it('defines all four built-in themes with required color properties', () => {
    const expectedThemes = ['tokyonight', 'dracula', 'catppuccin', 'github-dark'] as const;

    assert.deepEqual([...THEME_NAMES].sort(), [...expectedThemes].sort());
    assert.equal(DEFAULT_THEME, 'tokyonight');

    for (const name of expectedThemes) {
      assert.equal(isValidTheme(name), true);
      const theme = getTheme(name);
      assert.ok(theme, `Expected theme "${name}" to exist`);
      assert.equal(theme.name, name);
      assert.equal(theme, THEMES[name]);
      assert.ok(theme.background);
      assert.match(theme.windowBg, /^#[0-9a-fA-F]{6}$/);
      assert.match(theme.headerBg, /^#[0-9a-fA-F]{6}$/);
      assert.match(theme.text, /^#[0-9a-fA-F]{6}$/);
      assert.match(theme.muted, /^#[0-9a-fA-F]{6}$/);
      assert.match(theme.border, /^#[0-9a-fA-F]{6}$/);
    }
  });

  it('rejects unknown theme names cleanly', () => {
    assert.equal(isValidTheme('monokai'), false);
    assert.equal(isValidTheme(''), false);
    assert.equal(isValidTheme('toString'), false);
    assert.equal(getTheme('monokai'), undefined);
    assert.equal(getTheme('__proto__'), undefined);
  });
});
