#!/usr/bin/env node

import { access, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { Command } from 'commander';
import { parseAnsi } from './ansi.js';
import {
  DEFAULT_WINDOW_OPACITY,
  detectPromptContext,
  parseLinesRange,
  parseOpacityOption,
  parsePromptStyle,
  PROMPT_STYLES,
  resolveOutputPath,
  sliceLines,
  type LineRange,
  type PromptStyle,
} from './options.js';
import { readFontFamilyName, renderPng } from './png.js';
import { calculateDimensions, renderSvg } from './renderer.js';
import { runCommand } from './runner.js';
import { DEFAULT_THEME, getTheme, THEME_NAMES } from './themes.js';

interface CliOptions {
  theme: string;
  output: string;
  title?: string;
  shadow: boolean;
  opacity: string;
  file?: string;
  scale: string;
  lines?: string;
  font?: string;
  omp?: boolean;
  prompt?: boolean;
  promptStyle?: string;
}

function parseScaleOption(rawScale: string): number | null {
  const parsed = Number(rawScale);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

function isPngOutput(outputPath: string): boolean {
  return outputPath.toLowerCase().endsWith('.png');
}

const program = new Command();

program
  .name('cli2img')
  .description('Capture terminal command output or text files and render them as SVG or PNG images')
  .version('1.1.0')
  .argument('[command]', 'Shell command to execute and capture')
  .option('-f, --file <path>', 'Read input directly from a local text or code file')
  .option(
    '-t, --theme <name>',
    `Color theme to use (${THEME_NAMES.join(', ')})`,
    DEFAULT_THEME
  )
  .option(
    '-o, --output <path>',
    'Output file path (.svg or .png; bare filenames save into screenshots/)',
    'cli2img.svg'
  )
  .option(
    '-l, --lines <range>',
    'Limit output to a 1-indexed inclusive line range (e.g. "1-30") or line count (e.g. "25")'
  )
  .option('--font <path>', 'Custom .ttf/.otf font file path (e.g. a Nerd Font) for PNG rendering')
  .option('--omp', 'Render an Oh My Posh-style segmented prompt above the command output')
  .option('--prompt', 'Alias for --omp (render an Oh My Posh-style segmented prompt)')
  .option(
    '--prompt-style <style>',
    `Prompt style to render above the output (${PROMPT_STYLES.join(', ')})`
  )
  .option('--title <text>', 'Optional window title (defaults to the command or file basename)')
  .option(
    '--opacity <0.1-1.0>',
    'Terminal window background opacity (0.1 to 1.0; use 1 for fully opaque)',
    String(DEFAULT_WINDOW_OPACITY)
  )
  .option('--scale <number>', 'PNG pixel density scale factor (only used for .png output)', '2')
  .option('--no-shadow', 'Disable outer padding, background gradient, and drop shadow')
  .action(async (command: string | undefined, options: CliOptions) => {
    const hasCommand = typeof command === 'string' && command.length > 0;
    const hasFile = typeof options.file === 'string' && options.file.length > 0;

    if (!hasCommand && !hasFile) {
      console.error(
        'Error: Please provide either a <command> argument or a --file <path> option.'
      );
      process.exitCode = 1;
      return;
    }

    if (hasCommand && hasFile) {
      console.error(
        'Error: Cannot use both a <command> argument and --file <path> at the same time. Please provide only one input source.'
      );
      process.exitCode = 1;
      return;
    }

    const theme = getTheme(options.theme);
    if (!theme) {
      console.error(
        `Error: Unknown theme "${options.theme}". Valid themes are: ${THEME_NAMES.join(', ')}.`
      );
      process.exitCode = 1;
      return;
    }

    const scale = parseScaleOption(options.scale);
    if (scale === null) {
      console.error(
        `Error: Invalid --scale value "${options.scale}". Scale must be a positive number.`
      );
      process.exitCode = 1;
      return;
    }

    const opacity = parseOpacityOption(options.opacity);
    if (opacity === null) {
      console.error(
        `Error: Invalid --opacity value "${options.opacity}". Expected a number between 0.1 and 1.0.`
      );
      process.exitCode = 1;
      return;
    }

    let lineRange: LineRange | null = null;
    if (options.lines !== undefined) {
      lineRange = parseLinesRange(options.lines);
      if (lineRange === null) {
        console.error(
          `Error: Invalid --lines value "${options.lines}". Expected a positive line count (e.g. "25") or an inclusive 1-based range (e.g. "1-30").`
        );
        process.exitCode = 1;
        return;
      }
    }

    let promptStyle: PromptStyle | null = null;
    if (options.promptStyle !== undefined) {
      promptStyle = parsePromptStyle(options.promptStyle);
      if (promptStyle === null) {
        console.error(
          `Error: Unknown --prompt-style "${options.promptStyle}". Valid styles are: ${PROMPT_STYLES.join(', ')}.`
        );
        process.exitCode = 1;
        return;
      }
    } else if (options.omp || options.prompt) {
      promptStyle = 'omp';
    }

    let customFontPath: string | undefined;
    let customFontFamily: string | undefined;
    if (options.font !== undefined) {
      const resolvedFontPath = resolve(options.font);
      try {
        await access(resolvedFontPath);
      } catch {
        console.error(`Error: Font file not found: "${options.font}".`);
        process.exitCode = 1;
        return;
      }

      const fontStats = await stat(resolvedFontPath);
      if (!fontStats.isFile()) {
        console.error(`Error: Font path is not a regular file: "${options.font}".`);
        process.exitCode = 1;
        return;
      }

      customFontPath = resolvedFontPath;
      customFontFamily = readFontFamilyName(resolvedFontPath) ?? undefined;
    }

    try {
      let rawOutput: string;
      let defaultTitle: string;
      let promptCommand: string;
      let commandExitCode: number | undefined;

      if (hasFile && options.file) {
        const inputPath = resolve(options.file);
        try {
          await access(inputPath);
        } catch {
          console.error(`Error: Input file not found: "${options.file}".`);
          process.exitCode = 1;
          return;
        }

        const fileStats = await stat(inputPath);
        if (!fileStats.isFile()) {
          console.error(`Error: Input path is not a regular file: "${options.file}".`);
          process.exitCode = 1;
          return;
        }

        rawOutput = await readFile(inputPath, 'utf8');
        defaultTitle = basename(inputPath);
        promptCommand = `cat ${basename(inputPath)}`;
      } else {
        const result = await runCommand(command as string);
        rawOutput = result.output;
        defaultTitle = command as string;
        promptCommand = command as string;
        commandExitCode = result.exitCode;
      }

      const allLines = parseAnsi(rawOutput);
      const parsedLines = lineRange ? sliceLines(allLines, lineRange) : allLines;

      const promptContext =
        promptStyle === 'omp' ? detectPromptContext(promptCommand) : undefined;

      const renderOptions = {
        theme,
        title: options.title ?? defaultTitle,
        shadow: options.shadow,
        opacity,
        fontFamily: customFontFamily,
        prompt: promptContext,
      };

      const dimensions = calculateDimensions(parsedLines, renderOptions);
      const svg = renderSvg(parsedLines, renderOptions);

      const displayOutputPath = resolveOutputPath(options.output);
      const outputPath = resolve(displayOutputPath);
      await mkdir(dirname(outputPath), { recursive: true });

      if (isPngOutput(displayOutputPath)) {
        const pngBuffer = renderPng(svg, scale, {
          loadSystemFonts: true,
          ...(customFontPath ? { fontFiles: [customFontPath] } : {}),
          ...(customFontFamily ? { monospaceFamily: customFontFamily } : {}),
        });
        await writeFile(outputPath, pngBuffer);

        const pngWidth = pngBuffer.readUInt32BE(16);
        const pngHeight = pngBuffer.readUInt32BE(20);

        console.log(`Saved PNG to ${displayOutputPath}`);
        console.log(`Dimensions : ${pngWidth}x${pngHeight}px (scale ${scale}x)`);
      } else {
        await writeFile(outputPath, svg, 'utf8');

        console.log(`Saved SVG to ${displayOutputPath}`);
        console.log(`Dimensions : ${dimensions.width}x${dimensions.height}px`);
      }

      console.log(`Theme      : ${theme.name}`);
      console.log(`Lines      : ${parsedLines.length}`);
      if (commandExitCode !== undefined && commandExitCode !== 0) {
        console.log(`Exit code  : ${commandExitCode}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error: ${message}`);
      process.exitCode = 1;
    }
  });

program.parseAsync(process.argv);
