import { atom, read } from 'claude-code'

import { load } from './load'
import { placeRows, resolve } from './resolve'

// The plugins whose band a quickbar button hid, held for the session only. Each file that uses it spells the reference.
const hiddenBands = atom({ plugin: 'cc-quickbar', key: 'hiddenBands' } as const, [] as string[])

// The band's arrangement: drops the bands a quickbar button hid, and moves the quickbar's row to the top or bottom
// when the config asks for it. The quickbar never hides its own row.
export async function rows($: any, e: any, next: (e: any) => Promise<any>) {
  const hidden = await read($, hiddenBands)
  const { config, contributed } = await load($)
  const layout = resolve(config, contributed, await $.session.cwd())
  const me: string = $.plugin.name
  const shown = e.props.rows.filter((r: { plugin: string }) => r.plugin === me || !hidden.includes(r.plugin))
  return next({ ...e, props: { ...e.props, rows: placeRows(shown, me, layout?.position) } })
}
