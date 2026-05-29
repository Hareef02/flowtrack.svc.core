import { Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth.service';
import { AppError } from '../middleware/errorHandler';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const createUserSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['Admin', 'Manager', 'Employee', 'HR'])
});

const updateUserSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email(),
  role: z.enum(['Admin', 'Manager', 'Employee', 'HR'])
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email(),
  description: z.string().optional(),
  avatarUrl: z.string().nullable().optional()
});

const passwordResetRequestSchema = z.object({
  email: z.string().email()
});

const passwordResetConfirmSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8)
});

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

export class AuthController {
  async listUsers(_req: Request, res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await authService.listUsers());
  }

  async login(req: Request, res: Response) {
    const input = loginSchema.parse(req.body);
    const attemptKey = `${req.ip}:${input.email.toLowerCase()}`;
    this.assertLoginAllowed(attemptKey);

    try {
      const result = await authService.login(input.email, input.password);
      loginAttempts.delete(attemptKey);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Pragma', 'no-cache');
      res.json(result);
    } catch (error) {
      this.recordFailedLogin(attemptKey);
      throw error;
    }
  }

  async createUser(req: Request, res: Response) {
    const input = createUserSchema.parse(req.body);
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(await authService.createUser(input));
  }

  async requestPasswordReset(req: Request, res: Response) {
    const input = passwordResetRequestSchema.parse(req.body);
    const result = await authService.requestPasswordReset(input.email);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      message: 'If that email exists, a password reset link has been created.',
      resetUrl: result.resetUrl
    });
  }

  async resetPassword(req: Request, res: Response) {
    const input = passwordResetConfirmSchema.parse(req.body);
    await authService.resetPassword(input.token, input.password);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ message: 'Password reset successfully.' });
  }

  async updateUser(req: Request, res: Response) {
    const input = updateUserSchema.parse(req.body);
    res.setHeader('Cache-Control', 'no-store');
    res.json(await authService.updateUser(req.params.id, input));
  }

  async updateProfile(req: Request, res: Response) {
    const input = updateProfileSchema.parse(req.body);
    res.setHeader('Cache-Control', 'no-store');
    res.json(await authService.updateProfile(req.user!.id, input));
  }

  async deleteUser(req: Request, res: Response) {
    await authService.deleteUser(req.params.id, req.user!.id);
    res.status(204).send();
  }

  private assertLoginAllowed(key: string) {
    const attempt = loginAttempts.get(key);
    if (!attempt) {
      return;
    }

    if (Date.now() > attempt.resetAt) {
      loginAttempts.delete(key);
      return;
    }

    if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
      throw new AppError(429, 'Too many login attempts. Please try again later.');
    }
  }

  private recordFailedLogin(key: string) {
    const now = Date.now();
    const current = loginAttempts.get(key);

    if (!current || now > current.resetAt) {
      loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
      return;
    }

    loginAttempts.set(key, { count: current.count + 1, resetAt: current.resetAt });
  }
}

export const authController = new AuthController();
