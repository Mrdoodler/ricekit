import type { Metadata } from 'next'
import Sec from '@/components/Sec'
import ThemeGrid from '@/components/ThemeGrid'
import { themes } from '@/lib/data'

export const metadata: Metadata = { title: 'themes', description: `${themes.length} kitty color themes, each with its upstream credit and license. Try them on in the browser.` }

export default function Page () {
  return (
    <Sec h1 cmd="ricekit list themes" note={`# ${themes.length}`} lede={<>every one is a real kitty theme file with its upstream credit and license kept. click a card to wear it; press <kbd>/</kbd> to search.</>}>
      <ThemeGrid themes={themes} />
    </Sec>
  )
}
