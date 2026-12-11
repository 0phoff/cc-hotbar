import { expect, test } from 'claude-code/testing'
import { hiddenBands, placeRows, resolve } from './resolve'
import type { Config } from './resolve'

const cwd = '/work/api/sub'
const ids = (b: { id: string }[] | undefined) => b?.map(x => x.id)
const btn = (c: string) => ({ type: 'command' as const, action: `/${c}` })
const base: Config = { buttons: [btn('a'), btn('b'), btn('c')] }

test('defaults: white, no icon, left, gap 0, label from command', () => {
  const l = resolve({ buttons: [{ type: 'command', action: '/credit-status --x' }] }, [], cwd)!
  expect(l.left[0]).toMatchObject({ id: 'credit-status', label: 'credit-status', color: 'white', type: 'command', icon: undefined })
  expect(l).toMatchObject({ right: [], gap: 0, paddingLeft: 0, paddingRight: 0 })
})

test('a button with nothing to do is kept and does nothing', () => {
  expect(resolve({ buttons: [{ id: 'idle' }] }, [], cwd)!.left[0]).toMatchObject({ id: 'idle', type: 'none' })
})

test('contributed buttons are functions; config overrides their look; iconColor falls back to color', () => {
  const b = resolve({ buttons: [{ id: 'md', color: 'red' }] }, [{ id: 'md', label: 'multidiff', icon: '⎇' }], cwd)!.left[0]
  expect(b).toMatchObject({ type: 'function', label: 'multidiff', icon: '⎇', color: 'red', iconColor: 'red' })
  expect(resolve({ buttons: [{ type: 'command', action: '/a', iconColor: 'blue' }] }, [], cwd)!.left[0].iconColor).toBe('blue')
})

test('layout places and orders; unlisted go last on the left', () => {
  const l = resolve({ ...base, layout: { left: ['c'], right: ['b', 'a'] } }, [], cwd)!
  expect([ids(l.left), ids(l.right)]).toEqual([['c'], ['b', 'a']])
  const m = resolve({ ...base, layout: { right: ['a'], left: ['c'] } }, [], cwd)!
  expect([ids(m.left), ids(m.right)]).toEqual([['c', 'b'], ['a']])
})

test('hidden in the global layout; all hidden hides the band', () => {
  expect(ids(resolve({ ...base, layout: { hidden: ['a'] } }, [], cwd)!.left)).toEqual(['b', 'c'])
  expect(resolve({ ...base, layout: { hidden: ['a', 'b', 'c'] } }, [], cwd)).toBeUndefined()
})

test('show: opt-out shows, opt-in hides until a directory enables it', () => {
  expect(resolve({ ...base, layout: { show: false } }, [], cwd)).toBeUndefined()
  expect(resolve({ ...base, layout: { show: false }, directories: { '/work/': { layout: { show: true } } } }, [], cwd)).toBeDefined()
  expect(resolve({ ...base, directories: { '/work': { layout: { show: false } } } }, [], cwd)).toBeUndefined()
  expect(resolve({ ...base, directories: { '/workshop': { layout: { show: false } } } }, [], cwd)).toBeDefined()
})

test('a directory inherits global, and what it mentions about a button wins', () => {
  const c: Config = {
    ...base,
    layout: { left: ['a'], right: ['b'], hidden: ['c'], gap: 3 },
    directories: {
      '/x': { layout: { right: ['a'] } },
      '/y': { layout: { left: ['b'] } },
      '/z': { layout: { hidden: ['a'], left: ['c'] } },
    },
  }
  const at = (dir: string) => {
    const l = resolve(c, [], dir)!
    return [ids(l.left), ids(l.right)]
  }
  expect(at('/elsewhere')).toEqual([['a'], ['b']])
  // right in global, left in the folder: left. Global left a moved to the right by the folder.
  expect(at('/x')).toEqual([[], ['a', 'b']])
  expect(at('/y')).toEqual([['b', 'a'], []])
  // hidden in the folder wins; placing a globally hidden button shows it.
  expect(at('/z')).toEqual([['c'], ['b']])
})

test('a directory covers its subdirectories but never inherits from a parent directory', () => {
  const c: Config = {
    ...base,
    layout: { gap: 3 },
    directories: {
      '/work': { layout: { hidden: ['c'], paddingLeft: 1 } },
      '/work/api': { layout: { right: ['a'], gap: 1 } },
    },
  }
  const deep = resolve(c, [], '/work/api/sub')!
  expect([ids(deep.left), ids(deep.right)]).toEqual([['b', 'c'], ['a']])
  expect(deep).toMatchObject({ gap: 1, paddingLeft: 0 })
  for (const dir of ['/work', '/work/web']) {
    const l = resolve(c, [], dir)!
    expect(ids(l.left)).toEqual(['a', 'b'])
    expect(l).toMatchObject({ gap: 3, paddingLeft: 1 })
  }
})

test('position: global, replaced by a directory, ignored when invalid', () => {
  const c: Config = { ...base, layout: { position: 'top' }, directories: { '/x': { layout: { position: 'bottom' } }, '/y': { layout: { position: 'sideways' as never } } } }
  expect(resolve(c, [], '/elsewhere')!.position).toBe('top')
  expect(resolve(c, [], '/x')!.position).toBe('bottom')
  expect(resolve(c, [], '/y')!.position).toBe('top')
  expect(resolve(base, [], '/x')!.position).toBeUndefined()
})

test('placeRows moves only the hotbar row', () => {
  const rows = [{ plugin: 'a' }, { plugin: 'me' }, { plugin: 'b' }]
  expect(placeRows(rows, 'me', 'top').map(r => r.plugin)).toEqual(['me', 'a', 'b'])
  expect(placeRows(rows, 'me', 'bottom').map(r => r.plugin)).toEqual(['a', 'b', 'me'])
  expect(placeRows(rows, 'me').map(r => r.plugin)).toEqual(['a', 'me', 'b'])
})

test('types: labels, and the user cannot change what a plugin button does', () => {
  const l = resolve({ buttons: [{ type: 'band', action: 'ponytail' }, { type: 'chat', action: 'Review my last change please' }, { id: 'md', type: 'command', action: '/x', label: 'diffs' }] }, [{ id: 'md', icon: '⎇' }], cwd)!
  expect(l.left.map(b => [b.id, b.type, b.label])).toEqual([
    ['md', 'function', 'diffs'],
    ['button-0', 'band', 'ponytail'],
    ['button-1', 'chat', 'Review my last chang'],
  ])
  expect(l.left[0].action).toBeUndefined()
})

test('band start state: true hides, false and unset leave it shown, a press flips it', () => {
  const l = resolve({ buttons: [
    { id: 'p', type: 'band', action: 'ponytail', startHidden: true },
    { id: 'q', type: 'band', action: 'other', startHidden: false },
    { id: 'r', type: 'band', action: 'third' },
  ] }, [], cwd)!
  const bs = l.left
  expect([...hiddenBands(bs, [])]).toEqual(['ponytail'])
  expect([...hiddenBands(bs, ['ponytail'])]).toEqual([])
  expect([...hiddenBands(bs, ['other', 'third'])].sort()).toEqual(['ponytail', 'other', 'third'].sort())
})
