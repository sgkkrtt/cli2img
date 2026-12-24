# cli2img

[![Node.js 18+](https://img.shields.io/badge/node-18%2B-green)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

Fast, lightweight CLI to turn terminal command outputs and code snippets into crisp PNG and SVG screenshots with zero headless browser overhead.

> **Note:** Previously named `termshot`. Renamed to **`cli2img`** to avoid naming conflicts with an existing Go tool of the same name.

![cli2img Oh My Posh & translucent window demo](./assets/demo-omp.png)

## Features

- **Oh My Posh prompt style (`--omp` / `--prompt-style omp`)** — renders a segmented Powerline-style shell prompt (shell, directory, Git branch, and command) above your command output using crisp inline SVG geometry that stays razor-sharp even without local Nerd Fonts.
- **Nerd Font & custom `--font` support** — prioritizes Nerd Font fallbacks (`CaskaydiaCove Nerd Font`, `JetBrainsMono Nerd Font`, `FiraCode Nerd Font`) and loads custom `.ttf`/`.otf` font files directly into [`@resvg/resvg-js`](https://github.com/yisibl/resvg-js) so Powerline glyphs and icons render cleanly.
- **Translucent frosted-glass window (`--opacity`)** — subtle translucent terminal background (`0.88` by default, configurable from `0.1` to `1.0`, or `1` for fully opaque) with a clean glass border and masked outer drop shadow while keeping all text, ANSI colors, and prompt icons at 100% opacity.
- **Full ANSI color & style preservation** — captures `stdout` and `stderr` with `FORCE_COLOR=1` and converts 16-color, 256-color, TrueColor RGB, bold, italic, underline, and faint sequences into readable CSS hex colors.
- **Instant SVG & HiDPI PNG export** — renders self-contained SVG graphics and converts them to sharp Retina/HiDPI PNGs in milliseconds with zero Puppeteer or Chromium overhead.
- **4 built-in themes & direct `--file` input** — `tokyonight` (default), `dracula`, `catppuccin`, and `github-dark`, plus `--file`, `--lines`, `--title`, `--scale`, and `--no-shadow`.

## Installation & Quick Start

Clone the repository and build locally:

```bash
git clone https://github.com/sgkkrtt/cli2img.git
cd cli2img
npm install
npm run build
```

Link the `cli2img` command globally on your machine:

```bash
npm link
```

Or run it directly without global installation:

```bash
# Run via the compiled binary
node dist/cli.js "echo 'Hello from cli2img!'" --omp -o hello.png

# Or execute directly via npx from the project directory
npx . "git status" --omp -t tokyonight -o status.png
```

## Usage & Options

Provide either a shell `<command>` or a local `--file <path>`:

```bash
# Screenshot colorful git output with Oh My Posh prompt & subtle translucency (saved to screenshots/git-log.png)
cli2img "git -c color.ui=always log -n 5 --oneline" --omp --opacity 0.85 -t tokyonight -o git-log.png

# Use a custom Nerd Font file for crisp Powerline glyphs in command output
cli2img "ls -la" --omp --font ./fonts/JetBrainsMonoNerdFont-Regular.ttf -o files.png

# Screenshot lines 1 to 20 of a source or configuration file with a fully opaque window
cli2img --file package.json --lines 1-20 --opacity 1 -t dracula -o package.png

# Export a compact SVG to a custom folder without outer padding or drop shadow
cli2img "node -v" -t catppuccin --no-shadow -o ./out/node-version.svg

# Customize the window title and PNG scale factor
cli2img "npm test" --prompt-style omp --title "Unit Tests" --scale 3 -o tests.png
```

### CLI Options

| Flag | Description | Default |
| --- | --- | --- |
| `-t, --theme <name>` | Color theme (`tokyonight`, `dracula`, `catppuccin`, `github-dark`) | `tokyonight` |
| `-o, --output <path>` | Output file path (`.png` renders PNG, `.svg` or other writes SVG). Bare filenames without a directory are saved automatically into `screenshots/` | `screenshots/cli2img.svg` |
| `-f, --file <path>` | Read input directly from a local text or code file instead of running a command | — |
| `-l, --lines <range>` | Limit output to a 1-indexed inclusive line range (e.g. `1-30`) or line count (e.g. `25`) before rendering | All lines |
| `--omp`, `--prompt` | Render an Oh My Posh-style segmented prompt (shell, directory, Git branch, command) above the output | Disabled |
| `--prompt-style <style>` | Prompt style to render above the output (`omp`) | — |
| `--font <path>` | Custom `.ttf`/`.otf` font file path (e.g. a Nerd Font) loaded into `@resvg/resvg-js` for PNG rendering | System fonts (Nerd Font fallback stack) |
| `--opacity <0.1-1.0>` | Terminal window background opacity (`0.1` to `1.0`; use `1` for a fully opaque window) | `0.88` |
| `--title <text>` | Custom window title (defaults to the executed command or file basename) | Command / basename |
| `--scale <number>` | PNG pixel density scale factor (only applied for `.png` output) | `2` |
| `--no-shadow` | Disable outer padding, background gradient, and drop shadow | Shadow enabled |
| `-V, --version` | Output the CLI version | — |
| `-h, --help` | Display help information | — |

## Themes

`cli2img` ships with four built-in dark themes: `tokyonight` (default), `dracula`, `catppuccin`, and `github-dark`.

| Dracula (`--file package.json`) | GitHub Dark (`"node -v" --omp`) |
| :---: | :---: |
| ![Dracula file demo](./assets/demo-file.png) | ![GitHub Dark command demo](./assets/demo-github.png) |

## Development

```bash
# Compile TypeScript to dist/
npm run build

# Run the CLI directly from source with tsx
npm run dev -- "echo 'Hello Dev'" --omp -o dev.svg

# Run the unit test suite
npm test
```

## License

[MIT](./LICENSE) © 2026 Abdallah Zebirate
