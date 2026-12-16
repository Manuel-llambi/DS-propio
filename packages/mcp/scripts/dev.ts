/**
 * Local dev server: the same Hono app Vercel runs, on plain Node, with no Vercel account and no
 * environment variables (the server reads none, OQ3). PORT overrides the default 3000.
 */
import { serve } from '@hono/node-server';
import app from '../src/index.js';

const port = Number(process.env.PORT ?? 3000);

serve({ fetch: app.fetch, port }, (info) => {
  const base = `http://localhost:${info.port}`;
  console.log(`\n  ${base}          landing page`);
  console.log(`  ${base}/mcp      MCP endpoint`);
  console.log(`\n  Verify it works:  pnpm --filter @ds/mcp check\n`);
});
