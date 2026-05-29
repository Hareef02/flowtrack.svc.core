import { Component, OnInit, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { ApprovalRequest, Notification, RequestStatus, Workflow } from '../../core/models';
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
  readonly requests = signal<ApprovalRequest[]>([]);
  readonly notifications = signal<Notification[]>([]);
  readonly status = signal<RequestStatus | 'All'>('All');
  readonly workflowId = signal('');
  readonly editingRequest = signal<ApprovalRequest | null>(null);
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
    this.api.workflows().subscribe((workflows) => this.workflows.set(workflows));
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
