import { z } from 'zod';

export const MinPriceSchema = z.object({
  name: z.string(),
  currency: z.string(),
  minPriceTradable: z.number().nullable(),
  minPriceNonTradable: z.number().nullable()
});

export const PricesResponseSchema = z.array(MinPriceSchema);

// Normalize string query parameters like "true"/"false" to real booleans
const RefreshQuerySchema = z
  .preprocess((value) => {
    if (typeof value === 'string') {
      if (value.toLowerCase() === 'true') {
        return true;
      }
      if (value.toLowerCase() === 'false') {
        return false;
      }
    }
    return value;
  }, z.boolean())
  .optional();

export const PricesQuerySchema = z.object({
  refresh: RefreshQuerySchema
});

export type PricesQuerystring = z.infer<typeof PricesQuerySchema>;
