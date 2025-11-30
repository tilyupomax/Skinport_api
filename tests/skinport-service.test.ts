import { describe, expect, it, vi, beforeEach } from 'vitest';
import { SkinportService } from '../src/services/skinport-service';
import { ExternalServiceError } from '../src/utils/errors';

const buildFetchResponse = (data: unknown, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => data
});

const buildCache = () => ({
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn()
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('SkinportService', () => {
  it('returns cached payload when available', async () => {
    const cache = buildCache();
    const cached = [
      {
        name: 'AK-47 | Redline',
        currency: 'EUR',
        minPriceTradable: 10,
        minPriceNonTradable: 8
      }
    ];
    cache.get.mockResolvedValueOnce(JSON.stringify(cached));

    const fetcher = vi.fn();
    const service = new SkinportService({ fetcher, cacheSeconds: 10, cache });

    const result = await service.getMinPrices();

    expect(result).toEqual(cached);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('fetches data and caches it when cache is empty', async () => {
    const cache = buildCache();
    cache.get.mockResolvedValueOnce(null);
    const payload = [
      {
        market_hash_name: 'AK-47 | Redline',
        currency: 'EUR',
        min_price_tradable: 12.34,
        min_price: 11.11
      }
    ];

    const fetcher = vi.fn().mockResolvedValue(buildFetchResponse(payload));
    const service = new SkinportService({ fetcher, cacheSeconds: 10, cache });

    const result = await service.getMinPrices(true);

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledWith(
      expect.any(String),
      JSON.stringify([
        {
          name: 'AK-47 | Redline',
          currency: 'EUR',
          minPriceTradable: 12.34,
          minPriceNonTradable: 11.11
        }
      ]),
      { EX: 10 }
    );
    expect(result).toEqual([
      {
        name: 'AK-47 | Redline',
        currency: 'EUR',
        minPriceTradable: 12.34,
        minPriceNonTradable: 11.11
      }
    ]);
  });

  it('wraps fetch rejections in ExternalServiceError', async () => {
    const cache = buildCache();
    cache.get.mockResolvedValueOnce(null);

    const fetcher = vi.fn().mockRejectedValue(new Error('network down'));
    const service = new SkinportService({ fetcher, cacheSeconds: 10, cache });

    await expect(service.getMinPrices(true)).rejects.toBeInstanceOf(ExternalServiceError);
  });

  it('throws ExternalServiceError on non-ok responses', async () => {
    const cache = buildCache();
    cache.get.mockResolvedValueOnce(null);

    const fetcher = vi.fn().mockResolvedValue(buildFetchResponse({}, false, 503));
    const service = new SkinportService({ fetcher, cacheSeconds: 10, cache });

    await expect(service.getMinPrices(true)).rejects.toBeInstanceOf(ExternalServiceError);
  });
});
