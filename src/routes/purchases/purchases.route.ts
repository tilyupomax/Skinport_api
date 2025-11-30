import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { PurchaseService } from '../../services/purchase-service';
import {
  ErrorResponseSchema,
  PurchaseBodySchema,
  PurchaseResponseSchema,
  type ErrorResponse,
  type PurchaseBody,
  type PurchaseResponse
} from './purchases.schema';

const purchasesRoute: FastifyPluginAsyncZod = async (fastify) => {
  fastify.post<{ Body: PurchaseBody; Reply: PurchaseResponse | ErrorResponse }>(
    '/purchases',
    {
      schema: {
        body: PurchaseBodySchema,
        response: {
          201: PurchaseResponseSchema,
          400: ErrorResponseSchema,
          402: ErrorResponseSchema,
          404: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const purchaseService = request.diScope.resolve<PurchaseService>('purchaseService');
      const purchase = await purchaseService.createPurchase(request.body);
      reply.code(201);
      return purchase;
    }
  );
};

export default purchasesRoute;
