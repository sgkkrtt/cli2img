import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseAnsi } from '../src/ansi.js';
import {
  calculateDimensions,
  DEFAULT_FONT_FAMILY,
  escapeXml,
  renderSvg,
  resolveFontFamily,
} from '../src/renderer.js';
import { THEMES } from '../src/themes.js';

describe('renderSvg', () => {
  it('generates valid self-contained SVG markup with macOS header, Nerd Font stack, and title', () => {
    const lines = parseAnsi('Hello World\n');
    const svg = renderSvg(lines, {
      theme: THEMES.tokyonight,
      title: 'echo Hello World',
    });

    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.trimEnd().endsWith('</svg>'));
    assert.ok(svg.includes('fill="#ff5f56"'));
    assert.ok(svg.includes('fill="#ffbd2e"'));
    assert.ok(svg.includes('fill="#27c93f"'));
    assert.ok(svg.includes('<feDropShadow'));
    assert.ok(svg.includes('xml:space="preserve"'));
    assert.ok(svg.includes('>echo Hello World</text>'));
    assert.ok(svg.includes('<tspan>Hello World</tspan>'));
    assert.ok(DEFAULT_FONT_FAMILY.includes('CaskaydiaCove Nerd Font'));
    assert.ok(DEFAULT_FONT_FAMILY.includes('JetBrainsMono Nerd Font'));
    assert.ok(DEFAULT_FONT_FAMILY.includes('FiraCode Nerd Font'));
  });

  it('prepends a custom font family ahead of the Nerd Font fallback stack', () => {
    const customStack = resolveFontFamily('MesloLGS NF');
    assert.ok(customStack.startsWith("'MesloLGS NF', "));
    assert.ok(customStack.includes('CaskaydiaCove Nerd Font'));

    const svg = renderSvg(parseAnsi('Hi\n'), { fontFamily: 'MesloLGS NF' });
    assert.ok(svg.includes('MesloLGS NF'));
  });

  it('escapes XML special characters in both terminal content and window title', () => {
    const lines = parseAnsi('<script>alert("x" & \'y\')</script>\n');
    const svg = renderSvg(lines, {
      theme: THEMES.dracula,
      title: 'Title <a & "b">',
    });

    assert.equal(escapeXml('<&>"\''), '&lt;&amp;&gt;&quot;&#39;');
    assert.ok(svg.includes('&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;'));
    assert.ok(svg.includes('Title &lt;a &amp; &quot;b&quot;&gt;'));
    assert.equal(svg.includes('<script>'), false);
  });

  it('renders ANSI segment colors and styles onto tspan elements', () => {
    const lines = parseAnsi('\x1b[1;32mOK\x1b[0m plain\n');
    const svg = renderSvg(lines, { theme: THEMES['github-dark'] });

    assert.ok(svg.includes('<tspan fill="#00bb00" font-weight="bold">OK</tspan>'));
    assert.ok(svg.includes('<tspan> plain</tspan>'));
  });

  it('renders an Oh My Posh segmented prompt with Powerline polygons, git branch, and command', () => {
    const lines = parseAnsi('abc1234 feat: initial commit\n');
    const prompt = {
      shell: 'pwsh',
      directory: '~/cli2img',
      gitBranch: 'main',
      command: 'git log -n 1 --oneline & echo "ok"',
    };

    const withoutPrompt = calculateDimensions(lines, { theme: THEMES.tokyonight });
    const withPrompt = calculateDimensions(lines, { theme: THEMES.tokyonight, prompt });
    assert.ok(withPrompt.height > withoutPrompt.height);

    const svg = renderSvg(lines, {
      theme: THEMES.tokyonight,
      title: 'git log',
      prompt,
    });

    assert.ok(svg.includes('<g id="omp-prompt">'));
    assert.ok(svg.includes('<polygon points='));
    assert.ok(svg.includes('>pwsh</text>'));
    assert.ok(svg.includes('>~/cli2img</text>'));
    assert.ok(svg.includes('>main</text>'));
    assert.ok(svg.includes('git log -n 1 --oneline &amp; echo &quot;ok&quot;'));
  });

  it('renders Oh My Posh prompt cleanly without a git segment when gitBranch is omitted', () => {
    const lines = parseAnsi('hello\n');
    const svg = renderSvg(lines, {
      theme: THEMES.catppuccin,
      prompt: {
        shell: 'bash',
        directory: '~/notes',
        command: 'echo hello',
      },
    });

    assert.ok(svg.includes('<g id="omp-prompt">'));
    assert.ok(svg.includes('>bash</text>'));
    assert.ok(svg.includes('>~/notes</text>'));
    assert.equal(svg.includes(THEMES.catppuccin.prompt.git.bg), false);
  });

  it('renders subtle translucent window background by default and supports custom/opaque --opacity values', () => {
    const lines = parseAnsi('Translucent glass\n');

    // Default opacity (0.88 body, 0.92 header, subtle light glass border, masked drop shadow)
    const defaultSvg = renderSvg(lines, { theme: THEMES.tokyonight });
    assert.ok(defaultSvg.includes('id="shadow-mask"'));
    assert.ok(defaultSvg.includes('id="terminal-window-bg"'));
    assert.ok(defaultSvg.includes('fill-opacity="0.88"'));
    assert.ok(defaultSvg.includes('fill-opacity="0.92"'));
    assert.ok(defaultSvg.includes('stroke="#ffffff" stroke-opacity="0.14"'));
    // Foreground text remains fully opaque (no group opacity applied to terminal-content)
    assert.ok(defaultSvg.includes('<g id="terminal-content">'));

    // Custom opacity (0.75 body, 0.79 header)
    const customSvg = renderSvg(lines, { theme: THEMES.dracula, opacity: 0.75 });
    assert.ok(customSvg.includes('fill-opacity="0.75"'));
    assert.ok(customSvg.includes('fill-opacity="0.79"'));

    // Backward-compatible fully opaque mode (opacity = 1)
    const opaqueSvg = renderSvg(lines, { theme: THEMES.tokyonight, opacity: 1 });
    assert.ok(opaqueSvg.includes('fill-opacity="1"'));
    assert.ok(opaqueSvg.includes(`stroke="${THEMES.tokyonight.border}"`));
    assert.equal(opaqueSvg.includes('stroke-opacity="0.14"'), false);

    // Out-of-range opacity is clamped to [0.1, 1]
    const clampedLow = renderSvg(lines, { theme: THEMES.tokyonight, opacity: 0.01 });
    assert.ok(clampedLow.includes('fill-opacity="0.1"'));
  });

  it('omits outer padding, gradient background, and drop shadow when shadow is disabled', () => {
    const lines = parseAnsi('Compact window\n');
    const withShadow = calculateDimensions(lines, { shadow: true });
    const withoutShadow = calculateDimensions(lines, { shadow: false });

    assert.ok(withShadow.width > withoutShadow.width);
    assert.ok(withShadow.height > withoutShadow.height);
    assert.equal(withoutShadow.outerPadding, 0);

    const svg = renderSvg(lines, {
      theme: THEMES.catppuccin,
      title: 'compact',
      shadow: false,
    });

    assert.equal(svg.includes('<feDropShadow'), false);
    assert.equal(svg.includes('bg-gradient'), false);
    assert.ok(svg.includes(`width="${withoutShadow.width}" height="${withoutShadow.height}"`));
  });
});
