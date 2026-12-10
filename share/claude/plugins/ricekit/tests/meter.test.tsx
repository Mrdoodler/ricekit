import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'ricekit',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 4 },
} as const

const METER = {
  turnIn: 1200, turnOut: 340, turnCache: 48000, sessIn: 9000, sessOut: 2100, sessCache: 120000,
  ctxPercent: 67, limits: [{ kind: 'five_hour', percent: 22 }], usd: 0.43,
}

test('the band shows the usage meter on every surface', { options: { band: 'off', meter: 'band' } }, async ($, on) => {
  on('state.get', (_, e) => ({ value: (e as { key?: string }).key === 'meter' ? { value: METER, version: 1 } : undefined }))
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /49\.2k↓ 340↑/ }))?.text).toContain('tok')
    expect(await ui.find({ type: 'Text', text: /ctx ▰▰▰▰▰▱▱▱ 67%/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /five hour/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /~\$0\.43/ })).toBeDefined()
    await ui.unmount()
  }
})
