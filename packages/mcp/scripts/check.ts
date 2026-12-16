/**
 * MCP handshake checker. Speaks the real protocol against a running server and prints what a
 * client sees: initialize -> tools/list -> one tools/call per tool, on real data. No token, no
 * Authorization header: the server is public (OQ3).
 *
 *   pnpm --filter @ds/mcp check                                   # local (localhost:3000)
 *   pnpm --filter @ds/mcp check -- https://your-app.vercel.app    # deployed
 */
import { connect, SAMPLE_CALLS } from './handshake.js';

const baseUrl = (process.argv.slice(2).find((a) => a !== '--') ?? 'http://localhost:3000').replace(
  /\/$/,
  '',
);
const endpoint = `${baseUrl}/mcp`;
const indent = (text: string, max = 40) => {
  const lines = text.split('\n');
  const shown = lines.slice(0, max).map((l) => `                 ${l}`);
  if (lines.length > max) shown.push(`                 … ${lines.length - max} more line(s)`);
  return shown.join('\n');
};

async function main() {
  console.log(`\nChecking ${endpoint} (no Authorization header)\n`);
  const client = connect(endpoint);

  const init = await client.initialize();
  console.log(`initialize    ok  ${init.serverInfo.name} v${init.serverInfo.version}`);
  if (init.instructions) console.log(`instructions  ok  ${init.instructions.split('\n')[0]} …`);

  const tools = await client.listTools();
  console.log(`tools/list    ok  ${tools.length} tool(s)`);
  for (const t of tools)
    console.log(`                 - ${t.name} — ${t.description.slice(0, 70)}…`);

  for (const { name, args } of SAMPLE_CALLS) {
    const result = await client.callTool(name, args);
    if (result.isError) throw new Error(`${name} returned an error: ${result.content[0]?.text}`);
    console.log(`\ntools/call    ok  ${name} ${JSON.stringify(args)}`);
    console.log(indent(result.content[0]?.text ?? ''));
  }
  console.log('\nAll checks passed.\n');
}

main().catch((e: Error) => {
  console.error(`\nfailed: ${e.message}\n`);
  console.error('Is the server running?  pnpm --filter @ds/mcp dev\n');
  process.exit(1);
});
