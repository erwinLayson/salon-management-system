import "dotenv/config";
import mysql, { type Pool, type PoolConnection } from "mysql2/promise";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),

    PORT: z.coerce.number().int().min(1).max(65535).default(7000),

    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string(),
    DB_NAME: z.string().min(1),

    DB_CONNECTION_LIMIT: z.coerce
        .number()
        .int()
        .positive()
        .default(10),
});

export const env = envSchema.parse(process.env);

export const pool: Pool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: env.DB_CONNECTION_LIMIT,
    queueLimit: 0,
});

/**
 * Verifies MySQL pool connectivity by acquiring a pooled connection and pinging.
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
 * Runs an operation inside an atomic MySQL transaction, rolling back on failure.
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
 * Closes all pooled MySQL connections cleanly during shutdown.
 */
export async function closeDatabasePool(): Promise<void> {
    await pool.end();
}
