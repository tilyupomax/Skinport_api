import fp from 'fastify-plugin';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { DomainError } from '../utils/errors';
import { toErrorResponse } from '../routes/purchases/purchases.route.utils';

const errorHandlerPlugin: FastifyPluginAsyncZod = async (fastify) => {
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof DomainError) {
      return reply.status(error.statusCode).send(toErrorResponse(error));
    }

    request.log.error({ err: error }, 'Unhandled error');
    return reply.status(500).send({ message: 'Internal Server Error', code: 'INTERNAL_ERROR' });
  });
};

export default fp(errorHandlerPlugin);
