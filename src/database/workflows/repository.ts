import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { workflowsSchemaSql, workflowsTable } from './db-schema';

export class WorkflowsTableRepository {
	constructor(private readonly pool: Pool) { }

	async createTable(): Promise<void> {
		await this.pool.query(workflowsSchemaSql);
	} 
}
