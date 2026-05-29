import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { requestsSchemaSql, requestsTable } from './db-schema';

export class RequestsTableRepository {
	constructor(private readonly pool: Pool) {}

	async createTable(): Promise<void> {
		await this.pool.query(requestsSchemaSql);		
	}
}
