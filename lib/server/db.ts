import 'server-only';
import { Pool, type PoolClient } from 'pg';
import { ConfigurationError, logError } from './errors';

const globalDb = globalThis as typeof globalThis & { salinaPool?: Pool };

export function getPool() {
  if (!globalDb.salinaPool) {
    if (!process.env.DATABASE_URL && !process.env.POSTGRES_DB) {
      throw new ConfigurationError('Configure DATABASE_URL ou POSTGRES_DB.');
    }
    const max = Number(process.env.POSTGRES_POOL_MAX || 10);
    if (!Number.isInteger(max) || max < 1 || max > 50)
      throw new ConfigurationError('POSTGRES_POOL_MAX inválido.');
    globalDb.salinaPool = new Pool({
      ...(process.env.DATABASE_URL
        ? { connectionString: process.env.DATABASE_URL }
        : {
            host: process.env.POSTGRES_HOST || '127.0.0.1',
            port: Number(process.env.POSTGRES_PORT || 5432),
            database: process.env.POSTGRES_DB,
            user: process.env.POSTGRES_USER,
            password: process.env.POSTGRES_PASSWORD,
          }),
      max,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: 15000,
      application_name: 'salina-site',
    });
    globalDb.salinaPool.on('error', (error) => logError('database.pool', error));
  }
  return globalDb.salinaPool;
}

export async function transaction<T>(operation: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client
      .query('ROLLBACK')
      .catch((rollbackError) => logError('database.rollback', rollbackError));
    throw error;
  } finally {
    client.release();
  }
}
