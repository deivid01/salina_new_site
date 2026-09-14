import './env';
import { getPool } from '../lib/server/db';
import { cleanStorageGarbage } from '../lib/server/storage';
import { logError } from '../lib/server/errors';

cleanStorageGarbage()
  .then(() => console.log('Fila de exclusão processada.'))
  .catch((error) => {
    logError('storage.cleanup', error);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
