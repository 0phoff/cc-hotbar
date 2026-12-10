import type { Register } from 'claude-code'

import { band } from './band'
import { rows } from './rows'

export const register: Register = on => {
  on('ui.render', { component: 'AbovePrompt' }, band)
  on('ui.render', { component: 'AbovePromptList' }, rows)
}
