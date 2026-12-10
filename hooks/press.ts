import type { Button } from './resolve'

// What a click does. A command runs as a slash command (it waits for the turn to end, as the engine queues it);
// text is sent as a chat message. An action does nothing here: the plugin that contributed it hooks the press itself.
export function press($: any, b: Button): () => void {
  return () => {
    const fail = (err: unknown) => $.ui.toast(`quickbar: ${b.label} failed: ${String(err)}`)
    if (b.kind === 'command') {
      const [name, ...args] = b.value!.replace(/^\//, '').split(/\s+/)
      $.command.run({ command: name, args: args.join(' ') }).catch(fail)
    } else if (b.kind === 'text') {
      $.prompt.submit({ text: b.value! }).catch(fail)
    }
  }
}
