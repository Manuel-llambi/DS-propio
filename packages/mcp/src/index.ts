import { Hono } from 'hono';
import { mcpHandler, SERVER_NAME, SERVER_VERSION } from './mcp.js';
import { TOOL_NAMES } from './tools/index.js';

/**
 * The whole server. Vercel finds a default-exported Hono app at `src/index.ts` by convention, and
 * `vercel.json` sends every path to it. There is no auth middleware: the server is public and
 * read-only (OQ3).
 */
const app = new Hono();

/**
 * The MCP endpoint. `all` because the protocol uses POST for calls, and GET and DELETE for streams
 * and sessions; `/mcp/*` too because clients differ on the trailing segment.
 */
app.all('/mcp', (c) => mcpHandler(c.req.raw));
app.all('/mcp/*', (c) => mcpHandler(c.req.raw));

/** A human-readable manifest, the fastest way to see a deploy is live. Not part of MCP. */
app.get('/', (c) => {
  const origin = new URL(c.req.url).origin;
  return c.json({
    name: SERVER_NAME,
    version: SERVER_VERSION,
    description: 'Read-only MCP server for the design system: components, tokens, guidelines.',
    mcp_endpoint: `${origin}/mcp`,
    auth: 'none',
    tools: TOOL_NAMES,
  });
});

/** Liveness probe for uptime monitors. */
app.get('/health', (c) => c.json({ status: 'ok' }));

export default app;
