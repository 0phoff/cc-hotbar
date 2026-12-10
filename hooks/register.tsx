import type { Register } from 'claude-code'

import { band } from './band'

export const register: Register = on => {
  on('ui.render', { component: 'AbovePrompt' }, band)
}
