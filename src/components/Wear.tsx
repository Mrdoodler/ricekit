'use client'
import type { Theme } from '@/lib/data'
import { useTheme } from './ThemeProvider'

/** Click to put this theme on the whole page. */
export default function Wear ({ id, label, children }: { id: string | Theme; label: string; children: React.ReactNode }) {
  const { wear } = useTheme()
  return <button type="button" className="try" aria-label={label} onClick={() => wear(id)}>{children}</button>
}
