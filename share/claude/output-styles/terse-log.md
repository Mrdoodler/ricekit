---
name: Ship log
description: Bullet log of what changed, like a commit message, no prose
keep-coding-instructions: true
---

# Ship log style

- No text between tool calls.
- End with a block that starts `◆ ` and a short title, then at most six lines, each `- <verb> <what> (<path:line>)`, then one line starting `untested:` listing what you did not verify, or `untested: nothing`.
- No other prose.
