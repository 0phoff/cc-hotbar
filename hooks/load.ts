import type { Config, Spec } from './resolve'

// ~/.claude/hotbar.json holds the global config; ~/.claude/hotbar.d/*.json holds buttons other plugins contribute.
export async function load($: any): Promise<{ config: Config; contributed: Spec[] }> {
  const dir = `${await $.env.get('HOME')}/.claude`
  let config: Config = {}
  try {
    config = JSON.parse(await $.fs.read(`${dir}/hotbar.json`))
    // A list is shorthand for { buttons: [...] }.
    if (Array.isArray(config)) config = { buttons: config }
  } catch {
    // No file, or not valid JSON: the defaults apply.
  }
  const contributed: Spec[] = []
  try {
    const files = (await $.fs.list(`${dir}/hotbar.d`)).filter((f: any) => f.kind === 'file' && f.name.endsWith('.json'))
    for (const f of files.sort((a: any, b: any) => a.name.localeCompare(b.name))) {
      try {
        const parsed = JSON.parse(await $.fs.read(`${dir}/hotbar.d/${f.name}`))
        contributed.push(...(Array.isArray(parsed) ? parsed : [parsed]))
      } catch {
        // One broken file does not hide the others.
      }
    }
  } catch {
    // No hotbar.d folder yet.
  }
  return { config, contributed }
}
