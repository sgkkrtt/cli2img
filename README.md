# cli2img

[![Node.js 18+](https://img.shields.io/badge/node-18%2B-green)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

Fast, lightweight CLI to turn terminal command outputs and code snippets into crisp PNG and SVG screenshots with zero headless browser overhead.

> **Note:** Previously named `termshot`. Renamed to **`cli2img`** to avoid naming conflicts with an existing Go tool of the same name.

![cli2img command screenshot demo](./assets/demo-command.png)

## Features

- **Full ANSI color & style preservation** — captures `stdout` and `stderr` with `FORCE_COLOR=1` and converts 16-color, 256-color, TrueColor RGB, bold, italic, underline, and faint sequences into exact CSS hex colors.
- **Instant SVG & HiDPI PNG export** — renders self-contained SVG graphics and converts them to sharp Retina/HiDPI PNGs in milliseconds using [`@resvg/resvg-js`](https://github.com/yisibl/resvg-js) (no Puppeteer or Chromium required).
- **4 built-in themes** — `tokyonight` (default), `dracula`, `catppuccin`, and `github-dark`, each with a matching outer gradient, macOS window chrome, and subtle drop shadow.
- **Direct file input (`--file`)** — screenshot any local source code, config, or log file without running a shell command.
- **Flexible presentation controls** — filter lines (`--lines`), customize window titles (`--title`), control PNG pixel density (`--scale`), or strip outer padding and shadows (`--no-shadow`) for compact embeds.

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
node dist/cli.js "echo 'Hello from cli2img!'" -o hello.png

# Or execute directly via npx from the project directory
npx . "git status" -t tokyonight -o status.png
```

## Usage & Options

Provide either a shell `<command>` or a local `--file <path>`:

```bash
# Screenshot a command output as a high-DPI PNG (saved to screenshots/git-log.png)
cli2img "git log -n 5 --oneline" -t tokyonight -o git-log.png

# Screenshot lines 1 to 20 of a source or configuration file
cli2img --file package.json --lines 1-20 -t dracula -o package.png

# Export a compact SVG to a custom folder without outer padding or drop shadow
cli2img "node -v" -t catppuccin --no-shadow -o ./out/node-version.svg

# Customize the window title and PNG scale factor
cli2img "npm test" --title "Unit Tests" --scale 3 -o tests.png
```

### CLI Options

| Flag | Description | Default |
| --- | --- | --- |
| `-t, --theme <name>` | Color theme (`tokyonight`, `dracula`, `catppuccin`, `github-dark`) | `tokyonight` |
| `-o, --output <path>` | Output file path (`.png` renders PNG, `.svg` or other writes SVG). Bare filenames without a directory are saved automatically into `screenshots/` | `screenshots/cli2img.svg` |
| `-f, --file <path>` | Read input directly from a local text or code file instead of running a command | — |
| `-l, --lines <range>` | Limit output to a 1-indexed inclusive line range (e.g. `1-30`) or line count (e.g. `25`) before rendering | All lines |
| `--title <text>` | Custom window title (defaults to the executed command or file basename) | Command / basename |
| `--scale <number>` | PNG pixel density scale factor (only applied for `.png` output) | `2` |
| `--no-shadow` | Disable outer padding, background gradient, and drop shadow | Shadow enabled |
| `-V, --version` | Output the CLI version | — |
| `-h, --help` | Display help information | — |

## Themes

`cli2img` ships with four built-in dark themes: `tokyonight` (default), `dracula`, `catppuccin`, and `github-dark`.

| Dracula (`--file package.json`) | GitHub Dark (`"node -v"`) |
| :---: | :---: |
| ![Dracula file demo](./assets/demo-file.png) | ![GitHub Dark command demo](./assets/demo-github.png) |

## Development

```bash
# Compile TypeScript to dist/
npm run build

# Run the CLI directly from source with tsx
npm run dev -- "echo 'Hello Dev'" -o dev.svg

# Run the unit test suite
npm test
```

## License

[MIT](./LICENSE) © 2026 Abdallah Zebirate
