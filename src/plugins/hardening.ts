import fp from 'fastify-plugin';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import compress from '@fastify/compress';
import rateLimit from '@fastify/rate-limit';
import underPressure from '@fastify/under-pressure';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import env from '../env';
import sql from '../db/client';
import type { RedisClient } from '../cache/redis-client';

const parseOrigins = () => {
  if (env.CORS_ORIGINS === '*') {
    return true;
  }

  return env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const parseAllowList = () =>
  env.RATE_LIMIT_ALLOW_LIST
    ? env.RATE_LIMIT_ALLOW_LIST.split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
    : [];

const hardeningPlugin: FastifyPluginAsyncZod = async (fastify) => {
  await fastify.register(helmet, {
    contentSecurityPolicy: false
  });

  const corsOrigins = parseOrigins();
  await fastify.register(cors, {
    origin: corsOrigins,
    credentials: corsOrigins === true ? false : true
  });

  await fastify.register(compress, {
    global: true
  });

  const allowList = parseAllowList();
  await fastify.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_TIME_WINDOW_MS,
    allowList: allowList.length ? allowList : undefined,
    addHeaders: {
      'x-ratelimit-limit': true,
      'x-ratelimit-remaining': true,
      'x-ratelimit-reset': true
    }
  });

  const healthcheckRouteOpts = { logLevel: 'warn' as const };

  await fastify.register(underPressure, {
    maxEventLoopDelay: env.HEALTHCHECK_MAX_EVENT_LOOP_DELAY_MS,
    maxHeapUsedBytes: env.HEALTHCHECK_MAX_HEAP_USED_BYTES,
    maxRssBytes: env.HEALTHCHECK_MAX_RSS_BYTES,
    exposeStatusRoute: env.HEALTHCHECK_ROUTE
      ? {
          url: env.HEALTHCHECK_ROUTE,
          routeOpts: healthcheckRouteOpts
        }
      : undefined,
    healthCheck: async () => {
      await sql`select 1`;
      const redis = fastify.diContainer?.resolve<RedisClient>('redisClient');
      if (!redis || !redis.isOpen) {
        throw new Error('Redis connection not available');
      }

      await redis.ping();
      return { postgres: 'up', redis: 'up' };
    }
  });
};

export default fp(hardeningPlugin, {
  name: 'hardening-plugin'
});
