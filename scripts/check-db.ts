import './env';
import { getPool } from '../lib/server/db';
import { logError } from '../lib/server/errors';

getPool()
  .query('SELECT 1 FROM newspaper_editions LIMIT 1')
  .then(() => console.log('PostgreSQL conectado; schema do jornal disponível.'))
  .catch((error) => {
    logError('database.check', error);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
