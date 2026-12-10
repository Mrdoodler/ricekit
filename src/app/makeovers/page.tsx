import type { Metadata } from 'next'
import MakeoverGrid from '@/components/MakeoverGrid'
import Sec from '@/components/Sec'
import { makeovers } from '@/lib/data'

export const metadata: Metadata = { title: 'makeovers', description: `${makeovers.length} complete terminal outfits for kitty: theme, font, tab bar, prompt and tools in one command.` }

export default function Page () {
  return (
    <Sec h1 cmd="ricekit list makeovers" note={`# ${makeovers.length}`} lede="theme + font + tab bar + prompt + a few tools, as one outfit. click a window to wear its colors on this page; open one for the details.">
      <MakeoverGrid makeovers={makeovers} />
    </Sec>
  )
}
