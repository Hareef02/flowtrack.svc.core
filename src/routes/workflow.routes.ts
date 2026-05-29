import { Router } from 'express';
import { workflowController } from '../controllers/workflow.controller';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { authorize } from '../middleware/rbac';

export const workflowRouter = Router();

workflowRouter.use(authenticate);
workflowRouter.get('/', asyncHandler(workflowController.list.bind(workflowController)));
workflowRouter.post('/', authorize('Admin'), asyncHandler(workflowController.create.bind(workflowController)));
