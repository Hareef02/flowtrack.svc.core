import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { authorize } from '../middleware/rbac';

export const authRouter = Router();

authRouter.post('/login', asyncHandler(authController.login.bind(authController)));
authRouter.post('/password-reset/request', asyncHandler(authController.requestPasswordReset.bind(authController)));
authRouter.post('/password-reset/confirm', asyncHandler(authController.resetPassword.bind(authController)));
authRouter.put('/me', authenticate, asyncHandler(authController.updateProfile.bind(authController)));
authRouter.get('/users', authenticate, authorize('Admin'), asyncHandler(authController.listUsers.bind(authController)));
authRouter.post('/users', authenticate, authorize('Admin'), asyncHandler(authController.createUser.bind(authController)));
authRouter.put('/users/:id', authenticate, authorize('Admin'), asyncHandler(authController.updateUser.bind(authController)));
authRouter.delete('/users/:id', authenticate, authorize('Admin'), asyncHandler(authController.deleteUser.bind(authController)));
