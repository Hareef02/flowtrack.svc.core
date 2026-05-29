import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { query } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { AuthUser, Role } from '../models/types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  description: string | null;
  avatarUrl: string | null;
}

interface UserListRow extends AuthUser {
  createdAt: string;
  updatedAt: string;
}

interface PasswordResetUserRow {
  id: string;
  name: string;
  email: string;
}

interface PasswordResetTokenRow {
  id: string;
  userId: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface UpdateUserInput {
  name: string;
  email: string;
  role: Role;
}

export interface UpdateProfileInput {
  name: string;
  email: string;
  description?: string;
  avatarUrl?: string | null;
}

export class AuthService {
  async listUsers() {
    const result = await query<UserListRow>(
      `SELECT id, name, email, role, description, avatar_url AS "avatarUrl", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM users
       ORDER BY name ASC, email ASC`
    );

    return result.rows;
  }

  async login(email: string, password: string) {
    const result = await query<UserRow>(
      'SELECT id, name, email, password_hash, role, description, avatar_url AS "avatarUrl" FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw new AppError(401, 'Invalid email or password');
    }

    const userPayload: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      description: user.description,
      avatarUrl: user.avatarUrl
    };

    const tokenPayload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    const options: SignOptions = {
      audience: env.jwtAudience,
      expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
      issuer: env.jwtIssuer,
      subject: user.id
    };

    const token = jwt.sign(tokenPayload, env.jwtSecret, options);
    const decoded = jwt.decode(token) as JwtPayload | null;

    return {
      expiresAt: decoded?.exp ? decoded.exp * 1000 : null,
      token,
      user: userPayload
    };
  }

  async createUser(input: CreateUserInput) {
    const passwordHash = await bcrypt.hash(input.password, 10);

    try {
      const result = await query<UserListRow>(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role, description, avatar_url AS "avatarUrl", created_at AS "createdAt", updated_at AS "updatedAt"`,
        [input.name.trim(), input.email.toLowerCase(), passwordHash, input.role]
      );

      return result.rows[0];
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new AppError(409, 'A user with this email already exists');
      }

      throw error;
    }
  }

  async updateUser(id: string, input: UpdateUserInput) {
    try {
      const result = await query<UserListRow>(
        `UPDATE users
         SET name = $1, email = $2, role = $3, updated_at = now()
         WHERE id = $4
         RETURNING id, name, email, role, description, avatar_url AS "avatarUrl", created_at AS "createdAt", updated_at AS "updatedAt"`,
        [input.name.trim(), input.email.toLowerCase(), input.role, id]
      );

      if (!result.rows[0]) {
        throw new AppError(404, 'User not found');
      }

      return result.rows[0];
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if ((error as { code?: string }).code === '23505') {
        throw new AppError(409, 'A user with this email already exists');
      }

      throw error;
    }
  }

  async updateProfile(id: string, input: UpdateProfileInput) {
    try {
      const result = await query<AuthUser>(
        `UPDATE users
         SET name = $1, email = $2, description = $3, avatar_url = $4, updated_at = now()
         WHERE id = $5
         RETURNING id, name, email, role, description, avatar_url AS "avatarUrl"`,
        [input.name.trim(), input.email.toLowerCase(), input.description?.trim() || null, input.avatarUrl ?? null, id]
      );

      if (!result.rows[0]) {
        throw new AppError(404, 'User not found');
      }

      return result.rows[0];
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if ((error as { code?: string }).code === '23505') {
        throw new AppError(409, 'A user with this email already exists');
      }

      throw error;
    }
  }

  async requestPasswordReset(email: string) {
    const result = await query<PasswordResetUserRow>(
      'SELECT id, name, email FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    const user = result.rows[0];
    if (!user) {
      return { resetUrl: null };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const resetUrl = `${env.frontendUrl}/reset-password?token=${token}`;

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '30 minutes')`,
      [user.id, tokenHash]
    );

    return { resetUrl };
  }

  async resetPassword(token: string, password: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const result = await query<PasswordResetTokenRow>(
      `SELECT id, user_id AS "userId"
       FROM password_reset_tokens
       WHERE token_hash = $1
         AND used_at IS NULL
         AND expires_at > now()`,
      [tokenHash]
    );

    const resetToken = result.rows[0];
    if (!resetToken) {
      throw new AppError(400, 'Password reset link is invalid or expired');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await query('UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2', [
      passwordHash,
      resetToken.userId
    ]);

    await query('UPDATE password_reset_tokens SET used_at = now() WHERE id = $1', [resetToken.id]);
  }

  async deleteUser(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw new AppError(400, 'You cannot delete your own user account');
    }

    try {
      const result = await query<{ id: string }>(
        'DELETE FROM users WHERE id = $1 RETURNING id',
        [id]
      );

      if (!result.rows[0]) {
        throw new AppError(404, 'User not found');
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if ((error as { code?: string }).code === '23503') {
        throw new AppError(409, 'This user is linked to existing records and cannot be deleted');
      }

      throw error;
    }
  }
}

export const authService = new AuthService();
