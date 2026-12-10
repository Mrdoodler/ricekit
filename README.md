# ricekit

outfits for **kitty** and **Claude Code**. try them on at **[ricekit.vercel.app](https://ricekit.vercel.app)**, wear them with one command, take them off with `ricekit undo`.

```
curl -fsSL https://ricekit.vercel.app/install | bash
ricekit makeover hacker-hud
```

Or build a whole setup on the website and copy one command that installs and applies it, like:

```
curl -fsSL https://ricekit.vercel.app/install | bash -s -- makeover zen + claude layout chat --palette tokyo
```

## what's in the box

| | |
| --- | --- |
| 59 themes | kitty color files, credits and licenses kept (see THIRD_PARTY.md) |
| 14 looks | font, padding, cursor, transparency, tab bar. fonts are fetched for you |
| 9 tab bars | 4 custom ones (live status bar with cpu/ram/branch, pills, a BIOS-style function-key bar, dots) plus kitty's built-in styles |
| 8 prompts | Starship configs that use ANSI color names, so they follow the theme |
| 16 makeovers | theme + look + prompt + modern CLI tools, as one outfit |
| Claude Code plugin | 5 layouts, 13 palettes, 7 spinner word sets, a telemetry band and a **live token meter** |
| 5 status lines | for Claude Code, with token counts, context bar, 5-hour and weekly limits, cost |
| 6 reply styles | Claude Code output styles: reviewer, focus, pair, speed, teacher, ship log |

## install

**anywhere (user-local, no sudo):**

```
curl -fsSL https://ricekit.vercel.app/install | bash
```

**debian / ubuntu:**

```
curl -fsSLO https://github.com/Mrdoodler/ricekit/releases/latest/download/ricekit_all.deb
sudo apt install ./ricekit_all.deb
```

**arch:**

```
git clone https://github.com/Mrdoodler/ricekit
cd ricekit/packaging/arch && makepkg -si
```

**only the Claude Code plugin**, typed at the Claude Code prompt:

```
/plugin install ricekit --marketplace Mrdoodler/ricekit
```

Answer `y` to add the marketplace, then pick a scope.

## use

```
ricekit list makeovers            # or: themes looks tabbars prompts layouts palettes spinners statuslines styles
ricekit pick                      # fzf browser with live color previews
ricekit makeover glass-desk
ricekit theme rose-pine
ricekit look zen
ricekit prompt powerline
ricekit show tokyo-night          # swatches right in the terminal

ricekit claude layout chat --palette tokyo
ricekit claude meter band         # live token meter above the prompt (or: toast, off)
ricekit claude statusline meter --palette tokyo
ricekit claude style reviewer
ricekit claude off

ricekit undo                      # put back what the last command changed
ricekit doctor
```

## what it touches

- **kitty**: one line at the end of `kitty.conf` (`include ricekit/ricekit.conf`), files in `~/.config/kitty/ricekit/`, and `~/.config/kitty/tab_bar.py` for custom tab bars.
- **shell**: one marked block in `~/.bashrc` (and `~/.zshrc` if present), and `~/.config/starship.toml`.
- **Claude Code**: its own plugin; the `statusLine` and `outputStyle` keys in `~/.claude/settings.json` when you ask for them.
- **fonts**: Nerd Fonts downloaded to `~/.local/share/fonts/ricekit/`.

Every write is backed up first to `~/.local/state/ricekit/backups/`. `ricekit undo` restores the newest backup; run it again to keep going back.

## the token meter

The plugin adds up `input`, cached and `output` tokens from every model response in the main conversation, as Claude Code reports them, so the meter moves during a turn, not only at the end. Context use, the 5-hour and weekly plan limits and the cost come from Claude Code's own measurement after each turn. The cost is the same estimate `/cost` prints, not a bill.

## notes

- `background_blur` works on KDE and some wlroots compositors, not on GNOME. GNOME gets see-through without blur.
- A new custom tab bar or font needs a kitty restart; colors reload live.
- Tested in Debian 13 and Arch containers (`bash tests/run.sh`).

## develop

```
node scripts/build-data.mjs     # share/ -> src/data/*.json, palettes for the plugin and status lines
bash tests/run.sh               # CLI tests in Debian and Arch containers (docker)
npx tsx tests/site-commands.ts  # every command the site builds is real
bash packaging/deb/build.sh     # dist/ricekit_<v>_all.deb
npm install && npm run dev     # the website at http://localhost:3000
bash scripts/release.sh 0.2.0   # bump everywhere, tag, push: CI attaches the .deb
```

**The website** is a Next.js app (`src/`) on Vercel. Every push to `main` deploys https://ricekit.vercel.app; other branches get preview URLs.
- pages: the setup builder, makeovers, themes (a page each), looks, prompts, Claude Code, community, docs, submit.
- `/install` serves `install.sh`; `/s/<code>` is a short share link and `/s/<code>/install` its one-line installer; `/c/<slug>.conf` serves approved community themes to the CLI.
- data: Neon Postgres through `DATABASE_URL` (share links, daily copy/install counts, community submissions). `scripts/migrate.mjs` creates the tables on every build. Without a database the site still works: long share links, no counts, submissions closed.
- sign-in: GitHub through Auth.js, only for submitting. Needs `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`. `ADMIN_LOGINS` (default `Mrdoodler`) can approve submissions at `/admin`.

The one-line installer installs the latest GitHub release, so a push to `main` reaches the website right away but reaches installs only when you tag a release. `RICEKIT_REF=main` installs the latest `main` instead.

The data in `share/` is the single source of truth: the CLI reads it, the build script turns it into the website's JSON.

MIT. Themes belong to their authors. Not affiliated with Anthropic or the kitty project.
