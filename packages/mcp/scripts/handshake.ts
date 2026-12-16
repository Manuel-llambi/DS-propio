/**
 * A minimal MCP client over Streamable HTTP, shared by `pnpm --filter @ds/mcp check` and the
 * handshake test: initialize -> notifications/initialized -> tools/list -> tools/call. It sends no
 * Authorization header, ever: the server is public (OQ3), and the test proves it needs none.
 */

export type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export interface ToolCallResult {
  content: { type: string; text: string }[];
  isError?: boolean;
}

export interface McpClient {
  initialize(): Promise<{
    serverInfo: { name: string; version: string };
    instructions?: string;
    protocolVersion: string;
  }>;
  listTools(): Promise<{ name: string; description: string; inputSchema: unknown }[]>;
  callTool(name: string, args: Record<string, unknown>): Promise<ToolCallResult>;
}

/** Pull the JSON-RPC message out of an SSE body: the line that starts `data:`. */
function parseSse(raw: string): unknown {
  const line = raw.split('\n').find((l) => l.startsWith('data:'));
  return line ? JSON.parse(line.slice(5).trim()) : null;
}

export function connect(endpoint: string, fetchFn: Fetch = fetch): McpClient {
  let sessionId = '';
  let nextId = 1;

  /**
   * One JSON-RPC message. Accept lists both JSON and SSE: a Streamable HTTP server may answer
   * either way, and omitting one is the usual cause of a 406.
   */
  async function rpc(method: string, params: Record<string, unknown> = {}, notify = false) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    };
    if (sessionId) headers['mcp-session-id'] = sessionId;
    const id = notify ? undefined : nextId++;
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(id !== undefined && { id }) }),
    });
    const assigned = res.headers.get('mcp-session-id');
    if (assigned) sessionId = assigned;
    if (!res.ok) throw new Error(`${method} -> HTTP ${res.status} ${await res.text()}`);
    if (notify) return null;
    const raw = await res.text();
    const payload = (
      res.headers.get('content-type')?.includes('text/event-stream')
        ? parseSse(raw)
        : JSON.parse(raw)
    ) as { result?: unknown; error?: { code: number; message: string } } | null;
    if (payload?.error)
      throw new Error(
        `${method} -> JSON-RPC error ${payload.error.code}: ${payload.error.message}`,
      );
    return payload?.result;
  }

  return {
    async initialize() {
      const result = await rpc('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'ds-mcp-check', version: '1.0.0' },
      });
      await rpc('notifications/initialized', {}, true);
      return result as Awaited<ReturnType<McpClient['initialize']>>;
    },
    async listTools() {
      const result = (await rpc('tools/list')) as {
        tools: Awaited<ReturnType<McpClient['listTools']>>;
      };
      return result.tools;
    },
    async callTool(name, args) {
      return (await rpc('tools/call', { name, arguments: args })) as ToolCallResult;
    },
  };
}

/** One call per tool, on real data: what `check` prints and the handshake test asserts. */
export const SAMPLE_CALLS: { name: string; args: Record<string, unknown> }[] = [
  { name: 'list_components', args: { query: 'button' } },
  { name: 'get_component', args: { name: 'Button' } },
  {
    name: 'get_component',
    args: { name: 'Button', include: ['style'], part: 'root', state: 'hover' },
  },
  { name: 'search_tokens', args: { query: 'brand' } },
  { name: 'search_tokens', args: { query: '#ff8a2b', theme: 'light' } },
  { name: 'get_guideline', args: {} },
  { name: 'get_guideline', args: { topic: 'adr/0018' } },
  {
    name: 'validate_usage',
    args: { code: '.card { color: #ff8a2b; padding: 16px; gap: var(--ds-spacing-15); }' },
  },
];
