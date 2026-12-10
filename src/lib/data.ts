import themesJson from '@/data/themes.json'
import looksJson from '@/data/looks.json'
import promptsJson from '@/data/prompts.json'
import makeoversJson from '@/data/makeovers.json'
import claudeJson from '@/data/claude.json'
import metaJson from '@/data/meta.json'
import tabbarsJson from '@/data/tabbars.json'

export type Theme = {
  id: string; name: string; variant: string; tags: string[]; credit: string; license: string; accent: string
  colors: { fg: string; bg: string; cursor: string; selection_bg: string; selection_fg: string; tab_active_bg: string; tab_active_fg: string; tab_inactive_bg: string; tab_inactive_fg: string; tab_bar_bg: string; ansi: string[] }
  community?: { author: string }
}
export type Look = { id: string; name: string; description: string; font: string; fontpkg: string; tabbar: string; settings: Record<string, string> }
export type Prompt = { id: string; name: string; description: string }
export type Makeover = { id: string; name: string; description: string; theme: string; look: string; prompt: string; tools: boolean; welcome: boolean; community?: { author: string } }
export type Palette = { name: string; bg: string; fg: string; accent: string; muted: string; surface: string; red: string; green: string; yellow: string; blue: string; magenta: string; cyan: string }
export type ClaudeData = {
  layouts: { id: string; name: string; description: string }[]
  palettes: Record<string, Palette>
  spinners: string[]
  statuslines: { id: string; name: string; description: string }[]
  outputStyles: { id: string; name: string; description: string }[]
}

export const themes = themesJson as unknown as Theme[]
export const looks = looksJson as unknown as Look[]
export const prompts = promptsJson as unknown as Prompt[]
export const makeovers = makeoversJson as unknown as Makeover[]
export const claude = claudeJson as unknown as ClaudeData
export const meta = metaJson as unknown as { version: string; counts: Record<string, number> }
export const tabbars = tabbarsJson as unknown as { id: string; description: string }[]

export const byId = <T extends { id: string }>(list: T[], id: string | null | undefined): T | undefined => list.find(x => x.id === id)
export const theme = (id: string) => byId(themes, id)
export const look = (id: string) => byId(looks, id)
export const makeover = (id: string) => byId(makeovers, id)
