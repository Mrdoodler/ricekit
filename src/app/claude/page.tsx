import type { Metadata } from 'next'
import ClaudeSim from '@/components/ClaudeSim'
import Sec from '@/components/Sec'
import { claude } from '@/lib/data'

export const metadata: Metadata = { title: 'Claude Code', description: 'Restyle Claude Code: chat layouts, palettes, spinner words, status lines, reply styles and a live token meter.' }

export default function Page () {
  return (
    <Sec h1 cmd="ricekit claude" note="layouts, palettes, a token meter" lede="a Claude Code plugin redraws the chat: where your messages sit, how tool calls look, what the spinner says. a live meter counts tokens for every model response, plus context, your 5-hour and weekly limits, and the estimated cost.">
      <ClaudeSim claude={claude} />
    </Sec>
  )
}
