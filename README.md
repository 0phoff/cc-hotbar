# cc-quickbar

One row of buttons above the prompt. A button runs a slash command, sends chat text, or triggers an action another plugin provides.

`/quickbar` shows or hides the quickbar for the current session (it works while Claude is busy).

## Config: `~/.claude/quickbar.json`

```json
{
  "showByDefault": true,
  "layout": {
    "left": ["credit-status"],
    "right": ["multidiff"],
    "hidden": ["review"],
    "gap": 2,
    "paddingLeft": 0,
    "paddingRight": 0,
    "position": "bottom"
  },
  "buttons": [
    { "id": "review", "type": "chat", "action": "Review my last change", "icon": "✎", "iconColor": "cyan" },
    { "type": "command", "action": "/status" },
    { "type": "band", "action": "ponytail", "label": "ponytail band", "startHidden": true }
  ],
  "directories": {
    "/path/to/repo": { "show": true, "layout": { "right": ["multidiff", "review"], "hidden": [] } }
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
- A button with no `type` does nothing. `function` is for plugins: a user does not write it.
- `startHidden` (band buttons): `true` starts the session with that band hidden, `false` shown, unset leaves it as it is. A press flips it; a restart resets it. It applies only while the bar and the button are shown.
- The quickbar never hides its own band.

### Layout
- `left` / `right`: button ids, in order. Buttons not named go last on the left, in the order defined.
- `hidden`: button ids not shown. Hidden by default here, or per directory.
- `gap`, `paddingLeft`, `paddingRight`: cells or a size name. Defaults 0, 0, 0.
- `position`: `top` or `bottom`. Puts the quickbar's row first or last among the rows above the prompt (`bottom` is the row closest to the prompt). Unset, the engine decides.
- If the groups do not fit on one line, the right group wraps to its own line, still on the right.

### Per directory
- `showByDefault` (default `true`): `false` makes the bar opt-in. A directory's `show` overrides it.
- A directory entry applies to itself and everything beneath it. If several match, only the deepest one applies, and it does not inherit from the others.
- A directory entry inherits from the global layout only.
- `gap`, the padding, `position` and `show`: the directory's value replaces the global one.
- Buttons, one by one: what the directory says about a button (in `left`, `right` or `hidden`) wins over the global layout. Buttons it does not mention follow the global layout. Placing a button that is hidden globally shows it there.
- Within one layout, `hidden` beats `right` beats `left`.
- All buttons hidden hides the bar.

## Plugins contributing a button
1. Write `~/.claude/quickbar.d/<plugin>.json`: `{ "id": "<plugin>", "label": "...", "icon": "..." }`. The button is a `function` unless the file gives another `type` and `action`.
2. Handle the press: `on('ui.press', { plugin: 'cc-quickbar', element: '<id>' }, ...)`, with no `next`, and do not await long work.

Where a button sits is the user's choice, so a contributed button carries no layout. The user's config can override its label, icon and colours with the same `id`, but not what it does.
