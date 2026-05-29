import fs from 'node:fs';
import path from 'node:path';

export type NotificationTemplateKey = 'request-approved' | 'request-rejected' | 'request-sent-back';

export interface NotificationTemplateContext {
	requesterName: string;
	requestTitle: string;
	workflowName: string;
	actorName: string;
	comments: string;
}

interface RenderedTemplate {
	subject: string;
	body: string;
}

export class NotificationTemplateService {
	private readonly templateDir = path.resolve(process.cwd(), 'src', 'templates', 'notifications');

	render(templateKey: NotificationTemplateKey, context: NotificationTemplateContext): RenderedTemplate {
		const filePath = path.join(this.templateDir, `${templateKey}.html`);
		const template = fs.readFileSync(filePath, 'utf8');
		const body = this.replaceTokens(template, context);

		return {
			subject: this.subjectFor(templateKey, context),
			body
		};
	}

	private replaceTokens(template: string, context: NotificationTemplateContext) {
		return Object.entries(context).reduce(
			(content, [key, value]) => content.replace(new RegExp(`{{${key}}}`, 'g'), this.escapeHtml(value)),
			template
		);
	}

	private subjectFor(templateKey: NotificationTemplateKey, context: NotificationTemplateContext) {
		const subjects: Record<NotificationTemplateKey, string> = {
			'request-approved': `Approved: ${context.requestTitle}`,
			'request-rejected': `Rejected: ${context.requestTitle}`,
			'request-sent-back': `Sent back: ${context.requestTitle}`
		};

		return subjects[templateKey];
	}

	private escapeHtml(value: string) {
		return value
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#039;');
	}
}

export const notificationTemplateService = new NotificationTemplateService();
