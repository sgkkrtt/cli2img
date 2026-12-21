import type { AnsiSegment, ParsedLine } from './ansi.js';
import { THEMES, type Theme } from './themes.js';

export interface RenderOptions {
  theme?: Theme;
  title?: string;
  shadow?: boolean;
  fontSize?: number;
  lineHeight?: number;
}

export interface SvgDimensions {
  width: number;
  height: number;
  windowWidth: number;
  windowHeight: number;
  outerPadding: number;
}

const FONT_FAMILY =
  'JetBrains Mono, Fira Code, Consolas, DejaVu Sans Mono, Liberation Mono, monospace';
const DEFAULT_FONT_SIZE = 14;
const DEFAULT_LINE_HEIGHT = 22;
const HEADER_HEIGHT = 40;
const WINDOW_PADDING_X = 24;
const WINDOW_PADDING_Y = 20;
const BORDER_RADIUS = 12;
const SHADOW_OUTER_PADDING = 48;
const MIN_WINDOW_WIDTH = 480;
const TAB_WIDTH = 4;

const TRAFFIC_LIGHTS = [
  { offsetX: 20, color: '#ff5f56' },
  { offsetX: 40, color: '#ffbd2e' },
  { offsetX: 60, color: '#27c93f' },
] as const;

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
 * Calculates the SVG canvas and terminal window dimensions based on the parsed lines and options.
 */
export function calculateDimensions(
  lines: ParsedLine[],
  options: RenderOptions = {}
): SvgDimensions {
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

  // Reserve symmetrical space on both sides of the centered title so it never overlaps traffic lights.
  const titleCharWidth = 7.8;
  const minWidthForTitle = title.length > 0 ? Math.ceil(title.length * titleCharWidth) + 170 : 0;

  const windowWidth = Math.max(
    MIN_WINDOW_WIDTH,
    contentWidth + WINDOW_PADDING_X * 2,
    minWidthForTitle
  );

  const effectiveLineCount = Math.max(1, lines.length);
  const windowHeight = HEADER_HEIGHT + WINDOW_PADDING_Y * 2 + effectiveLineCount * lineHeight;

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
  const fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
  const lineHeight = options.lineHeight ?? DEFAULT_LINE_HEIGHT;

  const { width, height, windowWidth, windowHeight, outerPadding } = calculateDimensions(
    lines,
    options
  );

  const windowX = outerPadding;
  const windowY = outerPadding;
  const contentStartX = windowX + WINDOW_PADDING_X;
  const contentStartY = windowY + HEADER_HEIGHT + WINDOW_PADDING_Y;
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
      `    </filter>`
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

  const shadowFilterAttr = shadow ? ' filter="url(#window-shadow)"' : '';

  const trafficLightMarkup = TRAFFIC_LIGHTS.map(
    (dot) =>
      `      <circle cx="${windowX + dot.offsetX}" cy="${windowY + HEADER_HEIGHT / 2}" r="6" fill="${dot.color}" />`
  ).join('\n');

  const titleMarkup =
    title.length > 0
      ? `      <text x="${windowX + windowWidth / 2}" y="${windowY + HEADER_HEIGHT / 2}" text-anchor="middle" dominant-baseline="central" fill="${escapeXml(theme.muted)}" font-family="${FONT_FAMILY}" font-size="13" font-weight="500">${escapeXml(title)}</text>`
      : '';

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
        `      <text x="${contentStartX}" y="${baselineY}" xml:space="preserve" font-family="${FONT_FAMILY}" font-size="${fontSize}" fill="${escapeXml(theme.text)}">${tspans.join('')}</text>`
      );
    }
  }

  const svgParts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <defs>`,
    ...defsParts,
    `  </defs>`,
  ];

  if (backgroundMarkup) {
    svgParts.push(backgroundMarkup);
  }

  svgParts.push(
    `  <rect x="${windowX}" y="${windowY}" width="${windowWidth}" height="${windowHeight}" rx="${BORDER_RADIUS}" ry="${BORDER_RADIUS}" fill="${escapeXml(theme.windowBg)}"${shadowFilterAttr} />`,
    `  <g clip-path="url(#window-clip)">`,
    `    <rect x="${windowX}" y="${windowY}" width="${windowWidth}" height="${HEADER_HEIGHT}" fill="${escapeXml(theme.headerBg)}" />`,
    `    <line x1="${windowX}" y1="${windowY + HEADER_HEIGHT}" x2="${windowX + windowWidth}" y2="${windowY + HEADER_HEIGHT}" stroke="${escapeXml(theme.border)}" stroke-width="1" />`,
    `    <g id="window-controls">`,
    trafficLightMarkup,
    `    </g>`
  );

  if (titleMarkup) {
    svgParts.push(titleMarkup);
  }

  if (bgRectElements.length > 0) {
    svgParts.push(`    <g id="terminal-backgrounds">`, ...bgRectElements, `    </g>`);
  }

  svgParts.push(
    `    <g id="terminal-content">`,
    ...textLineElements,
    `    </g>`,
    `  </g>`,
    `  <rect x="${windowX + 0.5}" y="${windowY + 0.5}" width="${windowWidth - 1}" height="${windowHeight - 1}" rx="${BORDER_RADIUS}" ry="${BORDER_RADIUS}" fill="none" stroke="${escapeXml(theme.border)}" stroke-width="1" />`,
    `</svg>`,
    ``
  );

  return svgParts.join('\n');
}
