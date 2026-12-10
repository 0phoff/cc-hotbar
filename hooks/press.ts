import { atom, update } from 'claude-code'

import type { Button } from './resolve'

// The bands a quickbar button flipped since the session began (the opposite of their start state), held for the session only. Each file that uses it spells the reference.
const toggledBands = atom({ plugin: 'cc-quickbar', key: 'toggledBands' } as const, [] as string[])

// What a click does. A command runs as a slash command and chat is sent as a message; both wait for the turn to end,
// as the engine queues them. A band toggles another plugin's band at once. A function does nothing here: the plugin
// that contributed the button hooks the press itself.
export function press($: any, b: Button): () => void {
  return () => {
    const fail = (err: unknown) => $.ui.toast(`quickbar: ${b.label} failed: ${String(err)}`)
    if (!b.action) return
    if (b.type === 'command') {
      const [name, ...args] = b.action.replace(/^\//, '').split(/\s+/)
      $.command.run({ command: name, args: args.join(' ') }).catch(fail)
    } else if (b.type === 'chat') {
      $.prompt.submit({ text: b.action }).catch(fail)
    } else if (b.type === 'band') {
      const plugin = b.action
      void update($, toggledBands, list => (list.includes(plugin) ? list.filter(p => p !== plugin) : [...list, plugin]))
    }
  }
}
