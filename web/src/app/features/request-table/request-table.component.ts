import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { ApprovalRequest, RequestActionHistory, RequestStatus, Role, Workflow } from '../../core/models';

@Component({
	selector: 'app-request-table',
	standalone: true,
	imports: [FormsModule],
	templateUrl: './request-table.component.html',
	styleUrl: './request-table.component.css'
})
export class RequestTableComponent {
	private requestRows: ApprovalRequest[] = [];

	@Input({ required: true })
	set requests(value: ApprovalRequest[]) {
		this.requestRows = value;
		this.clampPage();
	}

	get requests() {
		return this.requestRows;
	}

	@Input({ required: true }) workflows: Workflow[] = [];
	@Input({ required: true }) status: RequestStatus | 'All' = 'All';
	@Input({ required: true }) currentUserId = '';
	@Input({ required: true }) currentUserRole: Role = 'Employee';
	@Output() readonly statusChange = new EventEmitter<RequestStatus | 'All'>();
	@Output() readonly workflowChange = new EventEmitter<string>();
	@Output() readonly editRequest = new EventEmitter<ApprovalRequest>();
	@Output() readonly deleted = new EventEmitter<void>();

	readonly statuses: Array<RequestStatus | 'All'> = ['All', 'Draft', 'Submitted', 'Pending', 'Approved', 'Rejected', 'SentBack'];
	readonly pageSizes = [10, 25, 50, 0];
	pageSize = 10;
	page = 1;
	selectedHistoryRequest: ApprovalRequest | null = null;
	deleteCandidate: ApprovalRequest | null = null;
	history: RequestActionHistory[] = [];
	loadingHistory = false;

	constructor(
		private readonly api: ApiService,
		private readonly toast: ToastService
	) {}

	get totalPages() {
		if (this.pageSize === 0) {
			return 1;
		}

		return Math.max(1, Math.ceil(this.requests.length / this.pageSize));
	}

	get pageStart() {
		if (!this.requests.length) {
			return 0;
		}

		if (this.pageSize === 0) {
			return 1;
		}

		return (this.page - 1) * this.pageSize + 1;
	}

	get pageEnd() {
		if (this.pageSize === 0) {
			return this.requests.length;
		}

		return Math.min(this.page * this.pageSize, this.requests.length);
	}

	get pagedRequests() {
		if (this.pageSize === 0) {
			return this.requests;
		}

		const start = (this.page - 1) * this.pageSize;
		return this.requests.slice(start, start + this.pageSize);
	}

	canEdit(request: ApprovalRequest) {
		return request.requesterId === this.currentUserId && ['Draft', 'SentBack'].includes(request.status);
	}

	canDelete(request: ApprovalRequest) {
		return this.currentUserRole === 'Admin' && request.status !== 'Approved';
	}

	showHistory(request: ApprovalRequest) {
		this.selectedHistoryRequest = request;
		this.history = [];
		this.loadingHistory = true;

		this.api.requestHistory(request.id).subscribe({
			next: (history) => {
				this.history = history;
				this.loadingHistory = false;
			},
			error: (error) => {
				this.loadingHistory = false;
				this.toast.error(error.error?.message ?? 'Unable to load request history.');
			}
		});
	}

	closeHistory() {
		this.selectedHistoryRequest = null;
		this.history = [];
		this.loadingHistory = false;
	}

	deleteRequest(request: ApprovalRequest) {
		this.deleteCandidate = request;
	}

	closeDeletePopup() {
		this.deleteCandidate = null;
	}

	confirmDelete() {
		if (!this.deleteCandidate) {
			return;
		}

		this.api.deleteRequest(this.deleteCandidate.id).subscribe({
			next: () => {
				this.toast.success('Request deleted successfully.');
				this.closeDeletePopup();
				this.closeHistory();
				this.deleted.emit();
			},
			error: (error) => this.toast.error(error.error?.message ?? 'Unable to delete request.')
		});
	}

	formatDate(value: string | null | undefined) {
		if (!value) {
			return '-';
		}

		return new Intl.DateTimeFormat('en-IN', {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(new Date(value));
	}

	requestDetails(request: ApprovalRequest) {
		return String(request.payload?.details || 'No reason or details provided.');
	}

	setPageSize(value: string | number) {
		this.pageSize = Number(value);
		this.page = 1;
	}

	previousPage() {
		this.page = Math.max(1, this.page - 1);
	}

	nextPage() {
		this.page = Math.min(this.totalPages, this.page + 1);
	}

	private clampPage() {
		this.page = Math.min(this.page, this.totalPages);
	}
}
