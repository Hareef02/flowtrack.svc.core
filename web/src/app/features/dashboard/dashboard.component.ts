import { Component, OnInit, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { ApprovalRequest, Notification, RequestStatus, Workflow, WorkflowHistory } from '../../core/models';
import { WorkflowBuilderComponent } from '../workflow-builder/workflow-builder.component';
import { RequestFormComponent } from '../request-form/request-form.component';
import { RequestTableComponent } from '../request-table/request-table.component';
import { ApprovalBoardComponent } from '../approval-board/approval-board.component';
import { NotificationsComponent } from '../notifications/notifications.component';
import { ToastService } from '../../core/toast.service';
import { AdminUserListComponent } from '../admin-user-list/admin-user-list.component';
import { AdminUserFormComponent } from '../admin-user-form/admin-user-form.component';
import { MyProfileComponent } from '../my-profile/my-profile.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [WorkflowBuilderComponent, RequestFormComponent, RequestTableComponent, ApprovalBoardComponent, NotificationsComponent, AdminUserListComponent, AdminUserFormComponent, MyProfileComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  readonly user = this.auth.user;
  readonly activeSection = signal<'overview' | 'profile' | 'workflow' | 'users' | 'userCreate' | 'requests' | 'approvals' | 'notifications'>('overview');
  readonly userMenuOpen = signal(false);
  readonly workflows = signal<Workflow[]>([]);
  readonly workflowPage = signal(1);
  readonly workflowPageSize = signal(5);
  readonly workflowPageSizes = [5, 10, 20, 0];
  readonly requests = signal<ApprovalRequest[]>([]);
  readonly notifications = signal<Notification[]>([]);
  readonly status = signal<RequestStatus | 'All'>('All');
  readonly workflowId = signal('');
  readonly editingRequest = signal<ApprovalRequest | null>(null);
  readonly deactivationWorkflow = signal<Workflow | null>(null);
  readonly deactivationReason = signal('');
  readonly historyWorkflow = signal<Workflow | null>(null);
  readonly workflowHistory = signal<WorkflowHistory[]>([]);
  readonly loadingWorkflowHistory = signal(false);
  readonly totalWorkflowPages = computed(() => {
    const size = this.workflowPageSize();
    return size === 0 ? 1 : Math.max(1, Math.ceil(this.workflows().length / size));
  });
  readonly pagedWorkflows = computed(() => {
    const workflows = this.workflows();
    const size = this.workflowPageSize();
    const page = Math.min(this.workflowPage(), this.totalWorkflowPages());

    if (size === 0) {
      return workflows;
    }

    return workflows.slice((page - 1) * size, page * size);
  });
  readonly workflowPageStart = computed(() => {
    if (this.workflows().length === 0) {
      return 0;
    }

    return this.workflowPageSize() === 0 ? 1 : ((this.workflowPage() - 1) * this.workflowPageSize()) + 1;
  });
  readonly workflowPageEnd = computed(() => {
    if (this.workflowPageSize() === 0) {
      return this.workflows().length;
    }

    return Math.min(this.workflowPage() * this.workflowPageSize(), this.workflows().length);
  });
  readonly pendingForMe = computed(() => {
    const role = this.user()?.role;
    return this.requests().filter((request) => request.status === 'Pending' && request.currentApproverRole === role);
  });

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly toast: ToastService
  ) {}

  ngOnInit() {
    this.refresh();
  }

  refresh() {
    this.api.workflows().subscribe((workflows) => {
      this.workflows.set(workflows);
      this.ensureWorkflowPageInRange();
    });
    this.api.requests({ status: this.status(), workflowId: this.workflowId() }).subscribe((requests) => this.requests.set(requests));
    this.api.notifications().subscribe((notifications) => this.notifications.set(notifications));
  }

  editRequest(request: ApprovalRequest) {
    this.editingRequest.set(request);
    this.activeSection.set('requests');
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  finishRequestEdit() {
    this.editingRequest.set(null);
    this.refresh();
  }

  markNotificationRead(id: string) {
    this.api.markNotificationRead(id).subscribe({
      next: () => {
        this.toast.success('Notification marked as read.');
        this.refresh();
      },
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to update notification.')
    });
  }

  setStatus(status: RequestStatus | 'All') {
    this.status.set(status);
    this.refresh();
  }

  setWorkflow(workflowId: string) {
    this.workflowId.set(workflowId);
    this.refresh();
  }

  showSection(section: 'overview' | 'profile' | 'workflow' | 'users' | 'userCreate' | 'requests' | 'approvals' | 'notifications') {
    this.activeSection.set(section);
    this.userMenuOpen.set(false);
  }

  showProfile() {
    this.activeSection.set('profile');
    this.userMenuOpen.set(false);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  toggleUserMenu() {
    this.userMenuOpen.update((open) => !open);
  }

  userInitials() {
    return (this.user()?.name ?? 'User')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  formatDate(value?: string) {
    if (!value) {
      return '-';
    }

    return new Intl.DateTimeFormat('en', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(value));
  }

  openDeactivateWorkflow(workflow: Workflow) {
    this.deactivationWorkflow.set(workflow);
    this.deactivationReason.set('');
  }

  closeDeactivateWorkflow() {
    this.deactivationWorkflow.set(null);
    this.deactivationReason.set('');
  }

  confirmDeactivateWorkflow() {
    const workflow = this.deactivationWorkflow();
    const reason = this.deactivationReason().trim();

    if (!workflow) {
      return;
    }

    if (!reason) {
      this.toast.error('Please write a reason before deactivating.');
      return;
    }

    this.setWorkflowStatus(workflow, 'Inactive', reason);
  }

  openWorkflowHistory(workflow: Workflow) {
    this.historyWorkflow.set(workflow);
    this.workflowHistory.set([]);
    this.loadingWorkflowHistory.set(true);

    this.api.workflowHistory(workflow.id).subscribe({
      next: (history) => {
        this.workflowHistory.set(history);
        this.loadingWorkflowHistory.set(false);
      },
      error: (error) => {
        this.loadingWorkflowHistory.set(false);
        this.toast.error(error.error?.message ?? 'Unable to load workflow history.');
      }
    });
  }

  closeWorkflowHistory() {
    this.historyWorkflow.set(null);
    this.workflowHistory.set([]);
    this.loadingWorkflowHistory.set(false);
  }

  setWorkflowStatus(workflow: Workflow, status: Workflow['status'], reason?: string) {
    if (workflow.status === status) {
      return;
    }

    this.api.updateWorkflowStatus(workflow.id, status, reason).subscribe({
      next: (updatedWorkflow) => {
        this.workflows.update((workflows) =>
          workflows.map((item) => item.id === updatedWorkflow.id ? updatedWorkflow : item)
        );
        this.closeDeactivateWorkflow();
        if (this.historyWorkflow()?.id === updatedWorkflow.id) {
          this.openWorkflowHistory(updatedWorkflow);
        }
        this.toast.success(`Workflow marked ${status.toLowerCase()}.`);
      },
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to update workflow status.')
    });
  }

  workflowHistoryTitle(item: WorkflowHistory) {
    if (item.action === 'WORKFLOW_CREATED') {
      return 'Workflow created';
    }

    return item.status === 'Inactive' ? 'Deactivated' : 'Activated';
  }

  setWorkflowPageSize(value: string | number) {
    this.workflowPageSize.set(Number(value));
    this.workflowPage.set(1);
  }

  previousWorkflowPage() {
    this.workflowPage.update((page) => Math.max(1, page - 1));
  }

  nextWorkflowPage() {
    this.workflowPage.update((page) => Math.min(this.totalWorkflowPages(), page + 1));
  }

  private ensureWorkflowPageInRange() {
    this.workflowPage.update((page) => Math.min(page, this.totalWorkflowPages()));
  }

  showCreateUser() {
    this.activeSection.set('userCreate');
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  finishCreateUser() {
    this.activeSection.set('users');
    this.refresh();
  }

  logout() {
    this.auth.logout();
    this.toast.info('Logged out successfully.');
    this.router.navigateByUrl('/login');
  }
}
