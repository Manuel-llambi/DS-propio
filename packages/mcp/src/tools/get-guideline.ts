import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { MAX_INPUT } from '../data/errors.js';
import { getGuideline, listGuidelines } from '../data/guidelines.js';
import { guard } from '../lib/result.js';

export function registerGetGuideline(server: McpServer): void {
  server.registerTool(
    'get_guideline',
    {
      description:
        'Read the design direction (design/… topics) or a decision record (adr/… topics, most ' +
        'in Spanish), as committed, with its status. Without topic, list every topic. Call ' +
        'before designing or reviewing a screen (start with design/design-priorities), and when ' +
        'a question is "why" rather than "what".',
      inputSchema: {
        topic: z
          .string()
          .max(MAX_INPUT)
          .optional()
          .describe(
            `design/consistency, consistency, adr/0014 or 0014; at most ${MAX_INPUT} characters. ` +
              'Omit to list every topic',
          ),
      },
    },
    async ({ topic }) =>
      guard(() => (topic === undefined || !topic.trim() ? listGuidelines() : getGuideline(topic))),
  );
}
