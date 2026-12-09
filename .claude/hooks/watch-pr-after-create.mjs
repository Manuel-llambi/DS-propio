// PostToolUse hook (Bash): after `gh pr create` succeeds, tell Claude to start the
// ds-change PR watch (step 5 of .claude/skills/ds-change/SKILL.md) right away.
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
  `step 7 (parity). Never merge it yourself. If the PR carries no ds-change, ignore this.`;

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: context },
  }),
);
