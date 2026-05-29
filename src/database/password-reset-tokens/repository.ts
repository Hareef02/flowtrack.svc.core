import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { passwordResetTokensSchemaSql, passwordResetTokensTable } from './db-schema';

export class PasswordResetTokensTableRepository {
	constructor(private readonly pool: Pool) {}

	async createTable(): Promise<void> {
		await this.pool.query(passwordResetTokensSchemaSql);		
	}
}
