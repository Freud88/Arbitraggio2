export interface SearchParams {
  name: string;
  edition?: string;
  foil: boolean;
  language: string;
  condition: string;
  game: string;
}

export interface Listing {
  title: string;
  price: number;
  currency: string;
  condition?: string;
  url: string;
  seller?: string;
  shipping?: number;
}

export interface PlatformResult {
  platform: string;
  platform_url: string;
  search_url: string;
  currency: string;
  lowest_price: number | null;
  avg_price: number | null;
  buylist_price: number | null;
  listings: Listing[];
  error: string | null;
  duration_ms: number;
}
