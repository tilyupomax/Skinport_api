import Fastify, { type FastifyServerOptions } from 'fastify';
import sensible from '@fastify/sensible';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import env from './env';
import { closeDatabase } from './db/client';
import diPlugin from './plugins/di';
import apiRoutes from './routes/api';
import errorHandlerPlugin from './plugins/error-handler';
import hardeningPlugin from './plugins/hardening';

const DEFAULT_LOG_LEVEL = env.NODE_ENV === 'production' ? 'info' : 'debug';

const buildServer = (options: FastifyServerOptions = {}) => {
  const fastify = Fastify({
    ...options,
    logger: options.logger ?? { level: DEFAULT_LOG_LEVEL },
  }).withTypeProvider<ZodTypeProvider>();

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  fastify.register(sensible);
  fastify.register(diPlugin);
  fastify.register(hardeningPlugin);
  fastify.register(errorHandlerPlugin);
  fastify.register(apiRoutes, { prefix: '/api' });

  fastify.addHook('onClose', async () => {
    await closeDatabase();
  });

  return fastify;
};

export type AppServer = ReturnType<typeof buildServer>;

const registerShutdown = (server: AppServer) => {
  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];

  for (const signal of signals) {
    process.once(signal, async () => {
      server.log.info({ signal }, 'Received shutdown signal');
      try {
        await server.close();
      } catch (error: unknown) {
        server.log.error({ err: error }, 'Error during shutdown');
      }
    });
  }
};

export const start = async () => {
  const server = buildServer();

  try {
    await server.listen({ port: env.PORT, host: '0.0.0.0' });
    server.log.info(`Server listening on port ${env.PORT}`);
  } catch (error: unknown) {
    server.log.error({ err: error }, 'Failed to start server');
    await server.close();
    throw error;
  }

  registerShutdown(server);
  return server;
};

if (require.main === module) {
  start().catch((error: unknown) => {
    console.error('Server failed to start', error);
    process.exit(1);
  });
}

export { buildServer };
