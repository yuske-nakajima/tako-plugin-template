---
name: example
description: Use when the user asks to show a message in a view, or to point at something in the example plugin's pane.
---

# example

- To show a message in the conversation, call the `show_message` tool with `text`.
- To point at a part of the pane, call `mcp__tako__point` with the plugin `example`. This tool exists only in tako. The targets are:

| Target | What it is |
| --- | --- |
| `session` | The session open in tako |
| `pointing` | The explanation of pointing |
