/**
 * Test-only helpers. Not imported by application code.
 */

export interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
  signal?: AbortSignal;
}

export interface FakeResponseInit {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
}

/** Build a fetch-compatible Response from a plain object. */
export function jsonResponse(init: FakeResponseInit = {}): Response {
  const status = init.status ?? 200;
  const hasBody = init.body !== undefined && status !== 204;
  const text = hasBody ? JSON.stringify(init.body) : '';
  return new Response(hasBody ? text : null, {
    status,
    headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
  });
}

/**
 * A scripted fetch. Each queued handler consumes one call. Records every
 * request so tests can assert on headers (authorization, idempotency-key).
 */
export function createFakeFetch(handlers: Array<(req: RecordedRequest) => Response | Promise<Response>>) {
  const requests: RecordedRequest[] = [];
  let index = 0;

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const headers: Record<string, string> = {};
    const rawHeaders = (init?.headers ?? {}) as Record<string, string>;
    for (const [k, v] of Object.entries(rawHeaders)) headers[k.toLowerCase()] = v;

    let parsedBody: unknown;
    if (typeof init?.body === 'string') {
      try {
        parsedBody = JSON.parse(init.body);
      } catch {
        parsedBody = init.body;
      }
    }

    const req: RecordedRequest = {
      url,
      method: init?.method ?? 'GET',
      headers,
      body: parsedBody,
      signal: init?.signal ?? undefined,
    };
    requests.push(req);

    const handler = handlers[index];
    index += 1;
    if (!handler) throw new Error(`Unexpected request #${index}: ${req.method} ${url}`);
    return handler(req);
  }) as typeof fetch;

  return { fetchImpl, requests };
}

export const TEST_BASE_URL = 'http://core.test';
