import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono } from 'next/font/google'
import './globals.css'
import Nav from '@/components/Nav'
import ThemeProvider from '@/components/ThemeProvider'
import { meta, themes } from '@/lib/data'
import { DEFAULT_THEME, STORE_KEY, themeVars } from '@/lib/color'
import { SITE } from '@/lib/setup'

const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '700', '800'], style: ['normal', 'italic'], variable: '--font-jetbrains' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'ricekit — outfits for kitty and Claude Code', template: '%s · ricekit' },
  description: `${meta.counts.themes} themes, ${meta.counts.makeovers} makeovers, ${meta.counts.looks} looks, ${meta.counts.prompts} prompts and a Claude Code restyle with a live token meter. One command on Debian, Ubuntu or Arch. Undo included.`,
  openGraph: { title: 'ricekit — outfits for kitty and Claude Code', description: 'Try on a terminal before you wear it. Debian, Ubuntu, Arch. ricekit undo keeps the receipt.', images: ['/og.png'], type: 'website' },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  icons: { icon: '/favicon.svg' },
}
export const viewport: Viewport = { themeColor: '#000b1e' }

// Put the saved theme on before the first paint, so the page doesn't flash.
const VARS = Object.fromEntries(themes.map(t => [t.id, themeVars(t)]))
const boot = `try{var m=${JSON.stringify(VARS)},v=m[localStorage.getItem(${JSON.stringify(STORE_KEY)})];if(v)for(var k in v)document.documentElement.style.setProperty(k,v[k])}catch(e){}`

export default function RootLayout ({ children }: { children: React.ReactNode }) {
  const def = themeVars(themes.find(t => t.id === DEFAULT_THEME)!)
  return (
    <html lang="en" className={mono.variable} style={def as React.CSSProperties} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {/* the fonts the terminal previews use, closest web matches for each look's Nerd Font */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;700&family=Geist+Mono:wght@400;700&family=Roboto+Mono:wght@400;700&family=IBM+Plex+Mono:wght@400;700&family=Victor+Mono:ital,wght@0,400;0,700;1,400&family=Recursive:slnt,wght,CASL,MONO@-15..0,400..700,1,1&family=VT323&display=swap" />
      </head>
      <body>
        <a className="skip" href="#main">skip to content</a>
        <ThemeProvider themes={themes}>
          <Nav version={meta.version} />
          <main id="main">{children}</main>
          <footer className="foot">
            <span>ricekit v{meta.version} · MIT · <a href="https://github.com/Mrdoodler/ricekit">github</a> · <a href="/docs">docs</a> · <a href="/community">community</a></span>
            <span className="dim">themes belong to their authors, credited in each file. not affiliated with Anthropic or the kitty project.</span>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  )
}
