const ALLOWED_HOSTS = new Set([
  'query1.finance.yahoo.com',
  'query2.finance.yahoo.com',
  'news.google.com',
]);

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
}

/**
 * SSRF-hardened outbound HTTPS fetcher (Rule B11).
 */
export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? 4500;
  const maxBytes = options.maxBytes ?? 1_048_576;

  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS requests are allowed');
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || PRIVATE_IP_PATTERNS.some((p) => p.test(host))) {
    throw new Error('Blocked private or loopback destination');
  }

  if (!ALLOWED_HOSTS.has(host)) {
    throw new Error(`Host not in allowlist: ${host}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'EXXA-Research-Desk/1.0',
        Accept: 'application/json, application/rss+xml, application/xml, text/xml',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      throw new Error('External redirects blocked by safeFetch policy');
    }

    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return await res.text();
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          reader.cancel();
          throw new Error('Response exceeded 1 MB cap');
        }
        chunks.push(value);
      }
    }

    const combined = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return new TextDecoder().decode(combined);
  } finally {
    clearTimeout(timer);
  }
}
