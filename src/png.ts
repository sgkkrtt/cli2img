import { readFileSync } from 'node:fs';
import { Resvg, type ResvgRenderOptions } from '@resvg/resvg-js';

export interface PngRenderOptions {
  fontFiles?: string[];
  loadSystemFonts?: boolean;
  defaultFontFamily?: string;
  monospaceFamily?: string;
}

export interface PngRenderResult {
  buffer: Buffer;
  width: number;
  height: number;
}

/**
 * Extracts the font family name from a TrueType/OpenType (.ttf / .otf) file's `name` table.
 * Returns null if the file cannot be read or is not a supported SFNT font binary.
 */
export function readFontFamilyName(fontPath: string): string | null {
  try {
    const data = readFileSync(fontPath);
    if (data.length < 12) {
      return null;
    }

    const numTables = data.readUInt16BE(4);
    let nameTableOffset = -1;

    for (let i = 0; i < numTables; i++) {
      const entryOffset = 12 + i * 16;
      if (entryOffset + 16 > data.length) {
        break;
      }
      const tag = data.toString('ascii', entryOffset, entryOffset + 4);
      if (tag === 'name') {
        nameTableOffset = data.readUInt32BE(entryOffset + 8);
        break;
      }
    }

    if (nameTableOffset < 0 || nameTableOffset + 6 > data.length) {
      return null;
    }

    const count = data.readUInt16BE(nameTableOffset + 2);
    const stringStorageOffset = nameTableOffset + data.readUInt16BE(nameTableOffset + 4);

    let fallbackFamily: string | null = null;

    for (let i = 0; i < count; i++) {
      const recordOffset = nameTableOffset + 6 + i * 12;
      if (recordOffset + 12 > data.length) {
        break;
      }

      const platformId = data.readUInt16BE(recordOffset);
      const nameId = data.readUInt16BE(recordOffset + 6);
      const length = data.readUInt16BE(recordOffset + 8);
      const offset = data.readUInt16BE(recordOffset + 10);

      // Name ID 16 = Typographic Family (preferred), Name ID 1 = Font Family
      if (nameId !== 1 && nameId !== 16) {
        continue;
      }

      const strStart = stringStorageOffset + offset;
      if (strStart + length > data.length || length === 0) {
        continue;
      }

      let decoded: string | null = null;
      if (platformId === 3 || platformId === 0) {
        // Windows / Unicode UTF-16BE
        const utf16Bytes = Buffer.from(data.subarray(strStart, strStart + length));
        if (utf16Bytes.length % 2 === 0) {
          utf16Bytes.swap16();
          decoded = utf16Bytes.toString('utf16le').trim();
        }
      } else if (platformId === 1) {
        // Macintosh single-byte ASCII/MacRoman
        decoded = data.toString('latin1', strStart, strStart + length).trim();
      }

      if (!decoded) {
        continue;
      }

      if (nameId === 16) {
        return decoded;
      }
      if (fallbackFamily === null) {
        fallbackFamily = decoded;
      }
    }

    return fallbackFamily;
  } catch {
    return null;
  }
}

/**
 * Renders an SVG string into a PNG buffer and returns the buffer along with its pixel dimensions.
 */
export function renderPngWithMetrics(
  svg: string,
  scale = 2,
  options: PngRenderOptions = {}
): PngRenderResult {
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError(`Scale must be a positive number (received: ${scale}).`);
  }

  const fontConfig: NonNullable<ResvgRenderOptions['font']> = {
    loadSystemFonts: options.loadSystemFonts ?? true,
  };

  if (options.fontFiles && options.fontFiles.length > 0) {
    fontConfig.fontFiles = options.fontFiles;
  }
  if (options.defaultFontFamily) {
    fontConfig.defaultFontFamily = options.defaultFontFamily;
  }
  if (options.monospaceFamily) {
    fontConfig.monospaceFamily = options.monospaceFamily;
  }

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'zoom',
      value: scale,
    },
    font: fontConfig,
  });

  const rendered = resvg.render();
  return {
    buffer: rendered.asPng(),
    width: rendered.width,
    height: rendered.height,
  };
}

/**
 * Converts an SVG string into a high-DPI PNG buffer using @resvg/resvg-js.
 */
export function renderPng(svg: string, scale = 2, options: PngRenderOptions = {}): Buffer {
  return renderPngWithMetrics(svg, scale, options).buffer;
}
