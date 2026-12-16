import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getComponent, INCLUDE } from '../data/components.js';
import { MAX_INPUT } from '../data/errors.js';
import { guard } from '../lib/result.js';

export function registerGetComponent(server: McpServer): void {
  server.registerTool(
    'get_component',
    {
      description:
        'Everything recorded about one component module: its props (own props, origin "ds", ' +
        'first), the tokens each part uses, its Figma node and its import line. Call before ' +
        'writing any UI that uses the component. The full style contract is returned only with ' +
        'include: ["style"], optionally filtered by part and state.',
      inputSchema: {
        name: z
          .string()
          .min(1)
          .max(MAX_INPUT)
          .describe(
            'A module (button, alert-dialog), its export (Button, AlertDialog) or one component ' +
              `(Accordion.Trigger); case-insensitive; at most ${MAX_INPUT} characters`,
          ),
        include: z
          .array(z.enum(INCLUDE))
          .min(1)
          .optional()
          .describe(
            'Sections to return; default ["props", "summary", "figma"]. "style" is the full ' +
              'style contract and is returned only when asked for',
          ),
        part: z
          .string()
          .max(MAX_INPUT)
          .optional()
          .describe(
            'With "style" in include: only the cells of this part (root, popup, item…); at most ' +
              `${MAX_INPUT} characters`,
          ),
        state: z
          .string()
          .max(MAX_INPUT)
          .optional()
          .describe(
            'With "style" in include: only the cells whose state includes it (hover, ' +
              `disabled…); "default" selects the cells with no state; at most ${MAX_INPUT} characters`,
          ),
      },
    },
    async (args) => guard(() => getComponent(args)),
  );
}
