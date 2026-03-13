import { load } from 'cheerio';
import { fetchPage, parsePrice, avg } from './fetch';
import type { SearchParams, PlatformResult, Listing } from './types';

const LANG_MAP: Record<string, string> = {
  en: '1', de: '3', fr: '2', it: '8', es: '4', pt: '12', jp: '7', ko: '18', ru: '9',
};

export async function scrapeCardmarket(params: SearchParams): Promise<PlatformResult> {
  const t0 = Date.now();
  const searchUrl = buildCardmarketUrl(params);

  try {
    const html = await fetchPage(searchUrl, 12000, {
      'Referer': 'https://www.cardmarket.com/',
      'Sec-Fetch-Site': 'same-origin',
    });
    const $ = load(html);
    const listings: Listing[] = [];

    // Parse product rows from Cardmarket search results
    $('div.row.no-gutters.article-row, .article-row').each((_, el) => {
      const priceText = $(el).find('.price-container span, .col-offer .price').first().text().trim();
      const price = parsePrice(priceText);
      if (!price) return;

      const seller = $(el).find('.seller-name, .d-flex .mr-1').first().text().trim();
      const condition = $(el).find('.badge, .article-condition').first().text().trim();

      listings.push({
        title: `${params.name}${params.edition ? ` - ${params.edition}` : ''}`,
        price,
        currency: 'EUR',
        condition,
        url: searchUrl,
        seller,
        shipping: 0,
      });
    });

    // Fallback: generic price containers
    if (listings.length === 0) {
      $('td.col-price, .price-container, .price-tag').each((_, el) => {
        const price = parsePrice($(el).text());
        if (price) listings.push({ title: params.name, price, currency: 'EUR', url: searchUrl });
      });
    }

    const prices = listings.map(l => l.price).filter(p => p > 0 && p < 100000);
    const sorted = [...prices].sort((a, b) => a - b);

    return {
      platform: 'Cardmarket',
      platform_url: 'https://www.cardmarket.com',
      search_url: searchUrl,
      currency: 'EUR',
      lowest_price: sorted[0] ?? null,
      avg_price: avg(sorted.slice(0, 20)),
      buylist_price: null,
      listings: listings.slice(0, 10),
      error: listings.length === 0 ? 'Nessun risultato (protezione anti-bot)' : null,
      duration_ms: Date.now() - t0,
    };
  } catch (e) {
    return {
      platform: 'Cardmarket',
      platform_url: 'https://www.cardmarket.com',
      search_url: searchUrl,
      currency: 'EUR',
      lowest_price: null,
      avg_price: null,
      buylist_price: null,
      listings: [],
      error: String(e),
      duration_ms: Date.now() - t0,
    };
  }
}

function buildCardmarketUrl(params: SearchParams): string {
  const game = params.game === 'pokemon' ? 'Pokemon' : params.game === 'yugioh' ? 'YuGiOh' : 'Magic';
  const base = `https://www.cardmarket.com/en/${game}/Products/Search`;
  const p = new URLSearchParams({ searchString: params.name });
  if (params.edition) p.set('expansionName', params.edition);
  if (params.foil) p.set('isFoil', '1');
  const langCode = LANG_MAP[params.language];
  if (langCode) p.set('language', langCode);
  return `${base}?${p}`;
}
