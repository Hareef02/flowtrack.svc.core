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

  constructor(
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {}

  approve(id: string) {
    this.api.approve(id, this.comments).subscribe({
      next: () => this.done('Request approved successfully.'),
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to approve request.')
    });
  }

  reject(id: string) {
    this.api.reject(id, this.comments).subscribe({
      next: () => this.done('Request rejected successfully.'),
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to reject request.')
    });
  }

  sendBack(id: string) {
    this.api.sendBack(id, this.comments).subscribe({
      next: () => this.done('Request sent back successfully.'),
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to send back request.')
    });
  }

  requestDetails(request: ApprovalRequest) {
    const details = request.payload?.details;
    return typeof details === 'string' && details.trim() ? details : 'No details provided.';
  }

  private done(message: string) {
    this.toast.success(message);
    this.comments = '';
    this.changed.emit();
  }
}
