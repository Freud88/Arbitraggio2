import { NextRequest, NextResponse } from 'next/server';
import { scrapeEbayActive, scrapeEbaySold } from '@/app/lib/scrapers/ebay';
import { scrapeCardmarket } from '@/app/lib/scrapers/cardmarket';
import { scrapeCardKingdom } from '@/app/lib/scrapers/cardkingdom';
import { scrapeTCGPlayer } from '@/app/lib/scrapers/tcgplayer';
import type { SearchParams } from '@/app/lib/scrapers/types';

export const maxDuration = 60; // Vercel max

export async function GET(req: NextRequest) {
  const s = req.nextUrl.searchParams;
  const name = s.get('name')?.trim() ?? '';
  if (!name) return NextResponse.json({ error: 'Inserisci il nome della carta' }, { status: 400 });

  const params: SearchParams = {
    name,
    edition: s.get('edition')?.trim() || undefined,
    foil: s.get('foil') === 'true',
    language: s.get('language') || 'en',
    condition: s.get('condition') || 'NM',
    game: s.get('game') || 'mtg',
  };

  // Fan out to all platforms in parallel, never let one failure kill the rest
  const results = await Promise.allSettled([
    scrapeEbayActive(params),
    scrapeEbaySold(params),
    scrapeTCGPlayer(params),
    scrapeCardmarket(params),
    scrapeCardKingdom(params),
  ]);

  const platforms = results.map(r =>
    r.status === 'fulfilled' ? r.value : { error: r.reason?.message ?? 'Errore sconosciuto' }
  );

  // FX rate for EUR/USD conversion
  let eurUsd = 1.08;
  try {
    const fx = await fetch('https://api.exchangerate-api.com/v4/latest/EUR');
    const d = await fx.json();
    eurUsd = d.rates?.USD ?? 1.08;
  } catch { /* use fallback */ }

  return NextResponse.json({ params, platforms, fx: { eur_usd: eurUsd } });
}
