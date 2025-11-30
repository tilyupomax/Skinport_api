import { fetch, type Response } from 'undici';
import type { RedisClientType } from 'redis';
import env from '../env';
import { ExternalServiceError } from '../utils/errors';

export type SkinportItem = {
  market_hash_name: string;
  min_price: number | null;
  min_price_tradable: number | null;
  currency: string;
};

export type MinPriceView = {
  name: string;
  currency: string;
  minPriceTradable: number | null;
  minPriceNonTradable: number | null;
};

const CACHE_KEY = 'skinport:min-prices';

const normalizeItem = (item: SkinportItem): MinPriceView => ({
  name: item.market_hash_name,
  currency: item.currency,
  minPriceTradable: item.min_price_tradable,
  minPriceNonTradable: item.min_price
});

type CacheClient = Pick<RedisClientType, 'get' | 'set' | 'del'>;

export type SkinportServiceOptions = {
  cache: CacheClient;
  cacheSeconds?: number;
  fetcher?: typeof fetch;
};

export class SkinportService {
  private readonly cache: CacheClient;
  private readonly cacheSeconds: number;
  private readonly fetcher: typeof fetch;

  constructor(options: SkinportServiceOptions) {
    this.cache = options.cache;
    this.cacheSeconds = options.cacheSeconds ?? env.SKINPORT_CACHE_SECONDS;
    this.fetcher = options.fetcher ?? fetch;
  }

  private buildUrl() {
    const url = new URL(env.SKINPORT_API_URL);
    url.searchParams.set('app_id', env.SKINPORT_APP_ID);
    url.searchParams.set('currency', env.SKINPORT_CURRENCY);
    return url.toString();
  }

  async getMinPrices(forceRefresh = false): Promise<MinPriceView[]> {
    if (!forceRefresh) {
      const cached = await this.cache.get(CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as MinPriceView[];
      }
    }

    let response: Response;
    try {
      response = await this.fetcher(this.buildUrl());
    } catch {
      throw new ExternalServiceError('Unable to reach Skinport API', 'SKINPORT_UNAVAILABLE');
    }

    if (!response.ok) {
      throw new ExternalServiceError(
        `Skinport API error: ${response.status}`,
        'SKINPORT_RESPONSE_ERROR'
      );
    }

    let payload: SkinportItem[];
    try {
      payload = (await response.json()) as SkinportItem[];
    } catch {
      throw new ExternalServiceError('Skinport payload is invalid', 'SKINPORT_PARSE_ERROR');
    }
    const result = payload.map(normalizeItem);

    await this.cache.set(CACHE_KEY, JSON.stringify(result), {
      EX: this.cacheSeconds
    });

    return result;
  }

  async clearCache() {
    await this.cache.del(CACHE_KEY);
  }
}
