# cc-quickbar

One row of buttons above the prompt. A button runs a slash command, sends chat text, or triggers an action another plugin provides.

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
    { "id": "review", "label": "review", "icon": "✎", "color": "white", "iconColor": "cyan", "text": "Review my last change" },
    { "command": "/status" }
  ],
  "directories": {
    "/path/to/repo": { "show": true, "layout": { "right": ["multidiff", "review"], "hidden": [] } }
  }
}
```

### Buttons
- All fields are optional: `id`, `label`, `icon`, `color` (white), `iconColor` (defaults to `color`), `command`, `text`.
- A button with neither `command` nor `text` does nothing, unless a plugin answers its press.
- A slash command waits for the agent to finish. An action (plugin code) does not.

### Layout
- `left` / `right`: button ids, in order. Buttons not named go last on the left, in the order defined.
- `hidden`: button ids not shown. Hidden by default here, or per directory.
- `gap`, `paddingLeft`, `paddingRight`: cells or a size name. Defaults 1, 0, 0.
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
1. Write `~/.claude/quickbar.d/<plugin>.json`: `{ "id": "<plugin>", "label": "...", "icon": "..." }`.
2. Handle the press: `on('ui.press', { plugin: 'cc-quickbar', element: '<id>' }, ...)`, with no `next`, and do not await long work.

Where a button sits is the user's choice, so a contributed button carries no layout. The user's config can override its label, icon and colours with the same `id`.
