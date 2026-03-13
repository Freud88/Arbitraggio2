import { load } from 'cheerio';
import { fetchPage, parsePrice } from './fetch';
import type { SearchParams, PlatformResult, Listing } from './types';

export async function scrapeCardKingdom(params: SearchParams): Promise<PlatformResult> {
  const t0 = Date.now();
  const q = params.name + (params.edition ? ` ${params.edition}` : '');
  const searchUrl = `https://www.cardkingdom.com/catalog/search?search=header&q=${encodeURIComponent(q)}`;

  try {
    const html = await fetchPage(searchUrl, 12000, {
      'Referer': 'https://www.cardkingdom.com/',
      'Sec-Fetch-Site': 'same-origin',
    });
    const $ = load(html);
    const listings: Listing[] = [];

    $('.productItemWrapper, .productItem').each((_, el) => {
      const title = $(el).find('.productDetailTitle, h4').first().text().trim();
      const retailText = $(el).find('.stylePrice, .retail .price, [data-price]').first().text().trim();
      const buylistText = $(el).find('.buylistPrice, .buylist .price').first().text().trim();
      const retail = parsePrice(retailText);
      const buylist = parsePrice(buylistText);

      if (!retail && !buylist) return;

      const href = $(el).find('a').attr('href');
      const url = href ? (href.startsWith('http') ? href : `https://www.cardkingdom.com${href}`) : searchUrl;

      if (retail) {
        listings.push({ title: title || params.name, price: retail, currency: 'USD', condition: 'NM', url });
      }
      if (buylist && listings.length > 0) {
        listings[listings.length - 1].shipping = -buylist;
      }
    });

    const prices = listings.map(l => l.price).filter(p => p > 0);
    const sorted = [...prices].sort((a, b) => a - b);

    const buylistPrices = listings
      .map(l => l.shipping)
      .filter((s): s is number => s != null && s < 0)
      .map(s => -s);

    return {
      platform: 'Card Kingdom',
      platform_url: 'https://www.cardkingdom.com',
      search_url: searchUrl,
      currency: 'USD',
      lowest_price: sorted[0] ?? null,
      avg_price: sorted[0] ?? null,
      buylist_price: buylistPrices[0] ?? null,
      listings: listings.map(l => ({ ...l, shipping: 0 })).slice(0, 10),
      error: listings.length === 0 ? 'Nessun risultato (protezione anti-bot)' : null,
      duration_ms: Date.now() - t0,
    };
  } catch (e) {
    return {
      platform: 'Card Kingdom',
      platform_url: 'https://www.cardkingdom.com',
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
