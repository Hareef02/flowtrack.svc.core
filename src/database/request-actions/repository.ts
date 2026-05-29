import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { requestActionsSchemaSql, requestActionsTable } from './db-schema';

export class RequestActionsTableRepository {
	constructor(private readonly pool: Pool) {}

	async createTable(): Promise<void> {
		await this.pool.query(requestActionsSchemaSql);		
	}
}
