import { createClient } from 'redis';
import env from '../env';

export type RedisClient = ReturnType<typeof createClient>;

export const buildRedisClient = (): RedisClient => {
  const client = createClient({ url: env.REDIS_URL });

  client.on('error', (err) => {
    console.error('Redis error', err);
  });

  return client;
};

export default buildRedisClient;
