import './env';
import { getPool } from '../lib/server/db';
import { logError } from '../lib/server/errors';

async function check() {
  const pool = getPool();
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL conectado e autenticado. Execute db:migrate para preparar o schema.');
  } finally {
    await pool.end();
  }
}

check().catch((error) => {
  logError('database.check', error);
  process.exitCode = 1;
});
