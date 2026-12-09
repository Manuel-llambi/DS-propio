# .claude/hooks

Claude Code hooks for this repo, registered in [`../settings.json`](../settings.json). The harness
runs them, so they hold even when the model forgets a skill step.

| Hook                        | Event               | Does                                                                                                                                                                 |
| --------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `watch-pr-after-create.mjs` | `PostToolUse`, Bash | After a successful `gh pr create`, tells Claude to start the PR watch of [`ds-change`](../skills/ds-change/SKILL.md) (step 5), so Figma syncs once the PR is merged. |

A hook added or changed mid-session is picked up after a restart or a visit to `/hooks`.
