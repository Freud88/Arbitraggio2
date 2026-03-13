import { buildQuery, parsePrice, avg } from './fetch';
import type { SearchParams, PlatformResult, Listing } from './types';

// Get a free eBay App ID at: https://developer.ebay.com/my/keys
const EBAY_APP_ID = process.env.EBAY_APP_ID;

const CATEGORY_MTG = '2536';
const CATEGORY_POKEMON = '183454';
const CATEGORY_YUGIOH = '183452';

function getCategoryId(game: string): string {
  if (game === 'pokemon') return CATEGORY_POKEMON;
  if (game === 'yugioh') return CATEGORY_YUGIOH;
  return CATEGORY_MTG;
}

interface EbayItem {
  title?: string[];
  viewItemURL?: string[];
  sellingStatus?: Array<{ currentPrice?: Array<{ __value__: string; '@currencyId': string }> }>;
  condition?: Array<{ conditionDisplayName?: string[] }>;
  shippingInfo?: Array<{ shippingServiceCost?: Array<{ __value__: string }> }>;
}

async function searchEbayAPI(params: SearchParams, sold: boolean): Promise<PlatformResult> {
  const t0 = Date.now();
  const platform = sold ? 'eBay (vendute)' : 'eBay (attive)';
  const operation = sold ? 'findCompletedItems' : 'findItemsByKeywords';
  const q = buildQuery(params) + (params.game === 'mtg' ? ' mtg card' : ' card');
  const searchUrl = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}&_sacat=${getCategoryId(params.game)}${sold ? '&LH_Sold=1&LH_Complete=1' : ''}`;

  if (!EBAY_APP_ID) {
    return {
      platform,
      platform_url: 'https://www.ebay.com',
      search_url: searchUrl,
      currency: 'USD',
      lowest_price: null,
      avg_price: null,
      buylist_price: null,
      listings: [],
      error: 'EBAY_APP_ID non configurato',
      duration_ms: Date.now() - t0,
    };
  }

  const apiUrl = new URL('https://svcs.ebay.com/services/search/FindingService/v1');
  apiUrl.searchParams.set('OPERATION-NAME', operation);
  apiUrl.searchParams.set('SERVICE-VERSION', '1.0.0');
  apiUrl.searchParams.set('SECURITY-APPNAME', EBAY_APP_ID);
  apiUrl.searchParams.set('RESPONSE-DATA-FORMAT', 'JSON');
  apiUrl.searchParams.set('keywords', q);
  apiUrl.searchParams.set('categoryId', getCategoryId(params.game));
  apiUrl.searchParams.set('sortOrder', 'PricePlusShippingLowest');
  apiUrl.searchParams.set('paginationInput.entriesPerPage', '20');
  if (sold) {
    apiUrl.searchParams.set('itemFilter(0).name', 'SoldItemsOnly');
    apiUrl.searchParams.set('itemFilter(0).value', 'true');
  }

  try {
    const res = await fetch(apiUrl.toString(), { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const items: EbayItem[] = data?.[`${operation}Response`]?.[0]?.searchResult?.[0]?.item ?? [];

    const listings: Listing[] = items
      .map((item) => ({
        title: item.title?.[0] ?? params.name,
        price: parsePrice(item.sellingStatus?.[0]?.currentPrice?.[0]?.['__value__'] ?? '') ?? 0,
        currency: item.sellingStatus?.[0]?.currentPrice?.[0]?.['@currencyId'] ?? 'USD',
        condition: item.condition?.[0]?.conditionDisplayName?.[0] ?? '',
        url: item.viewItemURL?.[0] ?? searchUrl,
        shipping: parsePrice(item.shippingInfo?.[0]?.shippingServiceCost?.[0]?.['__value__'] ?? '') ?? 0,
      }))
      .filter(l => l.price > 0);

    const sorted = [...listings.map(l => l.price)].sort((a, b) => a - b);

    return {
      platform,
      platform_url: 'https://www.ebay.com',
      search_url: searchUrl,
      currency: 'USD',
      lowest_price: sorted[0] ?? null,
      avg_price: avg(sorted.slice(0, 20)),
      buylist_price: null,
      listings: listings.slice(0, 10),
      error: listings.length === 0 ? 'Nessun risultato' : null,
      duration_ms: Date.now() - t0,
    };
  } catch (e) {
    return {
      platform,
      platform_url: 'https://www.ebay.com',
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

export const scrapeEbayActive = (p: SearchParams) => searchEbayAPI(p, false);
export const scrapeEbaySold = (p: SearchParams) => searchEbayAPI(p, true);
