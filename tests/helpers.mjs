import { createHmac } from 'node:crypto';

/**
 * A fake fetch that records every call and answers from a queue of responses (the last one repeats).
 * A response is { status, body, headers, text, bytes, invalidJson } or an Error to throw.
 */
export function mockFetch(...responses) {
  const calls = [];
  const queue = [...responses];
  const fn = async (url, init = {}) => {
    calls.push({ url, method: init.method, headers: init.headers ?? {}, body: init.body, signal: init.signal });
    const r = queue.length > 1 ? queue.shift() : queue[0];
    if (r instanceof Error) throw r;
    const status = r.status ?? 200;
    const headers = Object.fromEntries(Object.entries(r.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
    const text = r.text ?? (r.invalidJson ? '<html>' : status === 204 ? '' : JSON.stringify(r.body ?? {}));
    return {
      status,
      ok: status >= 200 && status < 300,
      headers: { get: (k) => headers[k.toLowerCase()] ?? null },
      text: async () => text,
      arrayBuffer: async () => (r.bytes ?? new TextEncoder().encode(text)).buffer.slice(0),
    };
  };
  fn.calls = calls;
  return fn;
}

/** A fetch that never answers until its signal aborts. */
export function hangingFetch() {
  return (url, init) => new Promise((_, reject) => {
    init.signal.addEventListener('abort', () => reject(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })));
  });
}

/** Build a vardic-signature header the way the service does. */
export function sign(rawBody, secret, t = Math.floor(Date.now() / 1000)) {
  const v1 = createHmac('sha256', secret).update(`${t}.`).update(rawBody).digest('hex');
  return `t=${t},v1=${v1}`;
}
