import { join } from 'node:path';

export interface LineRange {
  start: number;
  end: number;
}

export const DEFAULT_OUTPUT_DIR = 'screenshots';

/**
 * Parses a `--lines` option string into a 1-indexed inclusive line range.
 * Accepts either a single positive count (e.g. "25" -> 1..25) or a range (e.g. "1-30").
 * Returns null if the format or bounds are invalid.
 */
export function parseLinesRange(raw: string): LineRange | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const singleMatch = /^(\d+)$/.exec(trimmed);
  if (singleMatch) {
    const count = Number(singleMatch[1]);
    if (!Number.isSafeInteger(count) || count < 1) {
      return null;
    }
    return { start: 1, end: count };
  }

  const rangeMatch = /^(\d+)-(\d+)$/.exec(trimmed);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 1 ||
      end < start
    ) {
      return null;
    }
    return { start, end };
  }

  return null;
}

/**
 * Slices an array of lines using a 1-indexed inclusive LineRange.
 */
export function sliceLines<T>(lines: readonly T[], range: LineRange): T[] {
  return lines.slice(range.start - 1, range.end);
}

/**
 * Resolves the target output path. Bare filenames without any directory separator
 * (e.g. "status.png") are placed inside the default "screenshots/" folder.
 * Paths containing a directory (e.g. "assets/demo.png", "./out/test.svg") are kept as-is.
 */
export function resolveOutputPath(output: string): string {
  const hasDirectory = output.includes('/') || output.includes('\\');
  if (!hasDirectory) {
    return join(DEFAULT_OUTPUT_DIR, output);
  }
  return output;
}
