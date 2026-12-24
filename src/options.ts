import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

export interface LineRange {
  start: number;
  end: number;
}

export type PromptStyle = 'omp';

export interface PromptContext {
  shell: string;
  directory: string;
  gitBranch?: string;
  command: string;
}

export const DEFAULT_OUTPUT_DIR = 'screenshots';
export const PROMPT_STYLES: readonly PromptStyle[] = ['omp'];
export const DEFAULT_WINDOW_OPACITY = 0.88;
export const MIN_WINDOW_OPACITY = 0.1;
export const MAX_WINDOW_OPACITY = 1.0;

/**
 * Clamps a numeric opacity value to the supported [0.1, 1.0] range.
 */
export function clampOpacity(value: number): number {
  const clamped = Math.min(MAX_WINDOW_OPACITY, Math.max(MIN_WINDOW_OPACITY, value));
  return Number(clamped.toFixed(4));
}

/**
 * Parses a `--opacity` CLI string into a clamped number in [0.1, 1.0].
 * Returns null if the input is not a valid finite number.
 */
export function parseOpacityOption(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return clampOpacity(parsed);
}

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

/**
 * Parses a `--prompt-style` value. Returns null if unsupported.
 */
export function parsePromptStyle(raw: string): PromptStyle | null {
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'omp') {
    return 'omp';
  }
  return null;
}

/**
 * Formats a working directory path into a compact Oh My Posh display label
 * (replacing the home directory prefix with "~" and shortening deep paths).
 */
export function formatPromptDirectory(cwd: string, homeDir: string = homedir()): string {
  const normalizedCwd = cwd.replace(/\\/g, '/').replace(/\/+$/, '') || '/';
  const normalizedHome = homeDir.replace(/\\/g, '/').replace(/\/+$/, '');

  if (normalizedHome.length > 0) {
    if (normalizedCwd === normalizedHome) {
      return '~';
    }
    if (normalizedCwd.startsWith(`${normalizedHome}/`)) {
      const relative = normalizedCwd.slice(normalizedHome.length + 1);
      const parts = relative.split('/').filter(Boolean);
      if (parts.length <= 2 && relative.length <= 24) {
        return `~/${relative}`;
      }
      return `~/.../${parts[parts.length - 1]}`;
    }
  }

  const parts = normalizedCwd.split('/').filter(Boolean);
  if (parts.length <= 2 && normalizedCwd.length <= 24) {
    return normalizedCwd;
  }
  return `.../${parts[parts.length - 1] ?? ''}`;
}

/**
 * Detects the active shell name for the Oh My Posh prompt segment.
 */
export function detectShellName(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform
): string {
  if (env.SHELL && env.SHELL.trim().length > 0) {
    const shellName = basename(env.SHELL.trim()).replace(/\.exe$/i, '');
    if (shellName.length > 0) {
      return shellName;
    }
  }
  if (platform === 'win32' || env.PSModulePath) {
    return 'pwsh';
  }
  return 'sh';
}

/**
 * Auto-detects the current Git branch for the given working directory.
 * Falls back cleanly to undefined when not inside a Git repository or if git is unavailable.
 */
export function detectGitBranch(cwd: string = process.cwd()): string | undefined {
  try {
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 1500,
    }).trim();

    if (branch.length === 0) {
      return undefined;
    }

    if (branch === 'HEAD') {
      const shortSha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 1500,
      }).trim();
      return shortSha.length > 0 ? `@${shortSha}` : 'HEAD';
    }

    return branch;
  } catch {
    return undefined;
  }
}

/**
 * Builds an Oh My Posh prompt context by auto-detecting shell, directory, and Git branch.
 */
export function detectPromptContext(
  command: string,
  overrides: {
    cwd?: string;
    homeDir?: string;
    shell?: string;
    gitBranch?: string | null;
  } = {}
): PromptContext {
  const cwd = overrides.cwd ?? process.cwd();
  const directory = formatPromptDirectory(cwd, overrides.homeDir);
  const shell = overrides.shell ?? detectShellName();
  const gitBranch =
    overrides.gitBranch === null ? undefined : (overrides.gitBranch ?? detectGitBranch(cwd));

  return {
    shell,
    directory,
    ...(gitBranch ? { gitBranch } : {}),
    command,
  };
}
