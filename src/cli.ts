#!/usr/bin/env node

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Command } from 'commander';
import { parseAnsi } from './ansi.js';
import { calculateDimensions, renderSvg } from './renderer.js';
import { runCommand } from './runner.js';
import { DEFAULT_THEME, getTheme, THEME_NAMES } from './themes.js';

interface CliOptions {
  theme: string;
  output: string;
  title?: string;
  shadow: boolean;
}

const program = new Command();

program
  .name('termshot')
  .description('Capture terminal command output with ANSI colors and render it as an SVG image')
  .version('0.1.0')
  .argument('<command>', 'Shell command to execute and capture')
  .option(
    '-t, --theme <name>',
    `Color theme to use (${THEME_NAMES.join(', ')})`,
    DEFAULT_THEME
  )
  .option('-o, --output <path>', 'Output SVG file path', 'termshot.svg')
  .option('--title <text>', 'Optional window title (defaults to the executed command)')
  .option('--no-shadow', 'Disable outer padding, background gradient, and drop shadow')
  .action(async (command: string, options: CliOptions) => {
    const theme = getTheme(options.theme);
    if (!theme) {
      console.error(
        `Error: Unknown theme "${options.theme}". Valid themes are: ${THEME_NAMES.join(', ')}.`
      );
      process.exitCode = 1;
      return;
    }

    try {
      const result = await runCommand(command);
      const parsedLines = parseAnsi(result.output);
      const title = options.title ?? command;

      const renderOptions = {
        theme,
        title,
        shadow: options.shadow,
      };

      const dimensions = calculateDimensions(parsedLines, renderOptions);
      const svg = renderSvg(parsedLines, renderOptions);

      const outputPath = resolve(options.output);
      await mkdir(dirname(outputPath), { recursive: true });
      await writeFile(outputPath, svg, 'utf8');

      console.log(`Saved SVG to ${options.output}`);
      console.log(`Dimensions : ${dimensions.width}x${dimensions.height}px`);
      console.log(`Theme      : ${theme.name}`);
      console.log(`Lines      : ${parsedLines.length}`);
      if (result.exitCode !== 0) {
        console.log(`Exit code  : ${result.exitCode}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error: ${message}`);
      process.exitCode = 1;
    }
  });

program.parseAsync(process.argv);
