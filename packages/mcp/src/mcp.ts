import { createMcpHandler } from 'mcp-handler';
import pkg from '../package.json' with { type: 'json' };
import { bundle } from './data/bundle.js';
import { registerTools } from './tools/index.js';

const scope = bundle.config.scope;

/** `@ds/mcp`: the package name, read from the bundled ds.config.json so a rebrand moves it. */
export const SERVER_NAME = `${scope}/mcp`;
export const SERVER_VERSION = pkg.version;

/**
 * Server instructions, sent to the client on `initialize` (the text agreed in the design spec).
 * The scope is read from the bundle, so `pnpm init-ds` renames it with everything else.
 */
export const INSTRUCTIONS = `This server is the source of truth for the ${scope} design system: its React components (${scope}/react),
its design tokens, its design guidelines and its decision records. Everything it returns is read
from artifacts the design system checks in CI. If it does not record something, it says so; do not
fill the gap with a guess.

When writing or changing UI that uses the design system:
1. If you do not know the exact component, call list_components.
2. Before using a component, call get_component. Use only the props it lists, with the types and
   defaults it gives; props with origin "ds" are the design system's own and come first. Import
   from the line it returns. Its style summary names the tokens each part uses; ask for
   include: ["style"] (optionally with part and state) only when you need the exact cell.
3. Never hardcode a colour, length, radius, shadow, font value, duration, opacity or z-index. Call
   search_tokens and write the returned \`use\` value (a CSS custom property). For colour, prefer a
   semantic token over a primitive.
4. Before returning UI code, call validate_usage on it and fix every error it reports. Report any
   off-scale warning to the user instead of silently picking a token.

When designing or reviewing a screen, call get_guideline without a topic, start with
design/design-priorities, and cite principles as <record>/DRn. When asked why the system works a
certain way, look for the decision with get_guideline (topics prefixed adr/). Check each
record's status: only an Accepted decision is mechanized in code; a Draft can still change, and a
superseded one no longer applies. Most decision records are written in Spanish.

This server covers React and the tokens only. It does not cover the Flutter widgets.`;

/**
 * The MCP handler: stateless Streamable HTTP, a standard Request in and a standard Response out,
 * which is what Hono hands over as `c.req.raw`. Stateless matters on Vercel, where each request
 * may reach another instance.
 */
export const mcpHandler = createMcpHandler(
  (server) => {
    registerTools(server);
  },
  {
    serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
    instructions: INSTRUCTIONS,
  },
  {
    // Hono mounts the routes at /mcp, so the handler reads paths from the app root.
    basePath: '/',
    maxDuration: 60,
    // Streamable HTTP only. The SSE transport would need Redis, and this server reads no
    // environment variable (OQ3).
    disableSse: true,
  },
);
