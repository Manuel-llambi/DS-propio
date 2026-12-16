import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { listComponents } from '../data/components.js';
import { MAX_INPUT } from '../data/errors.js';
import { guard } from '../lib/result.js';

export function registerListComponents(server: McpServer): void {
  server.registerTool(
    'list_components',
    {
      description:
        'List what the React component library exports, one entry per module: its components, ' +
        'the import line, whether it is styled and whether it is in Figma. Call first when you do ' +
        'not know the exact name of a component; then call get_component.',
      inputSchema: {
        query: z
          .string()
          .max(MAX_INPUT)
          .optional()
          .describe(
            'Case-insensitive substring over module names and component names; at most ' +
              `${MAX_INPUT} characters. Blank is the same as no query`,
          ),
        limit: z.number().int().min(1).max(100).default(100).describe('Max modules returned'),
      },
    },
    async ({ query, limit }) => guard(() => listComponents(query, limit)),
  );
}
