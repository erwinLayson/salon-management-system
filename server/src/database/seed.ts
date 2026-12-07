import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/environment.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeeds(): Promise<void> {
  const seedsDir = path.join(__dirname, 'seeds');
  const entries = await readdir(seedsDir);
  const sqlFiles = entries.filter((file) => file.endsWith('.sql')).sort();

  if (sqlFiles.length === 0) {
    console.log('[Seeds] No SQL seed files found.');
    return;
  }

  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    multipleStatements: true,
    timezone: 'Z',
  });

  try {
    for (const file of sqlFiles) {
      const sql = await readFile(path.join(seedsDir, file), 'utf8');
      if (sql.trim().length > 0) {
        await connection.query(sql);
        console.log(`[Seeds] Applied ${file}`);
      }
    }
  } finally {
    await connection.end();
  }
}

runSeeds().catch((error: unknown) => {
  console.error('[Seeds] Failed to apply seed files:', error);
  process.exit(1);
});
