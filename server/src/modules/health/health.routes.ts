import { Router, type Router as ExpressRouter } from 'express';
import { healthController } from './health.controller.js';

const healthRouter: ExpressRouter = Router();

healthRouter.get('/', healthController.getHealth);

export { healthRouter };
