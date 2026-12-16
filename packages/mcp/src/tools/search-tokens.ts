import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { MAX_INPUT } from '../data/errors.js';
import { CATEGORIES, searchTokens, THEMES } from '../data/tokens.js';
import { guard } from '../lib/result.js';

export function registerSearchTokens(server: McpServer): void {
  server.registerTool(
    'search_tokens',
    {
      description:
        'Find design tokens by path or by value, and get the CSS custom property to write ' +
        '(`use`). Call whenever a style needs a colour, length, radius, shadow, duration or any ' +
        'other design value, instead of hardcoding it. Semantic colour is listed first.',
      inputSchema: {
        query: z
          .string()
          .trim()
          .min(1)
          .max(MAX_INPUT)
          .describe(
            'Substring of a token path (brand, spacing.1), or a value: a hex (#ff8a2b), a ' +
              `length (16px, 1rem), a duration (150ms) or a number (700); not blank, at most ${MAX_INPUT} characters`,
          ),
        category: z.enum(CATEGORIES).optional().describe('Only tokens of this top-level group'),
        tier: z
          .enum(['semantic', 'primitive'])
          .optional()
          .describe('Colour only (ADR 0008): semantic roles or primitives; default both'),
        theme: z
          .enum(THEMES)
          .optional()
          .describe('Resolve semantic colour for one theme; default both'),
        limit: z.number().int().min(1).max(50).default(20).describe('Max tokens returned'),
      },
    },
    async (args) => guard(() => searchTokens(args)),
  );
}
