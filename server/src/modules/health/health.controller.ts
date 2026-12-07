import type { RequestHandler } from 'express';
import { sendSuccess } from '../../utils/api-response.js';
import { healthService } from './health.service.js';

export class HealthController {
  /**
   * GET /api/health — Returns API and MySQL readiness status.
   */
  getHealth: RequestHandler = async (_req, res) => {
    const health = await healthService.getHealthStatus();
    const statusCode = health.status === 'ok' ? 200 : 503;

    sendSuccess(res, {
      statusCode,
      message:
        health.status === 'ok'
          ? 'SalonEase API and database are operational'
          : 'SalonEase API is running, but database connection failed',
      data: health,
    });
  };
}

export const healthController = new HealthController();
