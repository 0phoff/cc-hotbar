import { load } from './load'
import { placeRows, resolve } from './resolve'

// The band's arrangement: moves the quickbar's row to the top or bottom when the config asks for it.
export async function rows($: any, e: any, next: (e: any) => Promise<any>) {
  const { config, contributed } = await load($)
  const layout = resolve(config, contributed, await $.session.cwd())
  if (!layout?.position) return next(e)
  return next({ ...e, props: { ...e.props, rows: placeRows(e.props.rows, $.plugin.name, layout.position) } })
}
