import { fetchJson, buildQuery, avg } from './fetch';
import type { SearchParams, PlatformResult, Listing } from './types';

const GAME_MAP: Record<string, string> = {
  mtg: 'magic', pokemon: 'pokemon', yugioh: 'yugioh',
};

interface TCGSearchResult {
  results?: Array<{
    hits?: Array<{
      productName?: string;
      lowestPrice?: number;
      marketPrice?: number;
      url?: string;
    }>;
  }>;
}

export async function scrapeTCGPlayer(params: SearchParams): Promise<PlatformResult> {
  const t0 = Date.now();
  const game = GAME_MAP[params.game] ?? 'magic';
  const q = buildQuery(params);
  const searchUrl = `https://www.tcgplayer.com/search/${game}/product?q=${encodeURIComponent(q)}&view=grid`;

  try {
    // TCGPlayer internal search API — returns JSON without auth
    const apiUrl = `https://mp-search-api.tcgplayer.com/v1/search/request?q=${encodeURIComponent(q)}&isFoil=${params.foil}&productLineName=${game}&page=0&pageSize=20&sortValue=price&channel=TCGPlayer`;

    const data = await fetchJson<TCGSearchResult>(apiUrl, {
      headers: {
        'Referer': 'https://www.tcgplayer.com/',
        'Origin': 'https://www.tcgplayer.com',
      },
    });

    const hits = data?.results?.[0]?.hits ?? [];
    const listings: Listing[] = hits
      .filter(h => (h.lowestPrice ?? h.marketPrice ?? 0) > 0)
      .map(h => ({
        title: h.productName ?? params.name,
        price: h.lowestPrice ?? h.marketPrice ?? 0,
        currency: 'USD',
        url: h.url ? (h.url.startsWith('http') ? h.url : `https://www.tcgplayer.com${h.url}`) : searchUrl,
      }));

    const sorted = [...listings.map(l => l.price)].sort((a, b) => a - b);

    return {
      platform: 'TCGPlayer',
      platform_url: 'https://www.tcgplayer.com',
      search_url: searchUrl,
      currency: 'USD',
      lowest_price: sorted[0] ?? null,
      avg_price: avg(sorted),
      buylist_price: null,
      listings: listings.slice(0, 10),
      error: listings.length === 0 ? 'Nessun risultato' : null,
      duration_ms: Date.now() - t0,
    };
  } catch (e) {
    return {
      platform: 'TCGPlayer',
      platform_url: 'https://www.tcgplayer.com',
      search_url: searchUrl,
      currency: 'USD',
      lowest_price: null,
      avg_price: null,
      buylist_price: null,
      listings: [],
      error: String(e),
      duration_ms: Date.now() - t0,
    };
  }
}
