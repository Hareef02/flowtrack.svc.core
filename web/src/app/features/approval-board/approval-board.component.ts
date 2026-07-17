import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ApprovalRequest } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
	selector: 'app-approval-board',
	standalone: true,
	imports: [FormsModule],
	templateUrl: './approval-board.component.html',
	styleUrl: './approval-board.component.css'
})
export class ApprovalBoardComponent {
	@Input({ required: true }) requests: ApprovalRequest[] = [];
	@Output() readonly changed = new EventEmitter<void>();

	readonly busy = signal(false);

	comments = '';

	loadingRequestId: string | null = null;
	loadingAction: 'approve' | 'sendBack' | 'reject' | null = null;

	constructor(
		private readonly api: ApiService,
		private readonly toast: ToastService
	) { }

	approve(id: string) {
		if (!this.comments.trim()) {
			this.toast.error('Please enter a reason before approving.');
			return;
		}

		this.loadingRequestId = id;
		this.loadingAction = 'approve';

		this.api.approve(id, this.comments).subscribe({
			next: () => this.done('Request approved successfully.'),
			error: (error) => {
				this.toast.error(error.error?.message ?? 'Unable to approve request.');
			},
			complete: () => this.resetLoading()
		});
	}

	reject(id: string) {
		if (!this.comments.trim()) {
			this.toast.error('Please enter a reason before rejecting.');
			return;
		}

		this.loadingRequestId = id;
		this.loadingAction = 'reject';

		this.api.reject(id, this.comments).subscribe({
			next: () => this.done('Request rejected successfully.'),
			error: (error) => {
				this.toast.error(error.error?.message ?? 'Unable to reject request.');
			},
			complete: () => this.resetLoading()
		});
	}

	sendBack(id: string) {
		if (!this.comments.trim()) {
			this.toast.error('Please enter a reason before sending back.');
			return;
		}

		this.loadingRequestId = id;
		this.loadingAction = 'sendBack';

		this.api.sendBack(id, this.comments).subscribe({
			next: () => this.done('Request sent back successfully.'),
			error: (error) => {
				this.toast.error(error.error?.message ?? 'Unable to send back request.');
			},
			complete: () => this.resetLoading()
		});
	}

	requestDetails(request: ApprovalRequest): string {
		const details = request?.payload?.details;

		return typeof details === 'string' && details.trim().length > 0
			? details
			: 'No details provided.';
	}

	private done(message: string) {
		this.toast.success(message);
		this.comments = '';
		this.changed.emit();
	}

	private resetLoading() {
		this.loadingRequestId = null;
		this.loadingAction = null;
	}
}