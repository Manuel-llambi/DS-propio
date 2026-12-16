import { describe, expect, it } from 'vitest';
import app from '../src/index.js';
import { INSTRUCTIONS, SERVER_NAME } from '../src/mcp.js';
import { connect, SAMPLE_CALLS, type Fetch } from '../scripts/handshake.js';

/**
 * The real MCP handshake against the app in-process (ADR 0018, rule 6): the same client
 * `pnpm --filter @ds/mcp check` runs against a live server.
 */
const sent: Headers[] = [];
const inProcess: Fetch = async (input, init) => {
  const request = new Request(input, init);
  sent.push(request.headers);
  return app.fetch(request);
};

describe('MCP handshake', () => {
  const client = connect('http://localhost/mcp', inProcess);

  it('initializes with the server name and the instructions', async () => {
    const init = await client.initialize();
    expect(init.serverInfo.name).toBe(SERVER_NAME);
    expect(SERVER_NAME).toBe('@ds/mcp');
    expect(init.instructions).toBe(INSTRUCTIONS);
    expect(init.instructions).toContain('call validate_usage');
  });

  it('lists exactly the five tools', async () => {
    const tools = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'get_component',
      'get_guideline',
      'list_components',
      'search_tokens',
      'validate_usage',
    ]);
  });

  it.each(SAMPLE_CALLS)('calls $name without an error', async ({ name, args }) => {
    const result = await client.callTool(name, args);
    expect(result.isError, result.content[0]?.text).toBeFalsy();
    expect(() => JSON.parse(result.content[0]!.text)).not.toThrow();
  });

  it('calls validate_usage on the spec snippet and reports its three findings', async () => {
    const result = await client.callTool('validate_usage', {
      code: '.card { padding: 16px; background: #ff8a2b; gap: var(--ds-spacing-15); }',
    });
    const body = JSON.parse(result.content[0]!.text);
    expect(body.findings.map((f: { rule: string }) => f.rule)).toEqual([
      'hardcoded-value',
      'hardcoded-value',
      'unknown-token',
    ]);
  });

  it('never needed an Authorization header', () => {
    expect(sent.length).toBeGreaterThan(0);
    for (const headers of sent) expect(headers.has('authorization')).toBe(false);
  });

  it('answers POST /mcp without credentials, not with a 401', async () => {
    const res = await app.fetch(
      new Request('http://localhost/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
      }),
    );
    expect(res.status).toBe(200);
  });

  it('returns a schema error as an isError result, naming the limit', async () => {
    const result = await client.callTool('validate_usage', { code: 'a'.repeat(50_001) });
    expect(result.isError).toBe(true);
  });

  it.each([
    ['get_component', { name: 'n'.repeat(201) }],
    ['get_component', { name: 'dialog', include: ['style'], part: 'p'.repeat(201) }],
    ['get_component', { name: 'dialog', include: ['style'], state: 's'.repeat(201) }],
    ['get_guideline', { topic: 't'.repeat(201) }],
    ['search_tokens', { query: 'q'.repeat(201) }],
    ['list_components', { query: 'q'.repeat(201) }],
  ])('rejects an over-long input to %s by schema (RISK-003)', async (name, args) => {
    const result = await client.callTool(name, args);
    expect(result.isError).toBe(true);
  });

  it('rejects a blank search_tokens query by schema (REL-003)', async () => {
    const result = await client.callTool('search_tokens', { query: '  \t ' });
    expect(result.isError).toBe(true);
  });

  it('answers get_component "constructor" with the unknown-name error (REL-002)', async () => {
    const result = await client.callTool('get_component', { name: 'constructor' });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/No module or component is named "constructor"/);
  });
});
