import { atom, read } from 'claude-code'

import { load } from './load'
import { hiddenBands, placeRows, resolve } from './resolve'

// Each file that uses a state value spells its reference.
const toggled = atom({ plugin: 'cc-quickbar', key: 'toggledBands' } as const, [] as string[])
const barHidden = atom({ plugin: 'cc-quickbar', key: 'hidden' } as const, false)

// The band's arrangement: drops the bands a quickbar button hid, and moves the quickbar's row to the top or bottom
// when the config asks for it. The quickbar never hides its own row, and hides no band while the bar itself is hidden.
export async function rows($: any, e: any, next: (e: any) => Promise<any>) {
  if (await read($, barHidden)) return next(e)
  const flipped = await read($, toggled)
  const { config, contributed } = await load($)
  const layout = resolve(config, contributed, await $.session.cwd())
  const me: string = $.plugin.name
  const off = hiddenBands([...(layout?.left ?? []), ...(layout?.right ?? [])], flipped)
  const shown = e.props.rows.filter((r: { plugin: string }) => r.plugin === me || !off.has(r.plugin))
  return next({ ...e, props: { ...e.props, rows: placeRows(shown, me, layout?.position) } })
}
