import { query } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { AuthUser } from '../models/types';
import { emailService } from './email.service';
import { NotificationTemplateKey, notificationTemplateService } from './notification-template.service';

interface RequestNotificationRow {
	request_id: string;
	request_title: string;
	workflow_name: string;
	requester_id: string;
	requester_name: string;
	requester_email: string;
}

export class NotificationService {
	async notifyRequestDecision(input: { requestId: string; actor: AuthUser; templateKey: NotificationTemplateKey; comments?: string; }) {
		const details = await this.getRequestNotificationDetails(input.requestId);
		const rendered = notificationTemplateService.render(input.templateKey, {
			requesterName: details.requester_name,
			requestTitle: details.request_title,
			workflowName: details.workflow_name,
			actorName: input.actor.name,
			comments: input.comments?.trim() || 'No reason provided.'
		});

		await query(
			`INSERT INTO notifications (user_id, request_id, template_key, subject, body, channel)
       VALUES ($1, $2, $3, $4, $5, $6)`,
			[details.requester_id, input.requestId, input.templateKey, rendered.subject, rendered.body, 'in_app']
		);

		await emailService.send({
			to: details.requester_email,
			subject: rendered.subject,
			html: rendered.body
		});
	}

	async listForUser(user: AuthUser) {
		const result = await query(
			`SELECT id, request_id AS "requestId", template_key AS "templateKey", subject, body,
        channel, read_at AS "readAt", created_at AS "createdAt"
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
			[user.id]
		);

		return result.rows;
	}

	async markRead(id: string, user: AuthUser) {
		const result = await query(
			`UPDATE notifications
       SET read_at = now()
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
			[id, user.id]
		);

		if (!result.rows[0]) {
			throw new AppError(404, 'Notification not found');
		}
	}

	private async getRequestNotificationDetails(requestId: string) {
		const result = await query<RequestNotificationRow>(
			`SELECT r.id AS request_id, r.title AS request_title, w.name AS workflow_name,
        u.id AS requester_id, u.name AS requester_name, u.email AS requester_email
       FROM requests r
       JOIN workflows w ON w.id = r.workflow_id
       JOIN users u ON u.id = r.requester_id
       WHERE r.id = $1`,
			[requestId]
		);

		const details = result.rows[0];
		if (!details) {
			throw new AppError(404, 'Request not found for notification');
		}

		return details;
	}
}

export const notificationService = new NotificationService();
