import { Router } from 'express';
import { requestController } from '../controllers/request.controller';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

export const requestRouter = Router();

requestRouter.use(authenticate);
requestRouter.get('/', asyncHandler(requestController.list.bind(requestController)));
requestRouter.post('/', asyncHandler(requestController.create.bind(requestController)));
requestRouter.get('/:id/history', asyncHandler(requestController.history.bind(requestController)));
requestRouter.put('/:id', asyncHandler(requestController.update.bind(requestController)));
requestRouter.delete('/:id', asyncHandler(requestController.delete.bind(requestController)));
requestRouter.post('/:id/submit', asyncHandler(requestController.submit.bind(requestController)));
requestRouter.post('/:id/approve', asyncHandler(requestController.approve.bind(requestController)));
requestRouter.post('/:id/reject', asyncHandler(requestController.reject.bind(requestController)));
requestRouter.post('/:id/send-back', asyncHandler(requestController.sendBack.bind(requestController)));
