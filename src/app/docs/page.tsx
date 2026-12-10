import type { Metadata } from 'next'
import CopyCmd from '@/components/CopyCmd'
import Faq from '@/components/Faq'
import InstallBoxes from '@/components/InstallBoxes'
import Sec from '@/components/Sec'

export const metadata: Metadata = { title: 'docs', description: 'Install ricekit and every command it has.' }

const CMDS: [string, string][] = [
  ['ricekit makeover <id>', 'a whole outfit: theme, look, prompt, tools'],
  ['ricekit theme <id>', 'just the colors. community themes: ricekit theme community/<name>'],
  ['ricekit look <id>', 'font, padding, cursor, tab bar; keeps your colors'],
  ['ricekit tabbar <id|none>', 'just the tab bar'],
  ['ricekit prompt <id>', 'a starship prompt (installs starship if needed)'],
  ['ricekit tools [--no-sudo]', 'eza, bat, fzf, zoxide, fastfetch, plus shell aliases'],
  ['ricekit claude layout <id> [--palette p]', 'restyle Claude Code: hud, chat, zen, cards, plain'],
  ['ricekit claude spinner|meter|band <v>', 'spinner words, the token meter, the telemetry band'],
  ['ricekit claude statusline <id> [--palette p]', 'a status line with tokens, context and limits'],
  ['ricekit claude style <id>', 'how Claude writes its replies'],
  ['ricekit claude off', 'turn the plugin off'],
  ['ricekit list [what]', 'everything there is'],
  ['ricekit show', 'what you are wearing'],
  ['ricekit pick', 'choose with fzf, with previews'],
  ['ricekit undo', 'put back every file the last command touched'],
  ['ricekit doctor', 'check kitty, fonts, starship, jq'],
]

export default function Page () {
  return (
    <>
      <Sec h1 cmd="man ricekit" lede="ricekit changes kitty, your shell prompt and Claude Code, one command at a time. every change can be undone.">
        <InstallBoxes />
      </Sec>
      <Sec cmd="ricekit help" note="every command">
        <div className="kv" style={{ gridTemplateColumns: 'minmax(0, max-content) 1fr' }}>
          {CMDS.map(([c, d]) => <div key={c} style={{ display: 'contents' }}><dt><code>{c}</code></dt><dd>{d}</dd></div>)}
        </div>
      </Sec>
      <Sec cmd="ricekit + ricekit" note="several at once" lede="the installer takes ricekit commands after bash -s --, joined with +. the setup builder writes these for you.">
        <CopyCmd text="curl -fsSL https://ricekit.vercel.app/install | bash -s -- makeover zen + claude layout chat --palette tokyo" />
        <p className="dim small">a shared setup has a shorter one: <code>curl -fsSL https://ricekit.vercel.app/s/&lt;code&gt;/install | bash</code>. it prints the steps it will run at the top.</p>
      </Sec>
      <Sec cmd="faq"><Faq /></Sec>
    </>
  )
}
