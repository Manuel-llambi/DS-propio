import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { THEMES } from '../data/tokens.js';
import { MAX_CODE, validateUsage } from '../data/validate.js';
import { guard } from '../lib/result.js';

export function registerValidateUsage(server: McpServer): void {
  server.registerTool(
    'validate_usage',
    {
      description:
        'Scan CSS, a CSS Module or the literal values of TSX style={{ … }} objects for ' +
        'hardcoded design values that a token carries, and for token references that do not ' +
        'exist. Call on every piece of UI code before returning it, and fix every error. It does ' +
        'not read Tailwind, CSS-in-JS or SCSS, and does not check JSX props.',
      inputSchema: {
        code: z.string().max(MAX_CODE).describe(`The snippet, at most ${MAX_CODE} characters`),
        language: z
          .enum(['css', 'tsx', 'auto'])
          .default('auto')
          .describe('How to read the snippet; auto tells TSX from CSS'),
        theme: z
          .enum(THEMES)
          .default('light')
          .describe('Which theme a hardcoded colour is matched against'),
      },
    },
    async (args) => guard(() => validateUsage(args)),
  );
}
