import { Component, EventEmitter, Output, computed, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Role, User } from '../../core/models';
import { ToastService } from '../../core/toast.service';

type DateFilter = 'All' | 'Last Twelve Months' | 'Last Six Months' | 'Last Thirty Days';
type SortDirection = 'asc' | 'desc';
type SortField = 'email' | 'createdAt' | 'updatedAt' | 'role';

@Component({
  selector: 'app-admin-user-list',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './admin-user-list.component.html',
  styleUrl: './admin-user-list.component.css'
})
export class AdminUserListComponent {
  @Output() readonly changed = new EventEmitter<void>();
  @Output() readonly createRequested = new EventEmitter<void>();

  readonly roles: Role[] = ['Employee', 'Manager', 'HR', 'Admin'];
  readonly dateFilters: DateFilter[] = ['Last Twelve Months', 'Last Six Months', 'Last Thirty Days', 'All'];
  readonly sortFields: Array<{ label: string; value: SortField }> = [
    { label: 'Email', value: 'email' },
    { label: 'Created At', value: 'createdAt' },
    { label: 'Updated At', value: 'updatedAt' },
    { label: 'Roles', value: 'role' }
  ];
  readonly pageSizes = [10, 25, 50, 0];

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly editingUser = signal<User | null>(null);
  readonly deleteCandidate = signal<User | null>(null);
  readonly editSubmitted = signal(false);

  readonly search = signal('');
  readonly dateFilter = signal<DateFilter>('Last Twelve Months');
  readonly sortField = signal<SortField>('email');
  readonly sortDirection = signal<SortDirection>('asc');
  readonly pageSize = signal(10);
  readonly page = signal(1);

  readonly editForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    role: ['Employee' as Role, Validators.required]
  });

  readonly filteredUsers = computed(() => {
    const query = this.search().trim().toLowerCase();
    const since = this.dateFilterStart();

    return this.users()
      .filter((user) => {
        const matchesQuery = !query ||
          user.email.toLowerCase().includes(query) ||
          user.name.toLowerCase().includes(query) ||
          user.role.toLowerCase().includes(query);
        const createdAt = user.createdAt ? new Date(user.createdAt).getTime() : 0;
        const matchesDate = !since || createdAt >= since.getTime();
        return matchesQuery && matchesDate;
      })
      .sort((left, right) => this.compareUsers(left, right));
  });

  readonly pagedUsers = computed(() => {
    const users = this.filteredUsers();

    if (this.pageSize() === 0) {
      return users;
    }

    const start = (this.page() - 1) * this.pageSize();
    return users.slice(start, start + this.pageSize());
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {
    this.loadUsers();
  }

  get totalPages() {
    if (this.pageSize() === 0) {
      return 1;
    }

    return Math.max(1, Math.ceil(this.filteredUsers().length / this.pageSize()));
  }

  loadUsers() {
    this.loading.set(true);

    this.api.users().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
        this.clampPage();
      },
      error: (error) => {
        this.loading.set(false);
        this.toast.error(error.error?.message ?? 'Unable to load users.');
      }
    });
  }

  openCreate() {
    this.createRequested.emit();
  }

  startEdit(user: User) {
    this.editingUser.set(user);
    this.editSubmitted.set(false);
    this.editForm.reset({
      name: user.name,
      email: user.email,
      role: user.role
    });
  }

  cancelEdit() {
    this.editingUser.set(null);
    this.editSubmitted.set(false);
  }

  updateUser() {
    const user = this.editingUser();
    this.editSubmitted.set(true);

    if (!user) {
      return;
    }

    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.api.updateUser(user.id, this.editForm.getRawValue()).subscribe({
      next: (updatedUser) => {
        this.toast.success(`${updatedUser.email} updated successfully.`);
        this.users.update((users) => users.map((item) => item.id === updatedUser.id ? updatedUser : item));
        this.cancelEdit();
        this.changed.emit();
      },
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to update user.')
    });
  }

  deleteUser(user: User) {
    this.deleteCandidate.set(user);
  }

  closeDeletePopup() {
    this.deleteCandidate.set(null);
  }

  confirmDelete() {
    const user = this.deleteCandidate();

    if (!user) {
      return;
    }

    this.api.deleteUser(user.id).subscribe({
      next: () => {
        this.toast.success(`${user.email} deleted successfully.`);
        this.users.update((users) => users.filter((item) => item.id !== user.id));
        this.closeDeletePopup();
        this.clampPage();
        this.changed.emit();
      },
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to delete user.')
    });
  }

  setSearch(value: string) {
    this.search.set(value);
    this.page.set(1);
  }

  setDateFilter(value: string) {
    this.dateFilter.set(value as DateFilter);
    this.page.set(1);
  }

  setSortField(value: string) {
    this.sortField.set(value as SortField);
    this.page.set(1);
  }

  setPageSize(value: string | number) {
    this.pageSize.set(Number(value));
    this.page.set(1);
  }

  toggleSort(direction: string) {
    this.sortDirection.set(direction as SortDirection);
    this.page.set(1);
  }

  previousPage() {
    this.page.set(Math.max(1, this.page() - 1));
  }

  nextPage() {
    this.page.set(Math.min(this.totalPages, this.page() + 1));
  }

  showEditError(controlName: 'name' | 'email' | 'role') {
    const control = this.editForm.controls[controlName];
    return control.invalid && (control.touched || this.editSubmitted());
  }

  formatDate(value: string | null | undefined) {
    if (!value) {
      return '-';
    }

    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'short',
      timeStyle: 'medium'
    }).format(new Date(value));
  }

  private dateFilterStart() {
    const now = new Date();

    if (this.dateFilter() === 'Last Thirty Days') {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    }

    if (this.dateFilter() === 'Last Six Months') {
      return new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    }

    if (this.dateFilter() === 'Last Twelve Months') {
      return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    }

    return null;
  }

  private compareUsers(left: User, right: User) {
    const modifier = this.sortDirection() === 'asc' ? 1 : -1;
    const leftValue = this.sortValue(left);
    const rightValue = this.sortValue(right);

    return leftValue.localeCompare(rightValue) * modifier;
  }

  private sortValue(user: User) {
    if (this.sortField() === 'createdAt') {
      return user.createdAt ?? '';
    }

    if (this.sortField() === 'updatedAt') {
      return user.updatedAt ?? '';
    }

    if (this.sortField() === 'role') {
      return user.role;
    }

    return user.email;
  }

  private clampPage() {
    this.page.set(Math.min(this.page(), this.totalPages));
  }
}
