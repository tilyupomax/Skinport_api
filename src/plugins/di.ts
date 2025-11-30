import fp from 'fastify-plugin';
import { fastifyAwilixPlugin } from '@fastify/awilix';
import { asFunction, Lifetime } from 'awilix';
import { buildRedisClient, type RedisClient } from '../cache/redis-client';
import { SkinportService } from '../services/skinport-service';
import { PurchaseService } from '../services/purchase-service';

const diPlugin = fp(async (fastify) => {
  await fastify.register(fastifyAwilixPlugin, {
    disposeOnClose: true,
    disposeOnResponse: true
  });

  fastify.diContainer.register({
    redisClient: asFunction(buildRedisClient, {
      lifetime: Lifetime.SINGLETON,
      dispose: async (client: RedisClient) => {
        if (client.isOpen) {
          await client.quit();
        }
      }
    }),
    skinportService: asFunction(
      ({ redisClient }: { redisClient: RedisClient }) => new SkinportService({ cache: redisClient }),
      {
      lifetime: Lifetime.SINGLETON
      }
    ),
    purchaseService: asFunction(() => new PurchaseService(), {
      lifetime: Lifetime.SINGLETON
    })
  });

  fastify.addHook('onReady', async () => {
    const redis = fastify.diContainer.resolve<RedisClient>('redisClient');
    if (!redis.isOpen) {
      await redis.connect();
    }
  });

  fastify.addHook('onClose', async () => {
    const redis = fastify.diContainer.resolve<RedisClient>('redisClient');
    if (redis.isOpen) {
      await redis.quit();
    }
  });
});

export default diPlugin;
