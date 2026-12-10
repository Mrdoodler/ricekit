import type { Metadata } from 'next'
import { PromptGrid } from '@/components/LookGrid'
import Sec from '@/components/Sec'
import { prompts } from '@/lib/data'

export const metadata: Metadata = { title: 'prompts', description: 'Starship prompts written with ANSI color names, so they follow your terminal theme.' }

export default function Page () {
  return (
    <Sec h1 cmd="ricekit list prompts" note={`# ${prompts.length}`} lede="starship prompts written with plain ANSI color names, so they follow your theme instead of fighting it. each shows a passing and a failing command.">
      <PromptGrid prompts={prompts} />
    </Sec>
  )
}
