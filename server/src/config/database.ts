import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import { env } from './environment.js';

export const pool: Pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  queueLimit: 0,
  timezone: 'Z',
});

/**
 * Verifies MySQL pool connectivity by acquiring a connection and issuing a ping.
 */
export async function testDatabaseConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

/**
 * Runs an operation inside an atomic MySQL transaction, rolling back on error.
 */
export async function withTransaction<T>(
  operation: (connection: PoolConnection) => Promise<T>,
): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Gracefully closes all pooled MySQL connections during server shutdown.
 */
export async function closeDatabasePool(): Promise<void> {
  await pool.end();
}
