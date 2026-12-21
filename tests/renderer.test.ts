import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseAnsi } from '../src/ansi.js';
import { calculateDimensions, escapeXml, renderSvg } from '../src/renderer.js';
import { THEMES } from '../src/themes.js';

describe('renderSvg', () => {
  it('generates valid self-contained SVG markup with macOS header and title', () => {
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
