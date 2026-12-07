import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql, { type RowDataPacket } from "mysql2/promise";
import { env } from "../config/database.ts";

interface MigrationRow extends RowDataPacket {
    version: string;
}

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(currentDir, "migrations");

const SCHEMA_MIGRATIONS_DDL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    version VARCHAR(255) NOT NULL,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_schema_migrations_version (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

/**
 * Ensures the target database and schema_migrations tracking table exist,
 * then applies or reports pending .sql migrations in lexical order.
 */
async function runMigrations(): Promise<void> {
    const statusOnly = process.argv.includes("--status");

    const connection = await mysql.createConnection({
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        multipleStatements: true,
    });

    try {
        const escapedDbName = mysql.escapeId(env.DB_NAME);
        await connection.query(
            `CREATE DATABASE IF NOT EXISTS ${escapedDbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
        );
        await connection.query(`USE ${escapedDbName}`);
        await connection.query(SCHEMA_MIGRATIONS_DDL);

        const [appliedRows] = await connection.query<MigrationRow[]>(
            "SELECT version FROM schema_migrations ORDER BY version ASC",
        );
        const appliedSet = new Set(appliedRows.map((row) => row.version));

        const entries = await readdir(migrationsDir);
        const sqlFiles = entries
            .filter((name) => name.endsWith(".sql"))
            .sort((a, b) => a.localeCompare(b));

        if (sqlFiles.length === 0) {
            console.log("No migration files found.");
            return;
        }

        if (statusOnly) {
            for (const file of sqlFiles) {
                const state = appliedSet.has(file) ? "applied" : "pending";
                console.log(`[${state}] ${file}`);
            }
            return;
        }

        let appliedCount = 0;
        for (const file of sqlFiles) {
            if (appliedSet.has(file)) {
                console.log(`[skip] ${file} (already applied)`);
                continue;
            }

            const sql = await readFile(path.join(migrationsDir, file), "utf8");
            if (sql.trim().length === 0) {
                console.log(`[skip] ${file} (empty file)`);
                continue;
            }

            console.log(`[apply] ${file}...`);
            await connection.query(sql);
            await connection.query(
                "INSERT INTO schema_migrations (version) VALUES (?)",
                [file],
            );
            appliedCount += 1;
            console.log(`[done] ${file}`);
        }

        if (appliedCount === 0) {
            console.log("Database is already up to date.");
        } else {
            console.log(`Applied ${appliedCount} migration(s) to ${env.DB_NAME}.`);
        }
    } finally {
        await connection.end();
    }
}

runMigrations().catch((error: unknown) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
});
