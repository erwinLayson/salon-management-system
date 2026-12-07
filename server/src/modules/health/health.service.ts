import { env } from '../../config/environment.js';
import { healthRepository } from './health.repository.js';

export interface SystemHealthStatus {
  status: 'ok' | 'degraded';
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    status: 'connected' | 'disconnected';
    name: string;
    version?: string;
    error?: string;
  };
}

export class HealthService {
  /**
   * Aggregates API runtime and MySQL connectivity telemetry.
   */
  async getHealthStatus(): Promise<SystemHealthStatus> {
    const timestamp = new Date().toISOString();
    const uptimeSeconds = Math.floor(process.uptime());

    try {
      const dbResult = await healthRepository.pingDatabase();
      return {
        status: 'ok',
        environment: env.NODE_ENV,
        timestamp,
        uptimeSeconds,
        database: {
          status: 'connected',
          name: dbResult.database ?? env.DB_NAME,
          version: dbResult.version,
        },
      };
    } catch (error) {
      return {
        status: 'degraded',
        environment: env.NODE_ENV,
        timestamp,
        uptimeSeconds,
        database: {
          status: 'disconnected',
          name: env.DB_NAME,
          error: error instanceof Error ? error.message : 'Database connection error',
        },
      };
    }
  }
}

export const healthService = new HealthService();
