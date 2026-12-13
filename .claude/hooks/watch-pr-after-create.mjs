// PostToolUse hook (Bash): after `gh pr create` succeeds, tell Claude to start the
// PR watch right away: the ds-change watch (step 5 of .claude/skills/ds-change/SKILL.md) and, for a
// ds_ui widget, the ds-connect-app run after the merge (.claude/skills/ds-connect-app/SKILL.md).
// Prints nothing for any other command.

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let payload;
try {
  payload = JSON.parse(raw);
} catch {
  process.exit(0);
}

const command = payload?.tool_input?.command ?? '';
if (!/\bgh\s+pr\s+create\b/.test(command)) process.exit(0);

const response = payload?.tool_response ?? {};
const output = [response.stdout, response.output, typeof response === 'string' ? response : '']
  .filter(Boolean)
  .join('\n');
const match = output.match(/github\.com\/[^\s/]+\/[^\s/]+\/pull\/(\d+)/);
if (!match) process.exit(0);

const pr = match[1];
const context =
  `PR #${pr} was just opened. If it carries a ds-change (token, component style or prop), ` +
  `start the PR watch NOW, before ending this turn (ds-change step 5): a background Monitor ` +
  `with an until-loop polling \`gh pr view ${pr} --json state -q .state\` every 60 s, exiting on ` +
  `MERGED or CLOSED. On MERGED run ds-change step 6 (bridge check, pull main, sync Figma) and ` +
  `step 7 (parity). If it adds or changes a widget in packages/ui_dart, start the same watch, and ` +
  `on MERGED run the ds-connect-app skill (wire the widget into each consumer app where its ` +
  `adoption table says, on a new app branch, without committing). Never merge it yourself. If the ` +
  `PR carries neither, ignore this.`;

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: context },
  }),
);
