import { atom, update } from 'claude-code'
import type { Register } from 'claude-code'

import { band } from './band'
import { rows } from './rows'

// Whether the person hid the hotbar with /hotbar, held for the session only. Each file that uses it spells the reference.
const hidden = atom({ plugin: 'cc-hotbar', key: 'hidden' } as const, false)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // immediate: it works while Claude is busy.
    await $.command.register({ name: 'hotbar', description: 'Show or hide the hotbar for this session', immediate: true })
    return next(e)
  })
  on('command.run', { command: 'hotbar' }, async $ => ({ text: (await update($, hidden, h => !h)) ? 'Hotbar hidden.' : 'Hotbar shown.' }))
  on('ui.render', { component: 'AbovePrompt' }, band)
  on('ui.render', { component: 'AbovePromptList' }, rows)
}
