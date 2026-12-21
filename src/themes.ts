export interface GradientBackground {
  from: string;
  to: string;
}

export type ThemeBackground = string | GradientBackground;

export type ThemeName = 'tokyonight' | 'dracula' | 'catppuccin' | 'github-dark';

export interface Theme {
  name: ThemeName;
  background: ThemeBackground;
  windowBg: string;
  headerBg: string;
  text: string;
  muted: string;
  border: string;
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
  },
  dracula: {
    name: 'dracula',
    background: { from: '#bd93f9', to: '#ff79c6' },
    windowBg: '#282a36',
    headerBg: '#21222c',
    text: '#f8f8f2',
    muted: '#6272a4',
    border: '#44475a',
  },
  catppuccin: {
    name: 'catppuccin',
    background: { from: '#cba6f7', to: '#89b4fa' },
    windowBg: '#1e1e2e',
    headerBg: '#181825',
    text: '#cdd6f4',
    muted: '#6c7086',
    border: '#313244',
  },
  'github-dark': {
    name: 'github-dark',
    background: { from: '#1f6feb', to: '#8957e5' },
    windowBg: '#0d1117',
    headerBg: '#161b22',
    text: '#e6edf3',
    muted: '#8b949e',
    border: '#30363d',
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
