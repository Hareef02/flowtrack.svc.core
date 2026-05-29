import { Pool } from 'pg';
import { logger } from '../../config/logger';
import { auditLogsSchemaSql, auditLogsTable } from './db-schema';

export class AuditLogsTableRepository {
	constructor(private readonly pool: Pool) {}

	async createTable(): Promise<void> {
		await this.pool.query(auditLogsSchemaSql);		
	}
}
