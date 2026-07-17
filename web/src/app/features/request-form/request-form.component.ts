import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { ApprovalRequest, Workflow } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { DetailsEditorComponent } from '../../shared/details-editor/details-editor.component';

@Component({
	selector: 'app-request-form',
	standalone: true,
	imports: [ReactiveFormsModule, DetailsEditorComponent],
	templateUrl: './request-form.component.html',
	styleUrl: './request-form.component.css'
})
export class RequestFormComponent implements OnChanges {
	@Input({ required: true }) workflows: Workflow[] = [];
	@Input() editingRequest: ApprovalRequest | null = null;
	@Output() readonly created = new EventEmitter<void>();
	@Output() readonly cancelled = new EventEmitter<void>();

	readonly form = this.fb.nonNullable.group({
		workflowId: ['', Validators.required],
		title: ['', Validators.required],
		details: ['']
	});

	constructor(
		private readonly fb: FormBuilder,
		private readonly api: ApiService,
		private readonly toast: ToastService
	) { }

	ngOnChanges(changes: SimpleChanges) {
		if (changes['editingRequest']) {
			this.loadEditingRequest();
		}
	}

	get isEditing() {
		return Boolean(this.editingRequest);
	}

	get selectableWorkflows() {
		if (this.editingRequest) {
			return this.workflows;
		}

		return this.workflows.filter((workflow) => workflow.status === 'Active');
	}

	submit(submit: boolean) {
		if (this.form.invalid) {
			return;
		}

		const raw = this.form.getRawValue();
		const input = {
			workflowId: raw.workflowId,
			title: raw.title,
			submit,
			payload: { details: raw.details }
		};

		if (this.editingRequest) {
			const requestId = this.editingRequest.id;
			const updateInput = { title: input.title, payload: input.payload };
			const save$ = submit
				? this.api.updateRequest(requestId, updateInput).pipe(switchMap(() => this.api.submitRequest(requestId)))
				: this.api.updateRequest(requestId, updateInput);

			save$.subscribe({
				next: () => {
					this.toast.success(submit ? 'Request resubmitted successfully.' : 'Request updated successfully.');
					this.resetForm();
					this.created.emit();
				},
				error: (error) => this.toast.error(error.error?.message ?? 'Unable to save request.')
			});
			return;
		}

		this.api.createRequest(input).subscribe({
			next: () => {
				this.toast.success(submit ? 'Request submitted successfully.' : 'Draft saved successfully.');
				this.resetForm();
				this.created.emit();
			},
			error: (error) => this.toast.error(error.error?.message ?? 'Unable to create request.')
		});
	}

	cancelEdit() {
		this.resetForm();
		this.toast.info('Request edit cancelled.');
		this.cancelled.emit();
	}

	private loadEditingRequest() {
		if (!this.editingRequest) {
			this.form.controls.workflowId.enable();
			return;
		}

		this.form.patchValue({
			workflowId: this.editingRequest.workflowId,
			title: this.editingRequest.title,
			details: String(this.editingRequest.payload?.details ?? '')
		});
		this.form.controls.workflowId.disable();
	}

	private resetForm() {
		this.form.controls.workflowId.enable();
		this.form.reset();
	}
}
