# Hotbar
A Claude Code plugin that adds one row of buttons above the prompt.
A button can run a slash command, send chats, toggle another plugin's band or trigger an action another plugin provides.
Buttons are laid out and shown per folder, as explained in the [configuration section](#configuration).

## Installing
Run the following commands in your claude code chat to add the marketplace and install the plugin:
```
/plugin marketplace add 0phoff/cc-hotbar
/plugin install hotbar@cc-hotbar
```

## Usage
Run `/hotbar` to hide the bar for the current session, and again to show it.

Buttons come from two places:
- Your own, defined in `~/.claude/hotbar.json`.
- Other plugins, which can define buttons by dropping a file in `~/.claude/hotbar.d/` (see [Contributing a button](#contributing-a-button-from-a-plugin)).

## Configuration
You can choose which buttons exist, where they sit (left or right, in what order, or hidden), how the row is spaced and positioned, and in which folders the bar shows at all.
This also applies to buttons contributed by other plugins: place one by listing its `id` in `left`, `right` or `hidden`.

Everything lives in `~/.claude/hotbar.json`:

```jsonc
{
  "buttons": [
    // Sends a chat message
    { "id": "review", "type": "chat", "action": "Review my last change", "icon": "✎", "iconColor": "cyan" },
    // Runs a slash command
    { "id": "status", "type": "command", "action": "/status", "label": "status" },
    // Hides or shows the ponytail plugin's band
    { "id": "ponytail", "type": "band", "action": "ponytail", "label": "ponytail band", "startHidden": true }
  ],
  "layout": {
    "show": true,             // Show the bar (false makes it opt-in per directory)
    "left": ["review"],       // Buttons on the left, in order
    "right": ["status"],      // Buttons on the right, in order
    "hidden": ["ponytail"],   // Buttons not shown
    "gap": 2,                 // Space between buttons
    "paddingLeft": 0,         // Space before the first button
    "paddingRight": 0,        // Space after the last button
    "position": "bottom"      // Row first (top) or closest to the prompt (bottom)
  },
  "directories": {
    // Overrides the settings above for /path/to/repo and everything beneath it
    "/path/to/repo": { "layout": { "show": true, "right": ["status", "ponytail"], "hidden": [] } }
  }
}
```

### Buttons
A button has a `type` (what a press does) and an `action` (what it needs):

| `type` | `action` | Runs |
| --- | --- | --- |
| `command` | a slash command, e.g. `/status` | when Claude is idle |
| `chat` | a message to send | when Claude is idle |
| `band` | a plugin name: hides or shows that plugin's band above the prompt | at once; kept for the session only |
| `function` | none: code in the plugin that contributed the button | at once |

- `id`, `label`, `icon`, `color` (white) and `iconColor` (defaults to `color`) are optional. The label defaults to the command, the message's first 20 characters, the plugin name, or the id.
- A button with no `type` does nothing. `function` is for plugins: you do not write it yourself.
- `startHidden` (band buttons): `true` starts the session with that band hidden, `false` shown, unset leaves it as it is. A press flips it; a restart resets it. It applies only while the bar and the button are shown.
- The hotbar never hides its own band.

### Layout
| Option | Effect |
| --- | --- |
| `left` / `right` | Button ids, in order. Buttons not named go last on the left, in the order defined. |
| `hidden` | Button ids not shown. |
| `gap`, `paddingLeft`, `paddingRight` | Cells or a size name. Defaults 0, 0, 0. |
| `position` | `top` or `bottom`: puts the hotbar's row first or last among the rows above the prompt (`bottom` is closest to the prompt). Unset, the engine decides. |

If the groups do not fit on one line, the right group wraps to its own line, still on the right.

### Per directory
- A directory entry applies to itself and everything beneath it. If several match, only the deepest one applies, and it does not inherit from the others.
- A directory entry inherits from the global layout only.
- `show`, `gap`, the padding and `position`: the directory's value replaces the global one. `show` defaults to `true`; `false` globally makes the bar opt-in, and a directory enables it with `"show": true`.
- Buttons, one by one: what the directory says about a button (in `left`, `right` or `hidden`) wins over the global layout. Buttons it does not mention follow the global layout. Placing a button that is hidden globally shows it there.
- Within one layout, `hidden` beats `right` beats `left`.
- All buttons hidden hides the bar.

## Contributing a button from a plugin
1. Write `~/.claude/hotbar.d/<plugin>.json`: `{ "id": "<plugin>", "label": "...", "icon": "..." }`. The button is a `function` unless the file gives another `type` and `action`.
2. Handle the press: `on('ui.press', { plugin: 'cc-hotbar', element: '<id>' }, ...)`, with no `next`, and do not await long work.

A contributed button carries no layout. Your config can override its label, icon and colours with the same `id`, but not what it does.

A full example, in the hooks module of a plugin called `my-plugin`:
```tsx
import type { Register } from 'claude-code'

export const register: Register = on => {
  // Offer the button to cc-hotbar (a file it reads); harmless when it is not installed.
  on('session.start', async ($, e, next) => {
    try {
      const file = `${await $.env.get('HOME')}/.claude/hotbar.d/my-plugin.json`
      await $.fs.write(file, JSON.stringify({ id: 'my-plugin', label: 'my-plugin', icon: '★' }))
    } catch {
      // No hotbar: nothing to do.
    }
    return next(e)
  })

  // A press on the button: answer without `next`, and do not await long work.
  on('ui.press', { plugin: 'cc-hotbar', element: 'my-plugin' }, async $ => {
    $.ui.toast('my-plugin button pressed')
    return { element: 'my-plugin' }
  })
}
```

## Plugins using hotbar
- [cc-multidiff](https://github.com/0phoff/cc-multidiff): `⎇ multidiff` toggles the changes pane.
- [cc-credit-status](https://github.com/0phoff/cc-credit-status): `↻ credit-status` refreshes the credit status.

## Development
Check every change with:

```
claude plugin validate .
claude plugin test .
```
