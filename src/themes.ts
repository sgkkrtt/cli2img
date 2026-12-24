export interface GradientBackground {
  from: string;
  to: string;
}

export type ThemeBackground = string | GradientBackground;

export type ThemeName = 'tokyonight' | 'dracula' | 'catppuccin' | 'github-dark';

export interface PromptSegmentColors {
  bg: string;
  fg: string;
}

export interface PromptTheme {
  shell: PromptSegmentColors;
  directory: PromptSegmentColors;
  git: PromptSegmentColors;
  chevron: string;
  command: string;
}

export interface GlassBorder {
  color: string;
  opacity: number;
}

export interface Theme {
  name: ThemeName;
  background: ThemeBackground;
  windowBg: string;
  headerBg: string;
  text: string;
  muted: string;
  border: string;
  glassBorder: GlassBorder;
  prompt: PromptTheme;
}

export const DEFAULT_THEME: ThemeName = 'tokyonight';

export const THEMES: Record<ThemeName, Theme> = {
  tokyonight: {
    name: 'tokyonight',
    background: { from: '#3d59a1', to: '#9d7cd8' },
    windowBg: '#1a1b26',
    headerBg: '#16161e',
    text: '#c0caf5',
    muted: '#565f89',
    border: '#292e42',
    glassBorder: { color: '#ffffff', opacity: 0.14 },
    prompt: {
      shell: { bg: '#7aa2f7', fg: '#15161e' },
      directory: { bg: '#e0af68', fg: '#15161e' },
      git: { bg: '#9ece6a', fg: '#15161e' },
      chevron: '#bb9af7',
      command: '#c0caf5',
    },
  },
  dracula: {
    name: 'dracula',
    background: { from: '#bd93f9', to: '#ff79c6' },
    windowBg: '#282a36',
    headerBg: '#21222c',
    text: '#f8f8f2',
    muted: '#6272a4',
    border: '#44475a',
    glassBorder: { color: '#ffffff', opacity: 0.15 },
    prompt: {
      shell: { bg: '#8be9fd', fg: '#282a36' },
      directory: { bg: '#ffb86c', fg: '#282a36' },
      git: { bg: '#50fa7b', fg: '#282a36' },
      chevron: '#ff79c6',
      command: '#f8f8f2',
    },
  },
  catppuccin: {
    name: 'catppuccin',
    background: { from: '#cba6f7', to: '#89b4fa' },
    windowBg: '#1e1e2e',
    headerBg: '#181825',
    text: '#cdd6f4',
    muted: '#6c7086',
    border: '#313244',
    glassBorder: { color: '#ffffff', opacity: 0.14 },
    prompt: {
      shell: { bg: '#89b4fa', fg: '#11111b' },
      directory: { bg: '#f9e2af', fg: '#11111b' },
      git: { bg: '#a6e3a1', fg: '#11111b' },
      chevron: '#cba6f7',
      command: '#cdd6f4',
    },
  },
  'github-dark': {
    name: 'github-dark',
    background: { from: '#1f6feb', to: '#8957e5' },
    windowBg: '#0d1117',
    headerBg: '#161b22',
    text: '#e6edf3',
    muted: '#8b949e',
    border: '#30363d',
    glassBorder: { color: '#ffffff', opacity: 0.14 },
    prompt: {
      shell: { bg: '#58a6ff', fg: '#0d1117' },
      directory: { bg: '#d29922', fg: '#0d1117' },
      git: { bg: '#3fb950', fg: '#0d1117' },
      chevron: '#a371f7',
      command: '#e6edf3',
    },
  },
};

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

/**
 * Checks whether the provided string matches a built-in theme name.
 */
export function isValidTheme(name: string): name is ThemeName {
  return Object.prototype.hasOwnProperty.call(THEMES, name);
}

/**
 * Retrieves a built-in theme by name, or undefined if not found.
 */
export function getTheme(name: string): Theme | undefined {
  return isValidTheme(name) ? THEMES[name] : undefined;
}
