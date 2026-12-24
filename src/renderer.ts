import type { AnsiSegment, ParsedLine } from './ansi.js';
import {
  clampOpacity,
  DEFAULT_WINDOW_OPACITY,
  type PromptContext,
} from './options.js';
import { THEMES, type Theme } from './themes.js';

export interface RenderOptions {
  theme?: Theme;
  title?: string;
  shadow?: boolean;
  opacity?: number;
  fontSize?: number;
  lineHeight?: number;
  fontFamily?: string;
  prompt?: PromptContext;
}

export interface SvgDimensions {
  width: number;
  height: number;
  windowWidth: number;
  windowHeight: number;
  outerPadding: number;
}

export const DEFAULT_FONT_FAMILY =
  "'CaskaydiaCove Nerd Font', 'JetBrainsMono Nerd Font', 'FiraCode Nerd Font', 'JetBrains Mono', 'Fira Code', Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";

const DEFAULT_FONT_SIZE = 14;
const DEFAULT_LINE_HEIGHT = 22;
const HEADER_HEIGHT = 40;
const WINDOW_PADDING_X = 24;
const WINDOW_PADDING_Y = 20;
const BORDER_RADIUS = 12;
const SHADOW_OUTER_PADDING = 48;
const MIN_WINDOW_WIDTH = 480;
const TAB_WIDTH = 4;

// Oh My Posh segmented prompt geometry
const PROMPT_PILL_HEIGHT = 24;
const PROMPT_ARROW_WIDTH = 10;
const PROMPT_CAP_RADIUS = 5;
const PROMPT_FONT_SIZE = 12.5;
const PROMPT_CHAR_WIDTH = 7.65;
const PROMPT_ICON_SIZE = 12;
const PROMPT_ICON_GAP = 6;
const PROMPT_PAD_LEFT = 10;
const PROMPT_PAD_RIGHT = 8;
const PROMPT_CHEVRON_GAP_LEFT = 12;
const PROMPT_CHEVRON_WIDTH = 6;
const PROMPT_CHEVRON_GAP_RIGHT = 10;
const PROMPT_MARGIN_BOTTOM = 16;

const TRAFFIC_LIGHTS = [
  { offsetX: 20, color: '#ff5f56' },
  { offsetX: 40, color: '#ffbd2e' },
  { offsetX: 60, color: '#27c93f' },
] as const;

type PromptSegmentKind = 'shell' | 'directory' | 'git';

interface PromptSegmentLayout {
  kind: PromptSegmentKind;
  label: string;
  bg: string;
  fg: string;
  startX: number;
  bodyEndX: number;
  iconX: number;
  textX: number;
}

interface PromptLayout {
  segments: PromptSegmentLayout[];
  ribbonEndX: number;
  chevronX: number;
  commandX: number;
  totalWidth: number;
}

/**
 * Escapes special XML characters so text can be safely embedded inside SVG markup.
 */
export function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function expandTabs(text: string): string {
  return text.replaceAll('\t', ' '.repeat(TAB_WIDTH));
}

function getCharWidth(fontSize: number): number {
  return fontSize * 0.608;
}

/**
 * Builds the SVG font-family attribute value, prepending a custom font family if supplied.
 */
export function resolveFontFamily(customFontFamily?: string): string {
  if (!customFontFamily || customFontFamily.trim().length === 0) {
    return DEFAULT_FONT_FAMILY;
  }
  const sanitized = customFontFamily.trim().replaceAll("'", '');
  return `'${sanitized}', ${DEFAULT_FONT_FAMILY}`;
}

function computePromptLayout(
  prompt: PromptContext,
  theme: Theme,
  startX: number,
  fontSize: number
): PromptLayout {
  const rawSegments: Array<{ kind: PromptSegmentKind; label: string; bg: string; fg: string }> = [
    {
      kind: 'shell',
      label: prompt.shell,
      bg: theme.prompt.shell.bg,
      fg: theme.prompt.shell.fg,
    },
    {
      kind: 'directory',
      label: prompt.directory,
      bg: theme.prompt.directory.bg,
      fg: theme.prompt.directory.fg,
    },
  ];

  if (prompt.gitBranch && prompt.gitBranch.trim().length > 0) {
    rawSegments.push({
      kind: 'git',
      label: prompt.gitBranch.trim(),
      bg: theme.prompt.git.bg,
      fg: theme.prompt.git.fg,
    });
  }

  const segments: PromptSegmentLayout[] = [];
  let cursorX = startX;

  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    const visibleOffset = i === 0 ? 0 : PROMPT_ARROW_WIDTH;
    const textWidth = Math.ceil(seg.label.length * PROMPT_CHAR_WIDTH);
    const iconX = cursorX + visibleOffset + PROMPT_PAD_LEFT;
    const textX = iconX + PROMPT_ICON_SIZE + PROMPT_ICON_GAP;
    const bodyEndX = textX + textWidth + PROMPT_PAD_RIGHT;

    segments.push({
      kind: seg.kind,
      label: seg.label,
      bg: seg.bg,
      fg: seg.fg,
      startX: cursorX,
      bodyEndX,
      iconX,
      textX,
    });

    cursorX = bodyEndX;
  }

  const ribbonEndX = cursorX + PROMPT_ARROW_WIDTH;
  const chevronX = ribbonEndX + PROMPT_CHEVRON_GAP_LEFT;
  const commandX = chevronX + PROMPT_CHEVRON_WIDTH + PROMPT_CHEVRON_GAP_RIGHT;
  const commandWidth = Math.ceil(expandTabs(prompt.command).length * getCharWidth(fontSize));

  return {
    segments,
    ribbonEndX,
    chevronX,
    commandX,
    totalWidth: commandX - startX + commandWidth,
  };
}

function renderPromptIcon(kind: PromptSegmentKind, x: number, y: number, color: string): string {
  const fill = escapeXml(color);
  const iconY = y + (PROMPT_PILL_HEIGHT - PROMPT_ICON_SIZE) / 2;

  if (kind === 'shell') {
    return [
      `      <g transform="translate(${x}, ${iconY})">`,
      `        <path d="M1.5 2.5 L5.5 6 L1.5 9.5" fill="none" stroke="${fill}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />`,
      `        <line x1="6.5" y1="9.5" x2="10.8" y2="9.5" stroke="${fill}" stroke-width="1.6" stroke-linecap="round" />`,
      `      </g>`,
    ].join('\n');
  }

  if (kind === 'directory') {
    return [
      `      <g transform="translate(${x}, ${iconY})">`,
      `        <path d="M1 3 C1 2.2 1.7 1.5 2.5 1.5 H5 L6.4 3 H10.5 C11.3 3 12 3.7 12 4.5 V9.5 C12 10.3 11.3 11 10.5 11 H2.5 C1.7 11 1 10.3 1 9.5 Z" fill="${fill}" />`,
      `      </g>`,
    ].join('\n');
  }

  // Git branch vector glyph (3-node branch fork)
  return [
    `      <g transform="translate(${x}, ${iconY})">`,
    `        <circle cx="3.2" cy="2.5" r="1.5" fill="${fill}" />`,
    `        <circle cx="3.2" cy="9.5" r="1.5" fill="${fill}" />`,
    `        <circle cx="9.2" cy="4.2" r="1.5" fill="${fill}" />`,
    `        <line x1="3.2" y1="4" x2="3.2" y2="8" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />`,
    `        <path d="M9.2 5.7 C9.2 7.8 5.2 7.2 3.2 8.5" fill="none" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />`,
    `      </g>`,
  ].join('\n');
}

function renderOmpPrompt(
  prompt: PromptContext,
  theme: Theme,
  startX: number,
  topY: number,
  fontFamily: string,
  fontSize: number
): string[] {
  const layout = computePromptLayout(prompt, theme, startX, fontSize);
  const halfH = PROMPT_PILL_HEIGHT / 2;
  const bottomY = topY + PROMPT_PILL_HEIGHT;
  const midY = topY + halfH;
  const escapedFontFamily = escapeXml(fontFamily);

  const shapeElements: string[] = [];
  const foregroundElements: string[] = [];

  // Paint segment ribbons back-to-front so each Powerline arrow cleanly overlaps
  // the tucked left edge of the following segment with zero anti-aliasing seams.
  for (let i = layout.segments.length - 1; i >= 0; i--) {
    const seg = layout.segments[i];
    const tipX = seg.bodyEndX + PROMPT_ARROW_WIDTH;

    if (i === 0) {
      const r = PROMPT_CAP_RADIUS;
      const d = [
        `M ${seg.startX + r} ${topY}`,
        `H ${seg.bodyEndX}`,
        `L ${tipX} ${midY}`,
        `L ${seg.bodyEndX} ${bottomY}`,
        `H ${seg.startX + r}`,
        `A ${r} ${r} 0 0 1 ${seg.startX} ${bottomY - r}`,
        `V ${topY + r}`,
        `A ${r} ${r} 0 0 1 ${seg.startX + r} ${topY}`,
        'Z',
      ].join(' ');
      shapeElements.push(`      <path d="${d}" fill="${escapeXml(seg.bg)}" />`);
    } else {
      const points = `${seg.startX},${topY} ${seg.bodyEndX},${topY} ${tipX},${midY} ${seg.bodyEndX},${bottomY} ${seg.startX},${bottomY}`;
      shapeElements.push(`      <polygon points="${points}" fill="${escapeXml(seg.bg)}" />`);
    }
  }

  for (const seg of layout.segments) {
    foregroundElements.push(renderPromptIcon(seg.kind, seg.iconX, topY, seg.fg));
    foregroundElements.push(
      `      <text x="${seg.textX}" y="${midY + 0.5}" dominant-baseline="central" xml:space="preserve" font-family="${escapedFontFamily}" font-size="${PROMPT_FONT_SIZE}" font-weight="bold" fill="${escapeXml(seg.fg)}">${escapeXml(seg.label)}</text>`
    );
  }

  // Crisp vector prompt chevron (❯) + command text
  const chevronPath = `M ${layout.chevronX} ${topY + 7} L ${layout.chevronX + 5} ${midY} L ${layout.chevronX} ${topY + 17}`;
  foregroundElements.push(
    `      <path d="${chevronPath}" fill="none" stroke="${escapeXml(theme.prompt.chevron)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
  );

  if (prompt.command.length > 0) {
    foregroundElements.push(
      `      <text x="${layout.commandX}" y="${midY + 0.5}" dominant-baseline="central" xml:space="preserve" font-family="${escapedFontFamily}" font-size="${fontSize}" font-weight="500" fill="${escapeXml(theme.prompt.command)}">${escapeXml(expandTabs(prompt.command))}</text>`
    );
  }

  return [`    <g id="omp-prompt">`, ...shapeElements, ...foregroundElements, `    </g>`];
}

/**
 * Calculates the SVG canvas and terminal window dimensions based on the parsed lines and options.
 */
export function calculateDimensions(
  lines: ParsedLine[],
  options: RenderOptions = {}
): SvgDimensions {
  const theme = options.theme ?? THEMES.tokyonight;
  const fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
  const lineHeight = options.lineHeight ?? DEFAULT_LINE_HEIGHT;
  const shadow = options.shadow ?? true;
  const title = options.title ?? '';

  const outerPadding = shadow ? SHADOW_OUTER_PADDING : 0;
  const charWidth = getCharWidth(fontSize);

  const maxLineLength = lines.reduce(
    (max, line) => Math.max(max, expandTabs(line.plainText).length),
    0
  );
  const contentWidth = Math.ceil(maxLineLength * charWidth);

  const promptWidth = options.prompt
    ? computePromptLayout(options.prompt, theme, 0, fontSize).totalWidth
    : 0;

  // Reserve symmetrical space on both sides of the centered title so it never overlaps traffic lights.
  const titleCharWidth = 7.8;
  const minWidthForTitle = title.length > 0 ? Math.ceil(title.length * titleCharWidth) + 170 : 0;

  const windowWidth = Math.max(
    MIN_WINDOW_WIDTH,
    Math.max(contentWidth, promptWidth) + WINDOW_PADDING_X * 2,
    minWidthForTitle
  );

  const effectiveLineCount = lines.length > 0 ? lines.length : options.prompt ? 0 : 1;
  const promptBlockHeight = options.prompt
    ? PROMPT_PILL_HEIGHT + (effectiveLineCount > 0 ? PROMPT_MARGIN_BOTTOM : 0)
    : 0;

  const windowHeight =
    HEADER_HEIGHT + WINDOW_PADDING_Y * 2 + promptBlockHeight + effectiveLineCount * lineHeight;

  return {
    width: windowWidth + outerPadding * 2,
    height: windowHeight + outerPadding * 2,
    windowWidth,
    windowHeight,
    outerPadding,
  };
}

function renderSegmentTspan(segment: AnsiSegment, expandedText: string): string {
  const attrs: string[] = [];

  if (segment.color) {
    attrs.push(`fill="${escapeXml(segment.color)}"`);
  }
  if (segment.bold) {
    attrs.push('font-weight="bold"');
  }
  if (segment.italic) {
    attrs.push('font-style="italic"');
  }
  if (segment.underline) {
    attrs.push('text-decoration="underline"');
  }
  if (segment.faint) {
    attrs.push('opacity="0.7"');
  }

  const attrString = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  return `<tspan${attrString}>${escapeXml(expandedText)}</tspan>`;
}

/**
 * Renders structured ANSI lines into a self-contained SVG string with a macOS-style terminal window.
 */
export function renderSvg(lines: ParsedLine[], options: RenderOptions = {}): string {
  const theme = options.theme ?? THEMES.tokyonight;
  const title = options.title ?? '';
  const shadow = options.shadow ?? true;
  const opacity = clampOpacity(options.opacity ?? DEFAULT_WINDOW_OPACITY);
  const isTranslucent = opacity < 1;
  const headerOpacity = isTranslucent ? Number(Math.min(1, opacity + 0.04).toFixed(4)) : 1;
  const fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
  const lineHeight = options.lineHeight ?? DEFAULT_LINE_HEIGHT;
  const fontFamily = resolveFontFamily(options.fontFamily);
  const escapedFontFamily = escapeXml(fontFamily);

  const { width, height, windowWidth, windowHeight, outerPadding } = calculateDimensions(
    lines,
    options
  );

  const windowX = outerPadding;
  const windowY = outerPadding;
  const contentStartX = windowX + WINDOW_PADDING_X;
  const promptTopY = windowY + HEADER_HEIGHT + WINDOW_PADDING_Y;
  const promptBlockHeight = options.prompt
    ? PROMPT_PILL_HEIGHT + (lines.length > 0 ? PROMPT_MARGIN_BOTTOM : 0)
    : 0;
  const contentStartY = promptTopY + promptBlockHeight;
  const charWidth = getCharWidth(fontSize);
  const baselineOffset = fontSize + Math.floor((lineHeight - fontSize) / 2) - 1;

  const defsParts: string[] = [];

  const bg = theme.background;
  if (shadow && typeof bg !== 'string') {
    defsParts.push(
      `    <linearGradient id="bg-gradient" x1="0%" y1="0%" x2="100%" y2="100%">`,
      `      <stop offset="0%" stop-color="${escapeXml(bg.from)}" />`,
      `      <stop offset="100%" stop-color="${escapeXml(bg.to)}" />`,
      `    </linearGradient>`
    );
  }

  if (shadow) {
    defsParts.push(
      `    <filter id="window-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">`,
      `      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000000" flood-opacity="0.45" />`,
      `    </filter>`,
      `    <mask id="shadow-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">`,
      `      <rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" />`,
      `      <rect x="${windowX}" y="${windowY}" width="${windowWidth}" height="${windowHeight}" rx="${BORDER_RADIUS}" ry="${BORDER_RADIUS}" fill="#000000" />`,
      `    </mask>`
    );
  }

  defsParts.push(
    `    <clipPath id="window-clip">`,
    `      <rect x="${windowX}" y="${windowY}" width="${windowWidth}" height="${windowHeight}" rx="${BORDER_RADIUS}" ry="${BORDER_RADIUS}" />`,
    `    </clipPath>`
  );

  const backgroundFill = typeof bg === 'string' ? escapeXml(bg) : 'url(#bg-gradient)';
  const backgroundMarkup = shadow
    ? `  <rect x="0" y="0" width="${width}" height="${height}" fill="${backgroundFill}" />`
    : '';

  const shadowMarkup = shadow
    ? [
        `  <g id="window-shadow-layer" mask="url(#shadow-mask)">`,
        `    <rect x="${windowX}" y="${windowY}" width="${windowWidth}" height="${windowHeight}" rx="${BORDER_RADIUS}" ry="${BORDER_RADIUS}" fill="#000000" filter="url(#window-shadow)" />`,
        `  </g>`,
      ].join('\n')
    : '';

  const trafficLightMarkup = TRAFFIC_LIGHTS.map(
    (dot) =>
      `      <circle cx="${windowX + dot.offsetX}" cy="${windowY + HEADER_HEIGHT / 2}" r="6" fill="${dot.color}" />`
  ).join('\n');

  const titleMarkup =
    title.length > 0
      ? `      <text x="${windowX + windowWidth / 2}" y="${windowY + HEADER_HEIGHT / 2}" text-anchor="middle" dominant-baseline="central" fill="${escapeXml(theme.muted)}" font-family="${escapedFontFamily}" font-size="13" font-weight="500">${escapeXml(title)}</text>`
      : '';

  const promptElements = options.prompt
    ? renderOmpPrompt(options.prompt, theme, contentStartX, promptTopY, fontFamily, fontSize)
    : [];

  const bgRectElements: string[] = [];
  const textLineElements: string[] = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    if (line.segments.length === 0) {
      continue;
    }

    const lineTopY = contentStartY + lineIndex * lineHeight;
    const baselineY = lineTopY + baselineOffset;

    let columnOffset = 0;
    const tspans: string[] = [];

    for (const segment of line.segments) {
      const expandedText = expandTabs(segment.text);
      if (expandedText.length === 0) {
        continue;
      }

      if (segment.backgroundColor) {
        const rectX = (contentStartX + columnOffset * charWidth).toFixed(2);
        const rectWidth = (expandedText.length * charWidth).toFixed(2);
        bgRectElements.push(
          `      <rect x="${rectX}" y="${lineTopY + 1}" width="${rectWidth}" height="${lineHeight - 2}" fill="${escapeXml(segment.backgroundColor)}" />`
        );
      }

      tspans.push(renderSegmentTspan(segment, expandedText));
      columnOffset += expandedText.length;
    }

    if (tspans.length > 0) {
      textLineElements.push(
        `      <text x="${contentStartX}" y="${baselineY}" xml:space="preserve" font-family="${escapedFontFamily}" font-size="${fontSize}" fill="${escapeXml(theme.text)}">${tspans.join('')}</text>`
      );
    }
  }

  const dividerStrokeAttrs = isTranslucent
    ? `stroke="${escapeXml(theme.glassBorder.color)}" stroke-opacity="0.1"`
    : `stroke="${escapeXml(theme.border)}"`;

  const windowBorderStrokeAttrs = isTranslucent
    ? `stroke="${escapeXml(theme.glassBorder.color)}" stroke-opacity="${theme.glassBorder.opacity}"`
    : `stroke="${escapeXml(theme.border)}"`;

  const svgParts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <defs>`,
    ...defsParts,
    `  </defs>`,
  ];

  if (backgroundMarkup) {
    svgParts.push(backgroundMarkup);
  }

  if (shadowMarkup) {
    svgParts.push(shadowMarkup);
  }

  svgParts.push(
    `  <g clip-path="url(#window-clip)">`,
    `    <rect id="terminal-header-bg" x="${windowX}" y="${windowY}" width="${windowWidth}" height="${HEADER_HEIGHT}" fill="${escapeXml(theme.headerBg)}" fill-opacity="${headerOpacity}" />`,
    `    <rect id="terminal-window-bg" x="${windowX}" y="${windowY + HEADER_HEIGHT}" width="${windowWidth}" height="${windowHeight - HEADER_HEIGHT}" fill="${escapeXml(theme.windowBg)}" fill-opacity="${opacity}" />`,
    `    <line x1="${windowX}" y1="${windowY + HEADER_HEIGHT}" x2="${windowX + windowWidth}" y2="${windowY + HEADER_HEIGHT}" ${dividerStrokeAttrs} stroke-width="1" />`,
    `    <g id="window-controls">`,
    trafficLightMarkup,
    `    </g>`
  );

  if (titleMarkup) {
    svgParts.push(titleMarkup);
  }

  if (promptElements.length > 0) {
    svgParts.push(...promptElements);
  }

  if (bgRectElements.length > 0) {
    svgParts.push(`    <g id="terminal-backgrounds">`, ...bgRectElements, `    </g>`);
  }

  svgParts.push(
    `    <g id="terminal-content">`,
    ...textLineElements,
    `    </g>`,
    `  </g>`,
    `  <rect x="${windowX + 0.5}" y="${windowY + 0.5}" width="${windowWidth - 1}" height="${windowHeight - 1}" rx="${BORDER_RADIUS}" ry="${BORDER_RADIUS}" fill="none" ${windowBorderStrokeAttrs} stroke-width="1" />`,
    `</svg>`,
    ``
  );

  return svgParts.join('\n');
}
