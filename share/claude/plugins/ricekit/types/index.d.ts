export type Telemetry = {
  startedAt: number
  now: number
  tools: Record<string, number>
  last: string
  working: boolean
}

export type Meter = {
  /** tokens in the current (or last) turn */
  turnIn: number
  turnOut: number
  turnCache: number
  /** tokens across the session */
  sessIn: number
  sessOut: number
  sessCache: number
  ctxPercent: number | null
  limits: Array<{ kind: string; percent: number }>
  usd: number | null
}

declare module 'claude-code' {
  interface PluginState {
    ricekit: { tele: Telemetry | null; meter: Meter | null }
  }
}
