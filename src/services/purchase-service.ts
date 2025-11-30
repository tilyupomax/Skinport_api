import { runInTransaction } from '../db/client';
import {
  getProductById,
  getUserByIdForUpdate,
  insertPurchase,
  updateUserBalance,
  Queryable
} from '../db/repositories';
import {
  InsufficientBalanceError,
  NotFoundError,
  ValidationError
} from '../utils/errors';

export type PurchasePayload = {
  userId: number;
  productId: number;
  quantity: number;
};

export type PurchaseResult = {
  userId: number;
  productId: number;
  quantity: number;
  totalPrice: number;
  remainingBalance: number;
  productName: string;
};

const roundMoney = (value: number) => Number(value.toFixed(2));

const assertPositiveInteger = (value: number, fieldName: string) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`${fieldName} must be a positive integer`);
  }
};

export class PurchaseService {
  constructor(private readonly transactionRunner = runInTransaction) {}

  async createPurchase(payload: PurchasePayload): Promise<PurchaseResult> {
    assertPositiveInteger(payload.userId, 'userId');
    assertPositiveInteger(payload.productId, 'productId');
    assertPositiveInteger(payload.quantity, 'quantity');

    return this.transactionRunner(async (trx: Queryable) => {
      const user = await getUserByIdForUpdate(payload.userId, trx);
      if (!user) {
        throw new NotFoundError('User not found', 'USER_NOT_FOUND');
      }

      const product = await getProductById(payload.productId, trx);
      if (!product) {
        throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
      }

      const totalPrice = roundMoney(product.price * payload.quantity);

      if (user.balance < totalPrice) {
        throw new InsufficientBalanceError();
      }

      const remainingBalance = roundMoney(user.balance - totalPrice);

      await insertPurchase(
        {
          userId: user.id,
          productId: product.id,
          quantity: payload.quantity,
          totalPrice
        },
        trx
      );

      await updateUserBalance(user.id, remainingBalance, trx);

      return {
        userId: user.id,
        productId: product.id,
        quantity: payload.quantity,
        totalPrice,
        remainingBalance,
        productName: product.name
      };
    });
  }
}

export default new PurchaseService();
