import CopyCmd from './CopyCmd'

export default function InstallBoxes () {
  return (
    <div className="install">
      <div className="box"><h3>anywhere <span className="dim">(user-local, no sudo)</span></h3>
        <CopyCmd text="curl -fsSL https://ricekit.vercel.app/install | bash" />
        <p className="dim small">puts ricekit in ~/.local. it tells you if jq or fontconfig are missing. read it before you pipe it: <a href="/install">/install</a>.</p></div>
      <div className="box"><h3>debian / ubuntu</h3>
        <CopyCmd text="curl -fsSLO https://github.com/Mrdoodler/ricekit/releases/latest/download/ricekit_all.deb && sudo apt install ./ricekit_all.deb" /></div>
      <div className="box"><h3>arch</h3>
        <CopyCmd text="git clone https://github.com/Mrdoodler/ricekit && cd ricekit/packaging/arch && makepkg -si" />
        <p className="dim small">a PKGBUILD lives in the repo. AUR soon™.</p></div>
      <div className="box"><h3>just the Claude Code plugin</h3>
        <CopyCmd text="/plugin install ricekit --marketplace Mrdoodler/ricekit" ps="›" />
        <p className="dim small">type it at the Claude Code prompt, answer y, pick a scope.</p></div>
    </div>
  )
}
