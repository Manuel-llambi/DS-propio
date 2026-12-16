/**
 * Tool results. Every tool returns its JSON in one `text` content item; a failure the caller can
 * fix is an `isError` result whose message names the next call to make.
 */

export type ToolResult = {
  content: { type: 'text'; text: string }[];
  isError?: boolean;
};

/** A successful result, pretty-printed. */
export function ok(data: unknown): ToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

/**
 * A failed result. `isError: true` is the protocol's signal that the call failed, so the model
 * recovers instead of reading the message as data.
 */
export function err(message: string): ToolResult {
  return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
}

/** Run a tool body; anything it throws becomes an `isError` result instead of a 500. */
export function guard(fn: () => unknown): ToolResult {
  try {
    return ok(fn());
  } catch (e) {
    return err(e instanceof Error ? e.message : String(e));
  }
}
