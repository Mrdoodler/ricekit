export default function Faq () {
  return (
    <div className="faq">
      <details><summary>what does it actually change?</summary><p>kitty: it adds one line, <code>include ricekit/ricekit.conf</code>, to the end of your kitty.conf and keeps its files in <code>~/.config/kitty/ricekit/</code>. custom tab bars go in <code>~/.config/kitty/tab_bar.py</code>. shell: one marked block in .bashrc (and .zshrc if you have one), and <code>~/.config/starship.toml</code>. Claude Code: its own plugin, plus the status line and output style keys in settings.json when you ask for them.</p></details>
      <details><summary>how do I go back?</summary><p><code>ricekit undo</code> puts back every file the last command touched, exactly as it was. run it again to keep going back. backups live in <code>~/.local/state/ricekit/backups/</code>.</p></details>
      <details><summary>fonts?</summary><p>each look names a Nerd Font. if you don&apos;t have it, ricekit downloads it from the nerd-fonts releases into <code>~/.local/share/fonts/ricekit/</code>. previews on this page use the closest web font.</p></details>
      <details><summary>the token meter: what does it count?</summary><p>input, cached and output tokens for every response in the main conversation, as Claude Code reports them, updated as each response lands. context use, plan limits and cost come from Claude Code&apos;s own measurement after each turn. cost is the same estimate <code>/cost</code> shows, not a bill.</p></details>
      <details><summary>does the site track me?</summary><p>it counts, per day, how often each command is copied and how often the installer is downloaded, so it can show what&apos;s popular. no cookies, no IPs, nothing about you. the installer itself sends nothing.</p></details>
      <details><summary>GNOME says no blur</summary><p>correct. <code>background_blur</code> works on KDE and some wlroots compositors; on GNOME you get see-through without blur. the looks still work.</p></details>
    </div>
  )
}
