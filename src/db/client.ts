import postgres, { Sql } from 'postgres';
import env, { isProduction } from '../env';

export type DatabaseClient = Sql;

const sql = postgres(env.DATABASE_URL, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
  ssl: isProduction ? 'require' : undefined
});

export const runInTransaction = async <T>(handler: (trx: DatabaseClient) => Promise<T>) =>
  sql.begin(handler);

export const closeDatabase = async () => sql.end({ timeout: 5 });

export default sql;
