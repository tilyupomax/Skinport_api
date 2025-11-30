import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { SkinportService } from '../../services/skinport-service';
import { PricesQuerySchema, PricesResponseSchema, type PricesQuerystring } from './prices.schema';

const pricesRoute: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get<{ Querystring: PricesQuerystring }>(
    '/prices',
    {
      schema: {
        querystring: PricesQuerySchema,
        response: {
          200: PricesResponseSchema
        }
      }
    },
    async (request) => {
      const service = request.diScope.resolve<SkinportService>('skinportService');
      const shouldRefresh = request.query.refresh ?? false;
      const data = await service.getMinPrices(shouldRefresh);
      return data;
    }
  );
};

export default pricesRoute;
