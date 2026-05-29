import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { usersSchemaSql, usersSeedSql, usersTable } from './db-schema';

export class UsersTableRepository {
	constructor(private readonly pool: Pool) { }

	async createTable(): Promise<void> {
		await this.pool.query(usersSchemaSql);
	}

	async seedData(): Promise<void> {
		await this.pool.query(usersSeedSql);
	}
}
