import { Pool } from 'pg';
import { logger } from '../config/logger';
import { AuditLogsTableRepository } from './audit-logs/repository';
import { NotificationsTableRepository } from './notifications/repository';
import { PasswordResetTokensTableRepository } from './password-reset-tokens/repository';
import { RequestActionsTableRepository } from './request-actions/repository';
import { RequestsTableRepository } from './requests/repository';
import { UsersTableRepository } from './users/repository';
import { WorkflowStepsTableRepository } from './workflow-steps/repository';
import { WorkflowsTableRepository } from './workflows/repository';

type SetupDatabaseOptions = {
	seedData?: boolean;
};

export async function setupDatabase(pool: Pool, options: SetupDatabaseOptions = {}): Promise<void> {
	const seedData = options.seedData ?? true;
	const usersRepository = new UsersTableRepository(pool);

	logger.info('Creating database tables...');
	await usersRepository.createTable();
	await new WorkflowsTableRepository(pool).createTable();
	await new WorkflowStepsTableRepository(pool).createTable();
	await new RequestsTableRepository(pool).createTable();
	await new RequestActionsTableRepository(pool).createTable();
	await new AuditLogsTableRepository(pool).createTable();
	await new NotificationsTableRepository(pool).createTable();
	await new PasswordResetTokensTableRepository(pool).createTable();
	logger.info('Database tables created successfully');

	if (!seedData) {
		return;
	}

	logger.info('Inserting seed data...');
	await usersRepository.seedData();
	logger.info('Seed data inserted successfully');
}
