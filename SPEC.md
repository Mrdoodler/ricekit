# ricekit — build spec (internal, for contributors)

ricekit restyles two things on Linux (Debian/Ubuntu and Arch):

1. the **kitty** terminal: color themes, "looks" (font, spacing, transparency, cursor, tab bar), shell prompts (Starship), custom status-bar tab bars, and full "makeovers" that combine them plus modern CLI tools;
2. **Claude Code**: layout mods (hooks-module plugins), status lines and output styles.

Everything ships from one public repo, `Mrdoodler/ricekit`: a bash CLI (`bin/ricekit`), data files under `share/`, a Claude Code plugin marketplace (`.claude-plugin/marketplace.json`), a static website in `site/` deployed to Vercel, a `.deb`, and an Arch `PKGBUILD`.

Not affiliated with Anthropic or the kitty project: say so in README and site footer. Never use their logos.

## Data layout (`share/`) — the single source of truth

The CLI reads these files directly; `scripts/build-data.mjs` turns them into JSON for the website. Ids are kebab-case file names without extension.

### `share/kitty/themes/<id>.conf`

A normal kitty color file, with a metadata header the build script parses:

```
# name: Tokyo Night
# variant: dark            (dark | light)
# tags: cool, blue, popular (free words, comma separated)
# credit: folke/tokyonight.nvim (MIT)   (upstream source, or "ricekit original")
foreground #c0caf5
background #1a1b26
selection_foreground #c0caf5
selection_background #283457
cursor #c0caf5
cursor_text_color #1a1b26
url_color #73daca
active_border_color #7aa2f7
inactive_border_color #292e42
active_tab_foreground #16161e
active_tab_background #7aa2f7
inactive_tab_foreground #545c7e
inactive_tab_background #292e42
tab_bar_background #15161e
color0 … color15
```

All 16 colors are required, six-digit hex, lower-case. Accent = `color4` unless `# accent: #rrggbb` is given.

### `share/kitty/looks/<id>.conf`

A kitty settings fragment (never colors). Header:

```
# name: Glass Desk
# description: See-through window, rounded feel, slanted tabs
# font: FiraCode Nerd Font Mono       (font_family value)
# fontpkg: FiraCode                   (nerd-fonts release archive name, or "system")
# tabbar: none                        (a custom tabbar id from share/kitty/tabbars, or none to use the look's own tab_bar_style)
```

Body keys allowed: `font_family`, `window_padding_width`, `background_opacity`, `background_blur`, `dynamic_background_opacity`, `cursor_shape`, `cursor_blink_interval`, `cursor_trail`, `hide_window_decorations`, `tab_bar_edge`, `tab_bar_style`, `tab_powerline_style`, `tab_title_template`, `tab_bar_min_tabs`, `tab_separator`, `modify_font`, `window_border_width`, `draw_minimal_borders`, `window_margin_width`. Do not set `font_size` (users keep theirs).

### `share/kitty/tabbars/<id>.py`

A kitty custom `tab_bar.py` (`draw_tab(...)`). Must take every color from `draw_data` (`draw_data.active_bg`, `active_fg`, `inactive_bg`, `inactive_fg`, `default_bg`, and `draw_data.tab_bar_background`) or from kitty options, never hard-coded hex, so it fits any theme. First line is a docstring naming it.

### `share/prompts/<id>.toml`

A Starship config. Colors use ANSI names only (`red`, `green`, `yellow`, `blue`, `purple`, `cyan`, `white`, `black`, `bright-*`) so the prompt follows the active kitty theme. Header comment lines `# name:` and `# description:`.

### `share/makeovers/<id>.ini`

```
name=Hacker HUD
description=Glowing cyberpunk HUD with a status bar
theme=cyberpunk
look=hud
prompt=powerline
tools=1                  (eza, bat, fzf, zoxide + shell aliases)
welcome=1                (fastfetch on new kitty windows)
```

### `share/claude/`

- `plugins/ricekit/` — one Claude Code hooks-module plugin. Its `userConfig` options pick `layout`, `palette` (`terminal`, the default, uses ANSI names so it follows the kitty theme), `spinner`, `band` and `meter`. `hooks/palettes.ts` is generated from `palettes.json`.
- `statusline/<id>.sh` — status line scripts; colors from ANSI escapes or from `RICEKIT_PALETTE` hex palettes.
- `output-styles/<id>.md` — Claude Code output styles (frontmatter `name`, `description`, `keep-coding-instructions: true`).
- `palettes.json` — `{ "<id>": { "name", "bg","fg","accent","muted","surface","red","green","yellow","blue","magenta","cyan" } }`, shared by plugins, status lines and the site.

The repo root `.claude-plugin/marketplace.json` lists the plugin for `/plugin install`; `share/.claude-plugin/marketplace.json` lists it again relative to `share/`, so the CLI can add an installed copy of `share/` as a local marketplace.

## Website data (`site/data/*.json`, generated — never hand-edit)

`node scripts/build-data.mjs` writes:

- `tabbars.json`: `[{ id, description }]`
- `themes.json`: `[{ id, name, variant, tags[], credit, accent, colors: { fg, bg, cursor, selection_bg, selection_fg, tab_active_bg, tab_active_fg, tab_inactive_bg, tab_inactive_fg, tab_bar_bg, ansi: [16 hex] } }]`
- `looks.json`: `[{ id, name, description, font, fontpkg, tabbar, settings: { key: value } }]`
- `prompts.json`: `[{ id, name, description }]`
- `makeovers.json`: `[{ id, name, description, theme, look, prompt, tabbar, tools, welcome }]`
- `claude.json`: `{ layouts: [{ id, name, description }], palettes: {…palettes.json}, spinners: [id], statuslines: [{ id, name, description }], outputStyles: [{ id, name, description }] }`
- `meta.json`: `{ version, counts: { themes, looks, tabbars, prompts, makeovers, layouts, palettes, spinners, statuslines, outputStyles } }`

## CLI contract (`bin/ricekit`)

```
ricekit list [themes|looks|tabbars|prompts|makeovers|layouts|palettes|spinners|statuslines|styles]
ricekit show <theme>                 color swatches in the terminal
ricekit theme <id>                   kitty colors
ricekit look <id>                    kitty look (installs its font if missing)
ricekit prompt <id>                  Starship prompt (installs starship if missing)
ricekit tabbar <id|none>
ricekit makeover <id>                everything above + tools + welcome
ricekit tools [--no-sudo]            eza bat fzf zoxide fastfetch via apt/pacman, else user-local binaries
ricekit claude layout <id> [--palette <p>]
ricekit claude statusline <id> [--palette <p>]
ricekit claude style <id>
ricekit claude spinner <id>
ricekit claude meter band|toast|off
ricekit claude band on|off
ricekit claude off
ricekit pick                         interactive picker (fzf with live swatch preview)
ricekit undo                         restore the last backup set
ricekit doctor                       checks: distro, kitty version, fonts, starship, claude
ricekit version | help
```

The CLI never edits the user's kitty.conf beyond appending one line, `include ricekit/ricekit.conf`, at the end. State lives in `~/.config/kitty/ricekit/` (generated `ricekit.conf`, `theme.conf`, `look.conf`), `~/.config/ricekit/state` and backups in `~/.local/state/ricekit/backups/<timestamp>/`. Shell changes go in one marked block in `~/.bashrc` / `~/.zshrc`.

The website's copy-to-clipboard commands must be exactly these CLI commands.

## Voice and look

Terminal-native, minimal, a little quirky. Plain words, lower-case commands, dry humour sparingly. No marketing gradients, no emoji, no "AI-generated" gloss.
