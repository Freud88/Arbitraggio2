'use client';
import { useState } from 'react';
import type { PlatformResult } from './lib/scrapers/types';

interface SearchResult {
  params: { name: string; edition?: string; foil: boolean; language: string; condition: string };
  platforms: (PlatformResult | { error: string })[];
  fx: { eur_usd: number };
}

const LANGUAGES = [
  { code: 'en', label: '🇺🇸 English' },
  { code: 'it', label: '🇮🇹 Italian' },
  { code: 'de', label: '🇩🇪 German' },
  { code: 'fr', label: '🇫🇷 French' },
  { code: 'es', label: '🇪🇸 Spanish' },
  { code: 'jp', label: '🇯🇵 Japanese' },
  { code: 'ko', label: '🇰🇷 Korean' },
  { code: 'pt', label: '🇧🇷 Portuguese' },
  { code: 'ru', label: '🇷🇺 Russian' },
];

const CONDITIONS = ['NM', 'LP', 'MP', 'HP'];

export default function Home() {
  const [form, setForm] = useState({ name: '', edition: '', foil: false, language: 'en', condition: 'NM', game: 'mtg' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState('');

  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const p = new URLSearchParams({
        name: form.name.trim(),
        edition: form.edition.trim(),
        foil: String(form.foil),
        language: form.language,
        condition: form.condition,
        game: form.game,
      });
      const res = await fetch(`/api/search?${p}`);
      const data = await res.json();
      if (data.error) setError(data.error);
      else setResult(data);
    } catch { setError('Errore di rete'); }
    setLoading(false);
  };

  const isPlatform = (p: PlatformResult | { error: string }): p is PlatformResult => 'platform' in p;

  const toEur = (price: number | null, currency: string, rate: number) => {
    if (price == null) return null;
    return currency === 'USD' ? price / rate : price;
  };

  const fmt = (n: number | null, currency: string) =>
    n == null ? '—' : new Intl.NumberFormat('it-IT', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  // Arbitrage: find best buy and best sell across platforms
  let arbitrage = null;
  if (result) {
    const valid = result.platforms
      .filter(isPlatform)
      .filter(p => p.lowest_price != null)
      .map(p => ({
        ...p,
        eur: toEur(p.lowest_price, p.currency, result.fx.eur_usd)!,
      }));

    if (valid.length >= 2) {
      const buy = [...valid].sort((a, b) => a.eur - b.eur)[0];
      const sellCandidates = valid.filter(p => p.platform !== buy.platform);
      if (sellCandidates.length > 0) {
        const sell = sellCandidates.sort((a, b) => b.eur - a.eur)[0];
        const fee = sell.platform.includes('TCGPlayer') ? 0.12 : sell.platform.includes('Cardmarket') ? 0.05 : 0.10;
        const netSell = sell.eur * (1 - fee);
        const profit = netSell - buy.eur;
        const roi = (profit / buy.eur) * 100;
        if (roi >= 5) arbitrage = { buy, sell, netSell, profit, roi };
      }
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ padding: '18px 32px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)', letterSpacing: -1 }}>♦ CardScope</span>
        <span style={{ color: 'var(--muted)', fontSize: 13 }}>Arbitraggio prezzi carte collezionabili</span>
      </header>

      <main style={{ flex: 1, maxWidth: 860, margin: '0 auto', width: '100%', padding: '36px 20px 64px' }}>

        {/* Search form */}
        <form onSubmit={search} style={{ background: 'var(--surface)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 32 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Cerca una carta</h2>

          {/* Name + Edition */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label>Nome carta *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="es. Lightning Bolt" required />
            </div>
            <div>
              <label>Edizione / Set</label>
              <input value={form.edition} onChange={e => set('edition', e.target.value)} placeholder="es. Alpha, Strixhaven" />
            </div>
          </div>

          {/* Language + Condition + Foil */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 16, marginBottom: 20, alignItems: 'end' }}>
            <div>
              <label>Lingua</label>
              <select value={form.language} onChange={e => set('language', e.target.value)}>
                {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
            <div>
              <label>Condizione</label>
              <select value={form.condition} onChange={e => set('condition', e.target.value)}>
                {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label>Gioco</label>
              <select value={form.game} onChange={e => set('game', e.target.value)}>
                <option value="mtg">Magic: The Gathering</option>
                <option value="pokemon">Pokémon TCG</option>
                <option value="yugioh">Yu-Gi-Oh!</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 2 }}>
              <input type="checkbox" id="foil" checked={form.foil} onChange={e => set('foil', e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--accent)', cursor: 'pointer' }} />
              <label htmlFor="foil" style={{ margin: 0, cursor: 'pointer', fontSize: 14, textTransform: 'none', letterSpacing: 0 }}>Foil</label>
            </div>
          </div>

          <button type="submit" disabled={loading} style={{ width: '100%', padding: 13, fontSize: 16 }}>
            {loading ? '⏳ Sto cercando su tutti i siti...' : '🔍 Cerca prezzi'}
          </button>
        </form>

        {error && <div style={{ padding: 16, background: '#2a0f0f', border: '1px solid #5a1a1a', borderRadius: 8, color: 'var(--red)', marginBottom: 24 }}>{error}</div>}

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--muted)' }}>
            <div style={{ fontSize: 14, marginBottom: 16 }}>Sto aprendo e cercando su:</div>
            {['eBay (attive)', 'eBay (vendute)', 'TCGPlayer', 'Cardmarket', 'Card Kingdom'].map(p => (
              <div key={p} style={{ padding: '6px 0', fontSize: 14 }}>⏳ {p}...</div>
            ))}
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <div>
            {/* Arbitrage banner */}
            {arbitrage ? (
              <div style={{ padding: '16px 20px', background: '#0a1f0a', border: '1px solid #1a4a1a', borderRadius: 10, marginBottom: 24 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--green)', marginBottom: 6 }}>
                  💰 Opportunità di arbitraggio — ROI +{arbitrage.roi.toFixed(1)}% · Profitto netto ~€{arbitrage.profit.toFixed(2)}
                </div>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  Compra su <strong style={{ color: 'var(--text)' }}>{arbitrage.buy.platform}</strong> a €{arbitrage.buy.eur.toFixed(2)} →
                  Vendi su <strong style={{ color: 'var(--text)' }}>{arbitrage.sell.platform}</strong> a €{arbitrage.netSell.toFixed(2)} (dopo commissioni)
                </div>
              </div>
            ) : result.platforms.some(isPlatform) && (
              <div style={{ padding: '12px 16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, marginBottom: 24, color: 'var(--muted)', fontSize: 13 }}>
                Nessun arbitraggio significativo (&gt;5% ROI) trovato tra i siti disponibili
              </div>
            )}

            {/* Platform cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {result.platforms.map((p, i) => {
                if (!isPlatform(p)) {
                  return (
                    <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 20px', opacity: 0.5 }}>
                      <span style={{ color: 'var(--red)', fontSize: 13 }}>✗ Errore: {p.error}</span>
                    </div>
                  );
                }

                const eur = toEur(p.lowest_price, p.currency, result.fx.eur_usd);
                const ok = p.lowest_price != null;

                return (
                  <div key={p.platform} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '18px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                      {/* Left: platform info */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                          <span style={{ fontWeight: 700, fontSize: 16 }}>{p.platform}</span>
                          {p.error && <span style={{ fontSize: 12, color: 'var(--red)', background: '#2a0f0f', padding: '2px 8px', borderRadius: 4 }}>{p.error}</span>}
                        </div>
                        {p.listings.length > 0 && (
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.listings.length} risultati trovati · {p.duration_ms}ms</div>
                        )}
                      </div>

                      {/* Right: prices */}
                      <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
                        {p.buylist_price != null && (
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>BUYLIST</div>
                            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--green)' }}>{fmt(p.buylist_price, p.currency)}</div>
                          </div>
                        )}
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>PREZZO PIÙ BASSO</div>
                          <div style={{ fontSize: 22, fontWeight: 700, color: ok ? 'var(--accent)' : 'var(--muted)' }}>
                            {fmt(p.lowest_price, p.currency)}
                          </div>
                          {eur != null && p.currency === 'USD' && (
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>≈ €{eur.toFixed(2)}</div>
                          )}
                        </div>
                        <a href={p.search_url} target="_blank" rel="noopener"
                          style={{ padding: '8px 16px', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, color: 'var(--accent)', whiteSpace: 'nowrap' }}>
                          Apri sito →
                        </a>
                      </div>
                    </div>

                    {/* Listings preview */}
                    {p.listings.length > 0 && (
                      <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {p.listings.slice(0, 5).map((l, j) => (
                            <div key={j} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: 'var(--muted)' }}>
                              <a href={l.url} target="_blank" rel="noopener" style={{ color: 'var(--muted)', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {l.title}
                              </a>
                              <span style={{ color: 'var(--text)', fontWeight: 600 }}>{fmt(l.price, l.currency)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 16, textAlign: 'center' }}>
              Cambio EUR/USD: {result.fx.eur_usd.toFixed(4)} · Prezzi aggiornati al momento della ricerca
            </p>
          </div>
        )}

        {/* Empty state */}
        {!result && !loading && !error && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--muted)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>♦</div>
            <p>Compila il form e premi "Cerca prezzi"</p>
            <p style={{ fontSize: 13, marginTop: 8 }}>Il tool aprirà ogni sito e recupererà i prezzi in tempo reale</p>
          </div>
        )}
      </main>

      <footer style={{ padding: '14px 32px', borderTop: '1px solid var(--border)', textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>
        eBay · TCGPlayer · Cardmarket · Card Kingdom
      </footer>
    </div>
  );
}
