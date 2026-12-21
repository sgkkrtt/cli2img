import { Resvg } from '@resvg/resvg-js';

export interface PngRenderResult {
  buffer: Buffer;
  width: number;
  height: number;
}

/**
 * Renders an SVG string into a PNG buffer and returns the buffer along with its pixel dimensions.
 */
export function renderPngWithMetrics(svg: string, scale = 2): PngRenderResult {
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError(`Scale must be a positive number (received: ${scale}).`);
  }

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'zoom',
      value: scale,
    },
    font: {
      loadSystemFonts: true,
    },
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
export function renderPng(svg: string, scale = 2): Buffer {
  return renderPngWithMetrics(svg, scale).buffer;
}
