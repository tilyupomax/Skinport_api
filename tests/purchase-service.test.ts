import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PurchaseService } from '../src/services/purchase-service';
import type { DatabaseClient } from '../src/db/client';

vi.mock('../src/db/repositories', () => ({
  getUserByIdForUpdate: vi.fn(),
  getProductById: vi.fn(),
  insertPurchase: vi.fn(),
  updateUserBalance: vi.fn()
}));

import * as repositories from '../src/db/repositories';

const repoMocks = vi.mocked(repositories, true);

const passthroughTransaction = async <T>(handler: (trx: DatabaseClient) => Promise<T>) =>
  handler({} as unknown as DatabaseClient);

const buildService = () => new PurchaseService(passthroughTransaction);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('PurchaseService', () => {
  it('rejects when user does not have enough balance', async () => {
    repoMocks.getUserByIdForUpdate.mockResolvedValue({ id: 1, email: 'user@test.com', balance: 5 });
    repoMocks.getProductById.mockResolvedValue({ id: 2, name: 'Premium Item', price: 10 });

    const service = buildService();

    await expect(
      service.createPurchase({ userId: 1, productId: 2, quantity: 1 })
    ).rejects.toThrow('Insufficient balance');
  });

  it('rejects when product is missing', async () => {
    repoMocks.getUserByIdForUpdate.mockResolvedValue({ id: 1, email: 'user@test.com', balance: 50 });
    repoMocks.getProductById.mockResolvedValue(null);

    const service = buildService();

    await expect(
      service.createPurchase({ userId: 1, productId: 999, quantity: 1 })
    ).rejects.toThrow('Product not found');
  });

  it('creates a purchase and returns updated balance', async () => {
    repoMocks.getUserByIdForUpdate.mockResolvedValue({ id: 1, email: 'user@test.com', balance: 50 });
    repoMocks.getProductById.mockResolvedValue({ id: 2, name: 'Premium Item', price: 10.75 });

    const service = buildService();

    const result = await service.createPurchase({ userId: 1, productId: 2, quantity: 2 });

    expect(repoMocks.insertPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 1,
        productId: 2,
        quantity: 2,
        totalPrice: 21.5
      }),
      expect.anything()
    );

    expect(repoMocks.updateUserBalance).toHaveBeenCalledWith(1, 28.5, expect.anything());

    expect(result).toMatchObject({
      userId: 1,
      productId: 2,
      quantity: 2,
      totalPrice: 21.5,
      remainingBalance: 28.5,
      productName: 'Premium Item'
    });
  });
});
