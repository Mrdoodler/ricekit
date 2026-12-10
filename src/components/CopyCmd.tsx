'use client'
import { useState } from 'react'

/** A command with a copy button. `item` ("makeover:zen") is counted for "popular this week". */
export function track (kind: 'copy' | 'share', item: string) {
  try { navigator.sendBeacon('/api/event', JSON.stringify({ kind, item })) } catch {}
}

export default function CopyCmd ({ text, ps = '$', item, big }: { text: string; ps?: string; item?: string; big?: boolean }) {
  const [label, setLabel] = useState('copy')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setLabel('copied'); if (item) track('copy', item) } catch { setLabel('select it') }
    window.setTimeout(() => setLabel('copy'), 1400)
  }
  return (
    <div className={'cmd' + (big ? ' big' : '')}>
      <span className="ps">{ps}</span><code>{text}</code>
      <button type="button" className={'cp' + (label === 'copied' ? ' done' : '')} onClick={copy}>{label}</button>
    </div>
  )
}
