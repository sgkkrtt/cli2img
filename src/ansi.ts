import { AnsiUp } from 'ansi_up';

export interface AnsiSegment {
  text: string;
  color: string | null;
  backgroundColor: string | null;
  bold: boolean;
  faint: boolean;
  italic: boolean;
  underline: boolean;
}

export interface ParsedLine {
  segments: AnsiSegment[];
  plainText: string;
}

export const READABLE_ANSI_BLUE = '#89b4fa';

const DARK_BLUE_COLORS: ReadonlySet<string> = new Set([
  '#000080',
  '#0000aa',
  '#0000bb',
  '#0000ee',
  '#0000ff',
]);

/**
 * Remaps overly dark ANSI blue foreground colors to a softer, readable blue
 * so text remains crisp on dark terminal themes.
 */
export function remapAnsiColor(hex: string): string {
  return DARK_BLUE_COLORS.has(hex.toLowerCase()) ? READABLE_ANSI_BLUE : hex;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number): string =>
    Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function unescapeHtml(text: string): string {
  return text
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&');
}

function parseStyleAttribute(styleAttr: string): Omit<AnsiSegment, 'text'> {
  const fgMatch = /(?:^|;)\s*color\s*:\s*rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i.exec(
    styleAttr
  );
  const bgMatch =
    /(?:^|;)\s*background-color\s*:\s*rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i.exec(styleAttr);

  const color = fgMatch
    ? remapAnsiColor(rgbToHex(Number(fgMatch[1]), Number(fgMatch[2]), Number(fgMatch[3])))
    : null;
  const backgroundColor = bgMatch
    ? rgbToHex(Number(bgMatch[1]), Number(bgMatch[2]), Number(bgMatch[3]))
    : null;

  return {
    color,
    backgroundColor,
    bold: /(?:^|;)\s*font-weight\s*:\s*bold/i.test(styleAttr),
    faint: /(?:^|;)\s*opacity\s*:\s*0\.7/i.test(styleAttr),
    italic: /(?:^|;)\s*font-style\s*:\s*italic/i.test(styleAttr),
    underline: /(?:^|;)\s*text-decoration\s*:\s*underline/i.test(styleAttr),
  };
}

function createPlainSegment(text: string): AnsiSegment {
  return {
    text,
    color: null,
    backgroundColor: null,
    bold: false,
    faint: false,
    italic: false,
    underline: false,
  };
}

function parseHtmlLine(htmlLine: string): ParsedLine {
  const segments: AnsiSegment[] = [];
  const tokenRegex = /<span\s+style="([^"]*)">([\s\S]*?)<\/span>|<a\s+[^>]*>([\s\S]*?)<\/a>/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(htmlLine)) !== null) {
    if (match.index > lastIndex) {
      const plainChunk = unescapeHtml(htmlLine.slice(lastIndex, match.index));
      if (plainChunk.length > 0) {
        segments.push(createPlainSegment(plainChunk));
      }
    }

    if (match[1] !== undefined && match[2] !== undefined) {
      const text = unescapeHtml(match[2]);
      if (text.length > 0) {
        segments.push({
          text,
          ...parseStyleAttribute(match[1]),
        });
      }
    } else if (match[3] !== undefined) {
      const text = unescapeHtml(match[3]);
      if (text.length > 0) {
        segments.push(createPlainSegment(text));
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < htmlLine.length) {
    const remaining = unescapeHtml(htmlLine.slice(lastIndex));
    if (remaining.length > 0) {
      segments.push(createPlainSegment(remaining));
    }
  }

  return {
    segments,
    plainText: segments.map((segment) => segment.text).join(''),
  };
}

/**
 * Converts raw terminal output containing ANSI escape sequences into
 * structured lines with text segments and CSS hexadecimal colors,
 * ready for SVG rendering.
 */
export function parseAnsi(rawText: string): ParsedLine[] {
  if (rawText.length === 0) {
    return [];
  }

  const normalized = rawText.replace(/\r\n/g, '\n');
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  const rawLines = trimmed.split('\n');

  const ansiUp = new AnsiUp();
  ansiUp.use_classes = false;
  ansiUp.escape_html = true;

  return rawLines.map((line) => parseHtmlLine(ansiUp.ansi_to_html(line)));
}
