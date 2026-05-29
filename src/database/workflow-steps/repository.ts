import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { workflowStepsSchemaSql, workflowStepsTable } from './db-schema';

export class WorkflowStepsTableRepository {
	constructor(private readonly pool: Pool) {}

	async createTable(): Promise<void> {
		await this.pool.query(workflowStepsSchemaSql);		
	}
}
