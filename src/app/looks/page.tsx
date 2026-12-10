import type { Metadata } from 'next'
import { LookGrid } from '@/components/LookGrid'
import Sec from '@/components/Sec'
import { looks, tabbars } from '@/lib/data'

export const metadata: Metadata = { title: 'looks', description: 'Fonts, padding, cursor, transparency and tab bars for kitty, separate from colors.' }

export default function Page () {
  return (
    <Sec h1 cmd="ricekit list looks" note={`# ${looks.length}`} lede="a look is everything that isn't color: font, padding, cursor, see-through, tab bar. looks keep whatever theme you're wearing.">
      <LookGrid looks={looks} />
      <p className="dim small" style={{ marginTop: 18 }}>custom tab bars on their own: {tabbars.map(t => <code key={t.id} style={{ marginRight: 10 }}>ricekit tabbar {t.id}</code>)}</p>
    </Sec>
  )
}
