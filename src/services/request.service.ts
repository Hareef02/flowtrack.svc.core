import { pool, query } from '../config/db';
import { logger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { AuthUser, RequestAction, RequestActionHistory, RequestStatus, Role } from '../models/types';
import { auditService } from './audit.service';
import { notificationService } from './notification.service';
import { NotificationTemplateKey } from './notification-template.service';

interface WorkflowStepRow {
	step_order: number;
	approver_role: Role;
}

interface WorkflowStatusRow {
	id: string;
	status: 'Active' | 'Inactive';
}

interface RequestRow {
	id: string;
	workflow_id: string;
	requester_id: string;
	title: string;
	payload: object;
	status: RequestStatus;
	current_step_order: number | null;
	current_approver_role: Role | null;
	is_delete: boolean;
}

export class RequestService {
	async create(input: { workflowId: string; title: string; payload?: object; submit?: boolean }, user: AuthUser) {
		await this.ensureActiveWorkflow(input.workflowId);
		const firstStep = await this.getStep(input.workflowId, 1);
		if (!firstStep) {
			throw new AppError(400, 'Workflow has no approval steps');
		}

		const status: RequestStatus = input.submit === false ? 'Draft' : 'Pending';
		const currentStep = status === 'Draft' ? null : firstStep.step_order;
		const currentRole = status === 'Draft' ? null : firstStep.approver_role;

		const result = await query<{ id: string }>(
			`INSERT INTO requests (workflow_id, requester_id, title, payload, status, current_step_order, current_approver_role) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
			[input.workflowId, user.id, input.title, input.payload ?? {}, status, currentStep, currentRole]
		);

		const requestId = result.rows[0].id;
		await this.recordAction(requestId, user.id, input.submit === false ? 'Created' : 'Submitted', null, status, null, currentStep);
		await auditService.log(user.id, 'REQUEST_CREATED', 'Request', requestId, { status });
		logger.info(
			input.submit === false
				? `Request created as draft: requestId=${requestId}, title="${input.title}", requester=${user.name} (${user.role})`
				: `Request submitted: requestId=${requestId}, title="${input.title}", requester=${user.name} (${user.role}), step=${currentStep}, waitingFor=${currentRole}`
		);
		return this.getById(requestId, user);
	}

	async list(user: AuthUser, filters: { status?: string; workflowId?: string }) {
		const where: string[] = ['r.is_delete = false'];
		const params: unknown[] = [];

		if (user.role !== 'Admin') {
			params.push(user.id, user.role);
			where.push(`(r.requester_id = $${params.length - 1} OR r.current_approver_role = $${params.length})`);
		}

		if (filters.status) {
			params.push(filters.status);
			where.push(`r.status = $${params.length}`);
		}

		if (filters.workflowId) {
			params.push(filters.workflowId);
			where.push(`r.workflow_id = $${params.length}`);
		}

		const result = await query(
			`SELECT r.id, r.workflow_id AS "workflowId", r.requester_id AS "requesterId",
        r.title, r.payload, r.status, r.current_step_order AS "currentStepOrder",
        r.current_approver_role AS "currentApproverRole", r.created_at AS "createdAt",
        w.name AS "workflowName", u.name AS "requesterName"
       FROM requests r
       JOIN workflows w ON w.id = r.workflow_id
       JOIN users u ON u.id = r.requester_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY r.created_at DESC`,
			params
		);

		return result.rows;
	}

	async approve(id: string, user: AuthUser, comments?: string) {
		return this.transition(id, user, 'Approved', comments);
	}

	async update(id: string, input: { title: string; payload?: object }, user: AuthUser) {
		const request = await this.getEditableRequest(id, user);

		await query(
			`UPDATE requests SET title = $1, payload = $2, updated_at = now() WHERE id = $3`,
			[input.title, input.payload ?? request.payload, id]
		);

		await auditService.log(user.id, 'REQUEST_UPDATED', 'Request', id, { title: input.title });
		logger.info(`Request updated: requestId=${id}, title="${input.title}", actor=${user.name} (${user.role})`);
		return this.getById(id, user);
	}

	async submit(id: string, user: AuthUser) {
		const request = await this.getEditableRequest(id, user);
		await this.ensureActiveWorkflow(request.workflow_id);
		const firstStep = await this.getStep(request.workflow_id, 1);

		if (!firstStep) {
			throw new AppError(400, 'Workflow has no approval steps');
		}

		await query(
			`UPDATE requests SET status = 'Pending', current_step_order = $1, current_approver_role = $2, updated_at = now() WHERE id = $3`,
			[firstStep.step_order, firstStep.approver_role, id]
		);

		await this.recordAction(id, user.id, 'Submitted', request.status, 'Pending', null, firstStep.step_order);
		await auditService.log(user.id, 'REQUEST_RESUBMITTED', 'Request', id, { fromStatus: request.status });
		logger.info(`Request submitted: requestId=${id}, actor=${user.name} (${user.role}), step=${firstStep.step_order}, waitingFor=${firstStep.approver_role}`);
		return this.getById(id, user);
	}

	async reject(id: string, user: AuthUser, comments?: string) {
		return this.transition(id, user, 'Rejected', comments);
	}

	async sendBack(id: string, user: AuthUser, comments?: string) {
		return this.transition(id, user, 'SentBack', comments);
	}

	async history(id: string, user: AuthUser) {
		await this.ensureVisibleRequest(id, user);

		const result = await query<RequestActionHistory>(
			`SELECT ra.id, ra.request_id AS "requestId", u.name AS "actorName", u.role AS "actorRole",
				ra.action, ra.from_status AS "fromStatus", ra.to_status AS "toStatus",
				ra.comments, ra.step_order AS "stepOrder", ra.created_at AS "createdAt"
			FROM request_actions ra
			JOIN users u ON u.id = ra.actor_id
			WHERE ra.request_id = $1
			ORDER BY ra.created_at DESC`,
			[id]
		);

		return result.rows;
	}

	async delete(id: string, user: AuthUser) {
		if (user.role !== 'Admin') {
			throw new AppError(403, 'Only Admin can delete requests');
		}

		const result = await query<{ id: string; title: string; status: RequestStatus }>(
			`UPDATE requests
				SET is_delete = true, updated_at = now()
				WHERE id = $1 AND is_delete = false AND status <> 'Approved'
				RETURNING id, title, status`,
			[id]
		);

		const deleted = result.rows[0];
		if (!deleted) {
			const existing = await query<{ status: RequestStatus }>('SELECT status FROM requests WHERE id = $1 AND is_delete = false', [id]);
			if (existing.rows[0]?.status === 'Approved') {
				throw new AppError(400, 'Approved requests cannot be deleted');
			}
			throw new AppError(404, 'Request not found');
		}

		await auditService.log(user.id, 'REQUEST_DELETED', 'Request', id, {
			title: deleted.title,
			status: deleted.status
		});
		logger.info(`Request deleted: requestId=${id}, title="${deleted.title}", status=${deleted.status}, actor=${user.name} (${user.role})`);
	}

	private async transition(id: string, user: AuthUser, action: Extract<RequestAction, 'Approved' | 'Rejected' | 'SentBack'>, comments?: string) {
		const client = await pool.connect();
		try {
			await client.query('BEGIN');
			const requestResult = await client.query<RequestRow>('SELECT * FROM requests WHERE id = $1 FOR UPDATE', [id]);
			const request = requestResult.rows[0];

			if (!request || request.is_delete) {
				throw new AppError(404, 'Request not found');
			}

			if (request.status !== 'Pending' || !request.current_approver_role) {
				throw new AppError(400, 'Request is not awaiting approval');
			}

			if (user.role !== 'Admin' && user.role !== request.current_approver_role) {
				throw new AppError(403, `This request is assigned to ${request.current_approver_role}`);
			}

			let nextStatus: RequestStatus = action;
			let nextStep: number | null = null;
			let nextRole: Role | null = null;

			if (action === 'Approved') {
				const followingStep = await this.getStep(request.workflow_id, (request.current_step_order ?? 0) + 1);
				if (followingStep) {
					nextStatus = 'Pending';
					nextStep = followingStep.step_order;
					nextRole = followingStep.approver_role;
				}
			}

			await client.query(
				`UPDATE requests
					SET status = $1, current_step_order = $2, current_approver_role = $3, updated_at = now()
					WHERE id = $4`,
				[nextStatus, nextStep, nextRole, id]
			);

			await client.query(
				`INSERT INTO request_actions (request_id, actor_id, action, from_status, to_status, comments, step_order) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
				[id, user.id, action, request.status, nextStatus, comments ?? null, request.current_step_order]
			);

			await client.query('COMMIT');
			await auditService.log(user.id, `REQUEST_${action.toUpperCase()}`, 'Request', id, { comments, nextStatus, nextRole });
			this.logTransition({ request, action, user, nextStatus, nextStep, nextRole, hasComments: Boolean(comments?.trim()) });
			await this.notifyRequesterIfNeeded(id, user, action, nextStatus, comments);
			return this.getById(id, user);
		} catch (error) {
			await client.query('ROLLBACK');
			throw error;
		} finally {
			client.release();
		}
	}

	private logTransition(input: { request: RequestRow; action: Extract<RequestAction, 'Approved' | 'Rejected' | 'SentBack'>; user: AuthUser; nextStatus: RequestStatus; nextStep: number | null; nextRole: Role | null; hasComments: boolean; }) {
		const actor = `${input.user.name} (${input.user.role})`;
		const step = input.request.current_step_order;
		const commentText = input.hasComments ? ', comments=yes' : ', comments=no';

		if (input.action === 'Approved') {
			logger.info(`Step approved: requestId=${input.request.id}, step=${step}, approvedBy=${actor}${commentText}`);

			if (input.nextStatus === 'Pending' && input.nextRole) {
				logger.info(`Request moved to next approval step: requestId=${input.request.id}, nextStep=${input.nextStep}, waitingFor=${input.nextRole}`);
				return;
			}

			logger.info(`Request fully approved: requestId=${input.request.id}, finalApprovedBy=${actor}`);
			return;
		}

		if (input.action === 'Rejected') {
			logger.info(`Request rejected: requestId=${input.request.id}, step=${step}, rejectedBy=${actor}${commentText}`);
			return;
		}

		logger.info(`Request sent back: requestId=${input.request.id}, step=${step}, sentBackBy=${actor}${commentText}`);
	}

	private async getById(id: string, user: AuthUser) {
		const list = await this.list(user, {});
		return list.find((request) => request.id === id);
	}

	private async ensureVisibleRequest(id: string, user: AuthUser) {
		const result = await query<RequestRow>('SELECT * FROM requests WHERE id = $1', [id]);
		const request = result.rows[0];

		if (!request || request.is_delete) {
			throw new AppError(404, 'Request not found');
		}

		if (user.role !== 'Admin' && request.requester_id !== user.id && request.current_approver_role !== user.role) {
			throw new AppError(403, 'You do not have access to this request history');
		}

		return request;
	}

	private async getEditableRequest(id: string, user: AuthUser) {
		const result = await query<RequestRow>('SELECT * FROM requests WHERE id = $1', [id]);
		const request = result.rows[0];

		if (!request || request.is_delete) {
			throw new AppError(404, 'Request not found');
		}

		if (request.requester_id !== user.id && user.role !== 'Admin') {
			throw new AppError(403, 'Only the requester can edit this request');
		}

		if (!['Draft', 'SentBack'].includes(request.status)) {
			throw new AppError(400, 'Only Draft or SentBack requests can be edited');
		}

		return request;
	}

	private async getStep(workflowId: string, order: number) {
		const result = await query<WorkflowStepRow>(
			`SELECT step_order, approver_role FROM workflow_steps WHERE workflow_id = $1 AND step_order = $2`,
			[workflowId, order]
		);
		return result.rows[0];
	}

	private async ensureActiveWorkflow(workflowId: string) {
		const result = await query<WorkflowStatusRow>('SELECT id, status FROM workflows WHERE id = $1', [workflowId]);
		const workflow = result.rows[0];

		if (!workflow) {
			throw new AppError(404, 'Workflow not found');
		}

		if (workflow.status !== 'Active') {
			throw new AppError(400, 'Workflow is inactive');
		}
	}

	private async recordAction(requestId: string, actorId: string, action: RequestAction, fromStatus: RequestStatus | null, toStatus: RequestStatus, comments: string | null, stepOrder: number | null) {
		await query(
			`INSERT INTO request_actions (request_id, actor_id, action, from_status, to_status, comments, step_order) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
			[requestId, actorId, action, fromStatus, toStatus, comments, stepOrder]
		);
	}

	private async notifyRequesterIfNeeded(requestId: string, actor: AuthUser, action: Extract<RequestAction, 'Approved' | 'Rejected' | 'SentBack'>, nextStatus: RequestStatus, comments?: string) {
		const templateKey = this.templateKeyFor(action, nextStatus);

		if (!templateKey) {
			return;
		}
		await notificationService.notifyRequestDecision({ requestId, actor, templateKey, comments });
	}

	private templateKeyFor(action: Extract<RequestAction, 'Approved' | 'Rejected' | 'SentBack'>, nextStatus: RequestStatus): NotificationTemplateKey | null {
		if (action === 'Approved' && nextStatus === 'Approved') {
			return 'request-approved';
		}

		if (action === 'Rejected') {
			return 'request-rejected';
		}

		if (action === 'SentBack') {
			return 'request-sent-back';
		}

		return null;
	}
}

export const requestService = new RequestService();
