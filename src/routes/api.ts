import fp from 'fastify-plugin';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import pricesRoutes from './prices/prices.route';
import purchasesRoutes from './purchases/purchases.route';

const apiRoutes: FastifyPluginAsyncZod = async (fastify) => {
  await fastify.register(pricesRoutes);
  await fastify.register(purchasesRoutes);
};

export default fp(apiRoutes);
