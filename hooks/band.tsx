import { atom, read } from 'claude-code'

import { load } from './load'
import { press } from './press'
import { resolve } from './resolve'
import type { Button as Spec } from './resolve'

// Whether the person hid the quickbar with /quickbar, held for the session only. Each file that uses it spells the reference.
const hidden = atom({ plugin: 'cc-quickbar', key: 'hidden' } as const, false)

// The quickbar row: left buttons and right buttons beside whatever the other plugins drew, or nothing when none apply.
export async function band($: any, e: any, next: (e: any) => Promise<any>) {
  const below = await next(e)
  if (e.props.hasSurvey || (await read($, hidden))) return below
  const { config, contributed } = await load($)
  const layout = resolve(config, contributed, await $.session.cwd())
  if (!layout) return below

  const { Box, Button, Text } = $.ui.resolve(e)
  const group = (buttons: Spec[], props: Record<string, unknown>) =>
    buttons.length === 0 ? null : (
      <Box flexDirection="row" flexWrap="wrap" columnGap={layout.gap} {...props}>
        {buttons.map(b => (
          <Box key={b.id} flexShrink={0}>
            <Button key={b.id} plain onPress={press($, b)}>
              <Text bold color={b.color}>{b.icon ? <Text bold color={b.iconColor}>{b.icon} </Text> : null}{b.label}</Text>
            </Button>
          </Box>
        ))}
      </Box>
    )
  // The right group takes the space the left leaves and pushes its buttons to the edge; if both do not fit
  // on a line it wraps to the next one, still on the right.
  return (
    <Box flexDirection="row">
      {below}
      <Box flexDirection="row" flexWrap="wrap" flexGrow={1} flexShrink={1} paddingLeft={layout.paddingLeft} paddingRight={layout.paddingRight}>
        {group(layout.left, { flexShrink: 1 })}
        {group(layout.right, { flexGrow: 1, justifyContent: 'flex-end' })}
      </Box>
    </Box>
  )
}
