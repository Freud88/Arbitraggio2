// Headers that closely mimic a real Chrome browser to reduce anti-bot blocking
export const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
  'Upgrade-Insecure-Requests': '1',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Sec-CH-UA': '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
  'Sec-CH-UA-Mobile': '?0',
  'Sec-CH-UA-Platform': '"Windows"',
  'Connection': 'keep-alive',
};

export async function fetchPage(url: string, timeoutMs = 12000, extraHeaders?: Record<string, string>): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { ...BROWSER_HEADERS, ...extraHeaders },
      signal: controller.signal,
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson<T>(url: string, options?: RequestInit, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'User-Agent': BROWSER_HEADERS['User-Agent'],
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        ...((options?.headers as Record<string, string>) ?? {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json() as T;
  } finally {
    clearTimeout(timer);
  }
}

export function buildQuery(params: { name: string; edition?: string; foil: boolean; language: string }) {
  const parts = [params.name];
  if (params.edition) parts.push(params.edition);
  if (params.foil) parts.push('foil');
  if (params.language && params.language !== 'en') parts.push(params.language);
  return parts.join(' ');
}

export function parsePrice(text: string): number | null {
  if (!text) return null;
  // Handle ranges like "$1.00 to $2.00" — take the first number
  const match = text.match(/[\d]+[.,]?\d*/);
  if (!match) return null;
  const clean = match[0].replace(',', '.');
  const n = parseFloat(clean);
  return isNaN(n) || n <= 0 ? null : n;
}

export function avg(prices: number[]): number | null {
  if (!prices.length) return null;
  return prices.reduce((a, b) => a + b, 0) / prices.length;
}
