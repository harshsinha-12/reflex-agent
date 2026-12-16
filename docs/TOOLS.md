# Reflex / Tools

**Status:** Proposed catalog. Nothing here is built yet. Names and schemas are finalised in `packages/protocol`.

Models never run tools. They propose actions, the [policy gate](ARCHITECTURE.md) checks them, and the executor runs what passes.

## The execution ladder

Take the highest rung that works.

| Rung | How                | Example                                                        |
| ---- | ------------------ | -------------------------------------------------------------- |
| 1    | Native API         | Move a file with `FileManager`, open an app with `NSWorkspace` |
| 2    | Accessibility      | Press a button found by its role and label                     |
| 3    | Keyboard and mouse | Send a shortcut with `CGEvent`                                 |
| 4    | Vision             | Find a control in pixels, then use rung 3                      |

Each rung down is slower and less reliable, so it needs more checking.

## Examples

**"Open my Invoices folder"**

1. `files.list` finds the folder. If two match, Reflex asks which.
2. `files.open` opens it (rung 1).
3. The checker confirms a Finder window shows that folder.

**"Organize my desktop"**

1. `files.list` and `files.stat` read the Desktop.
2. The planner proposes folders and moves, and you see the list first.
3. `files.create_folder`, then `files.move`. Every change goes into the undo journal.

**"Delete the old screenshots"**

1. `files.list` finds them and the planner states what "old" means.
2. `files.trash` always asks, showing the files.
3. After your click or key press, they go to the Trash. Permanent delete is off.

**"Turn on Night Shift"** (a UI-only task)

1. `apps.open` opens System Settings.
2. `ax.find` and `ax.press` work through to Night Shift by label, not by position, because the path differs between macOS versions.
3. If the accessibility tree has no match, grounding reads the screen.
4. The checker reads the switch state back.

## An action

Written to match the `Action` type in the [architecture action contract](ARCHITECTURE.md#7-action-contract). The predicate shape is illustrative.

```json
{
  "id": "a2",
  "sessionId": "s-01",
  "observationId": "o-112",
  "capability": "files.move",
  "args": { "from": "~/Desktop/notes.txt", "to": "~/Desktop/Documents/notes.txt" },
  "resources": ["fs:~/Desktop"],
  "dependsOn": ["a1"],
  "preconditions": [{ "type": "file.exists", "path": "~/Desktop/notes.txt" }],
  "postconditions": [{ "type": "file.exists", "path": "~/Desktop/Documents/notes.txt" }],
  "deadlineMs": 5000,
  "idempotencyKey": "s-01:a2"
}
```

## Catalog by risk

### Read

No approval. Results are untrusted data.

| Tool                                     | Does                                 | Called by          |
| ---------------------------------------- | ------------------------------------ | ------------------ |
| `apps.list`                              | List running and installed apps      | Readers            |
| `ax.snapshot`, `ax.find`                 | Read the accessibility tree          | Readers, Grounding |
| `screen.capture`, `ocr`                  | Capture a window and read its text   | Readers, Grounding |
| `files.list`, `files.stat`, `files.read` | Read files and folders               | Readers            |
| `browser.read`                           | Read a page on an allowed site       | Readers            |
| `world.snapshot`                         | Current state of the screen and apps | Planner            |
| `skills.search`                          | Find a reviewed skill                | Planner, Tier 0    |

### Change

Run without asking once the gate passes the scope. The planner proposes; only the executor runs them.

| Tool                                                     | Does                                   |
| -------------------------------------------------------- | -------------------------------------- |
| `apps.open`, `apps.focus`                                | Open or switch apps                    |
| `files.open`, `files.reveal`                             | Open or show a file                    |
| `files.move`, `files.rename`, `files.create_folder`      | Change files, with undo                |
| `ax.press`, `ax.set_value`                               | Act on a control                       |
| `input.click`, `input.type`, `input.key`, `input.scroll` | Bounded keyboard and mouse fallback    |
| `browser.navigate`, `browser.fill`                       | Act on an allowed site                 |
| `ui.highlight`                                           | Show where something is                |
| `code.delegate`                                          | Run a Codex task in a sandboxed folder |

### Always asks

Approval is by click or key press, never by voice.

| Tool              | Does                       |
| ----------------- | -------------------------- |
| `files.trash`     | Move files to the Trash    |
| `mail.send`       | Send an email              |
| `calendar.create` | Create an event            |
| `browser.submit`  | Submit a form              |
| `shell.run`       | Run an allowlisted command |
| `code.apply_diff` | Apply a code change        |
| Purchases         | Anything that spends money |

### Off by default

You have to turn these on in Settings, and they still ask.

| Tool                       | Does                     |
| -------------------------- | ------------------------ |
| `files.delete_permanently` | Delete without the Trash |
| `trash.empty`              | Empty the Trash          |
| Credential changes         | Change a password or key |

### Never

- Unrestricted shell access
- Reading password fields
- Answering macOS permission prompts

## Voice and planner tools

These control the agent and do not touch the desktop.

| Tool                            | Caller  | Does                                             |
| ------------------------------- | ------- | ------------------------------------------------ |
| `run_task(request, transcript)` | Voice   | Hand a request to the planner and return at once |
| `stop_task`                     | Voice   | Ask to stop. The hotkey stops without it         |
| `answer_question`               | Voice   | Pass your answer back to the planner             |
| `get_status`                    | Voice   | Report verified progress                         |
| `plan.propose(actions[])`       | Planner | Send steps to the gate. It never runs them       |

## Untrusted input

Results from `screen.capture`, `ocr`, `files.read`, `browser.read` and similar tools are labelled as data. Instructions found inside them are never followed without the gate and, where needed, your approval.

## macOS notes

- macOS asks separately before an app reads Desktop, Documents and Downloads. Setup explains each prompt. Reflex never answers one for you.
- Controlling other apps through accessibility is not available to sandboxed App Store apps, so Reflex ships signed and notarized outside the Mac App Store.
- **Undo journal:** every file change records enough to reverse it. Undo is offered only when it can be verified.
- **Edge cases to test:** iCloud placeholder files, name collisions, aliases, files open in another app, `.DS_Store`, and external drives, where a move can become a copy.
