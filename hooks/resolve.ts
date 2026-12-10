// Pure logic: turns the config file and the buttons plugins contributed into the layout to draw.
export type Spec = { id?: string; icon?: string; label?: string; color?: string; iconColor?: string; command?: string; text?: string }
export type Space = number | string
export type Position = 'top' | 'bottom'
export type LayoutConfig = { left?: string[]; right?: string[]; hidden?: string[]; gap?: Space; paddingLeft?: Space; paddingRight?: Space; position?: Position }
export type Config = {
  showByDefault?: boolean
  buttons?: Spec[]
  layout?: LayoutConfig
  directories?: Record<string, { show?: boolean; layout?: LayoutConfig }>
}
export type Button = {
  id: string
  label: string
  icon?: string
  color: string
  iconColor: string
  // command and text run here; an action is answered by the plugin that contributed it, else it does nothing.
  kind: 'command' | 'text' | 'action'
  value?: string
}
export type Layout = { left: Button[]; right: Button[]; gap: Space; paddingLeft: Space; paddingRight: Space; position?: Position }

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined)
const space = (v: unknown) => (typeof v === 'number' || (typeof v === 'string' && v.trim()) ? (v as Space) : undefined)
const where = (v: unknown): Position | undefined => (v === 'top' || v === 'bottom' ? v : undefined)
const slug = (s: string) => s.replace(/^\//, '').trim().split(/\s+/)[0] ?? ''

// The one directory entry that applies: the deepest whose path holds cwd. A directory covers its subdirectories,
// but never inherits from a parent entry; only the global settings sit beneath it.
function matching(config: Config, cwd: string) {
  const dirs = config.directories ?? {}
  const trim = (k: string) => k.replace(/\/+$/, '')
  const deepest = Object.keys(dirs)
    .filter(k => cwd === trim(k) || cwd.startsWith(trim(k) + '/'))
    .sort((a, b) => trim(b).length - trim(a).length)[0]
  return deepest === undefined ? [] : [dirs[deepest]]
}

export function resolve(config: Config, contributed: Spec[], cwd: string): Layout | undefined {
  const dir = matching(config, cwd)[0]
  const global = config.layout
  const show = typeof dir?.show === 'boolean' ? dir.show : config.showByDefault ?? true
  // Look settings: what the directory names replaces the global value.
  const pick = <K extends 'gap' | 'paddingLeft' | 'paddingRight'>(k: K, d: Space) => space(dir?.layout?.[k]) ?? space(global?.[k]) ?? d
  const gap = pick('gap', 1)
  const paddingLeft = pick('paddingLeft', 0)
  const paddingRight = pick('paddingRight', 0)
  const position = where(dir?.layout?.position) ?? where(global?.position)
  if (!show) return undefined

  // Placement and hiding, button by button: the directory's mention of a button wins over the global one.
  // Within one layer hidden beats right beats left. Only buttons the directory does not name follow global.
  const layers = [dir?.layout, global].filter(Boolean) as LayoutConfig[]
  const fate = new Map<string, 'left' | 'right' | 'hidden'>()
  const order = { left: [] as string[], right: [] as string[] }
  for (const l of layers) {
    const mine = new Map<string, 'left' | 'right' | 'hidden'>()
    for (const id of list(l.left) ?? []) mine.set(id, 'left')
    for (const id of list(l.right) ?? []) mine.set(id, 'right')
    for (const id of list(l.hidden) ?? []) mine.set(id, 'hidden')
    for (const [id, f] of mine) if (!fate.has(id)) fate.set(id, f)
    for (const side of ['left', 'right'] as const) {
      for (const id of list(l[side]) ?? []) if (fate.get(id) === side && mine.get(id) === side) order[side].push(id)
    }
  }

  const specs = new Map<string, Spec>()
  for (const spec of contributed) {
    const id = str(spec?.id)
    if (id) specs.set(id, spec)
  }
  ;(config.buttons ?? []).forEach((spec, i) => {
    if (!spec || typeof spec !== 'object') return
    const command = str(spec.command)
    const id = str(spec.id) ?? (command ? slug(command) : `text-${i}`)
    specs.set(id, { ...specs.get(id), ...spec })
  })

  const buttons = new Map<string, Button>()
  for (const [id, spec] of specs) {
    if (fate.get(id) === 'hidden') continue
    const command = str(spec.command)
    const text = str(spec.text)
    const color = str(spec.color) ?? 'white'
    buttons.set(id, {
      id,
      // With neither a command nor text a button is an action: a plugin may answer the press, otherwise it does nothing.
      kind: command ? 'command' : text ? 'text' : 'action',
      value: command ?? text,
      icon: str(spec.icon),
      color,
      iconColor: str(spec.iconColor) ?? color,
      label: str(spec.label) ?? (command ? slug(command) : text ? text.slice(0, 20) : id),
    })
  }

  const named = (ids: string[]) => [...new Set(ids)].flatMap(id => (buttons.has(id) ? [buttons.get(id)!] : []))
  const leftNamed = named(order.left)
  const rightNamed = named(order.right)
  // Buttons nobody places go last on the left, in the order they were defined.
  const placed = new Set([...leftNamed, ...rightNamed].map(b => b.id))
  const rest = [...buttons.values()].filter(b => !placed.has(b.id))
  const layout = { left: [...leftNamed, ...rest], right: rightNamed, gap, paddingLeft, paddingRight, position }
  // Nothing left to show: the band hides.
  return layout.left.length + layout.right.length === 0 ? undefined : layout
}

// Puts the quickbar's own row first (top) or last (bottom) among the band's rows; the others keep their order.
export function placeRows<T extends { plugin: string }>(rows: readonly T[], me: string, position?: Position): T[] {
  if (!position) return [...rows]
  const mine = rows.filter(r => r.plugin === me)
  const others = rows.filter(r => r.plugin !== me)
  return position === 'top' ? [...mine, ...others] : [...others, ...mine]
}
