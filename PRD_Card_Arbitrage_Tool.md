# PRD — CardScope: Multi-Platform Card Arbitrage Tool

**Version:** 1.0  
**Date:** March 2026  
**Author:** [Your Name]  
**Target Environment:** VS Code Extension + CLI  
**AI Backend:** Claude API (Anthropic)

---

## 1. Executive Summary

CardScope is a Visual Studio Code extension (with optional CLI) that enables card collectors and resellers to perform **instant, cross-platform price arbitrage** on any collectible card — Magic: The Gathering, Pokémon TCG, Yu-Gi-Oh!, sports cards (baseball, basketball, football, hockey, soccer), and other collectible card games.

The user photographs a card **or searches it manually by name, set, edition, and other filters**. When using a photo, the system identifies it (name, set, edition, variant, language, condition indicators) using computer vision. When using manual search, the system provides an intelligent, autocomplete-powered search interface with cascading filters. In both cases, the tool then queries every relevant marketplace for current prices — active listings, completed/sold auctions, and buylist prices. The output is a structured arbitrage report showing where to buy low and sell high.

---

## 2. Problem Statement

Card arbitrage today is **manual and slow**. A reseller at a flea market, card show, or LGS must:

1. Visually identify the card (often ambiguous across printings)
2. Open 3–8 apps/websites individually
3. Search each one manually, filtering for the exact printing
4. Mentally compare prices across different currencies and conditions
5. Make a buy/no-buy decision under time pressure

This process takes 2–5 minutes per card. CardScope reduces it to **under 15 seconds**.

---

## 3. User Personas

| Persona | Description | Key Need |
|---------|-------------|----------|
| **Reseller / Flipper** | Buys underpriced cards at shops, shows, flea markets to resell online | Speed + accuracy of price spread identification |
| **Collection Manager** | Tracks value of personal collection across platforms | Bulk scan + portfolio valuation |
| **LGS Owner** | Local game store owner pricing incoming trade-ins | Fast buylist comparison + margin calculation |
| **Sports Card Dealer** | Works card shows, breaks, and eBay for sports cards | Comp sales data (eBay sold) + grading price tiers |

---

## 4. Photography Protocol (Image Capture Standard)

> This section defines the **required standard** for capturing card images to maximize identification accuracy.

### 4.1 Single-Card Quick Scan (Primary Flow)

| Parameter | Requirement |
|-----------|-------------|
| **Background** | Solid, high-contrast surface. Black or dark gray is ideal (most cards have light borders). A plain white surface works for dark-bordered cards. **Avoid patterned surfaces, playmats with artwork, or wood grain.** |
| **Lighting** | Diffused, even lighting. Avoid direct overhead light (causes glare on foils/holos). Two angled light sources at ~45° or a ring light work best. Natural indirect daylight is acceptable. |
| **Angle** | Perpendicular (top-down, 90° to card surface). Tilt no more than ~5°. This avoids perspective distortion that confuses set symbol and text recognition. |
| **Distance / Framing** | Card should fill ~70–80% of the frame. Leave a thin margin of background on all sides (the border color and shape are identification signals). |
| **Orientation** | Portrait orientation, card text readable (not rotated or upside-down). |
| **Focus** | Card text (especially set symbol, collector number, and card name) must be sharp. Tap-to-focus on the set symbol area if using a phone. |
| **Resolution** | Minimum 1200×1600 pixels (any modern phone camera is sufficient). |

### 4.2 Foil / Holographic Cards — Additional Steps

Foils and holos are critical to identify correctly because they command premium prices. The system needs to detect the foil/holo status from the image:

- **Take two photos**: one standard (as above), one at a slight angle (~15–20° tilt) to catch the holographic reflection pattern. The second image confirms foil status.
- Alternatively, the user can **flag the card as foil** manually in the UI if the photo is ambiguous.

### 4.3 Condition Assessment (Optional but Recommended)

For accurate price matching, condition matters. The system will attempt to auto-detect visible wear, but the user can override:

- **Front photo**: captures surface scratches, print defects, whitening on face
- **Back photo** (optional second capture): captures edge wear, corner whitening, back scratches — the primary condition indicators
- The system maps visible condition to standard grading scales: NM / LP / MP / HP for TCG cards; PSA-equivalent estimate for sports cards

### 4.4 Batch Scan Mode (Future Phase)

For scanning multiple cards at once (e.g., a binder page or a spread of cards on a table):

- Capture a wider shot with multiple cards visible
- System segments individual cards and processes each one
- Cards must not overlap and should have ~1cm gap between them

### 4.5 Edge Cases the System Must Handle

- **Foreign language cards** (Japanese, Korean, Chinese, German, Italian, etc.) — identify via artwork + collector number, not text
- **Altered art / signed cards** — flag as "altered" and fall back to base card pricing with a note
- **Proxies / fakes** — attempt to detect and warn (font inconsistencies, missing holographic stamps on modern MTG, incorrect rosette patterns)
- **Graded cards (slabbed)** — detect the slab/case and read the grade label (PSA, BGS, CGC) to pull graded pricing specifically

---

## 5. Manual Search System (Text-Based Lookup)

> Not every lookup starts with a photo. The user may already know which card they want to price — from a decklist, a trade offer, a want list, or simply from memory. The Manual Search system provides a **fast, filter-driven search interface** that feeds into the same Price Engine and Arbitrage Report as the photo flow.

### 5.1 Search Interface

The search panel is accessible via:
- VS Code Command Palette → `CardScope: Search Card`
- Keyboard shortcut (configurable, default: `Ctrl+Shift+K` / `Cmd+Shift+K`)
- CLI: `cardscope search "card name" [--set "set name"] [--game mtg] ...`
- Persistent search bar at the top of the CardScope side panel

### 5.2 Search Fields & Filters

The search is **progressive**: the user starts typing a card name and the system narrows results in real time. Additional filters refine the match.

| Filter | Description | Example | Applies To |
|--------|-------------|---------|------------|
| **Card Name** (required) | Fuzzy-matched, autocomplete-enabled. Supports partial input and common abbreviations. | `"Black Lot"` → Black Lotus | All |
| **Game / Category** | Auto-detected from card name when possible, or manually selected. | `mtg`, `pokemon`, `yugioh`, `baseball`, `basketball`, `football`, `hockey`, `soccer`, `lorcana`, `fab`, `onepiece` | All |
| **Set / Edition** | Dropdown populated after card name is entered. Shows all sets the card was printed in, ordered by release date (newest first). | `"Unlimited Edition"`, `"Scarlet & Violet—151"` | All TCG |
| **Collector Number** | Exact number within the set. Useful for distinguishing art variants. | `#232`, `#025/165` | All TCG |
| **Language** | Filter by print language. | `EN`, `JP`, `IT`, `DE`, `FR`, `KO`, `ZH`, `PT`, `ES` | All TCG |
| **Foil / Variant** | Non-foil, Foil, Etched Foil, Reverse Holo, Full Art, Extended Art, Showcase, Borderless, etc. | `foil`, `extended-art` | All TCG |
| **Condition** | Filter price results by condition. | `NM`, `LP`, `MP`, `HP` | All |
| **Year** | Year of issue — especially useful for sports cards. | `2023`, `1986` | Sports |
| **Brand / Manufacturer** | Topps, Panini, Upper Deck, Bowman, Fleer, etc. | `"Topps Chrome"` | Sports |
| **Player / Subject** | Athlete name for sports cards. | `"Shohei Ohtani"` | Sports |
| **Card Type / Position** | Rookie Card (RC), Insert, Parallel, Auto, Relic/Patch, Base, etc. | `rookie`, `auto`, `patch` | Sports |
| **Graded / Grade** | Filter by raw or graded, and by specific grade. | `PSA 10`, `BGS 9.5`, `CGC 9`, `raw` | All |

### 5.3 Autocomplete & Suggestions Engine

The autocomplete system is critical for speed and accuracy:

- **Keystroke 1–2**: No suggestions yet (too broad)
- **Keystroke 3+**: Live suggestions appear, queried from local card database index
- **Fuzzy matching**: Handles typos, partial names, common nicknames (e.g., `"Bob"` → `"Dark Confidant"` for MTG, `"The Kid"` → `"Ken Griffey Jr."` for sports)
- **Popularity-weighted ranking**: More frequently searched/traded cards appear higher in suggestions
- **Cross-game disambiguation**: If a name exists in multiple games (unlikely but possible), show game icon badges next to each suggestion
- **Recent searches**: Last 20 searches shown as quick-access chips below the search bar

### 5.4 Search Results & Selection

After the user enters a card name (and optional filters):

1. **Results list** shows matching cards with:
   - Card thumbnail image (from Scryfall/PokémonTCG API/etc.)
   - Card name + set name + collector number
   - Set icon/symbol
   - Rarity indicator
   - Variant/foil badge
   - A quick "last known price" hint (from cache) if available

2. **If exactly one match** → go directly to Price Engine (skip selection)

3. **If multiple matches** → user selects the correct one from the list. Matches are grouped by set and sorted by release date (newest first)

4. **If zero matches** → suggest: "No exact match. Try broadening your search?" + offer to search eBay directly with the raw query as fallback

### 5.5 Bulk Search / List Import

For power users who want to price an entire decklist or want list at once:

- **Paste a list**: User pastes a plain-text list (one card per line, optional quantity prefix: `4x Lightning Bolt`). System parses and identifies each card.
- **Import from file**: Supports `.txt`, `.csv`, `.dec`, `.dek` (common decklist formats), and Moxfield/Archidekt export formats.
- **Smart parsing**: Recognizes common decklist formats:
  ```
  4 Lightning Bolt [LEB]
  2x Counterspell (ICE)
  1 Black Lotus — Unlimited
  ```
- **Batch processing**: After parsing, shows a confirmation checklist (card + identified set/version). User confirms or corrects, then all cards go through Price Engine simultaneously.
- **Export results**: Full arbitrage table for the entire list, plus summary totals (total buy cost, total sell value, total potential profit).

### 5.6 Combined Flow: Search + Photo

The two input methods complement each other:

- **Photo → Manual refinement**: Photo identifies the card but user needs to change the set/variant → Manual Search opens pre-filled with the identified card name, user adjusts filters
- **Manual Search → Photo confirmation**: User searches by name, gets multiple printings → uses camera to confirm which exact printing they have in hand
- **Hybrid CLI**: `cardscope search "Lightning Bolt" --set "LEB" --photo ./card.jpg` — uses text for initial lookup, photo for variant/condition confirmation

---

## 6. Card Identification Engine

### 6.1 Identification Pipeline

```
Photo Input
    │
    ▼
[Preprocessing]
    │  → Crop, deskew, white balance, enhance
    ▼
[Primary Identification — Vision Model]
    │  → Claude Vision API analyzes the image
    │  → Extracts: card name, game system, set/expansion,
    │     collector number, rarity, language, foil status,
    │     art variant, frame type, condition estimate
    ▼
[Validation & Disambiguation]
    │  → Cross-reference extracted data against card databases:
    │     • Scryfall API (MTG)
    │     • PokémonTCG API (Pokémon)
    │     • YGOPRODeck API (Yu-Gi-Oh!)
    │     • Sports Card databases (see §5.2)
    │  → If ambiguous (e.g., same card in multiple sets),
    │     present top 3 candidates to user for confirmation
    ▼
[Canonical Card Object]
    │  → Unique card ID per platform
    │  → Standardized metadata
    ▼
[Price Engine Query]
```

### 6.2 Supported Card Databases & APIs

| Game / Category | Primary Database | API / Data Source |
|----------------|------------------|-------------------|
| Magic: The Gathering | Scryfall | `api.scryfall.com` — free, comprehensive, includes all printings and variants |
| Pokémon TCG | PokémonTCG.io | `api.pokemontcg.io` — official community API |
| Yu-Gi-Oh! | YGOPRODeck | `db.ygoprodeck.com/api` — card data + prices |
| Baseball | TCDB / Beckett | The Trading Card Database + Beckett API |
| Basketball | TCDB / Beckett | Same as above |
| Football (NFL) | TCDB / Beckett | Same as above |
| Hockey | TCDB / Beckett | Same as above |
| Soccer / Football | TCDB / Beckett | Same as above |
| Other TCGs (Flesh and Blood, One Piece, Lorcana, etc.) | TCGPlayer API | Fallback to TCGPlayer catalog search |

### 6.3 Card Object Schema

```json
{
  "card_id": "unique-internal-id",
  "game": "mtg | pokemon | yugioh | baseball | basketball | football | hockey | soccer | other_tcg",
  "name": "Black Lotus",
  "set_name": "Unlimited Edition",
  "set_code": "2ED",
  "collector_number": "232",
  "rarity": "rare",
  "language": "en",
  "foil": false,
  "variant": "normal",
  "frame_type": "1993",
  "condition_estimate": "LP",
  "graded": null,
  "platform_ids": {
    "scryfall": "abc-123",
    "tcgplayer": "12345",
    "cardmarket": "67890",
    "ebay_search_query": "MTG Black Lotus Unlimited"
  },
  "confidence": 0.95,
  "alternatives": []
}
```

---

## 7. Price Engine — Platform Coverage

### 7.1 TCG Platforms (MTG, Pokémon, Yu-Gi-Oh!, Other TCGs)

| Platform | Data Points | Method | Priority |
|----------|-------------|--------|----------|
| **TCGPlayer** | Market price, low/mid/high, recent sales, buylist | API (affiliate program) or scraping | P0 |
| **Cardmarket** (EU) | Trend price, low/avg, available listings by condition, price guide | API or scraping | P0 |
| **Card Kingdom** | Retail price, buylist price | Scraping (no public API) | P0 |
| **ABUGames** | Retail price, buylist (cash + trade credit) | Scraping | P1 |
| **StarCityGames** | Retail, buylist | Scraping | P1 |
| **CoolStuffInc** | Retail, buylist | Scraping | P1 |
| **ChannelFireball** | Retail, buylist | Scraping | P2 |
| **Troll and Toad** | Retail (good for Pokémon) | Scraping | P1 (Pokémon) |
| **TCGRepublic** | Retail (Japanese cards) | Scraping | P2 |
| **Hareruya** | Retail (Japanese market) | Scraping | P2 |

### 7.2 Sports Card Platforms

| Platform | Data Points | Method | Priority |
|----------|-------------|--------|----------|
| **eBay** (sold/completed) | Actual sold prices (last 90 days), active listings | eBay Browse/Finding API | P0 |
| **COMC** (Check Out My Cards) | Listed price, recent sales | Scraping or API | P0 |
| **Beckett Marketplace** | Beckett book value, marketplace listings | Scraping + Beckett Pricing API | P0 |
| **StarStock** | Vault prices, recent transactions | Scraping | P1 |
| **MySlabs** | Graded card marketplace prices | Scraping | P1 |
| **SportLots** | Bulk/low-end card pricing | Scraping | P2 |
| **Alt** (alt.xyz) | Live market, fractional card ownership data | API if available | P2 |
| **Goldin Auctions** | High-end auction results | Scraping recent results | P2 |
| **PWCC Marketplace** | Auction + fixed price results | Scraping | P2 |
| **130point** | eBay comp aggregation for sports cards | Scraping or API | P1 |

### 7.3 Universal Platforms

| Platform | Data Points | Method | Priority |
|----------|-------------|--------|----------|
| **eBay — Active Listings** | Current BIN and auction prices, shipping costs | eBay API | P0 |
| **eBay — Sold/Completed** | Actual transaction prices (last 90 days) | eBay API | P0 |
| **Amazon** | Retail (sealed product, some singles) | Amazon Product API | P2 |
| **Mercari** | Active listings + sold prices | Scraping | P1 |
| **Facebook Marketplace** | Reference only — manual flagging | N/A (no API) | P3 |

### 7.4 Price Data Schema

```json
{
  "platform": "tcgplayer",
  "platform_url": "https://www.tcgplayer.com/product/12345",
  "currency": "USD",
  "prices": {
    "market_price": 45.00,
    "low": 39.99,
    "mid": 47.50,
    "high": 55.00,
    "buylist_cash": 30.00,
    "buylist_credit": 39.00
  },
  "recent_sales": [
    { "date": "2026-03-10", "price": 44.50, "condition": "NM", "quantity": 1 }
  ],
  "active_listings_count": 23,
  "shipping_estimate": 0.99,
  "last_updated": "2026-03-12T14:30:00Z",
  "condition_filter": "NM"
}
```

---

## 8. Arbitrage Report — Output Specification

### 8.1 Report Structure

The output report must contain the following sections:

**Header Block:**
- Card image thumbnail (as captured)
- Card name, set, collector number, rarity
- Identified condition
- Confidence score of identification
- Timestamp of price check

**Price Comparison Table:**
- All platforms, sorted by lowest available price
- Columns: Platform | Retail/BIN Price | Buylist (Cash) | Buylist (Credit) | Shipping | # Listings | Last Sold Price | Last Sold Date
- Currency normalization (user selects base currency — default EUR since user is in Italy; auto-convert all prices with live FX rates)
- Highlight the best buy price and best sell price with clear visual indicators

**Arbitrage Opportunities Section:**
- Automatically calculated spreads: "Buy on [Platform A] at €X → Sell on [Platform B] at €Y → Gross profit: €Z (after estimated fees and shipping)"
- Include platform fee estimates: TCGPlayer (~12%), eBay (~13%), Cardmarket (~5%), etc.
- Net profit calculation after fees
- ROI percentage

**Market Context:**
- Price trend (up/down/stable) over last 30 days where data is available
- Volume of sales (high/medium/low liquidity indicator)
- Warning flags: "Price spike detected," "Low liquidity — may be hard to sell," "Price based on fewer than 3 data points"

**eBay Deep Dive (for sports cards especially):**
- Average sold price (last 30/60/90 days)
- Median sold price
- Price range (min–max)
- Number of completed sales
- Breakdown by graded vs. raw if applicable

### 8.2 Output Formats

| Format | Use Case |
|--------|----------|
| **VS Code Panel** | Rich HTML panel inside VS Code with interactive table (sortable, filterable) |
| **Terminal / CLI** | Formatted ASCII table for quick reference |
| **JSON** | Machine-readable export for further processing or portfolio tracking |
| **CSV** | Spreadsheet-compatible export |
| **Markdown** | Shareable report (e.g., paste into Discord, Notes) |

---

## 9. Technical Architecture

### 9.1 System Overview

```
┌──────────────────────────────────────────────────────────────┐
│                     VS Code Extension                        │
│  ┌───────────┐  ┌────────────┐  ┌──────────┐  ┌──────────┐  │
│  │  Camera /  │  │  Manual    │  │  Card ID │  │  Report  │  │
│  │  Image     │  │  Search    │  │  Panel   │  │  Viewer  │  │
│  │  Capture   │  │  Panel     │  │          │  │          │  │
│  └─────┬─────┘  └─────┬──────┘  └────┬─────┘  └────┬─────┘  │
│        │              │               │             │        │
│        │       ┌──────▼──────┐        │             │        │
│        │       │ Local Card  │        │             │        │
│        │       │ DB Index    │        │             │        │
│        │       │ (SQLite)    │        │             │        │
│        │       │ Autocomplete│        │             │        │
│        │       └──────┬──────┘        │             │        │
│        │              │               │             │        │
│  ┌─────▼──────────────▼───────────────▼─────────────▼────┐   │
│  │              Extension Backend (TS)                    │   │
│  │  • Image preprocessing                                │   │
│  │  • Search query parsing & fuzzy matching              │   │
│  │  • Card DB index management (sync, update)            │   │
│  │  • API orchestration                                  │   │
│  │  • Price aggregation & arbitrage calc                 │   │
│  │  • Currency conversion                                │   │
│  │  • Caching layer (SQLite)                             │   │
│  └──────────┬───────────────┬────────────────────────────┘   │
└─────────────┼───────────────┼────────────────────────────────┘
              │               │
    ┌─────────▼───┐   ┌──────▼──────────────────┐
    │ Claude API  │   │   Platform APIs /        │
    │ (Vision +   │   │   Scraping Endpoints     │
    │  Analysis)  │   │   • Scryfall             │
    │             │   │   • TCGPlayer             │
    │             │   │   • eBay                  │
    │             │   │   • Cardmarket            │
    │             │   │   • Card Kingdom          │
    │             │   │   • ... (all platforms)   │
    └─────────────┘   └─────────────────────────┘
```

### 9.2 Tech Stack

| Component | Technology |
|-----------|------------|
| Extension | TypeScript + VS Code Extension API |
| Image Processing | Sharp.js (resize, normalize) |
| Card Identification | Claude API (Vision — `claude-sonnet-4-20250514` for speed, fallback to Opus for ambiguous cases) |
| Card Database Lookup | Scryfall API, PokémonTCG API, etc. |
| **Local Card Index** | **SQLite FTS5 (full-text search) — bulk-imported from Scryfall/PokémonTCG data dumps for offline autocomplete** |
| **Fuzzy Matching** | **Fuse.js (client-side fuzzy search library) for typo-tolerant autocomplete** |
| **List Parser** | **Custom TS parser for .dec/.dek/.txt/.csv decklist formats + Moxfield/Archidekt export compatibility** |
| Price Fetching | Axios/Got + Cheerio (scraping) + Official APIs where available |
| Caching | SQLite (local) — cache prices for 15 min, card identifications for 24h |
| Currency Conversion | ExchangeRate-API or similar (cache daily) |
| Report Rendering | VS Code Webview (HTML/CSS/JS) |
| CLI | Commander.js or Yargs |

### 9.3 API Rate Limits & Caching Strategy

| API | Rate Limit | Cache TTL |
|-----|-----------|-----------|
| Claude Vision | Per account tier | Card ID: 24 hours (keyed by image hash) |
| Scryfall | 10 req/sec | Card data: 7 days |
| TCGPlayer | Varies by tier | Prices: 15 minutes |
| eBay | 5000/day (basic) | Sold: 1 hour; Active: 15 minutes |
| Cardmarket | Varies | Prices: 15 minutes |
| Exchange rates | 1500/month (free tier) | FX: 24 hours |

---

## 10. User Flows

### 10.1 Quick Scan (Primary Flow)

```
1. User opens VS Code Command Palette → "CardScope: Scan Card"
2. Camera preview opens (or user selects image from file system)
3. User captures / selects photo
4. Loading indicator: "Identifying card..."
5. Card identified → Show card info + "Is this correct?" confirmation
   - If wrong → Show alternatives or allow manual search
   - If correct → "Fetching prices..."
6. Price engine queries all relevant platforms in parallel
7. Report displayed in VS Code side panel
8. User can: Export (JSON/CSV/MD), Copy summary, Scan next card
```

### 10.2 Batch Scan Flow

```
1. User selects folder of card images or takes a binder photo
2. System processes each card sequentially (or segments binder photo)
3. Identification results shown as a checklist — user confirms/corrects
4. Prices fetched in bulk (parallel, with rate limiting)
5. Portfolio-style report generated
```

### 10.4 Manual Search Flow

```
1. User opens VS Code Command Palette → "CardScope: Search Card"
   (or clicks the search icon in the CardScope side panel,
    or uses Ctrl+Shift+K / Cmd+Shift+K)
2. Search panel opens with text input + filter dropdowns
3. User types card name → autocomplete suggestions appear after 3 chars
4. User selects a suggestion or continues typing, optionally adds filters:
   - Set/Edition dropdown (populated after card name match)
   - Foil/Variant toggle
   - Language selector
   - Condition filter
   - (Sports) Year, Brand, Player, Card Type
   - (Sports) Graded/Raw + Grade selector
5. If exactly one match → "Fetching prices..." immediately
   If multiple matches → results list with thumbnails, user clicks the right one
   If zero matches → "No match found" + eBay fallback search offered
6. Price engine queries all relevant platforms in parallel
7. Report displayed in VS Code side panel (identical to photo scan report)
8. User can: Export, Copy summary, Refine search, Start new search
```

### 10.5 Bulk List Import Flow

```
1. User opens Command Palette → "CardScope: Import List"
2. User pastes a decklist / want list or selects a file (.txt, .csv, .dec, .dek)
3. System parses each line → shows confirmation checklist:
   ✓ Lightning Bolt [Limited Edition Beta] — matched
   ✓ Counterspell [Ice Age] — matched
   ⚠ Black Lotus — 3 printings found, select one
   ✗ "Blak Ltous" — fuzzy match suggestion: "Black Lotus"?
4. User confirms/corrects all entries
5. Prices fetched in bulk (parallel, with rate limiting)
6. Full list arbitrage report generated:
   - Per-card price table
   - Total buy cost (cheapest source per card)
   - Total sell value (best sell per card)
   - Total potential profit + ROI
7. Export as CSV, JSON, or Markdown
```

### 10.6 Quick CLI Flow

```bash
# Photo scan
$ cardscope scan ./card_photo.jpg
$ cardscope scan ./card_photo.jpg --format json --currency EUR
$ cardscope scan ./cards_folder/ --batch --output report.csv

# Manual search
$ cardscope search "Lightning Bolt"
$ cardscope search "Lightning Bolt" --set "LEB" --game mtg --foil --condition NM
$ cardscope search "Shohei Ohtani" --game baseball --year 2018 --brand "Topps Chrome" --type rookie
$ cardscope search "Charizard" --game pokemon --set "Base Set" --variant holo

# Bulk list
$ cardscope import ./decklist.txt --format csv --output prices.csv
$ cardscope import ./wantlist.csv --currency EUR

# Hybrid: search + photo confirmation
$ cardscope search "Lightning Bolt" --set "LEB" --photo ./card.jpg
```

---

## 11. MVP Scope (Phase 1)

**In scope for v1.0:**

- Single card photo scan (from file — no live camera yet)
- **Manual text search with autocomplete** (search by card name, set, edition, variant, language, foil status)
- **Sports card search filters** (year, brand, player, card type — rookie/auto/patch/etc.)
- **Graded card search** (filter by PSA/BGS/CGC grade)
- MTG identification via Claude Vision + Scryfall validation
- Pokémon identification via Claude Vision + PokémonTCG API validation
- Basic sports card identification (Claude Vision + eBay search)
- Price fetching from: TCGPlayer, Cardmarket, Card Kingdom, eBay (active + sold)
- Simple arbitrage calculation (best buy vs best sell, gross margin)
- VS Code panel output (HTML) + terminal output
- **CLI search command** (`cardscope search "card name" --set "..." ...`)
- EUR and USD currency support
- Local SQLite caching
- **Local card database index** (Scryfall bulk data + PokémonTCG catalog for fast offline autocomplete)

**Out of scope for v1.0 (future phases):**

- Live camera capture within VS Code
- Batch/binder scanning
- **Bulk list import / decklist pricing** (Phase 2)
- Mobile companion app
- Full sports card database integration (Beckett API, etc.)
- Portfolio tracking and valuation over time
- Graded card (PSA/BGS/CGC) price differentiation in arbitrage reports
- Price alerts and notifications
- Fake/proxy detection
- Community features (share arbitrage opportunities)
- Marketplace integration (auto-list cards for sale)
- **Fuzzy nickname matching** (e.g., "Bob" → Dark Confidant) — Phase 2

---

## 12. Configuration

The user should be able to configure the following in VS Code settings (`settings.json`) or a `.cardscoperc` config file:

```jsonc
{
  "cardscope.currency": "EUR",               // Base currency for price display
  "cardscope.platforms": {                    // Enable/disable platforms
    "tcgplayer": true,
    "cardmarket": true,
    "cardkingdom": true,
    "abugames": true,
    "starcitygames": false,
    "ebay_active": true,
    "ebay_sold": true,
    "comc": true,
    "coolstuffinc": false
  },
  "cardscope.defaultCondition": "NM",        // Default condition filter
  "cardscope.includeShipping": true,          // Factor shipping into arbitrage calc
  "cardscope.feeEstimates": {                 // Platform selling fees (%)
    "tcgplayer": 12.0,
    "cardmarket": 5.0,
    "ebay": 13.25
  },
  "cardscope.anthropicApiKey": "",            // Claude API key
  "cardscope.ebayApiKey": "",                 // eBay API credentials
  "cardscope.tcgplayerApiKey": "",            // TCGPlayer API credentials
  "cardscope.cacheTTL": {
    "prices": 900,                            // 15 min in seconds
    "cardIdentification": 86400,              // 24 hours
    "exchangeRates": 86400                    // 24 hours
  },
  "cardscope.vision.model": "claude-sonnet-4-20250514",
  "cardscope.defaultGameFilter": "auto",      // auto | mtg | pokemon | yugioh | sports
  "cardscope.search": {
    "autocompleteMinChars": 3,                 // Min characters before autocomplete triggers
    "maxSuggestions": 10,                      // Max autocomplete suggestions shown
    "recentSearchesCount": 20,                 // Number of recent searches to remember
    "defaultSortOrder": "newest",              // newest | oldest | name | popularity
    "showPriceHints": true,                    // Show cached "last known price" in suggestions
    "fuzzyMatchThreshold": 0.6                 // 0-1, lower = more lenient matching
  },
  "cardscope.search.keybinding": "ctrl+shift+k", // Keyboard shortcut for search panel
  "cardscope.localDatabase": {
    "autoUpdate": true,                        // Auto-update card database index weekly
    "updateInterval": 604800,                  // 7 days in seconds
    "includedCatalogs": ["scryfall", "pokemontcg", "ygoprodeck"]
  }
}
```

---

## 13. Error Handling

| Scenario | Behavior |
|----------|----------|
| Card not identifiable (photo) | Show "Unable to identify. Please retake photo following the guide" + manual search option |
| Ambiguous identification (multiple matches) | Show top 3 candidates with images, let user select |
| **Search: zero results** | Show "No match found" + suggest spelling corrections + offer eBay raw-query fallback |
| **Search: ambiguous results (many matches)** | Group by set, show thumbnails, let user filter further or scroll to select |
| **Search: card exists in 20+ printings** | Show grouped by set with expandable sections, default to most recent printing, "Show all printings" button |
| **Bulk import: parse errors** | Show line-by-line parse results with ✓/⚠/✗ indicators. Allow user to fix or skip failed lines. |
| **Bulk import: partial matches** | For each ambiguous line, show inline dropdown to select correct printing before proceeding |
| Platform API down / timeout | Show prices from available platforms, mark unavailable ones as "N/A — service unreachable" |
| Rate limit hit | Queue request, notify user of delay, serve cached data if available |
| No internet connection | Serve cached data if available. **Search autocomplete still works offline** (uses local DB index). Prices require internet. |
| Foreign language card | Attempt identification via artwork + collector number; if uncertain, ask user to confirm |
| Image too blurry / dark | Prompt user to retake with specific guidance ("Image too dark — try better lighting") |
| **Local DB index outdated** | Show warning banner "Card database last updated X days ago — some new sets may be missing" + offer update button |

---

## 14. Success Metrics

| Metric | Target |
|--------|--------|
| Card identification accuracy (correct card + set) — photo | > 95% for MTG/Pokémon, > 85% for sports |
| Time from photo to full report | < 15 seconds (P90) |
| **Time from search query to full report** | **< 10 seconds (P90)** |
| **Autocomplete latency** | **< 100ms after 3rd keystroke** |
| **Search-to-correct-card rate (first result or top 3)** | **> 90%** |
| Platform coverage per card | Minimum 4 platforms with prices |
| Price accuracy (within 5% of live platform price) | > 90% |
| User correction rate (wrong identification) — photo | < 10% |
| **Bulk import parse success rate** | **> 85% of lines auto-matched correctly** |

---

## 15. Security & Compliance

- API keys stored securely in VS Code SecretStorage (never in plaintext config files)
- No card images stored remotely — all processing via Claude API is ephemeral
- Scraping must respect robots.txt and rate limits
- eBay API usage must comply with eBay Developer Program policies
- TCGPlayer API usage must comply with their affiliate/API terms
- User data (scan history, portfolio) stored locally only (SQLite)

---

## 16. Open Questions

1. **TCGPlayer API access** — requires affiliate program enrollment. Fallback: scraping? Third-party price aggregators?
2. **Cardmarket API** — availability and terms for non-EU developers?
3. **eBay API tier** — Basic tier (5000 calls/day) sufficient for MVP?
4. **Sports card identification** — no single authoritative database like Scryfall exists. Best approach: Claude Vision + eBay search query construction?
5. **Proxy/fake detection** — how reliable can this be from photos alone? Should this be deferred entirely to post-MVP?
6. **Mobile companion** — should we consider a React Native app from the start, or keep it VS Code-only for MVP?

---

*End of PRD — CardScope v1.0*
