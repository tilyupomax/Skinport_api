import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sql, { closeDatabase } from '../db/client';
import '../env';

const schemaPath = path.resolve(__dirname, '../../db/schema.sql');

const applySchema = async () => {
  try {
    const ddl = await readFile(schemaPath, 'utf8');
    await sql.unsafe(ddl);
    console.log('Database schema applied successfully.');
  } finally {
    await closeDatabase();
  }
};

applySchema().catch((error: unknown) => {
  console.error('Failed to apply database schema:', error);
  process.exitCode = 1;
});
