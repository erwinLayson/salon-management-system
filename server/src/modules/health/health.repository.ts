import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../../config/database.js';

interface HealthPingRow extends RowDataPacket {
  ok: number;
  dbVersion: string;
  dbName: string | null;
}

export interface DatabasePingResult {
  connected: boolean;
  version: string;
  database: string | null;
}

export class HealthRepository {
  /**
   * Executes a lightweight SQL query to confirm database responsiveness.
   */
  async pingDatabase(): Promise<DatabasePingResult> {
    const [rows] = await pool.query<HealthPingRow[]>(
      'SELECT 1 AS ok, VERSION() AS dbVersion, DATABASE() AS dbName',
    );
    const row = rows[0];
    if (!row || row.ok !== 1) {
      throw new Error('Unexpected database health check response');
    }

    return {
      connected: true,
      version: row.dbVersion,
      database: row.dbName,
    };
  }
}

export const healthRepository = new HealthRepository();
