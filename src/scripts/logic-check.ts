import { randomUUID } from 'crypto';
import type { Response } from 'undici';
import sql, { closeDatabase } from '../db/client';
import { buildRedisClient } from '../cache/redis-client';
import {
  SkinportService,
  type SkinportItem
} from '../services/skinport-service';
import { PurchaseService } from '../services/purchase-service';

const LOG_PREFIX = '[logic-check]';

const log = (message: string) => {
  console.log(`${LOG_PREFIX} ${message}`);
};

const fail = (message: string): never => {
  throw new Error(`${LOG_PREFIX} ${message}`);
};

const assert = (condition: unknown, message: string) => {
  if (!condition) {
    fail(message);
  }
};

const roundMoney = (value: number) => Number(value.toFixed(2));

const SKINPORT_FIXTURE: SkinportItem[] = [
  {
    market_hash_name: 'Logic Check | AK-47 Redline',
    min_price: 5.92,
    min_price_tradable: 6.25,
    currency: 'EUR'
  },
  {
    market_hash_name: 'Logic Check | AWP Asiimov',
    min_price: 89.99,
    min_price_tradable: 97.45,
    currency: 'EUR'
  }
];

const buildFixtureFetcher = (payload: SkinportItem[] = SKINPORT_FIXTURE) => {
  return () =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(payload)
    } as Response);
};

const insertTestUser = async () => {
  const email = `logic-check+${randomUUID()}@example.com`;
  const balance = 500;

  const [row] = await sql<{ id: number; balance: string }[]>`
    insert into users (email, balance)
    values (${email}, ${balance})
    returning id, balance
  `;

  return {
    id: row.id,
    balance: Number(row.balance)
  };
};

const insertTestProduct = async () => {
  const [row] = await sql<{ id: number; name: string; price: string }[]>`
    insert into products (name, price)
    values (${`Logic Probe Item ${randomUUID().slice(0, 8)}`}, ${84.75})
    returning id, name, price
  `;

  return {
    id: row.id,
    name: row.name,
    price: Number(row.price)
  };
};

const cleanupArtifacts = async (userId: number, productId: number | null) => {
  await sql`
    delete from purchases
    where user_id = ${userId}
  `;

  await sql`
    delete from users
    where id = ${userId}
  `;

  if (productId !== null) {
    await sql`
      delete from products
      where id = ${productId}
    `;
  }
};

const verifySkinportFlow = async () => {
  const redisClient = buildRedisClient();
  await redisClient.connect();
  const useLiveApi = process.env.LOGIC_CHECK_REAL_SKINPORT === 'true';
  const skinportService = new SkinportService({
    cache: redisClient,
    fetcher: useLiveApi ? undefined : buildFixtureFetcher()
  });

  try {
    log(
      useLiveApi
        ? 'Using live Skinport API for verification'
        : 'Using Skinport fixture payload for verification'
    );
    log('Clearing Skinport cache');
    await skinportService.clearCache();

    log('Fetching Skinport prices with force refresh');
    const fresh = await skinportService.getMinPrices(true);
    log(`Skinport fresh payload: ${JSON.stringify(fresh)}`);
    assert(Array.isArray(fresh), 'Skinport payload is not an array');

    log('Fetching Skinport prices from cache');
    const cached = await skinportService.getMinPrices();
    log(`Skinport cached payload: ${JSON.stringify(cached)}`);
    assert(Array.isArray(cached), 'Cached Skinport payload is not an array');

    const freshPayload = JSON.stringify(fresh);
    const cachedPayload = JSON.stringify(cached);
    assert(freshPayload === cachedPayload, 'Cached Skinport payload differs from fresh payload');

    log('Skinport logic verified');
  } finally {
    if (redisClient.isOpen) {
      await redisClient.quit();
    }
  }
};

const verifyPurchaseFlow = async () => {
  const purchaseService = new PurchaseService();

  const user = await insertTestUser();
  log(`Inserted test user: ${JSON.stringify(user)}`);
  let product: { id: number; name: string; price: number } | null = null;
  const quantity = 2;

  try {
    product = await insertTestProduct();
    if (!product) {
      fail('Failed to create test product');
    }
    log(`Inserted test product: ${JSON.stringify(product)}`);
    log('Executing purchase flow');
    const result = await purchaseService.createPurchase({
      userId: user.id,
      productId: product.id,
      quantity
    });
    log(`Purchase result: ${JSON.stringify(result)}`);

    const expectedTotal = roundMoney(product.price * quantity);
    const expectedRemaining = roundMoney(user.balance - expectedTotal);

    assert(result.userId === user.id, 'Returned user id mismatch');
    assert(result.productId === product.id, 'Returned product id mismatch');
    assert(result.productName === product.name, 'Returned product name mismatch');
    assert(result.quantity === quantity, 'Returned quantity mismatch');
    assert(result.totalPrice === expectedTotal, 'Total price calculation mismatch');
    assert(result.remainingBalance === expectedRemaining, 'Remaining balance calculation mismatch');

    log('Purchase logic verified');
  } finally {
    await cleanupArtifacts(user.id, product ? product.id : null);
  }
};

const main = async () => {
  log('Starting logic verification script');

  await verifySkinportFlow();
  await verifyPurchaseFlow();

  log('All logic checks passed');
};

main()
  .catch((error: unknown) => {
    console.error(`${LOG_PREFIX} Failure`, error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDatabase();
  });
