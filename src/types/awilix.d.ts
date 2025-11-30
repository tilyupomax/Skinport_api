import type { RedisClient } from '../cache/redis-client';
import type { SkinportService } from '../services/skinport-service';
import type { PurchaseService } from '../services/purchase-service';

declare module '@fastify/awilix' {
  interface Cradle {
    redisClient: RedisClient;
    skinportService: SkinportService;
    purchaseService: PurchaseService;
  }

  interface RequestCradle extends Cradle {}
}
