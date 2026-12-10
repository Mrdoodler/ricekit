'use client'
import type { Look, Prompt } from '@/lib/data'
import { promptLines, sp, windowHtml } from '@/lib/preview'
import { A } from '@/lib/color'
import CopyCmd from './CopyCmd'
import Html from './Html'
import { useTheme } from './ThemeProvider'

/** looks and prompts are drawn in whatever theme the page is wearing */
export function LookGrid ({ looks }: { looks: Look[] }) {
  const { wearing } = useTheme()
  return (
    <div className="grid wide">
      {looks.map(l => (
        <article key={l.id} className="card lookcard">
          <Html html={windowHtml(wearing, l, 'pure')} />
          <div className="meta">
            <div className="name">{l.name}<small>{l.font.replace(' Nerd Font Mono', '')}</small></div>
            <div className="desc">{l.description}</div>
            <CopyCmd text={'ricekit look ' + l.id} item={'look:' + l.id} />
          </div>
        </article>
      ))}
    </div>
  )
}

const PLAIN: Look = { id: 'x', name: '', description: '', tabbar: 'none', settings: { tab_bar_style: 'hidden', window_padding_width: '10', cursor_shape: 'block' }, font: 'JetBrainsMono Nerd Font Mono', fontpkg: 'JetBrainsMono' }
export function PromptGrid ({ prompts }: { prompts: Prompt[] }) {
  const { wearing: t } = useTheme()
  return (
    <div className="grid">
      {prompts.map(p => {
        const ok = promptLines(p.id, t), bad = promptLines(p.id, t, { err: true, dir: '~/code/api/src', branch: 'fix/401', dur: '14s' })
        const lines = [...ok.slice(0, -1), ok[ok.length - 1] + sp(t.colors.fg, 'make test'), sp(A(t, 1), 'FAIL') + sp(t.colors.fg, ' 1 of 12'), ...bad.slice(0, -1)]
        return (
          <article key={p.id} className="card">
            <div style={{ height: 150 }}><Html html={windowHtml(t, PLAIN, p.id, { lines }).replace('class="win"', 'class="win" style="height:150px"')} /></div>
            <div className="meta"><div className="name">{p.name}</div><div className="desc">{p.description}</div><CopyCmd text={'ricekit prompt ' + p.id} item={'prompt:' + p.id} /></div>
          </article>
        )
      })}
    </div>
  )
}
