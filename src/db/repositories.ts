import sql, { DatabaseClient } from './client';

export type Queryable = DatabaseClient;

export type UserRecord = {
  id: number;
  email: string;
  balance: number;
};

export type ProductRecord = {
  id: number;
  name: string;
  price: number;
};

export type PurchaseRecord = {
  id: number;
  userId: number;
  productId: number;
  quantity: number;
  totalPrice: number;
  createdAt: Date;
};

const toUserRecord = (row: { id: number; email: string; balance: string }): UserRecord => ({
  id: row.id,
  email: row.email,
  balance: Number(row.balance)
});

const toProductRecord = (row: { id: number; name: string; price: string }): ProductRecord => ({
  id: row.id,
  name: row.name,
  price: Number(row.price)
});

export const getUserById = async (userId: number, executor: Queryable = sql): Promise<UserRecord | null> => {
  const rows = await executor<{ id: number; email: string; balance: string }[]>`
    select id, email, balance
    from users
    where id = ${userId}
  `;

  if (!rows.length) {
    return null;
  }

  return toUserRecord(rows[0]);
};

export const getUserByIdForUpdate = async (
  userId: number,
  executor: Queryable
): Promise<UserRecord | null> => {
  const rows = await executor<{ id: number; email: string; balance: string }[]>`
    select id, email, balance
    from users
    where id = ${userId}
    for update
  `;

  if (!rows.length) {
    return null;
  }

  return toUserRecord(rows[0]);
};

export const getProductById = async (
  productId: number,
  executor: Queryable = sql
): Promise<ProductRecord | null> => {
  const rows = await executor<{ id: number; name: string; price: string }[]>`
    select id, name, price
    from products
    where id = ${productId}
  `;

  if (!rows.length) {
    return null;
  }

  return toProductRecord(rows[0]);
};

export const insertPurchase = async (
  params: { userId: number; productId: number; quantity: number; totalPrice: number },
  executor: Queryable
): Promise<void> => {
  await executor`
    insert into purchases (user_id, product_id, quantity, total_price)
    values (${params.userId}, ${params.productId}, ${params.quantity}, ${params.totalPrice})
  `;
};

export const updateUserBalance = async (
  userId: number,
  newBalance: number,
  executor: Queryable
): Promise<void> => {
  await executor`
    update users
    set balance = ${newBalance}
    where id = ${userId}
  `;
};

export default {
  getUserById,
  getUserByIdForUpdate,
  getProductById,
  insertPurchase,
  updateUserBalance
};
