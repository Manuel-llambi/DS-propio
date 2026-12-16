import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerGetComponent } from './get-component.js';
import { registerGetGuideline } from './get-guideline.js';
import { registerListComponents } from './list-components.js';
import { registerSearchTokens } from './search-tokens.js';
import { registerValidateUsage } from './validate-usage.js';

/**
 * The tool registry. The set is fixed by the design spec (ADR 0018, rule 4): adding, removing or
 * renaming a tool changes a public contract and is reviewed as an API change. Names are snake_case,
 * verb first (OQ4).
 */
export const TOOL_NAMES = [
  'list_components',
  'get_component',
  'search_tokens',
  'get_guideline',
  'validate_usage',
] as const;

export function registerTools(server: McpServer): void {
  registerListComponents(server);
  registerGetComponent(server);
  registerSearchTokens(server);
  registerGetGuideline(server);
  registerValidateUsage(server);
}
