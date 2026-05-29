import { Router } from 'express';
import { notificationController } from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

export const notificationRouter = Router();

notificationRouter.use(authenticate);
notificationRouter.get('/', asyncHandler(notificationController.list.bind(notificationController)));
notificationRouter.patch('/:id/read', asyncHandler(notificationController.markRead.bind(notificationController)));
